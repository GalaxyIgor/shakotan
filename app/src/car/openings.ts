import type { SlotId } from "../build/catalog";
import { CARS } from "../cars";
import type { Lights } from "./lamps";
import { nodeSlot } from "./parts";

export type OpeningId = "door_l" | "door_r" | "hood" | "trunk" | "window_l" | "window_r";
export type Amounts = Record<OpeningId, number>;

/** `node`: a peça que se move. `carries`: peças presas na parte móvel. `reveals`: o que só vale desenhar com ela aberta. Cada carro diz quais ele tem. */
export const OPENINGS: Record<OpeningId, { node: string; open: string; close: string; carries: string[]; reveals: string }> = {
  door_l: { node: "door_l", open: "Abrir porta esquerda", close: "Fechar porta esquerda", carries: ["glass_l"], reveals: "interior" },
  door_r: { node: "door_r", open: "Abrir porta direita", close: "Fechar porta direita", carries: ["glass_r"], reveals: "interior" },
  hood: { node: "hood", open: "Abrir capô", close: "Fechar capô", carries: [], reveals: "engine" },
  trunk: { node: "trunk", open: "Abrir porta-malas", close: "Fechar porta-malas", carries: ["wing_stock", "wing_v1", "wing_v2"], reveals: "" },
  window_l: { node: "glass_l", open: "Baixar vidro esquerdo", close: "Subir vidro esquerdo", carries: [], reveals: "interior" },
  window_r: { node: "glass_r", open: "Baixar vidro direito", close: "Subir vidro direito", carries: [], reveals: "interior" },
};
export const OPENING_IDS = Object.keys(OPENINGS) as OpeningId[];
export const CLOSED: Amounts = { door_l: 0, door_r: 0, hood: 0, trunk: 0, window_l: 0, window_r: 0 };

/** Partes que giram numa dobradiça; os vidros deslizam. */
export const HINGED: OpeningId[] = ["door_l", "door_r", "hood", "trunk"];
export const windowOf = (node: string) => (["window_l", "window_r"] as const).find((id) => OPENINGS[id].node === node);

/** Dobradiça que leva este nó junto, se houver. */
export function openingOf(node: string): OpeningId | undefined {
  return HINGED.find((id) => id === node || OPENINGS[id].carries.includes(node));
}

/** Segundos de ponta a ponta. O vidro elétrico é mais lento que uma porta. */
const time = (id: OpeningId) => (id.startsWith("window") ? 1.6 : 0.75);
const MAX_FRAME = 0.05;
const ease = (t: number) => t * t * (3 - 2 * t);

/** Quanto cada parte está aberta, de 0 a 1. Mudar de ideia no meio volta dali mesmo. */
export class Hinges {
  private t: Amounts = { ...CLOSED };
  private target: Amounts = { ...CLOSED };

  get amounts(): Amounts {
    return Object.fromEntries(OPENING_IDS.map((id) => [id, ease(this.t[id])])) as Amounts;
  }
  get busy(): boolean {
    return OPENING_IDS.some((id) => this.t[id] !== this.target[id]);
  }
  go(open: ReadonlySet<OpeningId>, cut = false): void {
    for (const id of OPENING_IDS) {
      this.target[id] = open.has(id) ? 1 : 0;
      if (cut) this.t[id] = this.target[id];
    }
  }
  tick(delta: number): void {
    for (const id of OPENING_IDS) {
      const step = Math.min(delta, MAX_FRAME) / time(id);
      const left = this.target[id] - this.t[id];
      this.t[id] = Math.abs(left) <= step ? this.target[id] : this.t[id] + Math.sign(left) * step;
    }
  }
}

export type PickAction = { open: OpeningId } | { lights: keyof Lights } | { section: SlotId } | null;

/** Resultado de tocar numa parte do carro. */
export function pickAction(node: string, car = CARS[0]): PickAction {
  if (node.startsWith("headlights")) return { lights: "headlights" };
  if (node.startsWith("taillights")) return { lights: "taillights" };
  const opening = car.openings.find((id) => OPENINGS[id].node === node);
  if (opening) return { open: opening };
  const slot = nodeSlot(node, car);
  return slot ? { section: slot } : null;
}
