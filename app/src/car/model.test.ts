import { statSync } from "node:fs";
import { getBounds, NodeIO, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { SLOTS } from "../build/catalog";
import { BufferAttribute, Matrix4, PerspectiveCamera, Ray, Vector3 } from "three";
import { HINGED } from "./openings";
import { leanAt, measurePane, sillOf } from "./pane";
import { ALL_NODES, INSIDE, NODES, nodesOf, SHELL } from "./parts";
import { FOV, viewFor } from "./views";

const FILE = "public/models/gtr.glb";
let nodes: Map<string, Node>;

beforeAll(async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  const root = (await io.read(FILE)).getRoot();
  nodes = new Map(root.listNodes().map((n) => [n.getName(), n]));
}, 30_000);

const at = (n: string) => nodes.get(n)!.getWorldTranslation();
const triangles = (n: string) => nodes.get(n)!.getMesh()!.listPrimitives().reduce((sum, p) => sum + p.getIndices()!.getCount() / 3, 0);
const box = (n: string) => getBounds(nodes.get(n)!);

test("tem todas as peças, de fábrica e LB", () => {
  expect([...nodes.keys()]).toEqual(expect.arrayContaining(ALL_NODES));
});
test("escala real pela distância entre eixos", () => {
  expect(at("wheel_fl")[2] - at("wheel_rl")[2]).toBeCloseTo(2.78, 2);
});
test("comprimento de um GT-R", () => {
  const front = Math.max(box("body").max[2], box("bumper_front_stock").max[2]);
  expect(Math.abs(front - box("body").min[2] - 4.65)).toBeLessThan(0.12);
});
test("pneus tocam o chão", () => {
  for (const w of [...NODES.wheels.stock, ...NODES.wheels["se-f1m"]]) expect(Math.abs(box(w).min[1])).toBeLessThan(0.005);
});
test("lado esquerdo do carro fica em +X, frente em +Z", () => {
  expect(at("wheel_fl")[0]).toBeGreaterThan(0);
  expect(at("wheel_fl")[2]).toBeGreaterThan(0);
});
test("para-lamas alargam o carro dos dois lados por igual", () => {
  const f = box("fenders_lb");
  expect(f.max[0]).toBeGreaterThan(box("arches_stock").max[0] + 0.04);
  expect(Math.abs(f.max[0] + f.min[0])).toBeLessThan(0.02);
});
test("com o kit, rodas para fora e carro mais baixo", () => {
  const e = nodes.get("fenders_lb")!.getExtras() as Record<string, number>;
  for (const k of ["trackOffsetFront", "trackOffsetRear", "rideDrop"]) expect(e[k]).toBeGreaterThan(0);
});
test("dentro do orçamento, na montagem mais pesada", () => {
  const sum = (list: string[]) => list.reduce((n, name) => n + triangles(name), 0);
  const heaviest = Object.values(NODES).map((options) => Math.max(...Object.values(options).map(sum)));
  const closed = sum(SHELL) + heaviest.reduce((a, b) => a + b, 0);
  expect(closed).toBeLessThanOrEqual(200_000);
  expect(closed + sum(INSIDE), "com tudo aberto").toBeLessThanOrEqual(250_000);
  expect(statSync(FILE).size).toBeLessThanOrEqual(7_000_000);
});
test("a boca do para-choque LB é preta e a moldura continua na cor do carro", () => {
  const prims = nodes.get("bumper_front_lb")!.listChildren().concat(nodes.get("bumper_front_lb")!).flatMap((n) => n.getMesh()?.listPrimitives() ?? []);
  const points = (material: string) =>
    prims.filter((p) => p.getMaterial()?.getName() === material).flatMap((p) => {
      const a = p.getAttribute("POSITION")!;
      return Array.from({ length: a.getCount() }, (_, i) => a.getElement(i, []));
    });
  const black = points("gloss");
  expect(Math.max(...black.map((p) => p[0]))).toBeCloseTo(0.479, 2);
  expect(Math.min(...black.map((p) => p[0]))).toBeCloseTo(-0.479, 2);
  // nada pintado no miolo da abertura, onde ficam a barra e os dutos
  const inside = points("paint").filter(([x, y]) => Math.abs(x) < 0.46 && y > 0.32 && y < 0.58);
  expect(inside).toHaveLength(0);
});
test("partes que abrem trazem a dobradiça, dentro da própria peça", () => {
  for (const id of HINGED) {
    const e = nodes.get(id)!.getExtras() as { hinge: number[]; axis: number[]; angle: number };
    expect(e.hinge, id).toHaveLength(3);
    expect(Math.abs(e.angle)).toBeGreaterThan(40);
    const b = box(id);
    for (const i of [0, 1, 2]) {
      expect(e.hinge[i], id).toBeGreaterThan(b.min[i] - 0.05);
      expect(e.hinge[i], id).toBeLessThan(b.max[i] + 0.05);
    }
  }
});
test("vidro das portas cruza a canaleta sempre no mesmo lugar, até sumir", () => {
  for (const n of ["glass_l", "glass_r"]) {
    const a = nodes.get(n)!.getMesh()!.listPrimitives()[0].getAttribute("POSITION")!;
    const p = new BufferAttribute(Float32Array.from(a.getArray()!), 3);
    const sill = sillOf(p);
    const pane = measurePane(p, sill);
    expect(pane.drop).toBeLessThan(0.4);
    const heights = Array.from({ length: p.count }, (_, i) => p.getY(i) - sill(p.getZ(i)));
    expect(Math.min(...heights), "nada do vidro fechado é recortado").toBeGreaterThan(-0.0005);
    expect(Math.max(...heights)).toBeLessThan(pane.drop);
    // face de fora do vidro na altura da canaleta, em três cortes da porta
    const index = nodes.get(n)!.getMesh()!.listPrimitives()[0].getIndices()!.getArray()!;
    const outer = (y: number, z: number) => {
      const ray = new Ray(new Vector3(0, y, z), new Vector3(Math.sign(p.getX(0)), 0, 0));
      const [a, b, c, hit] = [0, 1, 2, 3].map(() => new Vector3());
      let far = 0;
      for (let k = 0; k < index.length; k += 3)
        if (ray.intersectTriangle(a.fromBufferAttribute(p, index[k]), b.fromBufferAttribute(p, index[k + 1]), c.fromBufferAttribute(p, index[k + 2]), false, hit)) far = Math.abs(hit.x) > Math.abs(far) ? hit.x : far;
      return far;
    };
    for (const z of [-0.45, -0.2, 0.05])
      for (const down of [0.05, 0.1, 0.15, 0.2, 0.25]) {
        const shift = outer(sill(z) + 0.02 + down, z) + leanAt(pane, down) - outer(sill(z) + 0.02, z);
        expect(Math.abs(shift), `${n} a ${down} m, em z = ${z}`).toBeLessThan(0.008);
      }
  }
});
test("asa ver.1 fica acima da tampa e ver.2 rente a ela", () => {
  expect(box("wing_v1").max[1]).toBeGreaterThan(1.25);
  expect(box("wing_v2").max[1]).toBeLessThan(1.15);
  for (const w of ["wing_v1", "wing_v2"]) expect(Math.abs(box(w).max[0] + box(w).min[0])).toBeLessThan(0.03);
});
/** Altura da primeira superfície a partir de `from`, subindo ou descendo, nas peças dadas. */
function probe(names: string[], from: [number, number, number], up: boolean): number | null {
  const ray = new Ray(new Vector3(...from), new Vector3(0, up ? 1 : -1, 0));
  const [a, b, c, hit] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  let best: number | null = null;
  for (const name of names) {
    const top = nodes.get(name)!;
    for (const node of [top, ...top.listChildren()]) {
      const m = new Matrix4().fromArray(node.getWorldMatrix());
      for (const p of node.getMesh()?.listPrimitives() ?? []) {
        const pos = p.getAttribute("POSITION")!;
        const idx = p.getIndices()!.getArray()!;
        const world = Array.from({ length: pos.getCount() }, (_, i) => new Vector3().fromArray(pos.getElement(i, [])).applyMatrix4(m));
        for (let i = 0; i < idx.length; i += 3) {
          a.copy(world[idx[i]]), b.copy(world[idx[i + 1]]), c.copy(world[idx[i + 2]]);
          if (ray.intersectTriangle(a, b, c, false, hit) && (best === null || (up ? hit.y < best : hit.y > best))) best = hit.y;
        }
      }
    }
  }
  return best;
}
test("para-choque LB encosta no capô, sem rasgo", () => {
  // de cima, atravessando a emenda: um buraco apareceria como uma queda até a grade
  for (const x of [0, 0.243, 0.483])
    for (let z = 2.0; z < 2.2; z += 0.004) expect(probe(["hood", "bumper_front_lb"], [x, 2, z], false), `x ${x}, z ${z.toFixed(3)}`).toBeGreaterThan(0.6);
}, 30_000);
test("difusor LB encosta no fundo do carro", () => {
  for (const x of [-0.3, 0, 0.3])
    for (const z of [-2.0, -2.1, -2.2]) {
      const floor = probe(["body"], [x, 0.1, z], true)!;
      expect(box("diffuser_lb").max[1]).toBeGreaterThan(floor);
      expect(floor - probe(["diffuser_lb"], [x, 0.1, z], true)!, `x ${x}, z ${z}`).toBeLessThan(0.035);
    }
});
test("difusor não encosta no chão com o carro baixo", () => {
  const { rideDrop } = nodes.get("fenders_lb")!.getExtras() as Record<string, number>;
  expect(box("diffuser_lb").min[1] - rideDrop).toBeGreaterThan(0.04);
});
test("titânio do escape mantém o degradê de cor", () => {
  const p = nodes.get("exhaust_lb")!.getMesh()!.listPrimitives().find((x) => x.getMaterial()!.getName() === "titanium")!;
  expect(p.getAttribute("COLOR_0")).toBeTruthy();
});
test("cada câmera enquadra a peça que apresenta", () => {
  for (const { id, options } of SLOTS)
    for (const o of options)
      for (const aspect of [0.9, 1.3, 2.2]) {
        const v = viewFor(id, aspect);
        const cam = new PerspectiveCamera(FOV, aspect, 0.1, 80);
        cam.position.set(...v.position);
        cam.lookAt(...v.target);
        cam.updateMatrixWorld();
        for (const n of nodesOf({ [id]: o.id }, id)) {
          if (id === "wheels" && !n.endsWith("fl")) continue; // as outras rodas ficam fora de cena
          const b = box(n);
          const c = new Vector3((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2).project(cam);
          expect(Math.max(Math.abs(c.x), Math.abs(c.y)), `${id}/${n} em ${aspect}`).toBeLessThan(0.6);
        }
      }
});
