import type { Build } from "../build/catalog";
import type { CarSpec } from "./types";

const wheels = (prefix: string) => ["fl", "fr", "rl", "rr"].map((w) => prefix + w);
const KIT: Build = { bumper: "lb", diffuser: "lb", fenders: "lb" };
export const PRESETS = {
  kit1: { ...KIT, wing: "v1" },
  kit2: { ...KIT, wing: "v2-frp" },
  kit2c: { ...KIT, wing: "v2-cfrp" },
} satisfies Record<string, Build>;

/** Nissan GT-R R35 com o LB-WORKS type 1. */
export const GTR = {
  id: "gtr",
  name: "GT-R",
  chassis: "R35",
  number: "35",
  decalAt: [0.55, 0.55],

  // dólares inteiros, sem frete, pintura, instalação ou impostos
  source: { url: "https://libertywalk.co.jp/bodykit/nissan-r35-gtr/", readOn: "22/12/2026" },
  slots: [
    { id: "bumper", label: "Para-choque", options: [{ id: "lb", code: "fb", label: "Para-choque dianteiro LB", material: "FRP", price: 4850 }] },
    { id: "diffuser", label: "Difusor", options: [{ id: "lb", code: "rd", label: "Difusor traseiro LB", material: "FRP", price: 2850 }] },
    {
      id: "wing",
      label: "Asa",
      options: [
        { id: "v1", code: "w1", label: "Asa ver.1", material: "FRP", price: 4300, raceOnly: true },
        { id: "v2-frp", code: "w2", label: "Asa ver.2", material: "FRP", price: 2580, raceOnly: true },
        { id: "v2-cfrp", code: "w2c", label: "Asa ver.2", material: "CFRP", price: 3580, raceOnly: true },
      ],
    },
    // não existe avulso no site: é o preço do kit menos as outras peças
    { id: "fenders", label: "Para-lamas", options: [{ id: "lb", code: "wf", label: "Para-lamas largos LB", material: "FRP", price: 3500, kitOnly: "o site só vende esta peça no kit." }] },
    { id: "headlights", label: "Faróis", options: [{ id: "alpharex", code: "hl", label: "Faróis AlphaRex", material: "LED", price: 4400 }] },
    { id: "taillights", label: "Lanternas", options: [{ id: "alpharex", code: "tl", label: "Lanternas AlphaRex", material: "LED", price: 2530 }] },
    { id: "wheels", label: "Rodas", options: [{ id: "se-f1m", code: "sw", label: "LB-WORKS Forged SE-F1M, aro 20", price: 12700 }] },
    { id: "suspension", label: "Suspensão", options: [{ id: "d2", code: "as", label: "Suspensão a ar D2", price: 5800 }] },
    { id: "exhaust", label: "Escape", options: [{ id: "fi", code: "ex", label: "Fi Exhaust Race Version", material: "SUS", price: 9400 }] },
  ],
  kits: [
    { id: "kit1", label: "Kit ver.1", about: "com asa alta", parts: PRESETS.kit1 },
    { id: "kit2", label: "Kit ver.2", about: "com asa rente", parts: PRESETS.kit2 },
  ],
  thumbs: "thumbs",
  rim: "17181a",

  // medido no modelo 3D com as duas rodas
  travel: {
    stock: [
      [[60, 35, 30, 25, 20], [75, 45, 30, 20, 20], [75, 70, 35, 20, 15], [70, 65, 55, 30, 15], [65, 60, 60, 40, 20]],
      Array.from({ length: 5 }, () => [100, 100, 100, 100, 100]),
    ],
    wide: [
      [[85, 85, 85, 80, 60], [80, 80, 80, 80, 75], [80, 75, 75, 75, 75], [70, 75, 75, 75, 70], [65, 70, 70, 75, 70]],
      [[100, 100, 85, 55, 45], [100, 100, 85, 80, 50], [100, 100, 90, 75, 70], [100, 95, 85, 75, 70], [100, 90, 80, 75, 65]],
    ],
  },
  camber: { stock: 8, wide: 8 },
  wideHint: "Com os para-lamas largos, a frente desce mais.",

  model: "gtr.glb",
  nodes: {
    bumper: { stock: ["bumper_front_stock"], lb: ["bumper_front_lb"] },
    diffuser: { stock: [], lb: ["diffuser_lb"] },
    wing: { stock: ["wing_stock"], v1: ["wing_v1"], "v2-frp": ["wing_v2"], "v2-cfrp": ["wing_v2"] },
    fenders: { stock: ["arches_stock"], lb: ["fenders_lb"] },
    headlights: { stock: ["headlights_stock"], alpharex: ["headlights_lb"] },
    taillights: { stock: ["taillights_stock"], alpharex: ["taillights_lb"] },
    wheels: { stock: wheels("wheel_"), "se-f1m": wheels("wheel_lb_") },
    suspension: { stock: [], d2: [] },
    exhaust: { stock: ["exhaust_stock"], fi: ["exhaust_lb"] },
  },
  shell: ["body", "door_l", "door_r", "hood", "trunk", "glass_l", "glass_r"],
  inside: ["interior", "engine"],
  // o modelo punha o pneu 4 cm para fora do para-lama largo: `inset` o deixa rente
  size: { axle: 1.39, track: 0.85, radius: 0.372, inset: 0.043 },
  plate: [0, 0.6, -2.356],
  openings: ["door_l", "door_r", "hood", "trunk", "window_l", "window_r"],
  spots: {
    door_l: { at: [0.95, 0.74, -0.42], faces: [1, 0, 0] },
    door_r: { at: [-0.95, 0.74, -0.42], faces: [-1, 0, 0] },
    hood: { at: [0, 0.89, 1.55], faces: [0, 0.6, 0.8] },
    trunk: { at: [0, 1.0, -2.2], faces: [0, 0.3, -0.95] },
    window_l: { at: [0.74, 1.1, 0.12], faces: [1, 0.2, 0] },
    window_r: { at: [-0.74, 1.1, 0.12], faces: [-1, 0.2, 0] },
    headlights: { at: [0.7, 0.7, 1.86], faces: [0.35, 0.25, 0.9] },
    taillights: { at: [0.64, 0.9, -2.14], faces: [0.25, 0.05, -0.95] },
  },
} satisfies CarSpec;
