// @vitest-environment jsdom
import { PRESETS } from "./catalog";
import { useBuild } from "./store";

const s = () => useBuild.getState();
const openLink = (hash: string) => {
  window.history.replaceState(null, "", hash || "/");
  window.dispatchEvent(new HashChangeEvent("hashchange"));
};
beforeEach(() => openLink(""));

test("desfazer volta um passo por vez", () => {
  s().choose("bumper", "lb");
  s().choose("wing", "v1");
  s().choose("wing", "v2-cfrp");
  s().undo();
  expect(s().build).toEqual({ bumper: "lb", wing: "v1" });
  s().undo();
  s().undo();
  expect(s().build).toEqual({});
  s().undo();
  expect(s().build).toEqual({});
});

test("escolher a mesma opção não cria passo no desfazer", () => {
  s().choose("bumper", "lb");
  s().choose("bumper", "lb");
  s().choose("exhaust", null);
  expect(s().past).toHaveLength(1);
});

test("o atalho de kit mantém o resto da montagem e é um passo só", () => {
  s().choose("exhaust", "fi");
  s().install(PRESETS.kit1);
  expect(s().build).toEqual({ ...PRESETS.kit1, exhaust: "fi" });
  s().undo();
  expect(s().build).toEqual({ exhaust: "fi" });
});

test("o endereço acompanha a montagem, inclusive ao desfazer", () => {
  s().choose("bumper", "lb");
  expect(window.location.hash).toBe("#1.fb");
  s().choose("wing", "v1");
  expect(window.location.hash).toBe("#1.fb.w1");
  s().undo();
  expect(window.location.hash).toBe("#1.fb");
  s().undo();
  expect(window.location.hash).toBe("");
});

test("abrir outro link na mesma aba troca o carro e zera o desfazer", () => {
  s().choose("bumper", "lb");
  openLink("#1.w1.zz9");
  expect(s().build).toEqual({ wing: "v1" });
  expect(s().past).toEqual([]);
  expect(s().notice).toMatch(/zz9/);
});

test("arrastar um controle é um passo só, e o endereço muda ao soltar", () => {
  s().choose("suspension", "d2");
  for (const h of ["040040050050", "030030050050", "020020050050"]) s().tweak({ height: h }, true);
  expect(window.location.hash).toBe("#1.as");
  s().drop();
  expect(window.location.hash).toBe("#1.as.h020020050050");
  s().tweak({ height: "010010050050" }, true);
  s().undo();
  expect(s().build.height).toBe("020020050050");
  s().undo();
  expect(s().build).toEqual({ suspension: "d2" });
  expect(window.location.hash).toBe("#1.as");
});

test("abrir um link não reescreve o endereço", () => {
  openLink("#2.fb.novo");
  expect(window.location.hash).toBe("#2.fb.novo");
});

test("o aviso do link some na primeira escolha", () => {
  openLink("#2.fb");
  expect(s().notice).toMatch(/mais nova/);
  s().choose("wing", "v1");
  expect(s().notice).toBeNull();
});

test("link com texto enorme gera um aviso curto", () => {
  openLink(`#1.fb.${"x".repeat(5000)}`);
  expect(s().build).toEqual({ bumper: "lb" });
  expect(s().notice!.length).toBeLessThan(200);
});
