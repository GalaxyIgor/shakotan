import type { Material } from "three";
import { after, clock, NOISE, patch, type Shader } from "./glsl";

/** `wet`: área coberta por poças, de 0 a 1. `mirror`: força do reflexo. `grain`: relevo da brita. */
export type Ground = { wet: number; rain: number; mirror: number; grain: number };

const VARYING = "varying vec3 vGround;";

const COLOR = /* glsl */ `
  vec2 skAt = vGround.xz;
  float skPixel = length(fwidth(skAt));
  // a brita some quando fica menor que um pixel, senão cintila
  float skNear = uGrain * (1.0 - smoothstep(0.003, 0.02, skPixel));
  float skStone = skNoise(skAt * 95.0);
  float skPatch = skFbm(skAt * 0.6);
  float skPuddle = uWet * smoothstep(0.62 - uWet * 0.32, 0.7 - uWet * 0.32, skFbm(skAt * 0.42 + 11.0));
  diffuseColor.rgb *= mix(1.0, 0.55 + 0.9 * skStone, skNear) * (0.72 + 0.56 * skPatch) * (1.0 - 0.45 * uWet) * (1.0 - 0.4 * skPuddle);
  // sombra de contato: a luz que não entra embaixo do carro
  vec2 skBox = abs(skAt) - vec2(0.72, 2.0);
  float skOpen = smoothstep(-0.25, 0.62, length(max(skBox, 0.0)) + min(max(skBox.x, skBox.y), 0.0));
  diffuseColor.rgb *= mix(0.12, 1.0, skOpen);
`;

const RIPPLES = /* glsl */ `
vec2 skRipple(vec2 at, float size, float shift) {
  vec2 p = at / size + shift, cell = floor(p);
  float seed = skHash(cell + shift);
  float beat = uTime * (0.9 + 0.5 * seed) + seed * 9.0;
  float age = fract(beat);
  vec2 d = fract(p) - 0.5 - 0.3 * (vec2(skHash(cell + floor(beat)), skHash(cell - floor(beat))) - 0.5);
  float r = length(d);
  float ring = sin((r - age * 0.34) * 62.0) * smoothstep(0.07, 0.0, abs(r - age * 0.34)) * (1.0 - age);
  return d / max(r, 0.001) * ring;
}
`;

const NORMAL = /* glsl */ `
  vec2 skTilt = (vec2(skNoise(skAt * 95.0 + 5.3), skNoise(skAt * 95.0 + 17.1)) - 0.5) * skNear * 0.5 * (1.0 - skPuddle);
  if (uRain > 0.0) skTilt += (skRipple(skAt, 0.34, 0.0) + skRipple(skAt, 0.23, 5.5)) * uRain * (0.15 + 0.85 * skPuddle) * 0.3 * (1.0 - smoothstep(0.01, 0.05, skPixel));
  normal = normalize(normal + mat3(viewMatrix) * vec3(skTilt.x, 0.0, skTilt.y));
`;

/** Reflexo somado como luz, com o ganho de quem olha rasante. O original do drei multiplica a cor do chão. */
const REFLECTION = /* glsl */ `
  float skGraze = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 5.0);
  totalEmissiveRadiance += max(merge.rgb, 0.0) * mixStrength * (0.05 + 0.95 * skGraze) * mix(0.55, 1.0, skPuddle);
`;

/** Asfalto calculado no shader: brita, manchas, poças, pingos e a sombra de contato do carro. */
export function asphalt({ wet, rain, mirror, grain }: Ground) {
  const uniforms = { uTime: clock, uWet: { value: wet }, uRain: { value: rain }, uGrain: { value: grain } };
  return {
    onBeforeCompile(this: Material, shader: Shader) {
      if (mirror) (Object.getPrototypeOf(this) as Material).onBeforeCompile.call(this, shader, undefined as never);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = after(after(shader.vertexShader, "#include <common>", VARYING), "#include <begin_vertex>", "vGround = (modelMatrix * vec4(position, 1.0)).xyz;");
      let f = after(shader.fragmentShader, "#include <common>", `${VARYING}\nuniform float uTime, uWet, uRain, uGrain;\n${NOISE}${RIPPLES}`);
      f = after(f, "#include <color_fragment>", COLOR);
      f = after(f, "#include <roughnessmap_fragment>", "roughnessFactor = mix(roughnessFactor * mix(1.0, 0.8 + 0.4 * skStone, skNear), 0.09, skPuddle);");
      f = after(f, "#include <normal_fragment_maps>", NORMAL);
      // o mapa de ambiente não conhece o carro: perto dele, e onde há espelho de verdade, vale menos
      f = patch(f, "#include <lights_fragment_end>", `radiance *= skOpen * ${mirror ? "0.2" : "0.8"};\nirradiance *= skOpen;\n#include <lights_fragment_end>`);
      if (mirror) {
        f = after(f, "vec4 new_vUv = my_vUv;", "new_vUv.xy += skTilt * 0.12 * new_vUv.w;");
        f = patch(f, "float reflectorRoughnessFactor = roughness;", "float reflectorRoughnessFactor = roughness * (1.0 - 0.92 * skPuddle);");
        f = patch(f, "diffuseColor.rgb = diffuseColor.rgb * ((1.0 - min(1.0, mirror)) + newMerge.rgb * mixStrength);", REFLECTION);
      }
      shader.fragmentShader = f;
    },
    customProgramCacheKey: () => `asphalt-${mirror > 0}`,
  };
}
