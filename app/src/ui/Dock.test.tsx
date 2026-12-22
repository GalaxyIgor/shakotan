// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { useBuild } from "../build/store";
import { Dock } from "./Dock";

const card = (name: RegExp) => screen.getByRole("radio", { name }).closest("label")!;
const over = (el: HTMLElement, pointerType = "mouse") => fireEvent.pointerEnter(el, { pointerType });
const before = { bumper: "lb", wing: "v1" };

beforeEach(() => useBuild.setState({ build: before }));
afterEach(cleanup);

test("passar o mouse mostra a opção sem escolher; sair volta à montagem", () => {
  const preview = vi.fn();
  render(<Dock section="wing" open={() => {}} preview={preview} />);
  over(card(/ver\.2.*CFRP/));
  expect(preview).toHaveBeenLastCalledWith({ bumper: "lb", wing: "v2-cfrp" });
  over(card(/Original/));
  expect(preview).toHaveBeenLastCalledWith({ bumper: "lb" });
  fireEvent.pointerLeave(card(/Original/));
  expect(preview).toHaveBeenLastCalledWith(null);
  expect(useBuild.getState().build).toEqual(before);
});

test("no kit, junta as peças à montagem atual", () => {
  const preview = vi.fn();
  render(<Dock section="kit" open={() => {}} preview={preview} />);
  over(screen.getByRole("button", { name: /Kit ver\.2/ }));
  expect(preview).toHaveBeenLastCalledWith({ bumper: "lb", diffuser: "lb", fenders: "lb", wing: "v2-frp" });
});

test("o toque não faz prévia", () => {
  const preview = vi.fn();
  render(<Dock section="wing" open={() => {}} preview={preview} />);
  over(card(/ver\.2.*CFRP/), "touch");
  expect(preview).not.toHaveBeenCalled();
});

test("a prévia acaba ao escolher, ao mudar de peça e ao sair da tela", () => {
  const preview = vi.fn();
  // função nova a cada render, como no App
  const dock = (section: "wing" | "wheels") => <Dock section={section} open={() => {}} preview={(b) => preview(b)} />;
  const { rerender, unmount } = render(dock("wing"));
  over(card(/ver\.2.*CFRP/));
  rerender(dock("wing"));
  expect(preview).not.toHaveBeenCalledWith(null);
  fireEvent.click(screen.getByRole("radio", { name: /ver\.2.*CFRP/ }));
  expect(preview).toHaveBeenLastCalledWith(null);
  preview.mockClear();
  rerender(dock("wheels"));
  expect(preview.mock.calls).toEqual([[null]]);
  unmount();
  expect(preview.mock.calls).toEqual([[null], [null]]);
});

test("sem o arquivo da foto, o cartão fica só com o texto", () => {
  render(<Dock section="wheels" open={() => {}} />);
  const img = card(/SE-F1M/).querySelector("img")!;
  expect(img.getAttribute("src")).toBe("/thumbs/wheels-se-f1m.webp");
  fireEvent.error(img);
  expect(img.hidden).toBe(true);
});
