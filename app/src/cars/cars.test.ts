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
const KIT34: Build = { ...R34, bumper: "lb", hood: "lb", fenders: "lb", tail: "lb", wing: "lb" };
const FULL: Build = { ...KIT34, wheels: "se-f1m", suspension: "d2" };
/** Todas as misturas das peças de um kit, da original à completa. */
const mixes = (base: Build, kit: Build): Build[] => {
  const slots = Object.entries(kit).filter(([k]) => k !== "car");
  return Array.from({ length: 2 ** slots.length }, (_, i) => ({ ...base, ...Object.fromEntries(slots.filter((_, bit) => i & (1 << bit))) }));
};

test("nenhum código se repete entre carros, peças e ajustes", () => {
  const codes = CARS.flatMap((c) => [...(c.code ? [c.code] : []), ...c.slots.flatMap((s) => s.options.map((o) => o.code)), ...c.kits.flatMap((k) => k.code ?? [])]);
  expect(new Set(codes).size).toBe(codes.length);
  for (const code of codes) expect(readTune(code), code).toBeUndefined();
});
test("só o GT-R fica sem código de carro", () => {
  expect(CARS.filter((c) => !c.code).map((c) => c.id)).toEqual(["gtr"]);
});

describe("Skyline R34", () => {
  test("preços do site: as peças somam o kit; rodas e suspensão à parte", () => {
    expect(total(KIT34)).toBe(26730);
    expect(summary(FULL).slice(-2).map((l) => l.price)).toEqual([10700, 4800]);
    expect(total(FULL)).toBe(42230);
    expect(summary(FULL).some((l) => l.estimated)).toBe(false);
    expect(total(R34)).toBe(0);
  });
  test("peça avulsa tem preço estimado, e a ficha diz de onde veio", () => {
    for (const b of mixes(R34, KIT34).slice(1, -1)) expect(summary(b).every((l) => l.estimated && /só vende o kit inteiro/.test(l.why!))).toBe(true);
  });
  test("não aceita peça do GT-R", () => {
    expect(() => choose(R34, "wing", "v1")).toThrow();
    expect(kitComplete(FULL)).toBe(true);
    expect(kitComplete({ ...FULL, hood: undefined })).toBe(false);
  });
  test("formato publicado do link", () => {
    expect(encode(R34)).toBe("1.r34");
    expect(encode(FULL)).toBe("1.r34.eb.eh.ef.er.eg.ew.ea");
  });
  test("link antigo, com um código para o kit inteiro, abre a mesma montagem", () => {
    expect(decode("#1.r34.ek.ew.ea.p1746b4.ar1")).toEqual({ build: { ...FULL, paint: "1746b4", air: "1" }, dropped: [], newer: false });
  });
  test("ida e volta em todas as combinações, com ajustes", () => {
    for (const mix of mixes(R34, KIT34))
      for (const wheels of [undefined, "se-f1m"])
        for (const suspension of [undefined, "d2"]) {
          const b = tidy({ ...mix, wheels, suspension, paint: "c4101c", decals: "14", plate: "r34", height: "040040030030", camber: "3020", offset: "1030" });
          const back = decode(encode(b));
          expect(back.build).toEqual(b);
          expect(sameBuild(back.build, b)).toBe(true);
          expect(back.dropped).toEqual([]);
        }
  });
  test("peça de um carro no link do outro fica de fora e é avisada", () => {
    expect(decode("1.r34.w1.ek")).toEqual({ build: KIT34, dropped: ["w1"], newer: false });
    expect(decode("1.fb.ek")).toMatchObject({ build: { bumper: "lb" }, dropped: ["ek"] });
    expect(decode("1.fb.ek").build.car).toBeUndefined();
  });
  test("a mesma montagem em outro carro é outra montagem", () => {
    expect(sameBuild({}, R34)).toBe(false);
  });
  test("o kit troca todas as peças de uma vez e soma os relevos do capô", () => {
    const [stock, kit] = [visibleNodes(R34), visibleNodes(KIT34)];
    expect(stock.filter((n) => n.includes("_lb"))).toEqual([]);
    expect(kit.filter((n) => n.endsWith("_stock"))).toEqual(["headlights_stock", "taillights_stock"]);
    expect(kit).toEqual(expect.arrayContaining(["hood", "hood_lb", "diffuser_lb"]));
  });
  test("cada peça troca sozinha, com o escape junto da traseira", () => {
    for (const [slot, nodes] of [["bumper", ["bumper_front_lb"]], ["hood", ["hood_lb"]], ["fenders", ["fenders_lb"]], ["tail", ["bumper_rear_lb", "diffuser_lb", "exhaust_lb"]], ["wing", ["wing_lb"]]] as const)
      expect(visibleNodes(choose(R34, slot, "lb")).filter((n) => n.endsWith("_lb")), slot).toEqual(nodes);
    expect(visibleNodes(choose(R34, "tail", "lb"))).not.toContain("exhaust_stock");
  });
  test("instalar o kit vai da frente para a traseira, cada peça pelo seu lado", () => {
    const steps = plan(R34, KIT34);
    expect(steps.map((s) => s.slot)).toEqual(["bumper", "hood", "fenders", "tail", "wing"]);
    expect(shotsFor(R34, KIT34).map((s) => s.id)).toEqual(["start", "rear34"]);
    const during = (slot: string) => pose(R34, KIT34, steps.find((s) => s.slot === slot)!.start + 0.3);
    expect(during("bumper").nodes.get("bumper_front_lb")!.offset[2]).toBeGreaterThan(0);
    expect(during("tail").nodes.get("diffuser_lb")!.offset[2]).toBeLessThan(0);
    expect(during("wing").nodes.get("wing_lb")!.offset[1]).toBeGreaterThan(0);
    expect(during("fenders").wide).toBeGreaterThan(0);
    expect(during("fenders").wide).toBeLessThan(1);
    expect(pose(R34, KIT34, 9).wide).toBe(1);
  });
  test("trocar de carro mostra o carro inteiro", () => {
    expect(shotsFor(PRESETS.kit1, FULL)).toEqual([{ id: "start", at: 0 }]);
  });
  test("nada abre; luzes e peças respondem ao toque", () => {
    const car = carOf(R34);
    for (const n of ["door_l", "door_r", "hood", "trunk", "glass_l", "body"]) expect(pickAction(n, car), n).toBeNull();
    expect(pickAction("headlights_stock", car)).toEqual({ lights: "headlights" });
    expect(pickAction("taillights_stock", car)).toEqual({ lights: "taillights" });
    expect(pickAction("wing_lb", car)).toEqual({ section: "wing" });
    expect(pickAction("diffuser_lb", car)).toEqual({ section: "tail" });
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

  test("sem os para-lamas largos, a cambagem para antes de o pneu encostar, mesmo vinda de um link", () => {
    const b = { ...R34, camber: "8080", offset: "0000" };
    expect(maxCamber(b)).toBe(6);
    expect(stanceOf(b).camber).toEqual([6, 6]);
    expect(stanceOf({ ...b, bumper: "lb", tail: "lb" }).camber).toEqual([6, 6]);
    expect(stanceOf({ ...b, fenders: "lb" }).camber).toEqual([8, 8]);
  });
  test("para-lama largo ao lado de para-choque de fábrica desce menos: a beirada está no caminho do pneu", () => {
    const wide: Build = { ...R34, fenders: "lb", suspension: "d2", air: "1" };
    expect(stanceOf(wide).drop[0]).toBeLessThan(stanceOf({ ...wide, bumper: "lb" }).drop[0]);
  });
  test("nenhum ajuste pede altura negativa", () => {
    for (const mix of mixes(R34, KIT34))
      for (let camber = 0; camber <= 8; camber += 0.5)
        for (let offset = -20; offset <= 20; offset += 5) {
          let b: Build = { ...mix, suspension: "d2", air: "1" };
          for (const axle of [0, 1]) b = { ...b, ...pair(b, "camber", axle, camber) }, (b = { ...b, ...pair(b, "offset", axle, offset) });
          for (const mm of stanceOf(b).drop) expect(mm, `${encode(mix)} ${camber} ${offset}`).toBeGreaterThanOrEqual(0);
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
  const KIT: Build = { ...Z33, bumper: "lb", hood: "lb", fenders: "lb", tail: "lb", wing: "lb" };
  const FULL: Build = { ...KIT, splitter: "lb", sides: "lb", wheels: "se-6r", suspension: "d2" };
  test("preços do site: as peças somam o kit; os difusores são à parte", () => {
    expect(total(KIT)).toBe(5860);
    expect(total({ ...KIT, fenders: undefined })).toBe(740 + 1080 + 740 + 540);
    expect(total({ ...KIT, splitter: "lb", sides: "lb" })).toBe(5860 + 605 + 702);
    expect(total(FULL)).toBe(5860 + 605 + 702 + 11600 + 4800);
  });
  test("fora do kit, só os para-lamas têm preço estimado", () => {
    expect(summary({ ...FULL, hood: undefined, suspension: undefined }).filter((l) => l.estimated).map((l) => l.slot)).toEqual(["fenders"]);
  });
  test("só a suspensão é estimada, e a ficha diz de onde veio o valor", () => {
    expect(summary(FULL).filter((l) => l.estimated).map((l) => l.slot)).toEqual(["suspension"]);
    expect(summary(FULL).at(-1)!.why).toMatch(/não lista suspensão.*Skyline/);
    expect(summary({ fenders: "lb" })[0].why).toMatch(/no kit/);
  });
  test("formato publicado do link", () => {
    expect(encode(Z33)).toBe("1.z33");
    expect(encode(FULL)).toBe("1.z33.zb.zf.zh.zl.zs.zr.zg.zw.za");
  });
  test("links antigos dos dois kits abrem a mesma montagem", () => {
    expect(decode("1.z33.zk")).toEqual({ build: KIT, dropped: [], newer: false });
    expect(decode("1.z33.zd.zw.za")).toEqual({ build: FULL, dropped: [], newer: false });
  });
  test("ida e volta em todas as combinações, com ajustes", () => {
    for (const mix of mixes(Z33, { ...KIT, splitter: "lb", sides: "lb" }))
      for (const wheels of [undefined, "se-6r"])
        for (const suspension of [undefined, "d2"]) {
          const b = tidy({ ...mix, wheels, suspension, paint: "c4101c", decals: "14", plate: "z33", height: "040040030030", camber: "3020", offset: "1030" });
          expect(decode(encode(b))).toEqual({ build: b, dropped: [], newer: false });
        }
  });
  test("peça de outro carro fica de fora e é avisada", () => {
    expect(decode("1.z33.ek.zk")).toEqual({ build: KIT, dropped: ["ek"], newer: false });
    expect(decode("1.r34.zk")).toMatchObject({ build: { car: "r34" }, dropped: ["zk"] });
  });
  test("o kit troca o capô e as duas pontas; os difusores são à parte", () => {
    const [stock, kit, full] = [Z33, KIT, FULL].map(visibleNodes);
    expect(stock.filter((n) => n.includes("_lb"))).toEqual([]);
    for (const n of ["hood", "bumper_front_stock", "bumper_rear_stock", "arches_stock"]) expect(kit, n).not.toContain(n);
    expect(kit).toEqual(expect.arrayContaining(["hood_lb", "bumper_front_lb", "bumper_rear_lb", "fenders_lb", "wing_lb"]));
    expect(kit.filter((n) => n.includes("diffuser"))).toEqual([]);
    expect(full.filter((n) => n.includes("diffuser"))).toEqual(["front_diffuser_lb", "side_diffuser_lb"]);
  });
  test("o alargador da frente acompanha o para-choque, de fábrica ou do kit", () => {
    const seen = (b: Build) => visibleNodes({ ...Z33, ...b }).filter((n) => /^flares|edge/.test(n));
    expect(seen({})).toEqual(["bumper_edge_stock"]);
    expect(seen({ bumper: "lb" })).toEqual([]);
    expect(seen({ fenders: "lb" })).toEqual(["flares_front_fit"]);
    expect(seen({ bumper: "lb", fenders: "lb" })).toEqual(["flares_front_lb"]);
  });
  test("ao montar, a lâmina da frente chega pela frente e nada cai de cima fora o capô e a asa", () => {
    const to = { ...KIT, splitter: "lb", sides: "lb" };
    const seen = Array.from({ length: 60 }, (_, i) => pose(Z33, to, i / 12).nodes);
    expect(Math.max(...seen.map((n) => n.get("front_diffuser_lb")?.offset[2] ?? 0))).toBeGreaterThan(0.1);
    const falling = new Set(seen.flatMap((n) => [...n].filter(([, p]) => p.offset[1] > 0.05).map(([name]) => name)));
    expect([...falling].filter((n) => n.endsWith("_lb")).sort()).toEqual(["hood_lb", "wing_lb"]);
  });
  test("portas e vidros abrem; o capô, sem motor, leva às opções dele", () => {
    const car = carOf(Z33);
    expect(pickAction("door_l", car)).toEqual({ open: "door_l" });
    expect(pickAction("glass_r", car)).toEqual({ open: "window_r" });
    expect(pickAction("hood", car)).toEqual({ section: "hood" });
    expect(pickAction("flares_front_fit", car)).toEqual({ section: "fenders" });
    expect(pickAction("body", car)).toBeNull();
  });
  test("nenhum ajuste pede altura negativa, e o kit chega perto dos 65 mm do desenho", () => {
    for (const mix of mixes(Z33, KIT))
      for (let camber = 0; camber <= 8; camber += 0.5)
        for (let offset = -20; offset <= 20; offset += 5) {
          let b: Build = { ...mix, suspension: "d2", air: "1" };
          for (const axle of [0, 1]) b = { ...b, ...pair(b, "camber", axle, camber) }, (b = { ...b, ...pair(b, "offset", axle, offset) });
          for (const mm of stanceOf(b).drop) expect(mm, `${encode(mix)} ${camber} ${offset}`).toBeGreaterThanOrEqual(0);
        }
    // atrás param 4 mm antes: com a frente alta, a carroceria inclinada encostaria no pneu
    expect([0, 1].map((axle) => maxDrop(FULL, axle))).toEqual([67, 61]);
  });
});
