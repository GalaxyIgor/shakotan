import { Float32BufferAttribute as Float32Attribute, Mesh, MeshDepthMaterial, RGBADepthPacking, type BufferAttribute, type InterleavedBufferAttribute, type Intersection, type Material, type Raycaster } from "three";

type Positions = BufferAttribute | InterleavedBufferAttribute;
/** Curso do vidro. `drop`: quanto desce até sumir. `lean`: desvio lateral, em x = a·d + b·d², que o mantém na canaleta. `sunk`: descida atual. */
export type Pane = { drop: number; lean: [number, number]; sunk: { value: number } };

/** Altura da borda de baixo do vidro em cada z: é ali que ele entra na porta. */
export function sillOf(p: Positions): (z: number) => number {
  const points = Array.from({ length: p.count }, (_, i) => [p.getZ(i), p.getY(i)]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const edge: number[][] = [];
  for (const c of points) {
    while (edge.length > 1) {
      const [a, b] = edge.slice(-2);
      if ((b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0])) break;
      edge.pop();
    }
    if (edge.at(-1)?.[0] !== c[0]) edge.push(c);
  }
  // nas pontas o contorno sobe pelos cantos do vidro; a linha da porta segue reta
  while (edge.length > 2 && Math.abs(slope(edge[0], edge[1])) > 0.12) edge.shift();
  while (edge.length > 2 && Math.abs(slope(edge.at(-2)!, edge.at(-1)!)) > 0.12) edge.pop();
  return (z) => {
    const i = edge.findIndex((e, k) => k > 0 && (e[0] >= z || k === edge.length - 1));
    return edge[i][1] + slope(edge[i - 1], edge[i]) * (z - edge[i][0]);
  };
}
const slope = (a: number[], b: number[]) => (b[1] - a[1]) / (b[0] - a[0]);

/** Mede o vidro. Descer em linha reta furava a porta: ele é curvo, e o ponto que cruza a canaleta precisa ficar sempre no mesmo x. */
export function measurePane(p: Positions, sill = sillOf(p)): Pane {
  // mínimos quadrados de x = c + d·z + e·z² + a·h + b·h², com h medido da borda de baixo.
  // o bico da frente fica fora da conta: é baixo demais para mostrar a curvatura
  const zs = Array.from({ length: p.count }, (_, i) => p.getZ(i));
  const nose = Math.min(...zs) + (Math.max(...zs) - Math.min(...zs)) * 0.7;
  const n = 5;
  const m = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  let drop = 0;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    const h = p.getY(i) - sill(z);
    drop = Math.max(drop, h);
    if (z > nose) continue;
    const row = [1, z, z * z, h, h * h, p.getX(i)];
    for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) m[r][c] += row[r] * row[c];
  }
  for (let k = 0; k < n; k++)
    for (let r = 0; r < n; r++) {
      if (r === k) continue;
      const f = m[r][k] / m[k][k];
      for (let c = k; c <= n; c++) m[r][c] -= f * m[k][c];
    }
  return { drop: drop + 0.005, lean: [-m[3][n] / m[3][3], -m[4][n] / m[4][4]], sunk: { value: 0 } };
}

export const leanAt = ({ lean: [a, b] }: Pane, d: number) => a * d + b * d * d;

/** O que já entrou na porta deixa de ser desenhado, de fazer sombra e de receber toques. */
export function hideInDoor(mesh: Mesh): Pane {
  const p = mesh.geometry.getAttribute("position") as Positions;
  const sill = sillOf(p);
  const pane = measurePane(p, sill);
  mesh.geometry = mesh.geometry.clone();
  mesh.geometry.setAttribute("sill", new Float32Attribute(Float32Array.from({ length: p.count }, (_, i) => sill(p.getZ(i))), 1));
  const cut = <M extends Material>(m: M): M => {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uSunk = pane.sunk;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float sill;\nuniform float uSunk;\nvarying float vAbove;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAbove = position.y - uSunk - sill;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vAbove;")
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (vAbove < -0.0005) discard;");
    };
    m.customProgramCacheKey = () => "pane";
    return m;
  };
  mesh.material = cut((mesh.material as Material).clone());
  mesh.customDepthMaterial = cut(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }));
  mesh.raycast = (ray: Raycaster, hits: Intersection[]) => {
    const all: Intersection[] = [];
    Mesh.prototype.raycast.call(mesh, ray, all);
    for (const hit of all) {
      const at = mesh.worldToLocal(hit.point.clone());
      if (at.y - pane.sunk.value >= sill(at.z)) hits.push(hit);
    }
  };
  return pane;
}
