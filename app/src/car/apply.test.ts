import { Euler, Mesh, MeshStandardMaterial, Object3D, Quaternion, Vector3 } from "three";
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

/** Peça de dentro da roda, como o modelo carregado entrega: uma malha por material. */
const inWheel = (n: Map<string, Object3D>, wheel: string, material: string) => {
  const mesh = new Mesh(undefined, Object.assign(new MeshStandardMaterial(), { name: material }));
  n.get(wheel)!.add(mesh);
  return mesh;
};
const facing = (o: Object3D) => (o.updateWorldMatrix(true, false), o.getWorldQuaternion(new Quaternion()));
const roll = (n: Map<string, Object3D>, angle: number, shake = 0) => applyPose(n, pose(LB, LB, 0), undefined, stanceOf(LB), undefined, { roll: angle, shake });

test("rodando, as quatro rodas giram para a frente, dos dois lados do carro", () => {
  const n = car();
  const wheels = ["fl", "fr", "rl", "rr"].map((w) => n.get("wheel_lb_" + w)!);
  roll(n, 0);
  const before = wheels.map(facing);
  roll(n, 0.5);
  wheels.forEach((w, i) => {
    // o ponto de cima da roda vai para a frente do carro (+z)
    const top = new Vector3(0, 1, 0).applyQuaternion(facing(w).multiply(before[i].clone().invert()));
    expect(top.z).toBeCloseTo(Math.sin(0.5), 2);
  });
});

test("a pinça de freio não gira com a roda, nem na roda espelhada", () => {
  const n = car();
  const parts = ["wheel_lb_fl", "wheel_lb_fr"].flatMap((w) => [inWheel(n, w, "caliper"), inWheel(n, w, "trim")]);
  const tires = ["wheel_lb_fl", "wheel_lb_fr"].map((w) => inWheel(n, w, "rubber"));
  roll(n, 0);
  const still = parts.map(facing);
  const tire = tires.map(facing);
  roll(n, 2);
  parts.forEach((p, i) => expect(facing(p).angleTo(still[i])).toBeLessThan(1e-3));
  tires.forEach((t, i) => expect(facing(t).angleTo(tire[i])).toBeCloseTo(2));
});

test("o tremor sobe a carroceria, deixa as rodas no chão e some quando o carro para", () => {
  const n = car();
  roll(n, 0);
  const body = n.get("body")!.position.y;
  const wheel = n.get("wheel_lb_fl")!.position.y;
  roll(n, 0, 0.004);
  expect(n.get("body")!.position.y).toBeCloseTo(body + 0.004, 5);
  expect(n.get("wheel_lb_fl")!.position.y).toBeCloseTo(wheel, 5);
  roll(n, 0);
  expect(n.get("body")!.position.y).toBeCloseTo(body, 5);
});
