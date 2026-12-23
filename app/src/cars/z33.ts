import type { Build } from "../build/catalog";
import type { CarSpec } from "./types";

const wheels = (prefix: string) => ["fl", "fr", "rl", "rr"].map((w) => prefix + w);
const KIT: Build = { bumper: "lb", hood: "lb", fenders: "lb", tail: "lb", wing: "lb" };

/** Nissan 350Z com o kit LB-WORKS Z33. */
export const Z33 = {
  id: "z33",
  code: "z33",
  name: "350Z",
  chassis: "Z33",
  number: "33",
  decalAt: [0.6, 0.58],
  note: "O kit do site não inclui o difusor dianteiro nem os laterais, vendidos à parte. A segunda opção soma os dois.",

  // dólares inteiros, sem frete, pintura, instalação ou impostos
  source: { url: "https://libertywalk.co.jp/bodykit/lb-works-nissan-z33/", readOn: "22/12/2026" },
  slots: [
    { id: "bumper", label: "Para-choque", options: [{ id: "lb", code: "zb", label: "Para-choque dianteiro LB", material: "FRP", price: 740 }] },
    { id: "splitter", label: "Difusor dianteiro", options: [{ id: "lb", code: "zf", label: "Difusor dianteiro LB", material: "FRP", price: 605 }] },
    { id: "hood", label: "Capô", options: [{ id: "lb", code: "zh", label: "Capô com dutos LB", material: "FRP", price: 1080 }] },
    // os dianteiros custam 810; os largos, sem preço avulso, são o que falta para os 5.860 do kit
    { id: "fenders", label: "Para-lamas", options: [{ id: "lb", code: "zl", label: "Para-lamas largos LB", material: "FRP", price: 810 + 1950, kitOnly: "o site só vende os alargadores no kit. O valor é o do kit menos as outras peças." }] },
    { id: "sides", label: "Difusores laterais", options: [{ id: "lb", code: "zs", label: "Difusores laterais LB", material: "FRP", price: 702 }] },
    { id: "tail", label: "Traseira", options: [{ id: "lb", code: "zr", label: "Para-choque traseiro LB", material: "FRP", price: 740 }] },
    { id: "wing", label: "Asa", options: [{ id: "lb", code: "zg", label: "Asa LB", material: "FRP", price: 540 }] },
    { id: "wheels", label: "Rodas", options: [{ id: "se-6r", code: "zw", label: "LB-WORKS Forged SE-6R", price: 11600 }] },
    {
      id: "suspension",
      label: "Suspensão",
      options: [{ id: "d2", code: "za", label: "Suspensão a ar D2", price: 4800, estimated: "a página do 350Z não lista suspensão. O valor é o da suspensão do Skyline." }],
    },
  ],
  kits: [
    { id: "lb", label: "LB-WORKS Z33", about: "sem difusores", code: "zk", parts: { ...KIT, splitter: undefined, sides: undefined } },
    { id: "lb-d", label: "LB-WORKS Z33", about: "com difusores", code: "zd", parts: { ...KIT, splitter: "lb", sides: "lb" } },
  ],
  thumbs: "thumbs/z33",
  rim: "c3c7cc",

  // modelos/blender/clearance_r34.py, com as duas rodas. Com o kit, menos o que a carroceria
  // inclinada toma do arco: o teste "inclinado" de z33.test.ts reprova se faltar folga
  travel: {
    stock: [
      [[22, 22, 22, 20, 20], [16, 12, 12, 12, 12], [14, 10, 2, 2, 2], [6, 6, 6, -8, -8], [-4, -4, -4, -4, -12]],
      [[38, 36, 36, 36, 34], [28, 28, 26, 26, 26], [20, 20, 20, 16, 16], [12, 12, 12, 12, 6], [2, 2, 2, 2, 2]],
    ],
    wide: [
      [[74, 72, 72, 70, 70], [64, 64, 62, 62, 62], [58, 56, 54, 54, 54], [52, 50, 46, 46, 46], [42, 42, 40, 38, 38]],
      [[68, 68, 66, 66, 66], [64, 62, 62, 60, 60], [60, 56, 54, 52, 52], [50, 50, 50, 48, 44], [44, 42, 42, 44, 40]],
    ],
  },
  camber: { stock: 2, wide: 8 },
  wideHint: "Com os para-lamas largos, o carro desce bem mais.",

  model: "z33.glb",
  nodes: {
    bumper: { stock: ["bumper_front_stock"], lb: ["bumper_front_lb"] },
    splitter: { stock: [], lb: ["front_diffuser_lb"] },
    hood: { stock: ["hood"], lb: ["hood_lb"] },
    fenders: { stock: ["arches_stock", "bumper_edge_stock"], lb: ["fenders_lb", "flares_front_lb", "flares_front_fit"] },
    sides: { stock: [], lb: ["side_diffuser_lb"] },
    tail: { stock: ["bumper_rear_stock"], lb: ["bumper_rear_lb"] },
    wing: { stock: [], lb: ["wing_lb"] },
    wheels: { stock: wheels("wheel_"), "se-6r": wheels("wheel_lb_") },
    suspension: { stock: [], d2: [] },
  },
  // o alargador da frente muda com o para-choque; a beirada do de fábrica não serve ao do kit
  fits: { flares_front_lb: ["bumper", "lb"], flares_front_fit: ["bumper", "stock"], bumper_edge_stock: ["bumper", "stock"] },
  shell: ["body", "door_l", "door_r", "glass_l", "glass_r", "headlights_stock", "taillights_stock", "fenders_front_stock", "exhaust_stock"],
  // sem motor no modelo de origem, o capô não abre; a tampa traseira é uma peça só com o teto
  inside: ["interior"],
  openings: ["door_l", "door_r", "window_l", "window_r"],
  size: { axle: 1.325, track: 0.7, radius: 0.334, inset: 0 },
  plate: [0, 0.67, -2.2],
  spots: {
    door_l: { at: [0.93, 0.7, -0.35], faces: [1, 0, 0] },
    door_r: { at: [-0.93, 0.7, -0.35], faces: [-1, 0, 0] },
    window_l: { at: [0.72, 1.08, -0.05], faces: [1, 0.2, 0] },
    window_r: { at: [-0.72, 1.08, -0.05], faces: [-1, 0.2, 0] },
    headlights: { at: [0.66, 0.68, 1.78], faces: [0.35, 0.25, 0.9] },
    taillights: { at: [0.6, 0.84, -1.95], faces: [0.35, 0.05, -0.9] },
  },
  views: {
    wheels: { target: [0.7, 0.42, 0.85], from: [1, 0.1, 0.42], width: 1.15, height: 0.75, depth: 0.6 },
    plate: { target: [0, 0.62, -2.15], from: [0.12, 0.12, -1], width: 0.8, height: 0.5, depth: 0.3 },
  },
} satisfies CarSpec;
