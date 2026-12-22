import type { Node } from "@gltf-transform/core";
import type { Object3D } from "three";
import type { Build } from "../build/catalog";
import { pair, setHeight, stanceOf } from "../build/tune";
import { applyPose } from "./apply";
import { openModel, photo, triangles, type Tri } from "./measure";
import { ALL_NODES } from "./parts";
import { pose } from "./timeline";

/** Critério da etapa: a roda não atravessa a lataria visível em nenhum limite.
    Fotografa carroceria e roda de lado e de cima, em células de 6 mm, e conta onde o pneu aparece por cima da chapa. */
const LIMIT = 8; // células, ou 3 cm²: ruído da medida
let gltf: Map<string, Node>;
let nodes: Map<string, Object3D>;
const skins: Record<string, { side: Map<number, number>; top: Map<number, number> }> = {};
const wheels = new Map<string, Tri[]>();

beforeAll(async () => {
  ({ gltf, nodes } = await openModel("public/models/gtr.glb", ALL_NODES));
  const near = (t: Tri) => t.some((p) => p.x > 0.4 && Math.abs(Math.abs(p.z) - 1.39) < 0.6);
  for (const [kind, arch, bumper] of [["stock", "arches_stock", "bumper_front_stock"], ["lb", "fenders_lb", "bumper_front_lb"]]) {
    const skin = [...triangles(gltf, arch, ["paint"]), ...triangles(gltf, "body", ["paint", "trim"]), ...triangles(gltf, bumper, ["paint", "trim"]), ...triangles(gltf, "hood"), ...triangles(gltf, "door_l", ["paint"])].filter(near);
    skins[kind] = { side: photo(skin, "x", "y", "z"), top: photo(skin, "y", "x", "z") };
  }
  for (const w of ["wheel_fl", "wheel_rl", "wheel_lb_fl", "wheel_lb_rl"]) wheels.set(w, triangles(gltf, w));
}, 30_000);

/** Células em que o pneu esquerdo do eixo fura a chapa. */
function pierced(build: Build, axle: "f" | "r"): number {
  applyPose(nodes, pose(build, build, 0), undefined, stanceOf(build));
  const name = `wheel_${build.wheels ? "lb_" : ""}${axle}l`;
  const [body, wheel] = [nodes.get("body")!, nodes.get(name)!];
  body.updateMatrix();
  wheel.updateMatrix();
  const place = body.matrix.clone().invert().multiply(wheel.matrix);
  const { side, top } = skins[build.fenders ? "lb" : "stock"];
  let n = 0;
  for (const [key, x] of photo(wheels.get(name)!, "x", "y", "z", place)) {
    const skin = side.get(key);
    if (skin !== undefined && skin > 0.8 && x > skin + 0.001 && x - skin < 0.07) n++;
  }
  for (const [key, y] of photo(wheels.get(name)!, "y", "x", "z", place)) {
    const skin = top.get(key);
    if (skin !== undefined && skin > 0.6 && y > skin + 0.001) n++;
  }
  return n;
}

const CARS: [string, Build][] = [["de fábrica", {}], ["rodas LB", { wheels: "se-f1m" }], ["para-lamas LB", { fenders: "lb" }], ["tudo LB", { fenders: "lb", wheels: "se-f1m" }]];

test("a medida enxerga um pneu atravessado", () => {
  const b: Build = { fenders: "lb", wheels: "se-f1m" };
  applyPose(nodes, pose(b, b, 0), undefined, { drop: [120, 120, 120, 120], camber: [0, 0], offset: [40, 40] });
  const place = nodes.get("body")!;
  place.updateMatrix();
  expect(place.position.y).toBeCloseTo(-0.12);
  const wheel = nodes.get("wheel_lb_rl")!;
  wheel.updateMatrix();
  const seen = photo(wheels.get("wheel_lb_rl")!, "x", "y", "z", place.matrix.clone().invert().multiply(wheel.matrix));
  expect([...seen].filter(([k, x]) => x > (skins.lb.side.get(k) ?? 9) + 0.001).length).toBeGreaterThan(200);
});

test.each(CARS)("arriado, %s: nenhuma cambagem ou offset faz o pneu furar a lataria", (_, car) => {
  for (const camber of [0, 3, 8])
    for (const offset of [-20, 5, 20]) {
      let b: Build = { ...car, suspension: "d2", air: "1" };
      for (const axle of [0, 1]) b = { ...b, ...pair(b, "camber", axle, camber) }, (b = { ...b, ...pair(b, "offset", axle, offset) });
      for (const axle of ["f", "r"] as const) expect(pierced(b, axle), `${axle}, ${camber}°, ${offset} mm`).toBeLessThan(LIMIT);
    }
}, 60_000);

test.each(CARS)("inclinado, %s: frente, traseira ou um lado no chão", (_, car) => {
  for (const down of [[0, 1], [2, 3], [0, 2], [1, 3], [0], [3]]) {
    let b: Build = { ...car, suspension: "d2" };
    b = { ...b, ...setHeight(b, [0, 1, 2, 3], 0) };
    b = { ...b, ...setHeight(b, down, 100) };
    for (const axle of ["f", "r"] as const) expect(pierced(b, axle), `${axle}, rodas ${down}`).toBeLessThan(LIMIT);
  }
}, 60_000);
