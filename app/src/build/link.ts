import { carOf, CARS, factory, type CarSpec } from "../cars";
import type { Build } from "./build";
import { readTune, tidy, TUNE_IDS, TUNES } from "./tune";

const VERSION = 1;
const partsOf = (car: CarSpec) => new Map(car.slots.flatMap((s) => s.options.map((o) => [o.code, { id: s.id, value: o.id }] as const)));

/** Montagem como `1.fb.w2.pc4101c` ou `1.r34.ek`: versão, carro e um código por peça e por ajuste. O GT-R não leva código de carro e, original, não gera texto. */
export function encode(build: Build): string {
  const car = carOf(build);
  const parts = car.slots.flatMap((s) => s.options.filter((o) => o.id === build[s.id]).map((o) => o.code));
  const codes = [...(car.code ? [car.code] : []), ...parts, ...TUNE_IDS.flatMap((t) => (build[t] ? [TUNES[t].prefix + build[t]] : []))];
  return codes.length ? [VERSION, ...codes].join(".") : "";
}

/** Endereço completo desta página com a montagem. */
export function shareUrl(build: Build): string {
  const { origin, pathname, search } = window.location;
  const code = encode(build);
  return origin + pathname + search + (code && `#${code}`);
}

/** Abre o que reconhece. `dropped` traz o que ficou de fora; `newer`, se o link é de uma versão futura. */
export function decode(hash: string): { build: Build; dropped: string[]; newer: boolean } {
  let text = hash;
  try {
    text = decodeURIComponent(hash);
  } catch {
    // endereço com % solto: segue com o texto cru
  }
  const tokens = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const version = /^\d+$/.test(tokens[0] ?? "") ? Number(tokens.shift()) : VERSION;

  const car = CARS.find((c) => c.code && c.code === tokens.find((t) => CARS.some((x) => x.code === t))) ?? CARS[0];
  const parts = partsOf(car);
  const build: Build = factory(car);
  const dropped: string[] = [];
  for (const code of tokens) {
    if (code === car.code) continue;
    const hit = parts.get(code) ?? readTune(code);
    if (!hit || (build[hit.id] && build[hit.id] !== hit.value)) dropped.push(code);
    else build[hit.id] = hit.value;
  }
  return { build: tidy(build), dropped, newer: version > VERSION };
}
