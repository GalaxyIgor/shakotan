import { PRESETS, SLOTS } from "../build/catalog";
import { ALL_NODES, assertNodes, visibleNodes } from "./parts";

test("fábrica não mostra peça LB", () => {
  const v = visibleNodes({});
  expect(v.filter((n) => /_lb|wing_v/.test(n))).toEqual([]);
  expect(v).toEqual(expect.arrayContaining(["body", "bumper_front_stock", "arches_stock", "wing_stock", "headlights_stock", "taillights_stock", "exhaust_stock", "wheel_fl"]));
});

test("kit troca as peças, não soma", () => {
  const v = visibleNodes(PRESETS.kit1);
  expect(v).toEqual(expect.arrayContaining(["fenders_lb", "bumper_front_lb", "diffuser_lb", "wing_v1"]));
  for (const gone of ["arches_stock", "bumper_front_stock", "wing_stock"]) expect(v).not.toContain(gone);
});

test("toda opção do catálogo muda o carro, menos a suspensão, que muda a altura", () => {
  for (const slot of SLOTS)
    for (const o of slot.options) {
      const v = visibleNodes({ [slot.id]: o.id });
      if (slot.id === "suspension") expect(v).toEqual(visibleNodes({}));
      else expect(v, `${slot.id}/${o.id}`).not.toEqual(visibleNodes({}));
      expect(v.every((n) => ALL_NODES.includes(n))).toBe(true);
    }
});

test("um jogo de rodas por vez", () => {
  expect(visibleNodes({ wheels: "se-f1m" }).filter((n) => n.startsWith("wheel_"))).toEqual(["wheel_lb_fl", "wheel_lb_fr", "wheel_lb_rl", "wheel_lb_rr"]);
});

test("erro diz qual peça falta", () => {
  expect(() => assertNodes(["body"])).toThrow(/fenders_lb/);
});
