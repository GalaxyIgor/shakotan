import { NodeIO, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { Object3D, Vector3, type Matrix4 } from "three";

/** Medidas na malha dos modelos, para os testes. */
export const CELL = 0.006;
export type Tri = Vector3[];

/** Abre um modelo: os nós do arquivo e os mesmos nós prontos para `applyPose`. */
export async function openModel(file: string, names: string[]) {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  const gltf = new Map((await io.read(file)).getRoot().listNodes().map((n) => [n.getName(), n]));
  const nodes = new Map(
    names.map((name) => {
      const o = Object.assign(new Object3D(), { name, userData: { ...gltf.get(name)!.getExtras() } });
      o.position.fromArray(gltf.get(name)!.getTranslation());
      o.quaternion.fromArray(gltf.get(name)!.getRotation());
      return [name, o];
    }),
  );
  return { gltf, nodes };
}

export function triangles(gltf: Map<string, Node>, name: string, materials?: string[]): Tri[] {
  const out: Tri[] = [];
  const visit = (n: Node) => {
    for (const p of n.getMesh()?.listPrimitives() ?? []) {
      if (materials && !materials.includes(p.getMaterial()!.getName())) continue;
      const at = p.getAttribute("POSITION")!.getArray()!;
      const index = p.getIndices()!.getArray()!;
      for (let i = 0; i < index.length; i += 3) out.push([0, 1, 2].map((k) => new Vector3().fromArray(at, index[i + k] * 3)));
    }
    n.listChildren().forEach(visit);
  };
  visit(gltf.get(name)!);
  return out;
}

/** Fotografa a malha: maior valor de `depth` em cada célula do plano `a`, `b`. */
export function photo(tris: Tri[], depth: "x" | "y", a: "x" | "y", b: "z", place?: Matrix4): Map<number, number> {
  const seen = new Map<number, number>();
  for (const tri of tris) {
    const [p, q, r] = place ? tri.map((v) => v.clone().applyMatrix4(place)) : tri;
    const [pa, qa, ra, pb, qb, rb] = [p[a] / CELL, q[a] / CELL, r[a] / CELL, p[b] / CELL, q[b] / CELL, r[b] / CELL];
    const det = (qb - rb) * (pa - ra) + (ra - qa) * (pb - rb);
    if (Math.abs(det) < 1e-9) continue;
    for (let i = Math.ceil(Math.min(pa, qa, ra)); i <= Math.max(pa, qa, ra); i++)
      for (let j = Math.ceil(Math.min(pb, qb, rb)); j <= Math.max(pb, qb, rb); j++) {
        const u = ((qb - rb) * (i - ra) + (ra - qa) * (j - rb)) / det;
        const v = ((rb - pb) * (i - ra) + (pa - ra) * (j - rb)) / det;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const d = u * p[depth] + v * q[depth] + (1 - u - v) * r[depth];
        const key = i * 4096 + j;
        if (d > (seen.get(key) ?? -Infinity)) seen.set(key, d);
      }
  }
  return seen;
}
