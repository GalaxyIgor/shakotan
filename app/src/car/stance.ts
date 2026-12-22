import { Quaternion, Vector3 } from "three";
import type { Stance } from "../build/tune";
import { CARS } from "../cars";

const GTR = CARS[0].size;
const TREAD = 0.12; // metade da largura da banda de rodagem
export const INSET = GTR.inset;
const UP = new Vector3(0, 0, 1);
const SIDE = new Vector3(1, 0, 0);

export const LEVEL: Stance = { drop: [0, 0, 0, 0], camber: [0, 0], offset: [0, 0] };

/** Altura e inclinação da carroceria sobre as quatro rodas. Ela é rígida: nunca fica abaixo do pedido em nenhuma. */
export function seat([fl, fr, rl, rr]: number[], { axle, track } = GTR): { y: number; tilt: Quaternion } {
  const pitch = Math.asin((fl + fr - rl - rr) / 4000 / axle);
  const roll = Math.asin((fr + rr - fl - rl) / 4000 / track);
  const twist = Math.abs(fl - fr - rl + rr) / 4000;
  const tilt = new Quaternion().setFromAxisAngle(SIDE, pitch).premultiply(new Quaternion().setFromAxisAngle(UP, roll));
  return { y: -(fl + fr + rl + rr) / 4000 + twist, tilt };
}

/** Roda inclinada, apoiada na borda de dentro do pneu. `side` é +1 na esquerda. */
export function lean(degrees: number, side: number, { radius } = GTR): { rise: number; turn: Quaternion } {
  const a = (degrees * Math.PI) / 180;
  return { rise: radius * (Math.cos(a) - 1) + TREAD * Math.sin(a), turn: new Quaternion().setFromAxisAngle(UP, side * a) };
}

const MAX_FRAME = 0.05;
const flat = (s: Stance) => [...s.drop, ...s.camber, ...s.offset];

/** Leva a postura atual até a pedida, desacelerando no fim, como bolsa de ar esvaziando. */
export class Glide {
  private now: number[];
  private to: number[];
  constructor(s: Stance) {
    this.now = this.to = flat(s);
  }
  get busy(): boolean {
    return this.now !== this.to;
  }
  get stance(): Stance {
    return { drop: this.now.slice(0, 4), camber: this.now.slice(4, 6), offset: this.now.slice(6) };
  }
  go(s: Stance, cut = false): void {
    this.to = flat(s);
    if (cut) this.now = this.to;
  }
  tick(delta: number): void {
    const k = 1 - Math.exp(-Math.min(delta, MAX_FRAME) * 5);
    const next = this.now.map((v, i) => v + (this.to[i] - v) * k);
    this.now = next.every((v, i) => Math.abs(v - this.to[i]) < 0.05) ? this.to : next;
  }
}
