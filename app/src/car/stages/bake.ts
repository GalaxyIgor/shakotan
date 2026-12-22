import { BoxGeometry, BufferAttribute, BufferGeometry, Color, Euler, Matrix4, PlaneGeometry, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];
/** `gain` acima de 1 faz a cor brilhar além do branco, para o brilho da lente pegar. */
export type Part = { geo: BufferGeometry; at?: V3; turn?: V3; scale?: V3; color: string; gain?: number };

/** Muitas peças paradas em uma malha só, com a cor em cada vértice: uma chamada de desenho no lugar de dezenas. */
export function bake(parts: Part[]): BufferGeometry {
  const color = new Color();
  const ready = parts.map(({ geo, at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1], color: name, gain = 1 }) => {
    const source = geo.index ? geo.toNonIndexed() : geo.clone();
    const g = new BufferGeometry();
    for (const key of ["position", "normal", "uv"]) g.setAttribute(key, source.getAttribute(key));
    g.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn, "YXZ")), new Vector3(...scale)));
    color.set(name).multiplyScalar(gain);
    const count = g.getAttribute("position").count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    return g.setAttribute("color", new BufferAttribute(colors, 3));
  });
  return mergeGeometries(ready);
}

const BOX = new BoxGeometry(1, 1, 1);
const PLANE = new PlaneGeometry(1, 1);
export const box = (size: V3, at: V3, color: string, more: Partial<Part> = {}): Part => ({ geo: BOX, scale: size, at, color, ...more });
export const plane = (size: [number, number], at: V3, color: string, more: Partial<Part> = {}): Part => ({ geo: PLANE, scale: [...size, 1], at, color, ...more });
/** Deitado no chão, com o topo da imagem voltado para −z. */
export const FLAT: V3 = [-Math.PI / 2, 0, 0];

/** Monta na primeira visita ao cenário e guarda: voltar a ele não refaz geometria nem pintura. */
export function once<T>(make: () => T): () => T {
  let made: { value: T } | undefined;
  return () => (made ??= { value: make() }).value;
}

/** Sorteio repetível: o cenário é o mesmo em toda visita. */
export function dice(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
