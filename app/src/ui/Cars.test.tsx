// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { vi } from "vitest";
import type { Build } from "../build/catalog";
import { encode } from "../build/link";

const state = vi.hoisted(() => ({ fail: "", reset: [] as string[] }));
vi.mock("../car/Scene", () => ({
  default: ({ build, original, shot, opened, onPick }: { build: Build; original: boolean; shot: { id: string }; opened: ReadonlySet<string>; onPick: (n: string) => void }) => {
    if (state.fail === (build.car ?? "gtr")) throw new Error("falha de rede");
    return (
      <div data-testid="cena" data-vista={shot.id} data-abertas={[...opened].join(" ")}>
        <input aria-label="toque no carro" onChange={(e) => onPick(e.target.value)} />
        {original ? "original" : encode(build)}
      </div>
    );
  },
  resetModel: (car: { id: string }) => void state.reset.push(car.id),
}));

import App from "../App";

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
const openLink = (hash: string) =>
  act(() => {
    window.history.replaceState(null, "", hash || "/");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
const scene = () => screen.getByTestId("cena").textContent;
const total = () => screen.getByLabelText("Total").textContent;
const click = (name: RegExp | string, role = "button") => fireEvent.click(screen.getByRole(role, { name }));
const drive = (name: string) => {
  click(/^(GT-R R35|Skyline R34)$/);
  fireEvent.click(within(screen.getByRole("group", { name: "Carros" })).getByRole("button", { name }));
};

beforeEach(() => {
  Object.assign(state, { fail: "", reset: [] });
  openLink("");
  render(<App />);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test("abre no GT-R; escolher o Skyline troca carro, título, abas e endereço", () => {
  expect(screen.getByRole("heading", { name: "GT-R R35" })).toBeTruthy();
  drive("Skyline R34");
  expect(screen.getByRole("heading", { name: "Skyline R34" })).toBeTruthy();
  expect(document.title).toBe("Shakotan: Skyline R34");
  expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Kit", "Rodas", "Stance", "Pintura"]);
  expect(window.location.hash).toBe("#1.r34");
  expect(screen.queryByRole("group", { name: "Carros" })).toBeNull();
});

test("monta o Skyline inteiro: total, link e ficha com o aviso do BNR34", () => {
  drive("Skyline R34");
  click(/Super Silhouette/, "radio");
  click("Rodas", "tab");
  click(/SE-F1M/, "radio");
  click("Stance", "tab");
  click("Arriar");
  expect(total()).toBe("US$ 42,230");
  expect(scene()).toBe("1.r34.ek.ew.ea.ar1");
  click(/^Lista/);
  const list = within(screen.getByRole("dialog"));
  expect(list.getByText("Skyline R34")).toBeTruthy();
  expect(list.getByText(/BNR34/)).toBeTruthy();
  expect(list.getByRole("link", { name: "página oficial" }).getAttribute("href")).toMatch(/lb-er34/);
});

test("cada carro guarda a própria montagem, e desfazer volta ao anterior", () => {
  openLink("#1.fb.w1");
  drive("Skyline R34");
  click(/Super Silhouette/, "radio");
  drive("GT-R R35");
  expect(scene()).toBe("1.fb.w1");
  drive("Skyline R34");
  expect(scene()).toBe("1.r34.ek");
  click("Desfazer");
  expect(scene()).toBe("1.fb.w1");
});

test("link do Skyline abre o Skyline", () => {
  openLink("#1.r34.ek.ew.ea");
  expect(screen.getByRole("heading", { name: "Skyline R34" })).toBeTruthy();
  expect(total()).toBe("US$ 42,230");
});

test("a seção aberta que o outro carro não tem volta ao kit", () => {
  click("Escape", "tab");
  drive("Skyline R34");
  expect(screen.getByRole("tab", { selected: true }).textContent).toBe("Kit");
});

test("porta aberta no GT-R não passa para o Skyline, que não abre", () => {
  const touch = (node: string) => fireEvent.change(screen.getByLabelText("toque no carro"), { target: { value: node } });
  touch("door_l");
  expect(screen.getByTestId("cena").dataset.abertas).toBe("door_l");
  drive("Skyline R34");
  touch("door_r");
  expect(screen.getByTestId("cena").dataset.abertas).toBe("");
});

test("Esc e toque fora fecham a lista de carros", () => {
  const button = screen.getByRole("button", { name: "GT-R R35" });
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
  fireEvent.keyDown(button, { key: "Escape" });
  expect(button.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(button);
  fireEvent.pointerDown(document.body);
  expect(button.getAttribute("aria-expanded")).toBe("false");
});

test("falha num carro: tentar de novo limpa só ele, e trocar de carro sai da falha", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  state.fail = "r34";
  drive("Skyline R34");
  expect(screen.getByText("Não foi possível carregar o carro")).toBeTruthy();
  click("Tentar de novo");
  expect(state.reset).toEqual(["r34"]);
  drive("GT-R R35");
  expect(scene()).toBe("");
});

test("miniaturas vêm da pasta do carro", () => {
  drive("Skyline R34");
  expect([...document.querySelectorAll(".option img")].map((i) => i.getAttribute("src"))).toEqual(["/thumbs/r34/kit-stock.webp", "/thumbs/r34/kit-lb.webp"]);
});
