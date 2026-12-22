import type { Build, SlotId } from "../build/catalog";
import { isWide } from "../build/tune";
import { carOf } from "../cars";
import { nodesOf } from "./parts";

type V3 = [number, number, number];
export type Step = { slot: SlotId; start: number; length: number };
export type NodePose = { offset: V3; stretch: number; spin: number };
export type Pose = {
  /** Só o que está visível. */
  nodes: Map<string, NodePose>;
  /** 0 a 1: rodas para fora, com os para-lamas largos. */
  wide: number;
  carbon: boolean;
  /** Brilho dos LEDs, de 0 a 1. */
  lamps: { headlights: number; taillights: number };
  /** Balanço da carroceria quando uma peça encaixa, em metros. */
  bob: number;
};

const LENGTH = 0.6;
const GAP = 0.4;
const TURN = 0.8; // tempo para a câmera ir da frente para a traseira
const SETTLE = 0.35;
const MAX_FRAME = 0.05; // aba escondida: o tempo parado não conta
const FRONT: SlotId[] = ["kit", "bumper", "headlights", "fenders", "wheels", "suspension"];
export const REAR: SlotId[] = ["diffuser", "exhaust", "taillights", "wing"];

/** De onde a peça chega e para onde a antiga sai, em metros. */
const FROM: Partial<Record<SlotId, V3>> = {
  bumper: [0, 0.02, 0.75],
  diffuser: [0, -0.02, -0.65],
  exhaust: [0, 0, -0.6],
  wing: [0, 0.55, -0.25],
};
/** No kit vendido inteiro, cada peça se move como a peça avulsa equivalente. */
const LIKE: [string, SlotId][] = [["bumper_front", "bumper"], ["bumper_rear", "diffuser"], ["diffuser", "diffuser"], ["exhaust", "exhaust"], ["wing", "wing"], ["fenders", "fenders"], ["arches", "fenders"], ["front_diffuser", "bumper"], ["side_diffuser", "fenders"]];
const REST: NodePose = { offset: [0, 0, 0], stretch: 1, spin: 0 };

export function plan(from: Build, to: Build): Step[] {
  const changed = (slots: SlotId[]) => slots.filter((s) => from[s] !== to[s]);
  const front = changed(FRONT);
  const rear = changed(REAR);
  const length = (s: SlotId) => (s === "suspension" || s === "kit" ? 1 : LENGTH);
  const rearStart = front.length ? front.length * GAP + TURN : 0;
  return [
    ...front.map((slot, i) => ({ slot, start: i * GAP, length: length(slot) })),
    ...rear.map((slot, i) => ({ slot, start: rearStart + i * GAP, length: length(slot) })),
  ];
}

export function duration(steps: Step[]): number {
  return steps.length ? Math.max(...steps.map((s) => s.start + s.length)) + SETTLE : 0;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const SWAP = 0.25; // fração do passo em que a peça antiga já saiu

function moving(slot: SlotId, node: string, away: number): NodePose {
  if (away === 0) return REST;
  if (slot === "kit") {
    const like = LIKE.find(([start]) => node.startsWith(start));
    return like ? moving(like[1], node, away) : { ...REST, offset: [0, 0.4 * away, 0] };
  }
  if (slot === "fenders") return { ...REST, stretch: 1 + 0.55 * away };
  if (slot === "wheels") return { offset: [(node.endsWith("l") ? 1 : -1) * 0.9 * away, 0, 0], stretch: 1, spin: away * Math.PI * 1.5 };
  const v = FROM[slot];
  return v ? { ...REST, offset: [v[0] * away, v[1] * away, v[2] * away] } : REST;
}

/** LED ligando: apaga, pisca duas vezes e fica. */
function flicker(u: number): number {
  if (u >= 1) return 1;
  if (u < 0.35) return 0;
  return u < 0.45 ? 0.8 : u < 0.55 ? 0.1 : u < 0.62 ? 1 : u < 0.7 ? 0.25 : smooth(clamp((u - 0.7) / 0.3)) * 0.75 + 0.25;
}

export function pose(from: Build, to: Build, t: number, steps = plan(from, to)): Pose {
  const at = new Map(steps.map((s) => [s.slot, clamp((t - s.start) / s.length)]));
  const nodes = new Map<string, NodePose>(carOf(to).shell.map((n) => [n, REST]));
  for (const slot of [...FRONT, ...REAR]) {
    const u = at.get(slot) ?? 1;
    const leaving = u < SWAP;
    const away = leaving ? (u / SWAP) ** 2 * 0.6 : (1 - (u - SWAP) / (1 - SWAP)) ** 3;
    for (const n of nodesOf(leaving ? from : to, slot)) nodes.set(n, moving(slot, n, away));
  }
  const widening = smooth(at.get("kit") ?? at.get("fenders") ?? 1);
  let bob = 0;
  for (const s of steps) {
    const since = t - s.start - s.length;
    if (since > 0 && since < SETTLE - 1e-6) bob -= 0.007 * Math.sin((since / SETTLE) * Math.PI * 2) * (1 - since / SETTLE);
  }
  const wing = (at.get("wing") ?? 1) < SWAP ? from.wing : to.wing;
  return {
    nodes,
    wide: (isWide(from) ? 1 - widening : 0) + (isWide(to) ? widening : 0),
    carbon: wing === "v2-cfrp",
    lamps: { headlights: flicker(at.get("headlights") ?? 1), taillights: flicker(at.get("taillights") ?? 1) },
    bob,
  };
}

/** Leva o carro de uma montagem à outra. Um pedido novo pula para o fim do anterior. */
export class Installer {
  private from: Build;
  private to: Build;
  private steps: Step[] = [];
  private t = 0;

  constructor(build: Build) {
    this.from = this.to = build;
  }
  get busy(): boolean {
    return this.steps.length > 0;
  }
  go(build: Build, cut = false): void {
    this.from = cut ? build : this.to;
    this.to = build;
    this.t = 0;
    this.steps = plan(this.from, this.to);
  }
  tick(delta: number): Pose {
    this.t += Math.min(delta, MAX_FRAME);
    if (this.busy && this.t >= duration(this.steps)) {
      this.steps = [];
      this.from = this.to;
    }
    return pose(this.from, this.to, this.t, this.steps);
  }
}
