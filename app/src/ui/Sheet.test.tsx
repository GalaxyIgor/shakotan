// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { Sheet } from "./Sheet";

const proto = HTMLDialogElement.prototype;
const original = proto.getAnimations;
let end = () => {};
beforeEach(() => {
  proto.showModal = function () {
    this.open = true;
  };
  proto.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  // o jsdom não anima: a saída dura até `end`
  proto.getAnimations = () => [{ finished: new Promise<void>((r) => (end = r)) } as unknown as Animation];
});
afterEach(() => {
  cleanup();
  proto.getAnimations = original;
});

const sheet = (open: boolean, onClose = () => {}) => <Sheet open={open} title="Ficha" onClose={onClose}>conteúdo</Sheet>;
const dialog = () => document.querySelector("dialog");
const close = () => act(() => dialog()!.close());

test("ao fechar, avisa na hora e só sai da página quando a animação acaba", async () => {
  const onClose = vi.fn();
  const { rerender } = render(sheet(true, onClose));
  expect(screen.getByRole("dialog", { name: "Ficha" })).toBeTruthy();
  close();
  expect(onClose).toHaveBeenCalledTimes(1);
  rerender(sheet(false, onClose));
  expect(dialog()!.open).toBe(false);
  await act(async () => end());
  expect(dialog()).toBeNull();
});

test("aberta de novo no meio da saída, continua aberta", async () => {
  const { rerender } = render(sheet(true));
  close();
  rerender(sheet(false));
  rerender(sheet(true));
  expect(dialog()!.open).toBe(true);
  await act(async () => end());
  expect(dialog()!.open).toBe(true);
});
