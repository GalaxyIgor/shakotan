import type { CarSpec } from "../cars";
import { STAGE_IDS, type StageId } from "./stages/stages";
import type { View } from "./views";

type V3 = View["position"];
/** Uma tomada do modo descanso. `at` recebe o carro e o momento, de 0 a 1. */
type Take = { id: string; seconds: number; /** Abertura da lente em tela larga, em graus. */ fov: number; at: (car: CarSpec, t: number) => View };

const mix = (a: V3, b: V3, t: number) => a.map((v, i) => v + (b[i] - v) * t) as V3;
/** Câmera em linha reta, de um ponto a outro. */
const slide = (from: V3, to: V3, look: V3, lookTo = look) => (_: CarSpec, t: number): View => ({ position: mix(from, to, t), target: mix(look, lookTo, t) });
/** Câmera em volta do carro. Ângulos em graus: 0 é a frente, 90 o lado esquerdo do carro, 180 a traseira. */
const circle = (from: number, to: number, radius: number, height: number, look: V3) => (_: CarSpec, t: number): View => {
  const a = ((from + (to - from) * t) * Math.PI) / 180;
  return { position: [Math.sin(a) * radius, height, Math.cos(a) * radius], target: look };
};
/** Câmera perto de um detalhe: as distâncias contam a partir dele. */
const near = (spot: (car: CarSpec) => V3, from: V3, to: V3) => (car: CarSpec, t: number): View => {
  const target = spot(car);
  return { target, position: mix(from, to, t).map((v, i) => v + target[i]) as V3 };
};
const mirror = ([x, y, z]: V3): V3 => [-x, y, z];

/**
 * Em corte seco e velocidade constante, alternando plano aberto e detalhe.
 * A câmera fica na área em que nenhum cenário tem obstáculo nem esconde peças: reel.test.ts confere.
 */
export const TAKES: Take[] = [
  { id: "wide", seconds: 7, fov: 42, at: slide([4.2, 0.5, 5.4], [3.3, 1.2, 6.1], [0, 0.6, 0]) },
  { id: "wheel", seconds: 5, fov: 30, at: near(({ size }) => [size.track, size.radius, size.axle], [1.5, 0.05, 1.4], [1.7, -0.05, 0.1]) },
  { id: "nose", seconds: 6, fov: 32, at: slide([-1.7, 0.22, 5.6], [-0.7, 0.3, 4.5], [0, 0.55, 1.4]) },
  { id: "tail-rise", seconds: 6, fov: 40, at: slide([-1.4, 0.25, -4.8], [-0.9, 2.3, -4.8], [0, 0.7, -1.3]) },
  { id: "headlight", seconds: 5, fov: 26, at: near(({ spots }) => spots.headlights!.at, [1.1, 0.02, 1.6], [0.15, 0.12, 1.9]) },
  { id: "orbit-front", seconds: 7, fov: 46, at: circle(-30, -95, 4.25, 0.45, [0, 0.55, 0]) },
  { id: "wing", seconds: 5, fov: 32, at: near(({ spots }) => mirror(spots.taillights!.at), [-1.7, 0.75, -1.5], [-0.3, 0.6, -2.1]) },
  { id: "pass", seconds: 7, fov: 40, at: slide([3.6, 0.6, 3.6], [3.6, 0.6, -3.4], [0, 0.6, 1.5], [0, 0.6, -1.5]) },
  { id: "taillight", seconds: 5, fov: 28, at: near(({ spots }) => spots.taillights!.at, [1.2, -0.1, -1.4], [0.2, 0.05, -1.9]) },
  { id: "high", seconds: 7, fov: 46, at: slide([2.6, 3.35, 4.4], [-2.6, 3.35, 4.4], [0, 0.5, 0.45]) },
  { id: "orbit-rear", seconds: 7, fov: 42, at: circle(100, 160, 4.25, 0.5, [0, 0.6, 0]) },
];
/** Sem divisor comum com o total de tomadas: a cada volta, cada cenário recebe outros ângulos. */
export const TAKES_PER_STAGE = 5;

/** A tomada de número `n` do passeio, que não tem fim. */
export const takeAt = (n: number): Take => TAKES[n % TAKES.length];
export const shootAt = (take: Take, car: CarSpec, t: number): View => take.at(car, t);
export const stageFor = (n: number, first: StageId): StageId => STAGE_IDS[(STAGE_IDS.indexOf(first) + Math.floor(n / TAKES_PER_STAGE)) % STAGE_IDS.length];

const [FULL, WIDEST] = [1.5, 72];
/** Em tela estreita a lente abre, em vez de a câmera se afastar: assim ela não sai da garagem. */
export function lensFor(fov: number, aspect: number): number {
  const half = Math.tan((fov * Math.PI) / 360) * Math.max(1, FULL / aspect) ** 0.7;
  return Math.min(WIDEST, (Math.atan(half) * 360) / Math.PI);
}
