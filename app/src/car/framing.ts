import { Vector3 } from "three";

/** Nova posição ao mudar o tamanho da tela: mesmo ângulo, distância na mesma proporção. */
export function refit(position: Vector3, target: Vector3, ratio: number): Vector3 {
  return position.clone().sub(target).multiplyScalar(ratio).add(target);
}

/** Começo e fim da névoa: sempre atrás do carro, senão ele escurece quando a câmera se afasta. */
export function fogRange(distance: number, [from, to]: [number, number] = [6.6, 30.6]): [number, number] {
  return [distance + from, distance + to];
}

/** Pontos por pixel da tela. `most` é o teto do aparelho; `tries`, quantas vezes ainda vale tentar subir. */
export type Sharpness = { now: number; most: number; tries: number; rose: boolean };
const [STEP, LEAST] = [0.25, 0.75];
export const sharpnessFor = (ratio: number): Sharpness => {
  const most = Math.min(Math.max(ratio, 1), 1.75);
  return { now: most, most, tries: 2, rose: false };
};
/** Desce um passo quando a máquina não acompanha e volta quando sobra folga. Quem sobe e cai de novo gasta uma tentativa: sem isso a imagem ficaria alternando. */
export function retune(s: Sharpness, up: boolean): Sharpness {
  if (up) return s.tries && s.now < s.most ? { ...s, now: Math.min(s.most, s.now + STEP), rose: true } : s;
  return s.now > LEAST ? { ...s, now: Math.max(LEAST, s.now - STEP), tries: s.tries - (s.rose ? 1 : 0), rose: false } : s;
}
