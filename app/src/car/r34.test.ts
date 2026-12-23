import { statSync } from "node:fs";
import { getBounds, type Node } from "@gltf-transform/core";
import { PerspectiveCamera, Vector3, type Object3D } from "three";
import type { Build } from "../build/catalog";
import { pair, setHeight, stanceOf } from "../build/tune";
import { R34 } from "../cars/r34";
import { applyPose } from "./apply";
import { openModel, photo, triangles, type Tri } from "./measure";
import { nodesIn, nodesOf, visibleNodes } from "./parts";
import { pose } from "./timeline";
import { FOV, viewFor } from "./views";

const FILE = "public/models/r34.glb";
const LIMIT = 8; // células de 6 mm, ou 3 cm²: ruído da medida
const STOCK: Build = { car: "r34" };
const KIT: Build = { ...STOCK, bumper: "lb", hood: "lb", fenders: "lb", tail: "lb", wing: "lb" };
let gltf: Map<string, Node>;
let nodes: Map<string, Object3D>;
type Skin = { side: Map<number, number>; top: Map<number, number>; low: Vector3[] };
const skins = new Map<string, Skin>();
const wheels = new Map<string, Tri[]>();

const box = (n: string) => getBounds(gltf.get(n)!);
const count = (n: string) => gltf.get(n)!.getMesh()!.listPrimitives().reduce((sum, p) => sum + p.getIndices()!.getCount() / 3, 0);
const bodyOf = (b: Build) => visibleNodes(b).filter((n) => !n.startsWith("wheel_"));

beforeAll(async () => {
  ({ gltf, nodes } = await openModel(FILE, nodesIn(R34)));
  for (const w of ["wheel_fl", "wheel_rl", "wheel_lb_fl", "wheel_lb_rl"]) wheels.set(w, triangles(gltf, w));
}, 30_000);

/** Lataria em volta das rodas e pontos mais baixos, medidos uma vez por mistura de peças. */
function skinOf(b: Build): Skin {
  const body = bodyOf(b);
  const known = skins.get(body.join());
  if (known) return known;
  const near = (t: Tri) => t.some((p) => p.x > 0.4 && Math.abs(Math.abs(p.z) - R34.size.axle) < 0.55);
  const skin = body.filter((n) => !/glass|lights|wing|exhaust|trunk|diffuser/.test(n)).flatMap((n) => triangles(gltf, n, ["paint"])).filter(near);
  const made = { side: photo(skin, "x", "y", "z"), top: photo(skin, "y", "x", "z"), low: body.flatMap((n) => triangles(gltf, n).flat()).filter((p) => p.y < 0.16) };
  skins.set(body.join(), made);
  return made;
}

function place(b: Build) {
  applyPose(nodes, pose(b, b, 0), undefined, stanceOf(b), R34.size);
  for (const o of nodes.values()) o.updateMatrix();
}
function pierced(b: Build, axle: "f" | "r"): number {
  place(b);
  const name = `wheel_${b.wheels ? "lb_" : ""}${axle}l`;
  const at = nodes.get("body")!.matrix.clone().invert().multiply(nodes.get(name)!.matrix);
  const { side, top } = skinOf(b);
  let n = 0;
  for (const [key, x] of photo(wheels.get(name)!, "x", "y", "z", at)) {
    const skin = side.get(key);
    if (skin !== undefined && skin > 0.8 && x > skin + 0.001 && x - skin < 0.07) n++;
  }
  for (const [key, y] of photo(wheels.get(name)!, "y", "x", "z", at)) {
    const skin = top.get(key);
    if (skin !== undefined && skin > 0.55 && y > skin + 0.001) n++;
  }
  return n;
}
/** Folga entre o chão e o ponto mais baixo da carroceria. */
function clearance(b: Build): number {
  place(b);
  const { matrix } = nodes.get("body")!;
  const p = new Vector3();
  return skinOf(b).low.reduce((min, v) => Math.min(min, p.copy(v).applyMatrix4(matrix).y), Infinity);
}

test("tem todas as peças", () => {
  expect([...gltf.keys()]).toEqual(expect.arrayContaining(nodesIn(R34)));
});
test("escala real: entre-eixos, comprimento, rodas no chão e lado certo", () => {
  const at = (n: string) => gltf.get(n)!.getTranslation();
  expect(at("wheel_fl")[2] - at("wheel_rl")[2]).toBeCloseTo(2.665, 2);
  expect(at("wheel_fl")[2]).toBeCloseTo(R34.size.axle, 3);
  expect(at("wheel_fl")[1]).toBeCloseTo(R34.size.radius, 3);
  expect(at("wheel_fl")[0]).toBeGreaterThan(0);
  expect(Math.abs(box("bumper_front_stock").max[2] - box("bumper_rear_stock").min[2] - 4.6)).toBeLessThan(0.05);
  for (const w of [...R34.nodes.wheels.stock, ...R34.nodes.wheels["se-f1m"]]) expect(Math.abs(box(w).min[1]), w).toBeLessThan(0.005);
});
test("dentro do orçamento: triângulos e arquivo", () => {
  for (const [kit, b] of [["sem", STOCK], ["com", KIT]] as const)
    for (const wheels of [undefined, "se-f1m"]) {
      const sum = visibleNodes({ ...b, wheels }).reduce((n, name) => n + count(name), 0);
      expect(sum, `kit ${kit}, rodas ${wheels}`).toBeLessThanOrEqual(200_000);
    }
  expect(statSync(FILE).size).toBeLessThanOrEqual(8_000_000);
});
test("o kit alarga o carro por igual e as rodas vão para fora", () => {
  const f = box("fenders_lb");
  expect(f.max[0]).toBeGreaterThan(box("fenders_stock").max[0] + 0.05);
  expect(Math.abs(f.max[0] + f.min[0])).toBeLessThan(0.02);
  for (const k of ["trackOffsetFront", "trackOffsetRear"]) expect(gltf.get("fenders_lb")!.getExtras()[k]).toBeGreaterThan(R34.size.inset);
});
test("rodas LB ficam dentro do para-lama de fábrica e rentes ao do kit", () => {
  const outer = (b: Build, w: string) => (place(b), nodes.get(w)!.position.x + box(w).max[0] - gltf.get(w)!.getTranslation()[0]);
  for (const [w, stock, wide] of [["wheel_lb_fl", 0.944, 0.994], ["wheel_lb_rl", 0.937, 1.032]] as const) {
    expect(outer({ ...STOCK, wheels: "se-f1m" }, w), w).toBeLessThan(stock);
    const x = outer({ ...KIT, wheels: "se-f1m" }, w);
    expect(x, w).toBeLessThan(wide);
    expect(x, w).toBeGreaterThan(wide - 0.06);
  }
});
test("cada câmera enquadra a peça que apresenta", () => {
  for (const { id, options } of R34.slots)
    for (const o of options)
      for (const aspect of [0.9, 1.3, 2.2]) {
        const v = viewFor(id, aspect, R34);
        const cam = new PerspectiveCamera(FOV, aspect, 0.1, 80);
        cam.position.set(...v.position);
        cam.lookAt(...v.target);
        cam.updateMatrixWorld();
        for (const n of nodesOf({ ...STOCK, [id]: o.id }, id)) {
          if (id === "wheels" && !n.endsWith("fl")) continue;
          const b = box(n);
          const c = new Vector3(...b.min).add(new Vector3(...b.max)).divideScalar(2).project(cam);
          expect(Math.max(Math.abs(c.x), Math.abs(c.y)), `${id}/${n} em ${aspect}`).toBeLessThan(0.85);
        }
      }
});

const CARS: [string, Build][] = [["de fábrica", STOCK], ["rodas LB", { ...STOCK, wheels: "se-f1m" }], ["kit", KIT], ["kit e rodas", { ...KIT, wheels: "se-f1m" }]];
/** Toda mistura das peças que ficam perto das rodas, fora o kit inteiro e o carro de fábrica, já em CARS. */
const MIXES: [string, Build][] = Array.from({ length: 6 }, (_, i) => (["bumper", "fenders", "tail"] as const).filter((_, bit) => (i + 1) & (1 << bit))).flatMap((slots) =>
  [undefined, "se-f1m"].map((wheels) => [`${slots.join(" + ")}, rodas ${wheels ?? "de fábrica"}`, { ...STOCK, ...Object.fromEntries(slots.map((s) => [s, "lb"])), wheels }] as [string, Build]),
);

test("a medida enxerga um pneu atravessado", () => {
  const b: Build = { ...STOCK, wheels: "se-f1m" };
  applyPose(nodes, pose(b, b, 0), undefined, { drop: [90, 90, 90, 90], camber: [0, 0], offset: [40, 40] }, R34.size);
  for (const o of nodes.values()) o.updateMatrix();
  const at = nodes.get("body")!.matrix.clone().invert().multiply(nodes.get("wheel_lb_rl")!.matrix);
  const seen = photo(wheels.get("wheel_lb_rl")!, "x", "y", "z", at);
  expect([...seen].filter(([k, x]) => x > (skinOf(STOCK).side.get(k) ?? 9) + 0.001).length).toBeGreaterThan(200);
});
test.each([...CARS, ...MIXES])("arriado, %s: o pneu não fura a lataria e nada encosta no chão", (_, car) => {
  for (const camber of [0, 3, 8])
    for (const offset of [-20, 5, 20]) {
      let b: Build = { ...car, suspension: "d2", air: "1" };
      for (const axle of [0, 1]) b = { ...b, ...pair(b, "camber", axle, camber) }, (b = { ...b, ...pair(b, "offset", axle, offset) });
      for (const axle of ["f", "r"] as const) expect(pierced(b, axle), `${axle}, ${camber}°, ${offset} mm`).toBeLessThan(LIMIT);
      expect(clearance(b), `chão, ${camber}°, ${offset} mm`).toBeGreaterThan(0.002);
    }
}, 60_000);
test.each([...CARS, ...MIXES])("inclinado, %s: frente, traseira ou um lado no chão", (_, car) => {
  for (const down of [[0, 1], [2, 3], [0, 2], [1, 3], [0], [3]]) {
    let b: Build = { ...car, suspension: "d2" };
    b = { ...b, ...setHeight(b, [0, 1, 2, 3], 0) };
    b = { ...b, ...setHeight(b, down, 100) };
    for (const axle of ["f", "r"] as const) expect(pierced(b, axle), `${axle}, rodas ${down}`).toBeLessThan(LIMIT);
    expect(clearance(b), `chão, rodas ${down}`).toBeGreaterThan(0.002);
  }
}, 60_000);
