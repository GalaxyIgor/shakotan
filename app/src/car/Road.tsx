import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { AdditiveBlending, ShaderMaterial } from "three";
import { ROAD } from "./motion";
import { FLAT } from "./stages/bake";

const WIDTH = 7;
const LENGTH = 20;
/** Depois de tantos metros o desenho se repete: múltiplo do passo das faixas (3,2 m) e do dos riscos (4 m). */
const WRAP = 16;

/** Riscos no chão que correm para trás do carro: faixas tracejadas dos lados e traços soltos por baixo. */
export function Road() {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { travel: { value: 0 } },
        vertexShader: `
          varying vec2 at;
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            at = world.xz;
            gl_Position = projectionMatrix * viewMatrix * world;
          }`,
        fragmentShader: `
          uniform float travel;
          varying vec2 at;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          void main() {
            float z = at.y + travel;
            // duas faixas tracejadas
            float lane = (1.0 - smoothstep(0.035, 0.06, abs(abs(at.x) - 1.75))) * step(mod(z, 3.2), 1.5);
            // traços finos, um por célula, em lugares sorteados
            vec2 cell = vec2(floor(at.x / 0.42), floor(z / 4.0));
            float r = hash(vec2(cell.x, mod(cell.y, ${(WRAP / 4).toFixed(1)})));
            // visto rasante, o traço fica mais fino que um pixel: alarga e apaga na mesma medida, senão vira pontilhado
            float wide = max(0.012, fwidth(at.x));
            float thin = (1.0 - smoothstep(0.0, 2.0 * wide, abs(mod(at.x, 0.42) - 0.08 - 0.26 * r))) * (0.012 / wide);
            float along = fract(z / 4.0) - r * 0.55;
            float streak = thin * smoothstep(0.0, 0.3, along) * (1.0 - smoothstep(0.3, 0.45, along));
            float fade = (1.0 - smoothstep(2.4, ${(WIDTH / 2).toFixed(1)}, abs(at.x))) * (1.0 - smoothstep(4.0, ${(LENGTH / 2).toFixed(1)}, abs(at.y)));
            gl_FragColor = vec4(vec3(0.8, 0.85, 0.95), (lane * 0.3 + streak * 0.22) * fade);
          }`,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -6,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, delta) => {
    const { travel } = material.uniforms;
    travel.value = (travel.value + ROAD * Math.min(delta, 0.05)) % WRAP;
  });
  return (
    <mesh material={material} rotation={FLAT} position={[0, 0.02, 0]} renderOrder={1}>
      <planeGeometry args={[WIDTH, LENGTH]} />
    </mesh>
  );
}
