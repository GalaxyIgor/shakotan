// @vitest-environment jsdom
import { choose, kitComplete, sameBuild, summary, total } from "../build/build";
import { PRESETS, type Build } from "../build/catalog";
import { decode, encode } from "../build/link";
import { factoryRim, maxCamber, maxDrop, pair, readTune, setHeight, stanceOf, tidy, tuneSummary } from "../build/tune";
import { pickAction } from "../car/openings";
import { visibleNodes } from "../car/parts";
import { plan, pose } from "../car/timeline";
import { shotsFor } from "../car/views";
import { tabsOf } from "../ui/Dock";
import { carOf, CARS, factory } from ".";

const R34: Build = { car: "r34" };
const FULL: Build = { ...R34, kit: "lb", wheels: "se-f1m", suspension: "d2" };

test("nenhum código se repete entre carros, peças e ajustes", () => {
  const codes = CARS.flatMap((c) => [...(c.code ? [c.code] : []), ...c.slots.flatMap((s) => s.options.map((o) => o.code))]);
  expect(new Set(codes).size).toBe(codes.length);
  for (const code of codes) expect(readTune(code), code).toBeUndefined();
});
test("só o GT-R fica sem código de carro", () => {
  expect(CARS.filter((c) => !c.code).map((c) => c.id)).toEqual(["gtr"]);
});

describe("Skyline R34", () => {
  test("preços do site: kit, rodas e suspensão", () => {
    expect(summary(FULL).map((l) => l.price)).toEqual([26730, 10700, 4800]);
    expect(total(FULL)).toBe(42230);
    expect(summary(FULL).some((l) => l.estimated)).toBe(false);
    expect(total(R34)).toBe(0);
  });
  test("não aceita peça do GT-R", () => {
    expect(() => choose(R34, "wing", "v1")).toThrow();
    expect(kitComplete(FULL)).toBe(false);
  });
  test("formato publicado do link", () => {
    expect(encode(R34)).toBe("1.r34");
    expect(encode(FULL)).toBe("1.r34.ek.ew.ea");
    expect(decode("#1.r34.ek.ew.ea.p1746b4.ar1")).toEqual({ build: { ...FULL, paint: "1746b4", air: "1" }, dropped: [], newer: false });
  });
  test("ida e volta em todas as combinações, com ajustes", () => {
    for (const kit of [undefined, "lb"])
      for (const wheels of [undefined, "se-f1m"])
        for (const suspension of [undefined, "d2"]) {
          const b = tidy({ ...R34, kit, wheels, suspension, paint: "c4101c", decals: "14", plate: "r34", height: "040040030030", camber: "3020", offset: "1030" });
          const back = decode(encode(b));
          expect(back.build).toEqual(b);
          expect(sameBuild(back.build, b)).toBe(true);
          expect(back.dropped).toEqual([]);
        }
  });
  test("peça de um carro no link do outro fica de fora e é avisada", () => {
    expect(decode("1.r34.w1.ek")).toMatchObject({ build: { car: "r34", kit: "lb" }, dropped: ["w1"] });
    expect(decode("1.fb.ek")).toMatchObject({ build: { bumper: "lb" }, dropped: ["ek"] });
    expect(decode("1.fb.ek").build.car).toBeUndefined();
  });
  test("a mesma montagem em outro carro é outra montagem", () => {
    expect(sameBuild({}, R34)).toBe(false);
  });
  test("o kit troca todas as peças de uma vez e soma os relevos do capô", () => {
    const [stock, kit] = [visibleNodes(R34), visibleNodes({ ...R34, kit: "lb" })];
    expect(stock.filter((n) => n.includes("_lb"))).toEqual([]);
    expect(kit.filter((n) => n.endsWith("_stock"))).toEqual(["headlights_stock", "taillights_stock"]);
    expect(kit).toEqual(expect.arrayContaining(["hood", "hood_lb", "diffuser_lb"]));
  });
  test("instalar o kit é um passo só, com a câmera no carro inteiro", () => {
    expect(plan(R34, { ...R34, kit: "lb" })).toHaveLength(1);
    expect(shotsFor(R34, { ...R34, kit: "lb" })).toEqual([{ id: "start", at: 0 }]);
    const mid = pose(R34, { ...R34, kit: "lb" }, 0.5);
    expect(mid.nodes.get("bumper_front_lb")!.offset[2]).toBeGreaterThan(0);
    expect(mid.nodes.get("diffuser_lb")!.offset[2]).toBeLessThan(0);
    expect(mid.nodes.get("wing_lb")!.offset[1]).toBeGreaterThan(0);
    expect(mid.wide).toBeGreaterThan(0);
    expect(mid.wide).toBeLessThan(1);
    expect(pose(R34, { ...R34, kit: "lb" }, 9).wide).toBe(1);
  });
  test("trocar de carro mostra o carro inteiro", () => {
    expect(shotsFor(PRESETS.kit1, FULL)).toEqual([{ id: "start", at: 0 }]);
  });
  test("nada abre; luzes e peças respondem ao toque", () => {
    const car = carOf(R34);
    for (const n of ["door_l", "door_r", "hood", "trunk", "glass_l", "body"]) expect(pickAction(n, car), n).toBeNull();
    expect(pickAction("headlights_stock", car)).toEqual({ lights: "headlights" });
    expect(pickAction("taillights_stock", car)).toEqual({ lights: "taillights" });
    expect(pickAction("wing_lb", car)).toEqual({ section: "kit" });
    expect(pickAction("wheel_lb_fl", car)).toEqual({ section: "wheels" });
  });
  test("abas só com o que o carro tem", () => {
    expect(tabsOf(carOf(R34)).map((t) => t.label)).toEqual(["Kit", "Rodas", "Stance", "Pintura"]);
    expect(tabsOf(carOf({})).map((t) => t.label)).toEqual(["Kit", "Rodas", "Stance", "Pintura", "Escape"]);
  });
  test("roda de fábrica prata, roda LB preta", () => {
    expect(factoryRim(R34)).toBe("c3c7cc");
    expect(factoryRim(FULL)).toBe(factoryRim({}));
  });
  test("adesivo com o número do carro", () => {
    expect(tuneSummary({ ...R34, decals: "1" })).toEqual([["Adesivos", "Número 34"]]);
    expect(tuneSummary({ decals: "1" })).toEqual([["Adesivos", "Número 35"]]);
  });
  test("a ficha avisa que o encaixe no BNR34 não foi confirmado", () => {
    expect(carOf(R34).note).toMatch(/Não foi confirmado.*BNR34/);
  });

  test("sem o kit, a cambagem para antes de o pneu encostar, mesmo vinda de um link", () => {
    const b = { ...R34, camber: "8080", offset: "0000" };
    expect(maxCamber(b)).toBe(6);
    expect(stanceOf(b).camber).toEqual([6, 6]);
    expect(stanceOf({ ...b, kit: "lb" }).camber).toEqual([8, 8]);
  });
  test("nenhum ajuste pede altura negativa", () => {
    for (const kit of [undefined, "lb"])
      for (let camber = 0; camber <= 8; camber += 0.5)
        for (let offset = -20; offset <= 20; offset += 5) {
          let b: Build = { ...R34, kit, suspension: "d2", air: "1" };
          for (const axle of [0, 1]) b = { ...b, ...pair(b, "camber", axle, camber) }, (b = { ...b, ...pair(b, "offset", axle, offset) });
          for (const mm of stanceOf(b).drop) expect(mm, `${kit} ${camber} ${offset}`).toBeGreaterThanOrEqual(0);
        }
  });
  test("com a frente alta, a traseira para antes, porque o difusor chega ao chão", () => {
    const low = { ...FULL, ...setHeight(FULL, [0, 1, 2, 3], 80) };
    const nose = { ...low, ...setHeight(low, [0, 1], 0) };
    expect(maxDrop(nose, 1)).toBeLessThan(maxDrop(low, 1) - 15);
    expect(stanceOf(nose).drop[2]).toBe(maxDrop(nose, 1));
  });
  test("o carro de fábrica de cada um", () => {
    for (const c of CARS) expect(carOf(factory(c))).toBe(c);
  });
});

describe("350Z Z33", () => {
  const Z33: Build = { car: "z33" };
  const FULL: Build = { ...Z33, kit: "lb-d", wheels: "se-6r", suspension: "d2" };
  test("preços do site; os difusores são a diferença entre os dois kits", () => {
    expect(summary(FULL).map((l) => l.price)).toEqual([7167, 11600, 4800]);
    expect(total({ ...Z33, kit: "lb" })).toBe(5860);
    expect(total({ ...Z33, kit: "lb-d" }) - total({ ...Z33, kit: "lb" })).toBe(605 + 702);
  });
  test("só a suspensão é estimada, e a ficha diz de onde veio o valor", () => {
    expect(summary(FULL).filter((l) => l.estimated).map((l) => l.slot)).toEqual(["suspension"]);
    expect(summary(FULL)[2].why).toMatch(/não lista suspensão.*Skyline/);
    expect(summary({ fenders: "lb" })[0].why).toMatch(/no kit/);
  });
  test("formato publicado do link", () => {
    expect(encode(Z33)).toBe("1.z33");
    expect(encode({ ...Z33, kit: "lb" })).toBe("1.z33.zk");
    expect(encode(FULL)).toBe("1.z33.zd.zw.za");
  });
  test("ida e volta em todas as combinações, com ajustes", () => {
    for (const kit of [undefined, "lb", "lb-d"])
      for (const wheels of [undefined, "se-6r"])
        for (const suspension of [undefined, "d2"]) {
          const b = tidy({ ...Z33, kit, wheels, suspension, paint: "c4101c", decals: "14", plate: "z33", height: "040040030030", camber: "3020", offset: "1030" });
          expect(decode(encode(b))).toEqual({ build: b, dropped: [], newer: false });
        }
  });
  test("peça de outro carro fica de fora e é avisada", () => {
    expect(decode("1.z33.ek.zk")).toMatchObject({ build: { car: "z33", kit: "lb" }, dropped: ["ek"] });
    expect(decode("1.r34.zk")).toMatchObject({ build: { car: "r34" }, dropped: ["zk"] });
  });
  test("o kit troca o capô e as duas pontas; os difusores só vêm na segunda opção", () => {
    const [stock, kit, full] = [Z33, { ...Z33, kit: "lb" }, FULL].map(visibleNodes);
    expect(stock.filter((n) => n.includes("_lb"))).toEqual([]);
    for (const n of ["hood", "bumper_front_stock", "bumper_rear_stock", "arches_stock"]) expect(kit, n).not.toContain(n);
    expect(kit).toEqual(expect.arrayContaining(["hood_lb", "bumper_front_lb", "bumper_rear_lb", "fenders_lb", "wing_lb"]));
    expect(kit.filter((n) => n.includes("diffuser"))).toEqual([]);
    expect(full.filter((n) => n.includes("diffuser"))).toEqual(["front_diffuser_lb", "side_diffuser_lb"]);
  });
  test("ao montar, a lâmina da frente chega pela frente e nada cai de cima fora o capô e a asa", () => {
    const mid = pose(Z33, { ...Z33, kit: "lb-d" }, 0.5).nodes;
    expect(mid.get("front_diffuser_lb")!.offset[2]).toBeGreaterThan(0);
    expect([...mid].filter(([, p]) => p.offset[1] > 0.05).map(([n]) => n).sort()).toEqual(["hood_lb", "wing_lb"]);
  });
  test("portas e vidros abrem; o capô, sem motor, leva ao kit", () => {
    const car = carOf(Z33);
    expect(pickAction("door_l", car)).toEqual({ open: "door_l" });
    expect(pickAction("glass_r", car)).toEqual({ open: "window_r" });
    expect(pickAction("hood", car)).toEqual({ section: "kit" });
    expect(pickAction("body", car)).toBeNull();
  });
  test("nenhum ajuste pede altura negativa, e o kit chega perto dos 65 mm do desenho", () => {
    for (const kit of [undefined, "lb"])
      for (let camber = 0; camber <= 8; camber += 0.5)
        for (let offset = -20; offset <= 20; offset += 5) {
          let b: Build = { ...Z33, kit, suspension: "d2", air: "1" };
          for (const axle of [0, 1]) b = { ...b, ...pair(b, "camber", axle, camber) }, (b = { ...b, ...pair(b, "offset", axle, offset) });
          for (const mm of stanceOf(b).drop) expect(mm, `${kit} ${camber} ${offset}`).toBeGreaterThanOrEqual(0);
        }
    // atrás param 4 mm antes: com a frente alta, a carroceria inclinada encostaria no pneu
    expect([0, 1].map((axle) => maxDrop(FULL, axle))).toEqual([67, 61]);
  });
});
