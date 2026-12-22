import { BufferAttribute, BufferGeometry, CylinderGeometry, TorusGeometry } from "three";
import type { SkyLook } from "../shaders/sky";
import { bake, box, dice, FLAT, once, plane, type Part } from "./bake";
import { Decal, Floor, Glow, Lit, Side, Sky } from "./Common";
import { Banner } from "./effects";
import { Cars, facing, Props, type Guest, type Placed, type PropId } from "./models";
import { checker, crowd, curb, gantry, lightbox, pitBox, pitWall, rubber, signs } from "./signs";
import { STAGES } from "./stages";

const LONG = 240;
const WALL = -9.4;
const GANTRY = -31;
const BOXES = -17;
const SKY: SkyLook = { top: "#3f74bd", low: "#f3cba6", glow: "#ffae66", sun: STAGES.track.sun.at, disk: 14, clouds: 0.75, stars: 0 };

const art = signs("SHAKOTAN GP 35 LARGO E BAIXO 車高短 タイヤ", () => ({ wall: pitWall(), gantry: gantry(), checker: checker(), curb: curb(), box: pitBox(), crowd: crowd(), rubber: rubber(), flagRed: lightbox("車高短", "#c4101c", "#f4f4f2"), flagWhite: lightbox("GP 35", "#f4f4f2", "#0a0a0b") }));

/** Morro no horizonte: uma faixa em volta de tudo, com o topo irregular. */
function ridge(radius: number, base: number, rise: number, seed: number): BufferGeometry {
  const rnd = dice(seed);
  const waves = Array.from({ length: 5 }, (_, i) => ({ n: 2 + i * 3, p: rnd() * 6.3, a: rise / (i + 1.4) }));
  const steps = 160;
  const points: number[] = [];
  const at = (i: number, top: boolean) => {
    const a = (i / steps) * Math.PI * 2;
    const y = top ? base + waves.reduce((sum, w) => sum + Math.sin(a * w.n + w.p) * w.a, 0) : -4;
    return [Math.sin(a) * radius, y, Math.cos(a) * radius];
  };
  for (let i = 0; i < steps; i++) for (const [k, top] of [[i, false], [i, true], [i + 1, false], [i + 1, false], [i, true], [i + 1, true]] as const) points.push(...at(k, top));
  return new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
}

const steel = "#8d9298";
const range = (n: number, make: (i: number) => Part[]) => Array.from({ length: n }, (_, i) => make(i)).flat();

const model = once(() => {
  const pole = new CylinderGeometry(1, 1, 1, 8);
  const tire = new TorusGeometry(0.24, 0.12, 6, 14);
  const left = bake([
    box([0.36, 0.14, LONG / 2], [WALL - 0.1, 1.16, 0], "#c9cbcd"),
    // prédio dos boxes: pilares, laje, vidro do andar de cima e cobertura
    ...range(17, (i) => [box([0.5, 3.3, 0.36], [BOXES + 0.2, 1.65, -58 + i * 6], "#e4e4e1")]),
    box([2.6, 0.5, 98], [BOXES - 0.4, 3.45, -10], "#f0f0ee"),
    box([7, 2.5, 97], [BOXES - 4.4, 4.9, -10], "#1c2733"),
    ...range(33, (i) => [box([0.1, 2.5, 0.09], [BOXES - 0.86, 4.9, -58 + i * 3], "#d4d6d8")]),
    box([10, 0.3, 99], [BOXES - 3.4, 6.35, -10], "#f0f0ee"),
    box([0.08, 0.06, 98], [BOXES + 0.9, 4.25, -10], steel),
    // postos de cronometragem no muro
    ...range(5, (i) => {
      const z = -37 + i * 12;
      const tint = ["#c4101c", "#17181a", "#f2c010", "#1746b4", "#e8e8e4"][i];
      return [
        box([1.5, 0.1, 3.4], [WALL - 1, 2.75, z], tint),
        ...[-1.55, 1.55].map((d) => box([0.08, 2.7, 0.08], [WALL - 1.5, 1.35, z + d], "#2b2d31")),
        box([0.5, 0.06, 3], [WALL - 0.75, 1.3, z], "#2b2d31"),
        ...[-1, 0, 1].map((d) => box([0.08, 0.5, 0.8], [WALL - 0.6, 1.72, z + d], "#0b0b0d")),
        ...[-0.9, 0, 0.9].map((d) => box([0.4, 0.9, 0.4], [WALL - 1.45, 0.65, z + d], "#34373c")),
      ];
    }),
    ...range(5, (i) => [{ geo: pole, scale: [0.05, 6.5, 0.05], at: [WALL - 0.4, 3.2, -52 + i * 12], color: "#d9dadb" }]),
    // arquibancada depois dos boxes
    box([0.4, 2.2, 60], [-17.2, 1.1, -96], "#c9c5bd"),
    box([16, 0.35, 62], [-24, 12.4, -96], "#dfe1e4", { turn: [0, 0, -0.07] }),
    ...range(5, (i) => [{ geo: pole, scale: [0.16, 19, 0.16], at: [-24, 9.5, -64 + i * 29], color: steel }]),
  ]);
  const portal = bake([
    ...[-1, 1].flatMap((s) => [box([0.5, 6.6, 0.5], [s * 8.7, 3.3, GANTRY], "#2a2c30"), box([1.1, 0.5, 1.1], [s * 8.7, 0.25, GANTRY], "#c4101c")]),
    box([17.6, 1.5, 0.6], [0, 6, GANTRY], "#17181a"),
    box([3.4, 0.62, 0.3], [0, 4.86, GANTRY + 0.1], "#101113"),
  ]);
  const right = bake([
    ...range(44, (i) => range(3, (y) => [{ geo: tire, turn: [Math.PI / 2, 0, 0], at: [11 + (y % 2) * 0.03, 0.13 + y * 0.25, -30 + i * 0.72], color: i % 6 < 3 ? "#d8d6d0" : "#b01a1c" }])),
    box([0.12, 0.34, LONG / 2], [12.4, 0.72, 0], "#a9adb2"),
    ...range(31, (i) => [box([0.12, 0.9, 0.12], [12.5, 0.45, -60 + i * 4], steel)]),
  ]);
  const lamps = bake([
    ...range(5, (i) => [0, 1, 2, 3].map((k) => box([0.12, 0.5, 0.62], [-23.8, 18.4 + (k > 1 ? 0.65 : 0), -64 + i * 29 + (k % 2 ? 0.4 : -0.4)], "#ffe9c4", { gain: 6 }))),
    ...range(5, (i) => [box([0.4, 0.4, 0.06], [-1.3 + i * 0.65, 4.86, GANTRY + 0.27], "#ff1c0c", { gain: 7 })]),
    // telas dos postos e fluorescentes dos boxes
    ...range(5, (i) => [-1, 0, 1].map((d) => box([0.02, 0.42, 0.72], [WALL - 0.65, 1.72, -37 + i * 12 + d], ["#58c7ff", "#9dffb0", "#ffd27a"][d + 1], { gain: 1.6 }))),
    ...range(16, (i) => [box([0.12, 0.07, 4.6], [BOXES + 0.1, 3.08, -55 + i * 6], "#fff4e0", { gain: 5 })]),
  ]);
  // vagas do grid: um colchete branco por carro
  const slot = (x: number, z: number, w = 2.7): Part[] => [plane([w, 0.13], [x, 0, z], "#e4e4e0", { turn: FLAT }), ...[-1, 1].map((s) => plane([0.13, 1.1], [x + (s * w) / 2, 0, z - 0.5], "#e4e4e0", { turn: FLAT }))];
  const lines = bake([
    ...slot(0, 2.95, 3),
    ...range(7, (i) => slot(i % 2 ? 3.7 : -3.7, -5.3 - i * 4.8)),
    ...[-1, 1].map((s) => plane([0.16, LONG], [s * 6.6, 0, 0], "#e4e4e0", { turn: FLAT })),
  ]);
  return { left, portal, right, lamps, lines, far: ridge(290, 15, 9, 5), near: ridge(190, 5.5, 3.2, 21) };
});

const HILLS = { far: { color: "#8697ad" }, near: { color: "#5c6a45" } };

export function Track() {
  const { left, portal, right, lamps, lines, far, near } = model();
  const map = art();
  return (
    <group>
      <Sky look={SKY} />
      <mesh geometry={far} dispose={null}>
        <meshBasicMaterial {...HILLS.far} side={2} fog={false} />
      </mesh>
      <mesh geometry={near} dispose={null}>
        <meshBasicMaterial {...HILLS.near} side={2} fog={false} />
      </mesh>
      <Floor size={[700, 700]} at={[0, -0.04, 0]} color="#61752f" ground={{ wet: 0, rain: 0, mirror: 0, grain: 1 }} roughness={1} />
      <Floor size={[34, LONG]} at={[-7.8, 0, 0]} color="#4b514e" ground={{ wet: 0, rain: 0, mirror: 0, grain: 1 }} roughness={0.82} />
      <mesh geometry={lines} position-y={0.006} receiveShadow dispose={null}>
        <meshStandardMaterial vertexColors roughness={0.8} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <Decal map={map.checker} at={[0, 4.6]} size={[13, 1.22]} />
      <Decal map={map.rubber} at={[0.1, -12]} size={[5.4, 34]} lift={2} color="#ffffff" />
      <Decal map={map.rubber} at={[-2.6, 18]} size={[5, 44]} turn={0.07} lift={2} color="#ffffff" />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 7.25, 0.035, 0]} rotation={[-Math.PI / 2, s * 0.05, 0]} receiveShadow>
          <planeGeometry args={[1.05, LONG]} />
          <meshStandardMaterial map={map.curb} roughness={0.7} />
        </mesh>
      ))}

      <mesh position={[WALL, 0.55, 0]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[LONG / 2, 1.1]} />
        <meshStandardMaterial map={map.wall} roughness={0.55} />
      </mesh>
      {/* boxes acesos: 14 vagas de 6 m */}
      <mesh position={[BOXES - 0.1, 1.6, -13]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[84, 3.2]} />
        <meshStandardMaterial map={map.box} emissiveMap={map.box} emissive="#ffedd2" emissiveIntensity={0.75} roughness={0.8} />
      </mesh>
      <group position={[-23.6, 6.2, -96]} rotation-y={Math.PI / 2}>
        <mesh rotation-x={-0.95}>
          <planeGeometry args={[60, 13.6]} />
          <meshStandardMaterial map={map.crowd} roughness={0.95} />
        </mesh>
      </group>
      {FLAGS.map((f, i) => (
        <Banner key={i} map={map[f]} at={[WALL - 0.4, 5.6, -51.1 + i * 12]} size={[1.8, 1.1]} turn={Math.PI / 2} />
      ))}
      <Props items={TEAM} />

      <Side axis="x" sign={-1} from={9}>
        <Lit geometry={left} roughness={0.5} />
      </Side>
      <Side axis="z" sign={-1} from={5.6}>
        <Cars guests={RIVALS} />
      </Side>
      <Side axis="z" sign={-1} from={24}>
        <Lit geometry={portal} roughness={0.5} />
        {[1, -1].map((s) => (
          <mesh key={s} position={[0, 6, GANTRY + s * 0.31]} rotation-y={s > 0 ? 0 : Math.PI}>
            <planeGeometry args={[17.4, 1.36]} />
            <meshStandardMaterial map={map.gantry} emissiveMap={map.gantry} emissive="#fff" emissiveIntensity={0.25} roughness={0.5} />
          </mesh>
        ))}
      </Side>
      <Side axis="x" sign={1} from={10}>
        <Lit geometry={right} roughness={0.75} />
      </Side>
      <Glow geometry={lamps} />
    </group>
  );
}
const FLAGS = ["flagRed", "flagWhite", "flagRed", "flagWhite", "flagRed"] as const;
const RIVALS: Guest[] = [
  { car: "r34", at: [-3.7, -8], turn: 0, color: "#c4101c", accent: "#f4f4f2", pattern: "race", lights: true, rim: "#c9972e" },
  { car: "r35lb", at: [3.7, -12.6], turn: 0, color: "#1746b4", accent: "#f2c010", pattern: "race", lights: true, rim: "#e6e6e6" },
  { car: "r35", at: [-3.7, -17.6], turn: 0, color: "#f2a800", accent: "#17181a", pattern: "race", lights: true, rim: "#17181a" },
  { car: "r34", at: [3.7, -22.5], turn: 0, color: "#e8e8e4", accent: "#c4101c", pattern: "race", lights: true, rim: "#c9972e" },
  { car: "r35lb", at: [-3.7, -27.4], turn: 0, color: "#17181a", accent: "#c4101c", pattern: "race", lights: true, rim: "#c4101c" },
];
const crew = (id: PropId, at: [number, number], to: [number, number], tint = "#c4101c"): Placed => ({ id, at, turn: facing(at, to), tint });
/** Equipe no muro e nos boxes, com o material de troca de pneus. */
const TEAM: Placed[] = [
  crew("person_arms", [-13.1, -6.2], [0, -4]), crew("person_phone", [-12.4, -7.4], [-13.1, -6.2]), crew("person_pocket", [-13, 0.7], [0, 0], "#17181a"), crew("person_can", [-12.3, 1.5], [-13, 0.7]), crew("person_walk", [-13.8, 5.2], [-12, -4]), crew("person_arms", [-13, -13.4], [0, -10], "#1746b4"), crew("person_photo", [-12.4, -10], [-3.7, -8], "#e8e8e4"), crew("person_walk", [-13.4, -19], [-13, -8], "#f2a800"),
  crew("person_crouch", [-5.9, -8.9], [-4.6, -8.2]), crew("person_arms", [-6, -6.8], [-4, -7.6]),
  ...([[-5.9, -4.6], [-5.9, -3], [-5.9, -1.4], [-5.9, 0.4], [6, -5], [6, -7.5]] as [number, number][]).map((at): Placed => ({ id: "cone", at })),
  { id: "tires", at: [-14.6, -9] }, { id: "tires", at: [-14.7, -8.2] }, { id: "tires", at: [-14.6, -2] }, { id: "tires", at: [-14.6, 4] }, { id: "toolbox", at: [-14.4, -4.6], turn: Math.PI / 2, tint: "#c4101c" }, { id: "toolbox", at: [-14.4, 7.4], turn: Math.PI / 2, tint: "#17181a" }, { id: "wheel", at: [-5.7, -9.8], turn: -1.2, tint: "#c9972e" },
];

/** O que a lataria reflete: o céu, a linha do chão e o muro dos boxes. */
export function TrackLight() {
  return (
    <>
      <Sky look={SKY} radius={60} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.8}>
        <circleGeometry args={[58, 32]} />
        <meshBasicMaterial color="#4a4a4c" />
      </mesh>
      <mesh position={[-14, 2.2, 0]}>
        <boxGeometry args={[1, 6, 70]} />
        <meshBasicMaterial color="#77706a" />
      </mesh>
      <mesh position={[-9, 0.1, 0]}>
        <boxGeometry args={[0.2, 1, 60]} />
        <meshBasicMaterial color="#b8a896" />
      </mesh>
    </>
  );
}
