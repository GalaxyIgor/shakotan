import { carOf } from "../cars";
import type { Build, Option, SlotId } from "./catalog";
import { tidy, TUNE_IDS } from "./tune";

export type { Build };
export type Line = { slot: SlotId; label: string; material?: string; price: number; estimated: boolean; why?: string; raceOnly: boolean };

function find(build: Build, slot: SlotId, id: string): Option | undefined {
  return carOf(build).slots.find((s) => s.id === slot)?.options.find((o) => o.id === id);
}

/** Troca a opção de uma posição; `null` volta ao original. */
export function choose(build: Build, slot: SlotId, option: string | null): Build {
  if (option !== null && !find(build, slot, option)) throw new Error(`Opção inexistente em ${slot}: ${option}`);
  const { [slot]: _, ...rest } = build;
  return option === null ? tidy(rest) : { ...rest, [slot]: option };
}

/** O kit do site: para-choque, difusor, para-lamas e qualquer asa. */
export function kitComplete(build: Build): boolean {
  return Boolean(build.bumper && build.diffuser && build.fenders && build.wing);
}

export function summary(build: Build): Line[] {
  return carOf(build).slots.flatMap((slot) => {
    const id = build[slot.id];
    const option = id && find(build, slot.id, id);
    if (!option) return [];
    const { label, material, price, raceOnly = false } = option;
    const why = option.estimated ?? (slot.id === "fenders" && !kitComplete(build) ? "o site só vende esta peça no kit." : undefined);
    return [{ slot: slot.id, label, material, price, raceOnly, estimated: Boolean(why), why }];
  });
}

export function total(build: Build): number {
  return summary(build).reduce((sum, line) => sum + line.price, 0);
}

export function sameBuild(a: Build, b: Build): boolean {
  return a.car === b.car && carOf(a).slots.every((s) => a[s.id] === b[s.id]) && TUNE_IDS.every((t) => a[t] === b[t]);
}

export function formatPrice(value: number): string {
  return `US$ ${value.toLocaleString("en-US")}`;
}
