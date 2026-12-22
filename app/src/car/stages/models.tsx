import { useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry, Color, Euler, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3, type Mesh, type Object3D } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { KIND, PATTERN, surfaceMaterial } from "../shaders/surface";
import { bake, FLAT, once, plane, type Part } from "./bake";
import { Pools, Shades } from "./Common";

// carros: app/scripts/guests.mjs; pessoas e objetos: modelos/blender/build_props.py
const GUESTS = `${import.meta.env.BASE_URL}models/guests.glb`;
const PROPS = `${import.meta.env.BASE_URL}models/props.glb`;
const material = once(surfaceMaterial);

/** Acabamentos dos carros de fundo: cor, rugosidade, metal e tipo. */
const FINISH: Record<string, [color: string, rough: number, metal: number, kind: number]> = {
  paint: ["#ffffff", 0.24, 0.3, KIND.paint],
  rim: ["#ffffff", 0.3, 0.65, KIND.rim],
  glass: ["#04050a", 0.05, 0.3, KIND.fixed],
  black: ["#0a0a0c", 0.42, 0.1, KIND.fixed],
  tire: ["#0b0b0c", 0.9, 0, KIND.fixed],
  chrome: ["#aeb2b9", 0.2, 0.95, KIND.fixed],
  caliper: ["#b8121c", 0.4, 0.1, KIND.fixed],
  amber: ["#ff6208", 0.3, 0, KIND.fixed],
  white: ["#e6e6e2", 0.5, 0, KIND.fixed],
  front: ["#9aa3ad", 0.08, 0.5, KIND.front],
  rear: ["#4a0305", 0.14, 0.1, KIND.rear],
};

const meshes = (scene: Object3D) => scene.children.filter((o): o is Mesh => (o as Mesh).isMesh);
/** Cópia simples: posição e normal em ponto flutuante, mais o acabamento de cada vértice. */
function dress(source: BufferGeometry, look: (vertex: number, base: Color, surface: number[]) => void): BufferGeometry {
  const [p, n] = [source.getAttribute("position"), source.getAttribute("normal")];
  const [position, normal, base, surface] = [3, 3, 3, 4].map((size) => new Float32Array(p.count * size));
  const [v, color, finish] = [new Vector3(), new Color(), [0, 0, 0, 0]];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).toArray(position, i * 3);
    v.fromBufferAttribute(n, i).toArray(normal, i * 3);
    look(i, color, finish);
    color.toArray(base, i * 3);
    surface.set(finish, i * 4);
  }
  const g = new BufferGeometry().setIndex(source.index && new BufferAttribute(Uint32Array.from(source.index.array), 1));
  g.setAttribute("position", new BufferAttribute(position, 3)).setAttribute("normal", new BufferAttribute(normal, 3));
  return g.setAttribute("base", new BufferAttribute(base, 3)).setAttribute("surface", new BufferAttribute(surface, 4));
}

export type CarModel = "r34" | "r35" | "r35lb";
/** `under`: neon embaixo. `accent` e `pattern`: segunda cor e onde ela entra. */
export type Guest = { car: CarModel; at: [number, number]; turn: number; color: string; rim?: string; accent?: string; pattern?: keyof typeof PATTERN; lights?: boolean; under?: string };

const cars = new Map<CarModel, BufferGeometry>();
function carGeometry(scene: Object3D, car: CarModel): BufferGeometry {
  let g = cars.get(car);
  if (!g) {
    const parts = meshes(scene).filter((m) => m.name.startsWith(`${car}_`));
    g = mergeGeometries(
      parts.map((m) => {
        const [color, ...finish] = FINISH[m.name.slice(car.length + 1)];
        return dress(m.geometry, (_, base, surface) => (base.set(color), finish.forEach((x, i) => (surface[i] = x))));
      }),
    );
    cars.set(car, g);
  }
  return g;
}

function herd(scene: Object3D, car: CarModel, guests: Guest[]): InstancedMesh {
  const shared = carGeometry(scene, car);
  const g = new BufferGeometry().setIndex(shared.index);
  for (const [name, attribute] of Object.entries(shared.attributes)) g.setAttribute(name, attribute);
  const color = new Color();
  const each = (size: number, values: (guest: Guest) => number[]) => new InstancedBufferAttribute(new Float32Array(guests.flatMap(values)), size);
  g.setAttribute("iPaint", each(3, (c) => color.set(c.color).toArray()));
  g.setAttribute("iRim", each(3, (c) => color.set(c.rim ?? "#b9bdc3").toArray()));
  g.setAttribute("iAccent", each(4, (c) => [...color.set(c.accent ?? "#0a0a0b").toArray(), PATTERN[c.pattern ?? "none"]]));
  g.setAttribute("iLights", each(1, (c) => [c.lights ? 1 : 0]));
  const mesh = new InstancedMesh(g, material(), guests.length);
  guests.forEach((c, i) => mesh.setMatrixAt(i, new Matrix4().makeRotationY(c.turn).setPosition(c.at[0], 0, c.at[1])));
  mesh.computeBoundingSphere();
  return mesh;
}

/** Sombra embaixo, neon e o facho dos faróis no chão. */
function ground(guests: Guest[]) {
  const pools: Part[] = [];
  const shades: Part[] = [];
  for (const { at, turn, lights, under } of guests) {
    const flat = (size: [number, number], ahead: number, y: number, color: string, gain: number) => plane(size, [at[0] + Math.sin(turn) * ahead, y, at[1] + Math.cos(turn) * ahead], color, { turn: [FLAT[0], turn, 0], gain });
    shades.push(flat([3, 6], 0, 0.012, "#ffffff", 1));
    if (under) pools.push(flat([4.6, 7.2], 0, 0.025, under, 4));
    if (lights) for (const x of [-0.62, 0.62]) pools.push({ ...flat([2.2, 5.6], 4.7, 0.02, "#ffe9c8", 0.42), at: [at[0] + Math.sin(turn) * 4.7 + Math.cos(turn) * x, 0.02, at[1] + Math.cos(turn) * 4.7 - Math.sin(turn) * x] });
  }
  return { shades: bake(shades), pools: pools.length ? bake(pools) : null };
}

function LoadedCars({ guests }: { guests: Guest[] }) {
  const { scene } = useGLTF(GUESTS, false, true);
  const herds = useMemo(() => [...new Set(guests.map((g) => g.car))].map((car) => herd(scene, car, guests.filter((g) => g.car === car))), [scene, guests]);
  const floor = useMemo(() => ground(guests), [guests]);
  useEffect(() => () => herds.forEach((h) => h.dispose()), [herds]);
  return (
    <>
      {herds.map((h, i) => (
        <primitive key={i} object={h} dispose={null} />
      ))}
      <Shades geometry={floor.shades} />
      {floor.pools && <Pools geometry={floor.pools} />}
    </>
  );
}

export type PropId =
  | `person_${"phone" | "arms" | "photo" | "pocket" | "can" | "walk" | "umbrella" | "skirt" | "crouch"}`
  | "cone" | "vending" | "streetlamp" | "toolbox" | "cooler" | "chair" | "tires" | "wheel" | "tent" | "barrier" | "stool" | "monitor" | "bicycle";
/** `tint`: cor da parte que pode mudar (roupa, lataria, lona). `at` pode ter altura. */
export type Placed = { id: PropId; at: [number, number] | [number, number, number]; turn?: number; tint?: string; tall?: number };

/** Objetos parados, fundidos em uma malha só. */
function gather(scene: Object3D, items: Placed[]): BufferGeometry {
  const library = new Map(meshes(scene).map((m) => [m.name, m.geometry]));
  const ready = items.map(({ id, at, turn = 0, tint = "#d6d6d2", tall = 1 }) => {
    const source = library.get(id);
    if (!source) throw new Error(`Objeto ausente em props.glb: ${id}`);
    const paint = new Color(tint);
    const c = source.getAttribute("color");
    const person = id.startsWith("person");
    const g = dress(source, (i, base, surface) => {
      const [r, green, b] = [c.getX(i), c.getY(i), c.getZ(i)];
      const tinted = c.getW(i) < 0.5;
      if (tinted) base.copy(paint);
      else base.setRGB(r, green, b);
      const steel = !person && !tinted && r > 0.2 && r < 0.4 && Math.abs(r - b) < 0.12;
      const screen = !tinted && b > 0.9 && r < 0.5;
      surface[0] = steel ? 0.3 : person ? 0.78 : tinted ? 0.42 : 0.6;
      surface[1] = steel ? 0.85 : 0;
      surface[2] = screen ? KIND.glow : KIND.fixed;
    });
    const [x, y, z] = at.length === 3 ? at : [at[0], 0, at[1]];
    return g.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, turn, 0)), new Vector3(tall, tall, tall)));
  });
  return mergeGeometries(ready);
}
const WIDTH: Partial<Record<PropId, number>> = { vending: 1.7, tent: 3.4, toolbox: 1.1, tires: 1.1, chair: 1, cooler: 1, bicycle: 1.2, cone: 0.6 };

function LoadedProps({ items }: { items: Placed[] }) {
  const { scene } = useGLTF(PROPS, false, true);
  const geometry = useMemo(() => gather(scene, items), [scene, items]);
  const shades = useMemo(() => {
    const down = items.filter((i) => i.at.length === 2);
    return down.length ? bake(down.map(({ id, at }) => plane([1, 1].map((s) => s * (WIDTH[id] ?? 0.95)) as [number, number], [at[0], 0.013, at[1]], "#ffffff", { turn: FLAT }))) : null;
  }, [items]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <>
      <mesh geometry={geometry} material={material()} dispose={null} />
      {shades && <Shades geometry={shades} />}
    </>
  );
}

/** Carros de fundo. Aparecem quando o arquivo chega, sem esconder o resto da cena. */
export const Cars = ({ guests }: { guests: Guest[] }) => (
  <Suspense fallback={null}>
    <LoadedCars guests={guests} />
  </Suspense>
);
export const Props = ({ items }: { items: Placed[] }) => (
  <Suspense fallback={null}>
    <LoadedProps items={items} />
  </Suspense>
);
/** Ângulo de quem está em `from` olhando para `to`. */
export const facing = (from: [number, number], to: [number, number] = [0, 0]) => Math.atan2(to[0] - from[0], to[1] - from[1]);

/** Baixa os carros dos convidados antes de um cenário precisar deles. */
export const preloadGuests = () => useGLTF.preload(GUESTS, false, true);
