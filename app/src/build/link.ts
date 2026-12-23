import { carOf, CARS, factory, type CarSpec } from "../cars";
import type { Build } from "./build";
import type { SlotId, TuneId } from "./catalog";
import { readTune, tidy, TUNE_IDS, TUNES } from "./tune";

const VERSION = 1;
type Part = { id: SlotId | TuneId; value: string };
/** O que cada código instala. O de um kit, dos links antigos, vale por todas as peças dele. */
const partsOf = (car: CarSpec) =>
  new Map<string, Part[]>([
    ...car.slots.flatMap((s) => s.options.map((o) => [o.code, [{ id: s.id, value: o.id }]] as [string, Part[]])),
    ...car.kits.flatMap(({ code, parts }) => (code ? [[code, Object.entries(parts).flatMap(([id, value]) => (value ? [{ id: id as SlotId, value }] : []))] as [string, Part[]]] : [])),
  ]);

/** Montagem como `1.fb.w2.pc4101c` ou `1.r34.eb.eh`: versão, carro e um código por peça e por ajuste. O GT-R não leva código de carro e, original, não gera texto. */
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
    const tune = readTune(code);
    const hits = parts.get(code) ?? (tune ? [tune] : []);
    if (!hits.length || hits.some((h) => build[h.id] && build[h.id] !== h.value)) dropped.push(code);
    else for (const h of hits) build[h.id] = h.value;
  }
  return { build: tidy(build), dropped, newer: version > VERSION };
}
