import { carOf, type CarSpec } from "../cars";
import type { Build, TuneId } from "./catalog";

/** Ajustes sem preço. Cada valor é um texto curto: no link, o prefixo e o valor formam um código. */
export const TUNES: Record<TuneId, { prefix: string; valid: RegExp }> = {
  paint: { prefix: "p", valid: /^[0-9a-f]{6}$/ },
  finish: { prefix: "f", valid: /^[mt]$/ },
  rim: { prefix: "r", valid: /^[0-9a-f]{6}$/ },
  decals: { prefix: "d", valid: /^(?=.)1?2?3?4?$/ },
  plate: { prefix: "n0", valid: /^[a-z0-9]{1,7}$/ },
  height: { prefix: "h", valid: /^(0\d\d|100){4}$/ }, // mm abaixo do original: fe, fd, te, td
  camber: { prefix: "b", valid: /^([0-7]\d|80){2}$/ }, // décimos de grau: frente, traseira
  offset: { prefix: "o", valid: /^([0-3]\d|40){2}$/ }, // mm, com 20 no meio: frente, traseira
  air: { prefix: "ar", valid: /^1$/ }, // sem ar nas bolsas
};
export const TUNE_IDS = Object.keys(TUNES) as TuneId[];

export function readTune(code: string): { id: TuneId; value: string } | undefined {
  for (const id of TUNE_IDS) {
    const { prefix, valid } = TUNES[id];
    if (code.startsWith(prefix) && valid.test(code.slice(prefix.length))) return { id, value: code.slice(prefix.length) };
  }
}

export type Tint = { hex: string; label: string };
/** A primeira de cada lista é a de fábrica. */
export const PAINTS: Tint[] = [
  { hex: "e9eaec", label: "Branco" }, { hex: "b3b7bc", label: "Prata" }, { hex: "5d6268", label: "Cinza" }, { hex: "0b0c0e", label: "Preto" },
  { hex: "c4101c", label: "Vermelho" }, { hex: "f05a12", label: "Laranja" }, { hex: "f2c010", label: "Amarelo" }, { hex: "86c814", label: "Verde-limão" },
  { hex: "0f5b3a", label: "Verde" }, { hex: "1746b4", label: "Azul" }, { hex: "4a1f8c", label: "Roxo" }, { hex: "e86aa6", label: "Rosa" },
];
export const RIMS: Tint[] = [
  { hex: "17181a", label: "Preto" }, { hex: "4c5056", label: "Grafite" }, { hex: "c3c7cc", label: "Prata" }, { hex: "eeeeec", label: "Branco" },
  { hex: "8a5a2b", label: "Bronze" }, { hex: "c9972e", label: "Dourado" }, { hex: "c4101c", label: "Vermelho" },
];
export const FINISHES: { id: string | null; label: string; about: string }[] = [
  { id: null, label: "Brilho", about: "verniz liso" },
  { id: "m", label: "Fosco", about: "sem reflexo" },
  { id: "t", label: "Metálico", about: "reflexo de metal" },
];
/** O número muda com o carro; ver decalName. */
export const DECALS = [
  { id: "1", label: "Número", about: "portas e capô" },
  { id: "2", label: "Faixas", about: "da frente à tampa" },
  { id: "3", label: "Cortes", about: "atrás das portas" },
  { id: "4", label: "車高短", about: "carro rebaixado" },
];
export const decalName = (d: (typeof DECALS)[number], car: CarSpec) => (d.id === "1" ? `${d.label} ${car.number}` : d.label);

export function toggleDecal(on: string | undefined, id: string): string | undefined {
  const next = DECALS.map((d) => d.id).filter((d) => (d === id) !== Boolean(on?.includes(d)));
  return next.join("") || undefined;
}

/** Preto em carro claro, branco em carro escuro. */
export function inkOf(paint: string = PAINTS[0].hex): string {
  const [r, g, b] = [0, 2, 4].map((i) => (parseInt(paint.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? "#0a0a0b" : "#f4f4f2";
}

/** `drop`: mm abaixo do original em fe, fd, te, td. `camber`: graus. `offset`: mm para fora. Os dois últimos por eixo. */
export type Stance = { drop: number[]; camber: number[]; offset: number[] };
export const RIDE = 50;
export const MAX_CAMBER = 8;
export const MAX_OFFSET = 20;

const MARGIN = 5;
/** Tem os para-lamas largos? */
export const isWide = (build: Build) => Boolean(build.fenders);
export const maxCamber = (build: Build) => carOf(build).camber[isWide(build) ? "wide" : "stock"];
/** Cor de fábrica das rodas que estão no carro. */
export const factoryRim = (build: Build) => (build.wheels ? RIMS[0].hex : carOf(build).rim);

const digits = (text: string, size: number) => text.match(new RegExp(`.{${size}}`, "g"))!.map(Number);
const write = (values: number[], size: number) => values.map((v) => String(v).padStart(size, "0")).join("");
const wheels = (b: Build) => ({ camber: digits(b.camber ?? "0000", 2).map((v) => Math.min(v / 10, maxCamber(b))), offset: digits(b.offset ?? "2020", 2).map((v) => v - MAX_OFFSET) });

/** Quanto o eixo desce, em mm, sem o pneu furar a lataria: 0 é a frente, 1 a traseira. */
function tyreLimit(build: Build, axle: number): number {
  const { camber, offset } = wheels(build);
  const table = carOf(build).travel[isWide(build) ? "wide" : "stock"][axle];
  const [row, col] = [camber[axle] / 2, (offset[axle] + MAX_OFFSET) / 10];
  const rows = [Math.floor(row), Math.ceil(row)];
  const tip = isWide(build) ? carOf(build).ground?.[axle] : undefined;
  const beside = tip && !build[tip.slot] ? rows.map((r) => tip.stock.tyre[r]) : [];
  const measured = Math.min(...beside, ...rows.flatMap((r) => [Math.floor(col), Math.ceil(col)].map((c) => table[r][c])));
  return measured - MARGIN;
}

/** Altura pedida, sem passar do pneu na lataria nem das pontas do carro no chão. */
function settle(build: Build, asked: number[]): number[] {
  const drop = asked.map((mm, i) => Math.min(mm, tyreLimit(build, i >> 1)));
  const { ground, size } = carOf(build);
  if (!ground || !isWide(build)) return drop;
  // a ponta fica além do eixo: com o outro eixo mais alto, ela desce mais que a roda
  for (let pass = 0; pass < 3; pass++)
    for (const axle of [1, 0]) {
      const { slot, stock, lb } = ground[axle];
      const { clear, reach } = build[slot] ? lb : stock;
      const lever = (reach - size.axle) / (2 * size.axle);
      const other = Math.min(drop[2 - axle * 2], drop[3 - axle * 2]);
      const max = Math.floor((clear - MARGIN + other * lever) / (1 + lever));
      for (const i of [axle * 2, axle * 2 + 1]) drop[i] = Math.min(drop[i], max);
    }
  return drop;
}
const askedOf = (b: Build) => (b.air ? [999, 999, 999, 999] : b.height ? digits(b.height, 3) : [RIDE, RIDE, RIDE, RIDE]);

/** Limite do eixo com o outro onde está: 0 é a frente, 1 a traseira. */
export function maxDrop(build: Build, axle: number): number {
  return settle(build, askedOf(build).map((mm, i) => (i >> 1 === axle ? 999 : mm)))[axle * 2];
}

export function stanceOf(build: Build): Stance {
  return { drop: build.suspension ? settle(build, askedOf(build)) : [0, 0, 0, 0], ...wheels(build) };
}

/** Altura pedida, em mm abaixo do original. Baixar o carro exige a suspensão a ar. */
export function setHeight(build: Build, which: number[], mm: number): Build {
  const drop = stanceOf({ ...build, suspension: "d2", air: undefined }).drop.map((v, i) => (which.includes(i) ? mm : v));
  return { suspension: "d2", air: undefined, height: write(drop, 3) };
}

export function pair(build: Build, id: "camber" | "offset", axle: number, value: number): Build {
  const now = wheels(build)[id].map((v, i) => (i === axle ? value : v));
  if (now.every((v) => v === 0)) return { [id]: undefined };
  return { [id]: write(now.map((v) => (id === "camber" ? Math.round(v * 10) : v + MAX_OFFSET)), 2) };
}

/** Sem a suspensão a ar, não há altura para guardar. */
export function tidy(build: Build): Build {
  const clean = Object.fromEntries(Object.entries(build).filter(([k, v]) => v !== undefined && (build.suspension || (k !== "height" && k !== "air"))));
  return clean as Build;
}

const nameOf = (list: Tint[], hex: string) => list.find((t) => t.hex === hex)?.label ?? `#${hex}`;
export const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`.replace("-", "−"));
const number = (v: number) => String(v).replace(".", ",");

/** Ajustes em palavras, para a ficha. */
export function tuneSummary(b: Build): [string, string][] {
  const { drop, camber, offset } = stanceOf(b);
  const lines: [string, string | false | undefined][] = [
    ["Pintura", (b.paint || b.finish) && `${nameOf(PAINTS, b.paint ?? PAINTS[0].hex)}, ${FINISHES.find((f) => f.id === (b.finish ?? null))!.label.toLowerCase()}`],
    ["Adesivos", b.decals && DECALS.filter((d) => b.decals!.includes(d.id)).map((d) => decalName(d, carOf(b))).join(", ")],
    ["Placa", b.plate?.toUpperCase()],
    ["Cor da roda", b.rim && nameOf(RIMS, b.rim)],
    ["Altura", b.air ? "arriado" : b.height && (drop[0] === drop[1] && drop[2] === drop[3] ? `−${drop[0]} mm na frente, −${drop[2]} mm atrás` : `frente −${drop[0]} e −${drop[1]} mm, traseira −${drop[2]} e −${drop[3]} mm`)],
    ["Cambagem", b.camber && `${number(camber[0])}° na frente, ${number(camber[1])}° atrás`],
    ["Roda para fora", b.offset && `${signed(offset[0])} mm na frente, ${signed(offset[1])} mm atrás`],
  ];
  return lines.filter((l): l is [string, string] => Boolean(l[1]));
}
