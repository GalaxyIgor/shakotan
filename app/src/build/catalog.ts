import { GTR } from "../cars/gtr";
import type { CarId } from "../cars/types";

export type SlotId = "bumper" | "splitter" | "hood" | "fenders" | "sides" | "tail" | "diffuser" | "wing" | "headlights" | "taillights" | "wheels" | "suspension" | "exhaust";

export type Option = {
  id: string;
  /** Vai no link. Nunca mude nem reaproveite um código já publicado. */
  code: string;
  label: string;
  material?: string;
  price: number;
  /** O site marca como "somente competição, não para vias públicas". */
  raceOnly?: true;
  /** Preço que não está na página deste carro: de onde ele veio. */
  estimated?: string;
  /** O site só vende esta peça no kit: com ele incompleto o preço é estimado, e isto diz de onde veio. */
  kitOnly?: string;
};

export type Slot = { id: SlotId; label: string; options: Option[] };

/** Ajustes que não são peças e não têm preço; ver tune.ts. */
export type TuneId = "paint" | "finish" | "rim" | "decals" | "plate" | "height" | "camber" | "offset" | "air";

/** O que foi escolhido em cada posição e ajuste. Ausente quer dizer original; sem `car`, é o GT-R. */
export type Build = Partial<Record<SlotId | TuneId, string>> & { car?: CarId };

/** Peças do GT-R. As dos outros carros vêm por `carOf(build)`. */
export const SLOTS: Slot[] = GTR.slots;
export { PRESETS } from "../cars/gtr";
