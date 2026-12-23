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
import { useChoosing } from "./choosing";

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
  fireEvent.click(within(screen.getByRole("group", { name: "Carros" })).getByRole("button", { name: new RegExp(name) }));
};

beforeEach(() => {
  Object.assign(state, { fail: "", reset: [] });
  openLink("");
  useChoosing.setState({ open: false, entered: true });
  // sem animação, a página de escolha sai de uma vez
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  render(<App />);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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
  click(/Super Silhouette/);
  click("Rodas", "tab");
  click(/SE-F1M/, "radio");
  click("Stance", "tab");
  click("Arriar");
  expect(total()).toBe("US$ 42,230");
  expect(scene()).toBe("1.r34.eb.eh.ef.er.eg.ew.ea.ar1");
  click(/^Lista/);
  const list = within(screen.getByRole("dialog"));
  expect(list.getByText("Skyline R34")).toBeTruthy();
  expect(list.getByText(/BNR34/)).toBeTruthy();
  expect(list.getByRole("link", { name: "página oficial" }).getAttribute("href")).toMatch(/lb-er34/);
});

test("cada carro guarda a própria montagem, e desfazer volta ao anterior", () => {
  openLink("#1.fb.w1");
  drive("Skyline R34");
  click(/Super Silhouette/);
  drive("GT-R R35");
  expect(scene()).toBe("1.fb.w1");
  drive("Skyline R34");
  expect(scene()).toBe("1.r34.eb.eh.ef.er.eg");
  click("Desfazer");
  expect(scene()).toBe("1.fb.w1");
});

test("peça por peça no Skyline: soma só a escolhida, avisa que é estimativa, e Original tira o kit todo", () => {
  drive("Skyline R34");
  click(/^Asa/);
  click(/Asa LB/, "radio");
  expect(scene()).toBe("1.r34.eg");
  expect(total()).toBe("US$ 2,230");
  expect(screen.getByText(/Preço estimado: a Liberty Walk só vende o kit inteiro/)).toBeTruthy();
  click(/^Kit completo/);
  click(/Super Silhouette/);
  expect(total()).toBe("US$ 26,730");
  click(/^Original sem peças/);
  expect(scene()).toBe("1.r34");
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
