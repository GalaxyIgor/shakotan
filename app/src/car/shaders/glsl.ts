import type { WebGLProgramParametersWithUniforms } from "three";

export type Shader = WebGLProgramParametersWithUniforms;
/** Relógio dos shaders, em segundos. Parado para quem pediu menos animação. */
export const clock = { value: 0 };

/** Ruído sem textura. Os nomes levam `sk` para não bater com os do Three.js. */
export const NOISE = /* glsl */ `
float skHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec3 skHash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float skNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(skHash(i), skHash(i + vec2(1, 0)), f.x), mix(skHash(i + vec2(0, 1)), skHash(i + vec2(1, 1)), f.x), f.y);
}
float skFbm(vec2 p) {
  float sum = 0.0, gain = 0.5;
  for (int i = 0; i < 4; i++) { sum += gain * skNoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; gain *= 0.5; }
  return sum / 0.9375;
}
`;

/** Troca um trecho do shader. Falha alto: uma troca que não acontece sumiria com o efeito sem aviso. */
export function patch(source: string, find: string, replacement: string): string {
  if (!source.includes(find)) throw new Error(`Trecho de shader não encontrado: ${find}`);
  return source.replace(find, () => replacement);
}
export const after = (source: string, find: string, extra: string) => patch(source, find, `${find}\n${extra}`);
