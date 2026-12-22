// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { total } from "../build/build";
import { useBuild } from "../build/store";
import { Dock, type Section } from "./Dock";

const s = () => useBuild.getState();
const show = (section: Section, preview = vi.fn()) => (render(<Dock section={section} open={() => {}} preview={preview} />), preview);
beforeEach(() => (s().drop(), useBuild.setState({ build: {}, past: [] })));
afterEach(cleanup);

test("cor: prévia com o mouse, escolha com um toque, sem custo; branco volta ao de fábrica", () => {
  const preview = show("color");
  fireEvent.pointerEnter(screen.getByRole("radio", { name: "Vermelho" }).closest("label")!, { pointerType: "mouse" });
  expect(preview).toHaveBeenLastCalledWith({ paint: "c4101c" });
  fireEvent.click(screen.getByRole("radio", { name: "Vermelho" }));
  expect(s().build).toEqual({ paint: "c4101c" });
  expect(total(s().build)).toBe(0);
  fireEvent.click(screen.getByRole("radio", { name: "Branco" }));
  expect(s().build).toEqual({});
});
test("cor livre: abre na página, e arrastar é um passo só do desfazer", () => {
  show("rim");
  fireEvent.click(screen.getByRole("button", { name: "Outra cor" }));
  const tone = screen.getByRole("slider", { name: "Tom" });
  for (const value of [30, 120, 240]) fireEvent.change(tone, { target: { value } });
  fireEvent.pointerUp(tone);
  // a roda de fábrica é quase preta: mexer no tom já dá uma cor viva
  expect(s().build).toEqual({ rim: "2121d9" });
  expect(s().past).toHaveLength(1);
});
test("cor livre: setas no campo, código digitado e volta às cores prontas", () => {
  show("color");
  fireEvent.click(screen.getByRole("button", { name: "Outra cor" }));
  const code = screen.getByRole("textbox", { name: "Código da cor" }) as HTMLInputElement;
  fireEvent.change(code, { target: { value: "#1746B" } });
  expect(s().build).toEqual({});
  expect(code.getAttribute("aria-invalid")).toBe("true");
  fireEvent.change(code, { target: { value: "#00FF00" } });
  fireEvent.blur(code);
  expect(s().build).toEqual({ paint: "00ff00" });
  const field = screen.getByRole("slider", { name: "Saturação e brilho" });
  for (let i = 0; i < 10; i++) fireEvent.keyDown(field, { key: "ArrowDown", shiftKey: true });
  fireEvent.keyUp(field, { key: "ArrowDown" });
  expect(s().build).toEqual({ paint: "000000" });
  // do preto de volta: o verde não se perde
  fireEvent.keyDown(field, { key: "ArrowUp", shiftKey: true });
  expect(s().build.paint).toBe("001a00");
  fireEvent.click(screen.getByRole("button", { name: "Cores prontas" }));
  expect(screen.getByRole("radio", { name: "Vermelho" })).toBeTruthy();
});
test("adesivos se somam", () => {
  show("decals");
  fireEvent.click(screen.getByRole("checkbox", { name: /Cortes/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Número/ }));
  expect(s().build.decals).toBe("13");
});
test("placa: tira o que o link não aceita e corta em 7", () => {
  show("plate");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "lb-35 çgtr99" } });
  expect(s().build.plate).toBe("lb35gtr");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "" } });
  expect(s().build).toEqual({});
});
test("baixar o carro avisa o preço antes, instala a suspensão e desfazer tira", () => {
  show("height");
  expect(screen.getByText(/instala a suspensão a ar D2, US\$ 5,800/)).toBeTruthy();
  fireEvent.change(screen.getByRole("slider", { name: /Traseira/ }), { target: { value: "30" } });
  expect(total(s().build)).toBe(5_800);
  s().undo();
  expect(s().build).toEqual({});
});
test("arriar e encher o ar", () => {
  show("height");
  fireEvent.click(screen.getByRole("button", { name: "Arriar" }));
  expect(s().build).toEqual({ suspension: "d2", air: "1" });
  fireEvent.click(screen.getByRole("button", { name: "Encher o ar" }));
  expect(s().build).toEqual({ suspension: "d2" });
});
test("uma roda por vez, e juntar de novo iguala os lados", () => {
  useBuild.setState({ build: { suspension: "d2", fenders: "lb" } });
  show("height");
  fireEvent.click(screen.getByRole("checkbox", { name: "Uma roda por vez" }));
  fireEvent.change(screen.getByRole("slider", { name: /Frente direita/ }), { target: { value: "10" } });
  expect(s().build.height).toBe("050010050050");
  fireEvent.click(screen.getByRole("checkbox", { name: "Uma roda por vez" }));
  expect(s().build.height).toBe("050050050050");
  expect(screen.getAllByRole("slider")).toHaveLength(2);
});
test("cambagem e roda para fora, por eixo", () => {
  show("camber");
  fireEvent.change(screen.getByRole("slider", { name: /Cambagem, traseira/ }), { target: { value: "4.5" } });
  fireEvent.change(screen.getByRole("slider", { name: /Para fora, frente/ }), { target: { value: "-5" } });
  expect(s().build).toEqual({ camber: "0045", offset: "1520" });
});
