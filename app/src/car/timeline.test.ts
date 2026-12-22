import type { Build } from "../build/catalog";
import { PRESETS } from "../build/catalog";
import { visibleNodes } from "./parts";
import { duration, Installer, plan, pose } from "./timeline";

const ALL: Build = { ...PRESETS.kit1, headlights: "alpharex", taillights: "alpharex", wheels: "se-f1m", suspension: "d2", exhaust: "fi" };
const atRest = (p: ReturnType<typeof pose>, build: Build) => {
  expect([...p.nodes.keys()].sort()).toEqual(visibleNodes(build).sort());
  for (const [name, n] of p.nodes) {
    expect(n.offset.map(Math.abs), name).toEqual([0, 0, 0]);
    expect(n.stretch).toBe(1);
    expect(n.spin).toBeCloseTo(0);
  }
  expect(p.wide).toBe(build.fenders ? 1 : 0);
  expect(p.carbon).toBe(build.wing === "v2-cfrp");
  expect(p.bob).toBe(0);
};

test("uma peça encaixa em cerca de 0,6 s", () => {
  const s = plan({}, { wing: "v1" });
  expect(s).toHaveLength(1);
  expect(s[0].length).toBeCloseTo(0.6);
});

test("termina exatamente na montagem pedida, na ida e na volta", () => {
  for (const [a, b] of [[{}, ALL], [ALL, {}], [{ wing: "v1" }, { wing: "v2-frp" }], [{ wing: "v2-frp" }, { wing: "v2-cfrp" }]] as [Build, Build][]) atRest(pose(a, b, duration(plan(a, b))), b);
});

test("começa exatamente na montagem anterior", () => {
  atRest(pose({}, ALL, 0), {});
});

test("no meio do caminho a peça nova vem de fora do carro", () => {
  const p = pose({}, { wing: "v1" }, 0.35);
  const [, y] = p.nodes.get("wing_v1")!.offset;
  expect(y).toBeGreaterThan(0.05);
  expect(p.nodes.has("wing_stock")).toBe(false);
});

test("FRP para CFRP: a mesma asa sai branca e volta em carbono", () => {
  expect(pose({ wing: "v2-frp" }, { wing: "v2-cfrp" }, 0.05).carbon).toBe(false);
  expect(pose({ wing: "v2-frp" }, { wing: "v2-cfrp" }, 0.4).carbon).toBe(true);
});

test("kit completo entra em sequência: frente primeiro, traseira depois", () => {
  const s = plan({}, PRESETS.kit1);
  expect(s.map((x) => x.slot)).toEqual(["bumper", "fenders", "diffuser", "wing"]);
  for (let i = 1; i < s.length; i++) expect(s[i].start).toBeGreaterThan(s[i - 1].start);
  expect(duration(s)).toBeLessThan(4);
});

test("nada mudou, nada anima", () => {
  expect(plan(ALL, { ...ALL })).toEqual([]);
});

describe("instalador", () => {
  test("toque durante a animação pula para o fim da anterior", () => {
    const i = new Installer({});
    i.go({ bumper: "lb" });
    i.tick(0.1);
    i.go({ bumper: "lb", wing: "v1" });
    const p = i.tick(0.01);
    expect(p.nodes.get("bumper_front_lb")!.offset).toEqual([0, 0, 0]);
    expect(p.nodes.has("bumper_front_stock")).toBe(false);
  });
  test("vinte toques seguidos e desfazer terminam na última montagem", () => {
    const i = new Installer({});
    for (let n = 0; n < 20; n++) {
      i.go(n % 2 ? ALL : { wing: "v2-cfrp" });
      i.tick(0.03);
    }
    i.go({ wing: "v1" });
    for (let n = 0; n < 400; n++) i.tick(1 / 60);
    atRest(i.tick(0), { wing: "v1" });
    expect(i.busy).toBe(false);
  });
  test("corte seco: ver original e quem reduz animações", () => {
    const i = new Installer(ALL);
    i.go({}, true);
    atRest(i.tick(0), {});
    expect(i.busy).toBe(false);
  });
  test("aba escondida por um minuto não faz a animação saltar", () => {
    const i = new Installer({});
    i.go({ wing: "v1" });
    i.tick(60);
    expect(i.busy).toBe(true);
  });
});
