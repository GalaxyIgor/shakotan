// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { existsSync } from "node:fs";
import { vi } from "vitest";
import type { Build } from "../build/catalog";
import { encode } from "../build/link";

vi.mock("../car/Scene", () => ({
  default: ({ build, paused }: { build: Build; paused: boolean }) => (
    <div data-testid="cena" data-parada={paused}>
      {encode(build)}
    </div>
  ),
  resetModel: () => {},
}));

import App from "../App";
import { useChoosing } from "./choosing";

const openLink = (hash: string) =>
  act(() => {
    window.history.replaceState(null, "", hash || "/");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
const page = () => screen.queryByRole("region", { name: "Escolha o carro" });
const lane = (name: RegExp) => within(page()!).getByRole("button", { name });
const title = (name: string) => screen.getByRole("button", { name });
const scene = () => screen.queryByTestId("cena");

/** Como quem acabou de chegar, com ou sem link. */
const arrive = (hash = "") => {
  openLink(hash);
  act(() => useChoosing.setState({ open: !hash, entered: Boolean(hash) }));
  render(<App />);
};
const motion = (on: boolean) => vi.stubGlobal("matchMedia", () => ({ matches: !on, addEventListener() {}, removeEventListener() {} }));
// sem animação, a página troca de uma vez
beforeEach(() => void motion(false));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("sem link, abre na escolha com os três carros, sem carregar nenhum modelo", () => {
  arrive();
  expect(within(page()!).getAllByRole("button").map((b) => b.querySelector(".lane-name")!.textContent)).toEqual(["GT-R R35", "Skyline R34", "350Z Z33"]);
  expect(scene()).toBeNull();
  expect(document.title).toBe("Shakotan: escolha o carro");
  expect(within(page()!).queryByRole("button", { name: "Voltar" })).toBeNull();
  expect(page()!.querySelector("[aria-current]")).toBeNull();
});

test("cada carro tem a foto dele no projeto e o preço do kit mais barato", () => {
  arrive();
  for (const img of page()!.querySelectorAll("img")) expect(existsSync("public" + new URL(img.src).pathname), img.src).toBe(true);
  expect(lane(/GT-R/).textContent).toMatch(/Kit a partir de US\$ 13,780/);
  expect(lane(/350Z/).textContent).toMatch(/US\$ 5,860/);
});

test("créditos e aviso de não oficial também aqui", () => {
  arrive();
  expect(within(page()!).getByText(/não oficial/i)).toBeTruthy();
  expect(within(page()!).getByRole("link", { name: "CC BY 4.0" })).toBeTruthy();
});

test("escolher entra no carro; a primeira escolha não vira passo do desfazer", () => {
  arrive();
  fireEvent.click(lane(/Skyline/));
  expect(page()).toBeNull();
  expect(scene()!.textContent).toBe("1.r34");
  expect(window.location.hash).toBe("#1.r34");
  expect(document.title).toBe("Shakotan: Skyline R34");
  expect((screen.getByRole("button", { name: "Desfazer" }) as HTMLButtonElement).disabled).toBe(true);
});

test("escolher o GT-R também entra, mesmo sem mudar o endereço", () => {
  arrive();
  fireEvent.click(lane(/GT-R/));
  expect(page()).toBeNull();
  expect(scene()!.textContent).toBe("");
});

test("um link vai direto ao carro, e um link aberto durante a escolha também", () => {
  arrive("#1.fb");
  expect(page()).toBeNull();
  cleanup();
  arrive();
  openLink("#1.r34");
  expect(page()).toBeNull();
  expect(scene()!.textContent).toBe("1.r34");
});

test("o nome do carro traz a página de volta: carro atual marcado, montagem com valor e cena parada", () => {
  arrive("#1.fb");
  fireEvent.click(title("GT-R R35"));
  expect(lane(/GT-R/).getAttribute("aria-current")).toBe("true");
  expect(document.activeElement).toBe(lane(/GT-R/));
  expect(lane(/GT-R/).textContent).toMatch(/Sua montagem: US\$ 4,850/);
  expect(lane(/Skyline/).textContent).not.toMatch(/Sua montagem/);
  expect(scene()!.dataset.parada).toBe("true");
  expect(screen.getByRole("main", { hidden: true }).hasAttribute("inert")).toBe(true);
});

test("trocar e voltar guarda a montagem de cada carro", () => {
  arrive("#1.fb");
  fireEvent.click(title("GT-R R35"));
  fireEvent.click(lane(/350Z/));
  expect(scene()!.textContent).toBe("1.z33");
  fireEvent.click(title("350Z Z33"));
  expect(lane(/GT-R/).textContent).toMatch(/US\$ 4,850/);
  fireEvent.click(lane(/GT-R/));
  expect(scene()!.textContent).toBe("1.fb");
});

test.each([
  ["Voltar", () => fireEvent.click(within(page()!).getByRole("button", { name: "Voltar" }))],
  ["Esc", () => fireEvent.keyDown(window, { key: "Escape" })],
  ["o carro atual", () => fireEvent.click(lane(/GT-R/))],
])("%s retorna sem mudar nada, com o teclado no nome do carro", (_, leave) => {
  arrive("#1.fb");
  fireEvent.click(title("GT-R R35"));
  leave();
  expect(page()).toBeNull();
  expect(scene()!.textContent).toBe("1.fb");
  expect(scene()!.dataset.parada).toBe("false");
  expect(document.activeElement).toBe(title("GT-R R35"));
});

test("na chegada, Esc não fecha: ainda não há carro para mostrar", () => {
  arrive();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(page()).toBeTruthy();
});

test("com animação, a página sai deslizando sem atrapalhar o carro e só então é desmontada", () => {
  motion(true);
  arrive();
  fireEvent.click(lane(/Skyline/));
  const leaving = document.querySelector<HTMLElement>(".choose")!;
  expect(leaving.hasAttribute("inert")).toBe(true);
  expect(document.querySelector(".streaks")).toBeTruthy();
  expect(document.title).toBe("Shakotan: Skyline R34");
  expect(scene()!.dataset.parada).toBe("false");
  act(() => useChoosing.getState().gone()); // o jsdom não anima: no navegador, é o fim de page-out
  expect(document.querySelector(".choose, .streaks")).toBeNull();
});
