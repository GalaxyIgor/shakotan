import type { CarSpec } from "./types";

const wheels = (prefix: string) => ["fl", "fr", "rl", "rr"].map((w) => prefix + w);

const SPLIT = "a Liberty Walk só vende o kit inteiro, por US$ 26,730. Este valor reparte o do kit na proporção das peças do 350Z.";
/** Para-lama largo ao lado de para-choque de fábrica: a beirada dele está no caminho do pneu. Medido com as duas rodas. */
const SNUG = [85, 82, 78, 74, 70];

/** Nissan Skyline R34 com o LB-ER34 Super Silhouette. */
export const R34 = {
  id: "r34",
  code: "r34",
  name: "Skyline",
  chassis: "R34",
  number: "34",
  decalAt: [0.705, 0.68], // acima do friso da porta
  note: "A Liberty Walk anuncia este kit para o Skyline ER34. Não foi confirmado se ele serve no GT-R R34 (BNR34).",

  // dólares inteiros, sem frete, pintura, instalação ou impostos
  source: { url: "https://libertywalk.co.jp/bodykit/lb-er34-super-silhouette-skyline/", readOn: "22/12/2026" },
  slots: [
    // o site só dá preço para o conjunto, 26.730: a soma destas peças precisa dar isso
    { id: "bumper", label: "Para-choque", options: [{ id: "lb", code: "eb", label: "Para-choque dianteiro LB", material: "FRP", price: 3060, kitOnly: SPLIT }] },
    { id: "hood", label: "Capô", options: [{ id: "lb", code: "eh", label: "Capô LB", material: "FRP", price: 4460, kitOnly: SPLIT }] },
    { id: "fenders", label: "Para-lamas", options: [{ id: "lb", code: "ef", label: "Para-lamas largos e saias LB", material: "FRP", price: 11420, kitOnly: SPLIT }] },
    // juntos: sem o difusor, o escape do kit fica solto; com o para-choque de fábrica, as ponteiras furam o difusor
    { id: "tail", label: "Traseira", options: [{ id: "lb", code: "er", label: "Para-choque traseiro e difusor LB", material: "FRP", price: 5560, kitOnly: SPLIT }] },
    { id: "wing", label: "Asa", options: [{ id: "lb", code: "eg", label: "Asa LB", material: "FRP", price: 2230, kitOnly: SPLIT }] },
    { id: "wheels", label: "Rodas", options: [{ id: "se-f1m", code: "ew", label: "LB-WORKS Forged SE-F1M", price: 10700 }] },
    { id: "suspension", label: "Suspensão", options: [{ id: "d2", code: "ea", label: "Suspensão a ar D2", price: 4800 }] },
  ],
  kits: [{ id: "lb", label: "LB-ER34 Super Silhouette", about: "FRP", code: "ek", parts: { bumper: "lb", hood: "lb", fenders: "lb", tail: "lb", wing: "lb" } }],
  thumbs: "thumbs/r34",
  rim: "c3c7cc",

  // modelos/blender/clearance_r34.py, com as duas rodas
  travel: {
    stock: [
      [[24, 22, 22, 22, 22], [18, 16, 16, 16, 16], [12, 12, 10, 10, 10], [8, 6, 6, 6, 6], [-12, 2, 2, 2, 0]],
      [[26, 26, 26, 26, 26], [20, 20, 20, 20, 20], [14, 14, 14, 14, 14], [8, 8, 8, 8, 8], [-12, 4, 4, 4, 4]],
    ],
    wide: [
      [[110, 110, 110, 110, 110], [104, 104, 104, 104, 104], [98, 98, 98, 98, 98], [92, 92, 92, 92, 92], [88, 88, 88, 88, 88]],
      [[110, 110, 110, 110, 110], [102, 102, 102, 102, 102], [96, 96, 96, 96, 96], [92, 92, 92, 92, 92], [86, 86, 86, 86, 86]],
    ],
  },
  camber: { stock: 6, wide: 8 },
  // lábio do para-choque e, atrás, a ponta do para-choque de fábrica ou as aletas do difusor
  ground: [
    { slot: "bumper", stock: { clear: 104, reach: 2.256, tyre: SNUG }, lb: { clear: 122, reach: 2.488 } },
    { slot: "tail", stock: { clear: 141, reach: 1.808, tyre: SNUG }, lb: { clear: 89, reach: 2.39 } },
  ],
  wideHint: "Com os para-lamas largos, o carro desce bem mais.",

  model: "r34.glb",
  nodes: {
    bumper: { stock: ["bumper_front_stock"], lb: ["bumper_front_lb"] },
    hood: { stock: [], lb: ["hood_lb"] }, // relevos sobre o capô de fábrica
    fenders: { stock: ["fenders_stock"], lb: ["fenders_lb"] },
    tail: { stock: ["bumper_rear_stock", "exhaust_stock"], lb: ["bumper_rear_lb", "diffuser_lb", "exhaust_lb"] },
    wing: { stock: ["wing_stock"], lb: ["wing_lb"] },
    wheels: { stock: wheels("wheel_"), "se-f1m": wheels("wheel_lb_") },
    suspension: { stock: [], d2: [] },
  },
  shell: ["body", "door_l", "door_r", "hood", "trunk", "glass_l", "glass_r", "headlights_stock", "taillights_stock"],
  // o modelo de origem não tem interior nem motor: nada abre
  inside: [],
  openings: [],
  size: { axle: 1.3325, track: 0.8, radius: 0.3266, inset: 0 },
  plate: [0, 0.462, -2.318],
  spots: {
    headlights: { at: [0.62, 0.66, 2.05], faces: [0.35, 0.25, 0.9] },
    taillights: { at: [0.6, 0.84, -2.22], faces: [0.25, 0.05, -0.95] },
  },
  views: {
    wheels: { target: [0.7, 0.42, 0.85], from: [1, 0.1, 0.42], width: 1.15, height: 0.75, depth: 0.6 },
    plate: { target: [0, 0.52, -2.3], from: [0.12, 0.12, -1], width: 0.8, height: 0.5, depth: 0.3 },
  },
} satisfies CarSpec;
