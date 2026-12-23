import { statSync } from "node:fs";
import { getBounds, type Node } from "@gltf-transform/core";
import { BufferAttribute, PerspectiveCamera, Vector3, type Object3D } from "three";
import type { Build } from "../build/catalog";
import { pair, setHeight, stanceOf } from "../build/tune";
import { Z33 } from "../cars/z33";
import { applyPose } from "./apply";
import { openModel, photo, triangles, type Tri } from "./measure";
import { leanAt, measurePane } from "./pane";
import { nodesIn, nodesOf, visibleNodes } from "./parts";
import { pose } from "./timeline";
import { FOV, viewFor } from "./views";

const FILE = "public/models/z33.glb";
const LIMIT = 8; // células de 6 mm, ou 3 cm²: ruído da medida
const STOCK: Build = { car: "z33" };
const KIT: Build = { ...STOCK, bumper: "lb", splitter: "lb", hood: "lb", fenders: "lb", sides: "lb", tail: "lb", wing: "lb" };
let gltf: Map<string, Node>;
let nodes: Map<string, Object3D>;
type Skin = { side: Map<number, number>; top: Map<number, number>; low: Vector3[] };
const skins = new Map<string, Skin>();
const wheels = new Map<string, Tri[]>();

const box = (n: string) => getBounds(gltf.get(n)!);
const count = (n: string) => gltf.get(n)!.getMesh()!.listPrimitives().reduce((sum, p) => sum + p.getIndices()!.getCount() / 3, 0);
const bodyOf = (b: Build) => visibleNodes(b).filter((n) => !n.startsWith("wheel_"));

beforeAll(async () => {
  ({ gltf, nodes } = await openModel(FILE, nodesIn(Z33)));
  for (const w of ["wheel_fl", "wheel_rl", "wheel_lb_fl", "wheel_lb_rl"]) wheels.set(w, triangles(gltf, w));
}, 30_000);

/** Lataria em volta das rodas e pontos mais baixos, medidos uma vez por mistura de peças. */
function skinOf(b: Build): Skin {
  const body = bodyOf(b);
  const known = skins.get(body.join());
  if (known) return known;
  const near = (t: Tri) => t.some((p) => p.x > 0.4 && Math.abs(Math.abs(p.z) - Z33.size.axle) < 0.55);
  const skin = body.filter((n) => !/glass|lights|wing|exhaust|diffuser/.test(n)).flatMap((n) => triangles(gltf, n, ["paint"])).filter(near);
  const made = { side: photo(skin, "x", "y", "z"), top: photo(skin, "y", "x", "z"), low: body.flatMap((n) => triangles(gltf, n).flat()).filter((p) => p.y < 0.16) };
  skins.set(body.join(), made);
  return made;
}

function place(b: Build) {
  applyPose(nodes, pose(b, b, 0), undefined, stanceOf(b), Z33.size);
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
  expect([...gltf.keys()]).toEqual(expect.arrayContaining(nodesIn(Z33)));
});
test("escala real: entre-eixos, comprimento, rodas no chão e lado certo", () => {
  const at = (n: string) => gltf.get(n)!.getTranslation();
  expect(at("wheel_fl")[2] - at("wheel_rl")[2]).toBeCloseTo(2.65, 2);
  expect(at("wheel_fl")[2]).toBeCloseTo(Z33.size.axle, 3);
  expect(at("wheel_fl")[1]).toBeCloseTo(Z33.size.radius, 3);
  expect(at("wheel_fl")[0]).toBeGreaterThan(0);
  expect(Math.abs(box("bumper_front_stock").max[2] - box("bumper_rear_stock").min[2] - 4.31)).toBeLessThan(0.05);
  for (const w of [...Z33.nodes.wheels.stock, ...Z33.nodes.wheels["se-6r"]]) expect(Math.abs(box(w).min[1]), w).toBeLessThan(0.005);
});
test("dentro do orçamento: triângulos e arquivo", () => {
  for (const [kit, b] of [["", STOCK], ["sem difusores", { ...KIT, splitter: undefined, sides: undefined }], ["com difusores", KIT]] as const)
    for (const wheels of [undefined, "se-6r"]) {
      const sum = visibleNodes({ ...b, wheels }).reduce((n, name) => n + count(name), 0);
      // fechado, com o Skyline; aberto, com o GT-R
      if (!(kit && !wheels)) expect(sum, `kit ${kit}, rodas ${wheels}`).toBeLessThanOrEqual(200_000);
      expect(sum + count("interior"), "com a porta aberta").toBeLessThanOrEqual(250_000);
    }
  expect(statSync(FILE).size).toBeLessThanOrEqual(8_000_000);
});
test("o kit alarga o carro por igual e as rodas vão para fora", () => {
  const f = box("fenders_lb");
  expect(f.max[0]).toBeGreaterThan(box("arches_stock").max[0] + 0.05);
  expect(Math.abs(f.max[0] + f.min[0])).toBeLessThan(0.02);
  for (const k of ["trackOffsetFront", "trackOffsetRear"]) expect(gltf.get("fenders_lb")!.getExtras()[k]).toBeGreaterThan(Z33.size.inset);
});
test("rodas LB ficam dentro do para-lama de fábrica e rentes ao do kit", () => {
  const outer = (b: Build, w: string) => (place(b), nodes.get(w)!.position.x + box(w).max[0] - gltf.get(w)!.getTranslation()[0]);
  for (const [w, stock, wide] of [["wheel_lb_fl", 0.918, 0.987], ["wheel_lb_rl", 0.93, 1.02]] as const) {
    expect(outer({ ...STOCK, wheels: "se-6r" }, w), w).toBeLessThan(stock);
    const x = outer({ ...KIT, wheels: "se-6r" }, w);
    expect(x, w).toBeLessThan(wide);
    expect(x, w).toBeGreaterThan(wide - 0.06);
  }
});
test("farol e lanterna acendem; a luz de ré e a roda têm material próprio", () => {
  const of = (n: string) => gltf.get(n)!.getMesh()!.listPrimitives().map((p) => p.getMaterial()!.getName());
  expect(of("headlights_stock")).toEqual(expect.arrayContaining(["reflector", "projector"]));
  expect(of("taillights_stock")).toEqual(expect.arrayContaining(["led_red", "RedLights"]));
  for (const n of ["bumper_rear_stock", "bumper_rear_lb"]) expect(of(n), n).not.toContain("reflector");
  expect(of("wheel_fl")).toContain("wheel");
  expect(of("wheel_lb_fl")).toContain("rim");
});
test("portas: dobradiça na própria peça; vidros medem o curso", () => {
  for (const [id, side] of [["door_l", 1], ["door_r", -1]] as const) {
    const { hinge, angle } = gltf.get(id)!.getExtras() as { hinge: number[]; angle: number };
    const b = box(id);
    for (const i of [0, 1, 2]) expect(hinge[i], id).toBeGreaterThan(b.min[i] - 0.01), expect(hinge[i], id).toBeLessThan(b.max[i] + 0.01);
    expect(Math.sign(angle)).toBe(-side);
    // a porta aberta vai para fora do carro
    const p = new Vector3(side * 0.9, 0.6, -0.65).sub(new Vector3(...hinge)).applyAxisAngle(new Vector3(0, 1, 0), (angle * Math.PI) / 180).add(new Vector3(...hinge));
    expect(p.x * side).toBeGreaterThan(1.6);
  }
  for (const id of ["glass_l", "glass_r"]) {
    expect(gltf.get(id)!.getMesh()!.listPrimitives()).toHaveLength(1);
    const a = gltf.get(id)!.getMesh()!.listPrimitives()[0].getAttribute("POSITION")!;
    const pane = measurePane(new BufferAttribute(Float32Array.from(a.getArray()!), 3));
    expect(pane.drop, id).toBeGreaterThan(0.2);
    expect(pane.drop, id).toBeLessThan(0.4);
    expect(Math.abs(leanAt(pane, pane.drop)), id).toBeLessThan(0.2);
  }
});
test("cada câmera enquadra a peça que apresenta", () => {
  for (const { id, options } of Z33.slots)
    for (const o of options)
      for (const aspect of [0.9, 1.3, 2.2]) {
        const v = viewFor(id, aspect, Z33);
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

const CARS: [string, Build][] = [["de fábrica", STOCK], ["rodas LB", { ...STOCK, wheels: "se-6r" }], ["kit", KIT], ["kit e rodas", { ...KIT, wheels: "se-6r" }]];
/** Toda mistura das peças que ficam perto das rodas, fora o kit inteiro e o carro de fábrica, já em CARS. */
const MIXES: [string, Build][] = Array.from({ length: 6 }, (_, i) => (["bumper", "fenders", "tail"] as const).filter((_, bit) => (i + 1) & (1 << bit))).flatMap((slots) =>
  [undefined, "se-6r"].map((wheels) => [`${slots.join(" + ")}, rodas ${wheels ?? "de fábrica"}`, { ...STOCK, ...Object.fromEntries(slots.map((s) => [s, "lb"])), wheels }] as [string, Build]),
);

test("a medida enxerga um pneu atravessado", () => {
  const b: Build = { ...STOCK, wheels: "se-6r" };
  applyPose(nodes, pose(b, b, 0), undefined, { drop: [90, 90, 90, 90], camber: [0, 0], offset: [90, 90] }, Z33.size);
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
const TILTS = [[0, 0], [0, -20], [0, 20], [4, 10], [8, -20], [8, 20]];
// nas misturas bastam os extremos: a medida completa dos carros inteiros já cobre o meio
test.each([...CARS.map(([name, car]) => ({ name, car, tilts: TILTS })), ...MIXES.map(([name, car]) => ({ name, car, tilts: [[0, -20], [8, 20]] }))])("inclinado, $name: frente, traseira ou um lado no chão", ({ car, tilts }) => {
  for (const [camber, offset] of tilts) for (const down of [[0, 1], [2, 3], [0, 2], [1, 3], [0], [3]]) {
    let b: Build = { ...car, suspension: "d2" };
    for (const axle of [0, 1]) b = { ...b, ...pair(b, "camber", axle, camber) }, (b = { ...b, ...pair(b, "offset", axle, offset) });
    b = { ...b, ...setHeight(b, [0, 1, 2, 3], 0) };
    b = { ...b, ...setHeight(b, down, 100) };
    for (const axle of ["f", "r"] as const) expect(pierced(b, axle), `${axle}, rodas ${down}, ${camber}°, ${offset} mm`).toBeLessThan(LIMIT);
    expect(clearance(b), `chão, rodas ${down}`).toBeGreaterThan(0.002);
  }
}, 60_000);
