import { Euler, Object3D } from "three";
import type { Build } from "../build/catalog";
import { stanceOf } from "../build/tune";
import { applyPose } from "./apply";
import { INSET } from "./stance";
import { ALL_NODES } from "./parts";
import { duration, plan, pose } from "./timeline";

const LB: Build = { bumper: "lb", fenders: "lb", suspension: "d2", wheels: "se-f1m" };

function car() {
  const nodes = new Map(ALL_NODES.map((n) => [n, Object.assign(new Object3D(), { name: n })]));
  for (const prefix of ["wheel_", "wheel_lb_"])
    for (const [w, x, z] of [["fl", 0.8, 1.39], ["fr", -0.8, 1.39], ["rl", 0.8, -1.39], ["rr", -0.8, -1.39]] as const) nodes.get(prefix + w)!.position.set(x, 0.37, z);
  nodes.get("wheel_lb_fr")!.setRotationFromEuler(new Euler(0, Math.PI, 0));
  nodes.get("fenders_lb")!.userData = { trackOffsetFront: 0.1, trackOffsetRear: 0.2, rideDrop: 0.08 };
  return nodes;
}
const rest = (n: Map<string, Object3D>, b: Build) => applyPose(n, pose(b, b, 0), undefined, stanceOf(b));
const x = (n: Map<string, Object3D>, w: string) => n.get(w)!.position.x;

test("montagem LB: peças trocadas, rodas para fora, carroceria baixa e rodas no chão", () => {
  const n = car();
  rest(n, LB);
  expect(n.get("bumper_front_lb")!.visible).toBe(true);
  expect(n.get("bumper_front_stock")!.visible).toBe(false);
  expect(n.get("wheel_fl")!.visible).toBe(false);
  expect(x(n, "wheel_lb_fl")).toBeCloseTo(0.9 - INSET);
  expect(x(n, "wheel_lb_fr")).toBeCloseTo(-0.9 + INSET);
  expect(x(n, "wheel_lb_rl")).toBeCloseTo(1.0 - INSET);
  expect(n.get("body")!.position.y).toBeCloseTo(-0.05);
  expect(n.get("wheel_lb_fl")!.position.y).toBeCloseTo(0.37);
});

test("para-lamas alargam sem baixar; suspensão baixa sem alargar", () => {
  const n = car();
  rest(n, { fenders: "lb" });
  expect(n.get("body")!.position.y).toBeCloseTo(0);
  expect(x(n, "wheel_fl")).toBeCloseTo(0.9 - INSET);
  rest(n, { suspension: "d2", fenders: "lb" });
  expect(n.get("body")!.position.y).toBeCloseTo(-0.05);
  rest(n, { suspension: "d2" });
  expect(x(n, "wheel_fl")).toBeCloseTo(0.8);
});

test("instalar quadro a quadro e desfazer devolve o carro de fábrica, sem acúmulo", () => {
  const n = car();
  rest(n, {});
  for (const [a, b] of [[{}, LB], [LB, {}], [{}, LB], [LB, {}]] as [Build, Build][]) for (let t = 0; t < duration(plan(a, b)) + 0.05; t += 0.05) applyPose(n, pose(a, b, t));
  rest(n, {});
  expect(n.get("arches_stock")!.visible).toBe(true);
  expect(n.get("arches_stock")!.scale.x).toBe(1);
  expect(n.get("fenders_lb")!.visible).toBe(false);
  expect(x(n, "wheel_fl")).toBeCloseTo(0.8);
});

test("rodas do lado direito continuam viradas para fora depois de girar", () => {
  const n = car();
  applyPose(n, pose({}, { wheels: "se-f1m" }, 0.4));
  rest(n, { wheels: "se-f1m" });
  expect(Math.abs(n.get("wheel_lb_fr")!.quaternion.y)).toBeCloseTo(1);
});
