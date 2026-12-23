import { MeshReflectorMaterial } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { AdditiveBlending, type BufferGeometry, type Group, type PointLight, type ShaderMaterial, type Texture } from "three";
import { asphalt, type Ground } from "../shaders/asphalt";
import { clock } from "../shaders/glsl";
import type { CarSpec } from "../../cars";
import { useFilters } from "../filters";
import { useQuality } from "../quality";
import { FILTER_ORDER } from "../shaders/filters";
import { Lens } from "../shaders/lens";
import { skyMaterial, type SkyLook } from "../shaders/sky";
import { FLAT } from "./bake";
import { halo, signs } from "./signs";
import type { StageLook } from "./stages";

type FloorProps = { size: [number, number]; color: string; ground: Ground; roughness?: number; blur?: [number, number]; at?: [number, number, number] };
/** Chão de asfalto. Só espelha o carro onde `ground.mirror` pede: cada espelho desenha a cena de novo. */
export function Floor({ size, color, ground, roughness = 0.94, blur = [220, 60], at = [0, 0, 0] }: FloorProps) {
  const { wet, rain, mirror, grain } = ground;
  const shine = useQuality().mirror ? mirror : 0;
  const surface = useMemo(() => asphalt({ wet, rain, mirror: shine, grain }), [wet, rain, shine, grain]);
  return (
    <mesh rotation={FLAT} position={at} receiveShadow>
      <planeGeometry args={size} />
      {shine ? (
        <MeshReflectorMaterial resolution={512} blur={blur} mixBlur={1} mixStrength={shine} roughness={roughness} color={color} {...surface} />
      ) : (
        <meshStandardMaterial key="matte" roughness={roughness} color={color} {...surface} />
      )}
    </mesh>
  );
}

/** Pintura ou clarão deitado no chão. `lift` separa camadas que se cruzam. */
export function Decal({ map, at, size, turn = 0, lift = 1, color = "#c9cacc", opacity = 1 }: { map: Texture; at: [number, number]; size: [number, number]; turn?: number; lift?: number; color?: string; opacity?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, turn]} position={[at[0], 0.004 * lift, at[1]]} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial map={map} color={color} roughness={0.85} transparent opacity={opacity} depthWrite={false} polygonOffset polygonOffsetFactor={-lift} />
    </mesh>
  );
}

/** Malha fundida com cor nos vértices: `lit` recebe a luz da cena, `glow` é a própria luz. */
export const Lit = ({ geometry, roughness = 0.8, metalness = 0 }: { geometry: BufferGeometry; roughness?: number; metalness?: number }) => (
  <mesh geometry={geometry} dispose={null}>
    <meshStandardMaterial vertexColors roughness={roughness} metalness={metalness} />
  </mesh>
);
export const Glow = ({ geometry }: { geometry: BufferGeometry }) => (
  <mesh geometry={geometry} dispose={null}>
    <meshBasicMaterial vertexColors />
  </mesh>
);

/** Guarda-chuva transparente, na mão de quem usa a pose `person_umbrella`. */
export function Umbrella({ at, turn }: { at: [number, number]; turn: number }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation-y={turn}>
      <mesh position={[0.1, 1.5, 0.18]} scale-y={0.62}>
        <sphereGeometry args={[0.62, 16, 6, 0, Math.PI * 2, 0, 1.25]} />
        <meshStandardMaterial color="#cfdcff" transparent opacity={0.3} roughness={0.08} side={2} depthWrite={false} />
      </mesh>
      <mesh position={[0.1, 1.52, 0.18]}>
        <cylinderGeometry args={[0.008, 0.008, 0.72, 5]} />
        <meshStandardMaterial color="#cdd0d6" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Vitrine acesa da máquina de bebidas: o pedaço da arte que mostra as latas, no vidro do modelo. */
export function Drinks({ map, at, turn, y = 0 }: { map: Texture; at: [number, number]; turn: number; y?: number }) {
  return (
    <group position={[at[0], y, at[1]]} rotation-y={turn}>
      <mesh position={[0, 1.29, 0.381]}>
        <planeGeometry args={[0.9, 1.02]}>
          <bufferAttribute attach="attributes-uv" args={[DRINKS_UV, 2]} />
        </planeGeometry>
        <meshBasicMaterial map={map} color={[1.8, 1.9, 2.1]} />
      </mesh>
    </group>
  );
}
const DRINKS_UV = new Float32Array([0.0625, 0.896, 0.9375, 0.896, 0.0625, 0.375, 0.9375, 0.375]);

const soft = signs("", () => ({ halo: halo() }));
/** Clarões somados à imagem: luz que bate no chão, halo em volta de lâmpada. */
export const Pools = ({ geometry }: { geometry: BufferGeometry }) => (
  <mesh geometry={geometry} renderOrder={2} dispose={null}>
    <meshBasicMaterial map={soft().halo} vertexColors transparent blending={AdditiveBlending} depthWrite={false} fog={false} />
  </mesh>
);

/** Sombra macia embaixo de carros, pessoas e objetos. */
export const Shades = ({ geometry }: { geometry: BufferGeometry }) => (
  <mesh geometry={geometry} renderOrder={1} dispose={null}>
    <meshBasicMaterial color="#000000" alphaMap={soft().halo} transparent opacity={0.9} depthWrite={false} />
  </mesh>
);

/** Parte do cenário que some quando a câmera passa por ela, para nada tapar o carro. */
export function Side({ axis, sign, from, children }: { axis: "x" | "z"; sign: 1 | -1; from: number; children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(({ camera }) => void (group.current!.visible = camera.position[axis] * sign < from));
  return <group ref={group}>{children}</group>;
}

/** Abóbada do céu. A mesma peça serve à cena e ao mapa de reflexos. */
export function Sky({ look, radius = 300 }: { look: SkyLook; radius?: number }) {
  const material = useMemo<ShaderMaterial>(() => skyMaterial(look), [look]);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[radius, 32, 24]} />
    </mesh>
  );
}

/** Duas falhas curtas a cada 5 segundos: parece mau contato e fica longe do limite de 3 piscadas por segundo. */
export function flickerAt(seconds: number): number {
  const t = seconds % 5.3;
  return (t > 3 && t < 3.08) || (t > 3.45 && t < 3.6) ? 0.25 : 1;
}

/** As luzes de um cenário, sempre as mesmas: só mudam de lugar, cor e força. */
export function Lights({ look }: { look: StageLook }) {
  const lamps = useRef<(PointLight | null)[]>([]);
  const { shadow } = useQuality();
  useFrame(() => look.lamps.forEach((l, i) => l.flicker && lamps.current[i] && (lamps.current[i].intensity = l.power * flickerAt(clock.value))));
  return (
    <>
      {look.lamps.map((l, i) => (
        <pointLight key={i} ref={(el) => void (lamps.current[i] = el)} position={l.at} color={l.color} intensity={l.power} distance={l.reach} />
      ))}
      {/* a chave troca a luz junto com o tamanho: o mapa de sombra já criado não muda */}
      <directionalLight key={shadow} position={look.sun.at} color={look.sun.color} intensity={look.sun.power} castShadow shadow-mapSize={[shadow, shadow]} shadow-camera-left={-4.5} shadow-camera-right={4.5} shadow-camera-top={4.5} shadow-camera-bottom={-4.5} shadow-bias={-0.0004} shadow-normalBias={0.012} />
    </>
  );
}

const FADE = 0.45;
/** Assume o desenho do quadro e passa a imagem pela lente. Na troca de cenário, volta do preto. */
export function Develop({ look, still, size: car }: { look: StageLook; still: boolean; size: CarSpec["size"] }) {
  const { gl, size } = useThree();
  const dpr = useThree((s) => s.viewport.dpr);
  const { samples } = useQuality();
  const depth = useFilters((s) => s.depth);
  const blur = useFilters((s) => s.blur);
  const lens = useMemo(() => new Lens(samples, FILTER_ORDER.filter((id) => (id === "depth" ? depth : blur))), [samples, depth, blur]);
  const shown = useRef(1);
  const last = useRef(look);
  useEffect(() => () => lens.dispose(), [lens]);
  useLayoutEffect(() => lens.resize(size.width * dpr, size.height * dpr), [lens, size.width, size.height, dpr]);
  useLayoutEffect(() => {
    lens.look(look);
    // só o cenário novo volta do preto: trocar de filtro ou de modo muda a lente, não o lugar
    if (last.current !== look && !still) shown.current = 0;
    last.current = look;
  }, [lens, look, still]);
  useLayoutEffect(() => lens.fit(car), [lens, car]);
  useFrame(({ scene, camera }, delta) => {
    if (!still) clock.value += Math.min(delta, 0.05);
    lens.fade = shown.current;
    shown.current = Math.min(1, shown.current + Math.min(delta, 0.05) / FADE);
    lens.render(gl, scene, camera);
  }, 1);
  return null;
}

