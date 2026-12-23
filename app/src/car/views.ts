import { Vector3 } from "three";
import type { Build, SlotId } from "../build/catalog";
import { CARS } from "../cars";
import { plan, REAR } from "./timeline";

export const FOV = 32;
type V3 = [number, number, number];
export type View = { position: V3; target: V3 };
/** `width` e `height`: metade da área que precisa caber; `depth`: quanto ela avança na direção da câmera. */
export type Framing = { target: V3; from: V3; width: number; height: number; depth: number };
export type ViewId = SlotId | "plate" | "start" | "front" | "side" | "rear" | "rear34";

const WHOLE = { width: 2.6, height: 1.38, depth: 2.6 };
export const VIEWS: Record<ViewId, Framing> = {
  start: { target: [0, 0.6, 0], from: [0.55, 0.13, 0.82], ...WHOLE },
  rear34: { target: [0, 0.6, 0], from: [0.6, 0.24, -0.82], ...WHOLE },
  front: { target: [0, 0.6, 0], from: [0, 0.1, 1], width: 1.4, height: 1.1, depth: 2.5 },
  side: { target: [0, 0.6, 0], from: [1, 0.06, 0], width: 2.65, height: 1.2, depth: 1.2 },
  rear: { target: [0, 0.6, 0], from: [0, 0.14, -1], width: 1.4, height: 1.1, depth: 2.5 },
  bumper: { target: [0, 0.5, 1.7], from: [0.42, 0.16, 1], width: 1.3, height: 0.75, depth: 0.7 },
  splitter: { target: [0, 0.4, 1.7], from: [0.42, 0.16, 1], width: 1.3, height: 0.75, depth: 0.7 },
  hood: { target: [0, 0.75, 1.3], from: [0.4, 0.5, 1], width: 1.25, height: 0.75, depth: 0.9 },
  headlights: { target: [0.25, 0.66, 1.7], from: [0.3, 0.26, 1], width: 1.0, height: 0.55, depth: 0.5 },
  fenders: { target: [0, 0.6, 0], from: [1, 0.2, 0.62], ...WHOLE },
  sides: { target: [0.4, 0.4, 0], from: [1, 0.12, 0.4], width: 1.9, height: 0.8, depth: 1.2 },
  wheels: { target: [0.7, 0.45, 0.9], from: [1, 0.1, 0.42], width: 1.15, height: 0.75, depth: 0.6 },
  suspension: { target: [0, 0.6, 0], from: [1, 0.05, 0.22], width: 2.65, height: 1.2, depth: 1.5 },
  tail: { target: [0, 0.5, -1.8], from: [0.42, 0.1, -1], width: 1.35, height: 0.8, depth: 0.7 },
  diffuser: { target: [0, 0.42, -1.8], from: [0.42, 0.06, -1], width: 1.25, height: 0.7, depth: 0.7 },
  exhaust: { target: [0.25, 0.42, -1.9], from: [0.42, 0.1, -1], width: 0.95, height: 0.55, depth: 0.5 },
  plate: { target: [0, 0.62, -2.3], from: [0.12, 0.12, -1], width: 0.8, height: 0.5, depth: 0.3 },
  taillights: { target: [0.1, 0.8, -1.8], from: [0.35, 0.12, -1], width: 1.1, height: 0.6, depth: 0.6 },
  wing: { target: [0, 0.95, -1.5], from: [0.55, 0.3, -1], width: 1.45, height: 0.8, depth: 0.8 },
};

/** Em tela mais estreita que isso a câmera se afastaria até entrar nas fachadas de Tokyo, a 8,6 m: ela para, e a lente abre. */
const NARROW = 1.3;
/** Abertura vertical da lente, em graus, para uma tela desta proporção (largura sobre altura). */
export function lensOf(aspect: number): number {
  if (aspect >= NARROW) return FOV;
  return (Math.atan((Math.tan((FOV * Math.PI) / 360) * NARROW) / aspect) * 360) / Math.PI;
}

export function viewFor(id: ViewId, aspect: number, car = CARS[0]): View {
  const { target, from, width, height, depth } = car.views?.[id] ?? VIEWS[id];
  const tan = Math.tan((FOV * Math.PI) / 360);
  const distance = Math.max(width / (tan * Math.max(aspect, NARROW)), height / tan) + depth;
  const position = new Vector3(...from).setLength(distance).add(new Vector3(...target));
  return { position: position.toArray(), target };
}

const polar = ({ position, target }: View) => {
  const d = new Vector3(...position).sub(new Vector3(...target));
  return { r: d.length(), az: Math.atan2(d.x, d.z), el: Math.asin(d.y / d.length()) };
};

/** Ponto do caminho entre duas vistas, dando a volta no carro. `t` vai de 0 a 1. */
export function travel(a: View, b: View, t: number): View {
  const [p, q] = [polar(a), polar(b)];
  const turn = Math.atan2(Math.sin(q.az - p.az), Math.cos(q.az - p.az));
  const mix = (x: number, y: number) => x + (y - x) * t;
  // em voltas grandes a câmera se afasta no meio do caminho
  const r = mix(p.r, q.r) + Math.sin(Math.PI * t) * (Math.abs(turn) / Math.PI) * 2.2;
  const az = p.az + turn * t;
  const el = mix(p.el, q.el);
  const target = a.target.map((v, i) => mix(v, b.target[i])) as V3;
  return { target, position: [target[0] + r * Math.cos(el) * Math.sin(az), target[1] + r * Math.sin(el), target[2] + r * Math.cos(el) * Math.cos(az)] };
}

/** Vistas que acompanham uma mudança na montagem, com o momento de cada uma em segundos. */
export function shotsFor(from: Build, to: Build): { id: ViewId; at: number }[] {
  if (from.car !== to.car) return [{ id: "start", at: 0 }];
  const steps = plan(from, to);
  if (steps.length === 0) return [];
  if (steps.length === 1) return [{ id: steps[0].slot, at: 0 }];
  const rear = steps.find((s) => REAR.includes(s.slot));
  if (!rear) return [{ id: "start", at: 0 }];
  if (rear === steps[0]) return [{ id: "rear34", at: 0 }];
  return [{ id: "start", at: 0 }, { id: "rear34", at: rear.start - 0.5 }];
}
