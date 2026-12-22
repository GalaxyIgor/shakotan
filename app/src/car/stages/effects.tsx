import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial, type Texture } from "three";
import type { V3 } from "./bake";
import { clock, NOISE } from "../shaders/glsl";
import { useQuality } from "../quality";

const PLAIN = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

function useShader(make: () => ShaderMaterial, key: unknown): ShaderMaterial {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const material = useMemo(make, [key]);
  useEffect(() => () => material.dispose(), [material]);
  return material;
}

/** Trânsito na via expressa: riscos de farol para um lado e de lanterna para o outro. */
export function Traffic({ at, turn, length }: { at: V3; turn: number; length: number }) {
  const material = useShader(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: clock, uLength: { value: length } },
        vertexShader: PLAIN,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform float uTime, uLength;
          ${NOISE}
          float car(float x, float lane) {
            float cell = floor(x), f = fract(x);
            return step(0.5, skHash(vec2(cell, lane))) * smoothstep(0.32, 0.5, f) * smoothstep(0.52, 0.5, f);
          }
          void main() {
            float lane = step(0.5, vUv.y);
            float x = vUv.x * uLength / 9.0;
            float body = car(lane > 0.5 ? x - uTime * 2.2 : -x - uTime * 1.9 + 200.0, lane);
            float line = smoothstep(0.5, 0.1, abs(fract(vUv.y * 2.0) - 0.5) * 2.0);
            gl_FragColor = vec4((lane > 0.5 ? vec3(5.0, 4.4, 3.4) : vec3(5.0, 0.35, 0.12)) * body * line, 1.0);
          }`,
      }),
    length,
  );
  return (
    <mesh position={at} rotation-y={turn} material={material}>
      <planeGeometry args={[length, 0.7]} />
    </mesh>
  );
}

/** Camada só da câmera principal: a chuva não é desenhada de novo no espelho do chão. */
const RAIN_LAYER = 1;
export function Rain() {
  const { drops: count } = useQuality();
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.layers.enable(RAIN_LAYER);
    return () => camera.layers.disable(RAIN_LAYER);
  }, [camera]);
  const geometry = useMemo(() => {
    const drop = new Float32Array(count * 6);
    const end = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const r = [Math.random(), Math.random(), Math.random()];
      drop.set([...r, ...r], i * 6);
      end[i * 2 + 1] = 1;
    }
    return new BufferGeometry().setAttribute("position", new BufferAttribute(drop, 3)).setAttribute("end", new BufferAttribute(end, 1));
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const material = useShader(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: clock },
        vertexShader: /* glsl */ `
          attribute float end;
          uniform float uTime;
          varying float vFade;
          varying vec3 vTint;
          void main() {
            float speed = 9.0 + 4.0 * fract(position.x * 91.0);
            vec3 p = vec3(position.x * 20.0 - 10.0, mod(position.y * 9.0 - uTime * speed, 9.0), position.z * 22.0 - 11.0);
            p += vec3(0.03, 0.34, 0.015) * end;
            vec4 view = modelViewMatrix * vec4(p, 1.0);
            // cada gota pega a cor do letreiro do lado dela
            vTint = mix(vec3(1.0, 0.42, 0.62), vec3(0.42, 0.82, 1.0), smoothstep(-5.0, 5.0, p.x));
            vFade = end * smoothstep(1.2, 4.0, -view.z);
            gl_Position = projectionMatrix * view;
          }`,
        fragmentShader: /* glsl */ `
          varying float vFade;
          varying vec3 vTint;
          void main() { gl_FragColor = vec4(vTint * vFade * 0.34, 1.0); }`,
      }),
    "rain",
  );
  return <lineSegments geometry={geometry} material={material} frustumCulled={false} layers={RAIN_LAYER} />;
}

/** Vapor de bueiro e de cozinha. */
export function Steam({ at, size, color }: { at: V3; size: [number, number]; color: string }) {
  const material = useShader(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: { uTime: clock, uColor: { value: new Color(color) } },
        vertexShader: PLAIN,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform float uTime;
          uniform vec3 uColor;
          ${NOISE}
          void main() {
            float body = skFbm(vec2(vUv.x * 3.0, vUv.y * 2.4 - uTime * 0.32));
            float shape = smoothstep(0.5, 0.05, abs(vUv.x - 0.5)) * smoothstep(1.0, 0.25, vUv.y) * smoothstep(0.0, 0.12, vUv.y);
            gl_FragColor = vec4(uColor, smoothstep(0.42, 0.95, body) * shape * 0.55);
          }`,
      }),
    color,
  );
  return (
    <mesh position={at} rotation-y={Math.atan2(-at[0], -at[2])} material={material} renderOrder={3}>
      <planeGeometry args={size} />
    </mesh>
  );
}

/** Telão: a pintura passa por uma tela de pontos, com linhas de varredura e uma falha de sinal de vez em quando. */
export function Screen({ map, at, turn, size, tint }: { map: Texture; at: V3; turn: number; size: [number, number]; tint: [string, string] }) {
  const material = useShader(
    () =>
      new ShaderMaterial({
        uniforms: { uTime: clock, tMap: { value: map }, uA: { value: new Color(tint[0]) }, uB: { value: new Color(tint[1]) }, uSize: { value: size } },
        vertexShader: PLAIN,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform sampler2D tMap;
          uniform vec3 uA, uB;
          uniform vec2 uSize;
          uniform float uTime;
          ${NOISE}
          void main() {
            float slip = step(0.965, skHash(vec2(floor(uTime * 1.5), 3.0))) * (skHash(vec2(floor(vUv.y * 18.0), floor(uTime * 3.0))) - 0.5) * 0.12;
            vec2 at = vec2(vUv.x + slip, vUv.y);
            float ink = texture2D(tMap, at).r;
            float shift = texture2D(tMap, at + vec2(0.012, 0.0)).r;
            float wave = 0.5 + 0.5 * sin(at.y * 5.0 + at.x * 3.0 - uTime * 0.7);
            vec3 back = mix(uA, uB, wave) * (0.16 + 0.3 * skFbm(at * vec2(3.0, 5.0) + uTime * 0.12));
            vec3 c = back + mix(uB, vec3(1.0), 0.6) * ink * 2.2 + uA * max(shift - ink, 0.0) * 2.0;
            vec2 dots = vUv * uSize * 24.0;
            float grid = 0.7 + 0.6 * sin(dots.x * 6.283) * sin(dots.y * 6.283);
            c *= mix(grid, 1.0, smoothstep(0.25, 0.7, length(fwidth(dots))));
            c *= 0.9 + 0.1 * sin(vUv.y * 9.0 - uTime * 1.6);
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    map,
  );
  return (
    <mesh position={at} rotation-y={turn} material={material}>
      <planeGeometry args={size} />
    </mesh>
  );
}

/** Cone de luz visível no ar, embaixo de um poste. */
export function Cone({ at, tall, reach, color }: { at: V3; tall: number; reach: number; color: string }) {
  const material = useShader(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        uniforms: { uColor: { value: new Color(color) } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying float vEdge;
          void main() {
            vUv = uv;
            vec4 view = modelViewMatrix * vec4(position, 1.0);
            vEdge = abs(dot(normalize(normalMatrix * normal), normalize(-view.xyz)));
            gl_Position = projectionMatrix * view;
          }`,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          varying float vEdge;
          uniform vec3 uColor;
          void main() { gl_FragColor = vec4(uColor * pow(max(vUv.y, 0.0), 2.2) * vEdge * vEdge * 0.16, 1.0); }`,
      }),
    color,
  );
  return (
    <mesh position={[at[0], at[1] - tall / 2, at[2]]} material={material} renderOrder={3}>
      <cylinderGeometry args={[0.18, reach, tall, 24, 1, true]} />
    </mesh>
  );
}

/** Bandeira no mastro, ondulando ao vento. */
export function Banner({ map, at, size, turn = 0 }: { map: Texture; at: V3; size: [number, number]; turn?: number }) {
  const material = useShader(
    () =>
      new ShaderMaterial({
        side: DoubleSide,
        uniforms: { uTime: clock, tMap: { value: map } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying float vFold;
          uniform float uTime;
          void main() {
            vUv = uv;
            float a = uv.x * 7.0 - uTime * 4.2 + uv.y * 1.4 + modelMatrix[3].z;
            vFold = cos(a) * uv.x;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, -0.12 * uv.x, sin(a) * 0.13 * uv.x), 1.0);
          }`,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          varying float vFold;
          uniform sampler2D tMap;
          void main() { gl_FragColor = vec4(texture2D(tMap, vUv).rgb * (0.72 + 0.3 * vFold), 1.0); }`,
      }),
    map,
  );
  return (
    <mesh position={at} rotation-y={turn} material={material}>
      <planeGeometry args={[...size, 18, 4]} />
    </mesh>
  );
}
