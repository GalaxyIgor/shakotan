import { BackSide, Color, ShaderMaterial, Vector3 } from "three";
import { clock, NOISE } from "./glsl";

/** `glow`: luz perto do sol, ou da cidade. `clouds` e `stars` de 0 a 1. */
export type SkyLook = { top: string; low: string; glow: string; sun: [number, number, number]; disk: number; clouds: number; stars: number };

/** Céu calculado: degradê, sol, nuvens iluminadas pelo lado dele e estrelas. */
export function skyMaterial({ top, low, glow, sun, disk, clouds, stars }: SkyLook): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uTime: clock,
      uTop: { value: new Color(top) },
      uLow: { value: new Color(low) },
      uGlow: { value: new Color(glow) },
      uSun: { value: new Vector3(...sun).normalize() },
      uDisk: { value: disk },
      uClouds: { value: clouds },
      uStars: { value: stars },
    },
    vertexShader: /* glsl */ `
      varying vec3 vRay;
      void main() {
        vRay = (modelMatrix * vec4(position, 0.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vRay;
      uniform vec3 uTop, uLow, uGlow, uSun;
      uniform float uTime, uDisk, uClouds, uStars;
      ${NOISE}
      void main() {
        vec3 ray = normalize(vRay);
        float up = max(ray.y, 0.0);
        float toSun = max(dot(ray, uSun), 0.0);
        vec3 sky = mix(uLow, uTop, pow(smoothstep(0.0, 0.55, up), 0.6));
        sky += uGlow * (0.55 * pow(toSun, 6.0) + 0.5 * pow(toSun, 48.0)) * (1.0 - 0.5 * up);
        if (uClouds > 0.0) {
          // plano de nuvens visto de baixo; some no horizonte, onde a projeção estica
          vec2 p = ray.xz / (up + 0.12) * vec2(0.55, 1.1) + uTime * 0.004;
          float body = skFbm(p * 1.6), edge = skFbm(p * 1.6 + uSun.xz * 0.16);
          float cover = smoothstep(0.62 - 0.22 * uClouds, 0.86, body) * smoothstep(0.02, 0.16, up);
          vec3 lit = mix(uTop * 0.75 + uLow * 0.25, uLow * 0.7 + uGlow * (0.45 + toSun), clamp(0.55 + (body - edge) * 5.0, 0.0, 1.0));
          sky = mix(sky, lit, cover * 0.85);
        }
        if (uStars > 0.0) {
          vec3 star = skHash3(floor(ray * 190.0));
          sky += uStars * smoothstep(0.9975, 1.0, star.x) * star.y * smoothstep(0.1, 0.5, up);
        }
        sky += uGlow * uDisk * smoothstep(0.99915, 0.99965, toSun);
        gl_FragColor = vec4(sky, 1.0);
      }`,
  });
}
