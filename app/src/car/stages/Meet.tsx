import { IcosahedronGeometry } from "three";
import type { SkyLook } from "../shaders/sky";
import { bake, box, dice, FLAT, once, plane, type Part, type V3 } from "./bake";
import { facadeMaterial } from "./city";
import { Drinks, Floor, Glow, Lit, Pools, Side, Sky } from "./Common";
import { Cone, Traffic } from "./effects";
import { Cars, facing, Props, type Guest, type Placed, type PropId } from "./models";
import { flag, lightbox, signs, vending } from "./signs";

const SKY: SkyLook = { top: "#05070d", low: "#3a2416", glow: "#6b3f1c", sun: [-0.6, 0.02, -0.8], disk: 0, clouds: 0.6, stars: 0.7 };
const FLOOR = { wet: 0.42, rain: 0, mirror: 1.1, grain: 1 };
const SODIUM = "#ff9a3d";
/** Postes: os dois primeiros ficam onde estão as luzes de verdade. */
const POSTS: [number, number][] = [[-9.2, -8], [9.4, 7], [-9.2, 9.4], [9.4, -8], [-24, -14], [-24, 9], [2, -24], [-14, -30], [16, -30]];
/** Via expressa ao longe: dois tabuleiros que se cruzam. */
const ROADS = [{ z: -52, y: 5.4, lean: 0.08 }, { z: -66, y: 9.6, lean: -0.14 }];
const STRINGS: [V3, V3][] = [
  [[-9.2, 3.3, -8], [0.2, 3, -8.4]],
  [[0.2, 3, -8.4], [9.4, 3.3, -8]],
  [[-9.2, 3.3, -8], [-8.6, 3, 0.2]],
  [[-8.6, 3, 0.2], [-9.2, 3.3, 9.4]],
  [[-9.2, 3.3, 9.4], [9.4, 3.3, 9.6]],
];

const art = signs("車高短 集会 駐車場 改造 DRINK P", () => ({
  red: vending("#c4101c", 3),
  blue: vending("#1b56b8", 8),
  white: vending("#dfe4ea", 14),
  parking: lightbox("P駐車場", "#1746b4", "#f4f4f2"),
  flagA: flag("車高短", "#f4f4f2", "#0a0a0b"),
  flagB: flag("改造集会", "#d90d1e", "#f4f4f2"),
  counter: lightbox("車高短 改造集会", "#f4f4f2", "#b80f18"),
}));

const model = once(() => {
  const rnd = dice(41);
  const barriers: Placed[] = [...Array.from({ length: 13 }, (_, i): Placed => ({ id: "barrier", at: [-19 + i * 3.05, -14.6] })), ...Array.from({ length: 9 }, (_, i): Placed => ({ id: "barrier", at: [-15.4, -12.5 + i * 3.05], turn: Math.PI / 2 }))];
  const lamps: Part[] = [];
  const poles: Part[] = [];
  const pools: Part[] = [];
  for (const [x, z] of POSTS) {
    const reach = x > 0 ? -1 : 1;
    lamps.push(box([0.62, 0.03, 0.2], [x + reach * 1.56, 6.59, z], SODIUM, { gain: 10 }));
    pools.push(plane([9, 9], [x + reach * 1.6, 0.018, z], SODIUM, { turn: FLAT, gain: 0.28 }));
  }

  // via expressa: dois tabuleiros cruzando atrás, com pilares e a luz embaixo
  const road: Part[] = [];
  for (const { z, y, lean } of ROADS) {
    road.push(box([190, 1.5, 9], [0, y, z], "#4a4641", { turn: [0, lean, 0] }), box([190, 0.8, 0.2], [Math.sin(lean) * 4.5, y + 1.1, z + 4.5], "#67625b", { turn: [0, lean, 0] }));
    for (let i = -3; i <= 3; i++) road.push(box([1.9, y, 1.9], [i * 17 + 6, y / 2, z - Math.sin(lean) * (i * 17 + 6)], "#544f49"), box([3, 1, 7.4], [i * 17 + 6, y - 1, z - Math.sin(lean) * (i * 17 + 6)], "#4d4843"));
    for (let i = -14; i <= 14; i++) {
      const [x, back] = [i * 7, z - Math.sin(lean) * i * 7];
      road.push(box([0.09, 2.6, 0.09], [x, y + 2, back + 4.2], "#3b3d42"));
      lamps.push(box([1, 0.14, 0.3], [x + 0.5, y + 3.3, back + 4.2], SODIUM, { gain: 9 }));
    }
  }
  // varal de lâmpadas entre os postes de trás e o lado das máquinas
  const bulb = new IcosahedronGeometry(0.055, 1);
  for (const [a, b] of STRINGS)
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const at: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * 0.75, a[2] + (b[2] - a[2]) * t];
      lamps.push({ geo: bulb, at, color: "#ffcf8a", gain: 7 });
      if (i < 22) poles.push(box([Math.hypot(b[0] - a[0], b[2] - a[2]) / 22, 0.012, 0.012], [at[0] + (b[0] - a[0]) / 44, at[1] + 0.06, at[2] + (b[2] - a[2]) / 44], "#0a0a0b", { turn: [0, -Math.atan2(b[2] - a[2], b[0] - a[0]), 0] }));
    }
  const wall = bake([...Array.from({ length: 21 }, (_, i) => box([0.06, 1.1, 0.06], [-20 + i * 2, 1.3, -15.4], "#3b3d42")), box([60, 0.05, 0.05], [0, 1.85, -15.4], "#3b3d42"), ...road]);

  const lines = bake([
    ...Array.from({ length: 9 }, (_, i) => plane([0.11, 5.2], [-10 + i * 3, 0, -9], "#bdb9ae", { turn: FLAT })),
    ...Array.from({ length: 9 }, (_, i) => plane([0.11, 5.2], [-10 + i * 3, 0, 11], "#bdb9ae", { turn: FLAT })),
    ...Array.from({ length: 7 }, (_, i) => plane([5.2, 0.11], [-10.6, 0, -8 + i * 3], "#bdb9ae", { turn: FLAT })),
    ...[-1.55, 1.55].map((x) => plane([0.11, 5.4], [x, 0, 0], "#d8d4c8", { turn: FLAT })),
    plane([3.2, 0.11], [0, 0, -2.75], "#d8d4c8", { turn: FLAT }),
  ]);
  const skyline = bake(
    Array.from({ length: 46 }, (_, i) => {
      const a = Math.PI * (0.62 + (i / 46) * 1.45);
      const [far, tall] = [88 + rnd() * 30, 9 + rnd() ** 2 * 34];
      const shade = 0.035 + rnd() * 0.03;
      return box([8 + rnd() * 10, tall, 8 + rnd() * 10], [Math.sin(a) * far, tall / 2, Math.cos(a) * far], "#ffffff", { gain: shade });
    }),
  );
  return { barriers, lines, wall, skyline, poles: bake(poles), lamps: bake(lamps), pools: bake([...pools, plane([5, 4.6], [-8, 0.02, 2.6], "#dfeeff", { turn: FLAT, gain: 0.4 })]) };
});
const city = once(() => facadeMaterial("#2a1408", 0.42));

/** Vagas de 3 m. Só GT-Rs: os modelos com licença conhecida que o projeto tem. */
const REAR: Guest[] = [
  { car: "r34", at: [-8.5, -9.2], turn: 0.34, color: "#0f3fd0", rim: "#c9972e", lights: true },
  { car: "r35lb", at: [-5.4, -9.4], turn: 0.24, color: "#5b17a8", accent: "#0a0a0b", pattern: "twoTone", rim: "#d9dbe0", under: "#a03cff" },
  { car: "r34", at: [-2.4, -9.2], turn: 0.14, color: "#c9ccd2", accent: "#c4101c", pattern: "stripes", rim: "#17181a", lights: true },
  { car: "r35", at: [0.6, -9.4], turn: 0.02, color: "#b80f18", rim: "#c9972e", under: "#ff2a1a" },
  { car: "r34", at: [3.7, -9.2], turn: -0.12, color: "#f0a800", accent: "#0a0a0b", pattern: "slashes", rim: "#e9e9ec", lights: true },
  { car: "r35lb", at: [6.8, -9.4], turn: -0.26, color: "#e9e9e6", accent: "#c4101c", pattern: "slashes", rim: "#c4101c", under: "#2a8cff" },
  { car: "r34", at: [9.9, -9.1], turn: -0.36, color: "#3a0f63", rim: "#c9972e", lights: true },
];
const LEFT: Guest[] = [
  { car: "r34", at: [-10.6, -1], turn: 1.42, color: "#e9e9e6", accent: "#0f3fd0", pattern: "twoTone", rim: "#c9972e", lights: true },
  { car: "r35lb", at: [-10.8, 5.9], turn: 1.74, color: "#0c6b46", accent: "#e9e9e6", pattern: "slashes", rim: "#d9dbe0", under: "#38ff8a" },
  { car: "r34", at: [-10.7, 9], turn: 1.84, color: "#e0609c", rim: "#e9e9ec", lights: true },
];
const FRONT: Guest[] = [
  { car: "r35", at: [-5.6, 11], turn: 2.92, color: "#17181c", accent: "#c4101c", pattern: "stripes", rim: "#c4101c", under: "#ff2a1a" },
  { car: "r34", at: [-2.5, 10.9], turn: 3.04, color: "#0f3fd0", accent: "#e9e9e6", pattern: "slashes", rim: "#e9e9ec", lights: true },
  { car: "r35lb", at: [0.7, 11.1], turn: 3.14, color: "#ef5a10", accent: "#0a0a0b", pattern: "twoTone", rim: "#17181a", under: "#ff8a1e" },
  { car: "r34", at: [3.7, 10.9], turn: 3.26, color: "#7d8894", rim: "#c9972e", lights: true },
  { car: "r35", at: [6.8, 11], turn: 3.36, color: "#e9e9e6", rim: "#c9972e" },
];
const TENT: { at: [number, number]; turn: number } = { at: [-9.6, -5.3], turn: 0.95 };
/** Ponto ao lado da barraca, nos eixos dela. */
const byTent = (x: number, z: number): [number, number] => [TENT.at[0] + x * Math.cos(TENT.turn) + z * Math.sin(TENT.turn), TENT.at[1] - x * Math.sin(TENT.turn) + z * Math.cos(TENT.turn)];
const DRINKS: { face: "red" | "white" | "blue"; tint: string; at: [number, number] }[] = [
  { face: "red", tint: "#b80f18", at: [-9.7, 1.5] }, { face: "white", tint: "#d5d9de", at: [-9.7, 2.6] }, { face: "blue", tint: "#1746b4", at: [-9.7, 3.7] },
];

const person = (id: PropId, at: [number, number], to: [number, number], tint: string, tall = 1): Placed => ({ id, at, turn: facing(at, to), tint, tall });
/** Rodas de conversa e gente em volta dos carros, não uma fila olhando para a câmera. */
const REAR_THINGS: Placed[] = [
  person("person_crouch", [-6.5, -6.2], [-6, -8], "#c4101c"), person("person_can", [-7.1, -5.6], [-6.2, -6.8], "#d9d6cc", 1.02),
  person("person_phone", [-3.9, -6.1], [-3.2, -8], "#26324a"), person("person_skirt", [-3.2, -5.7], [-3.9, -7], "#8c2f39", 0.95),
  person("person_arms", [2.3, -6.1], [3, -8], "#1c1d21", 1.03), person("person_photo", [4.9, -5.2], [3.8, -8.6], "#e2dfd6"),
  person("person_pocket", [5.6, -6.4], [6.6, -5.9], "#6b4a2c", 0.96), person("person_can", [6.5, -5.8], [5.6, -6.4], "#2d4d3a"),
  person("person_walk", [8.4, -5.4], [5, -4.6], "#3a3d46"), person("person_crouch", [8.4, -7], [7.4, -8], "#31343c"),
  { id: "tent", ...TENT, tint: "#c4101c" },
  person("person_arms", byTent(-0.5, 0.35), byTent(0, 6), "#e9e9e6"), person("person_skirt", byTent(0.6, 0.4), byTent(0.4, 6), "#1c1d21", 0.96),
  { id: "tires", at: byTent(2.2, 0.9), turn: 0.4 }, { id: "wheel", at: byTent(1.75, 1.75), turn: TENT.turn - 0.2, tint: "#c9972e" }, { id: "wheel", at: byTent(-1.85, 1.7), turn: TENT.turn + 0.3, tint: "#e9e9ec" },
  { id: "toolbox", at: byTent(-2.1, 0.6), turn: TENT.turn, tint: "#b80f18" },
  { id: "cooler", at: [-1.1, -6.3], turn: 0.3, tint: "#1746b4" }, { id: "chair", at: [-0.3, -6.1], turn: 0.25, tint: "#17181a" }, { id: "chair", at: [0.6, -6.2], turn: -0.2, tint: "#c4101c" },
  { id: "cone", at: [-4.7, -4.9] }, { id: "cone", at: [4.4, -4.4] },
];
const LEFT_THINGS: Placed[] = [
  ...DRINKS.map(({ tint, at }): Placed => ({ id: "vending", at, turn: Math.PI / 2, tint })),
  person("person_can", [-8.3, 2.2], [-9.7, 2.5], "#26324a"), person("person_pocket", [-7.4, 1.3], [-8.3, 2.1], "#c9b28a", 0.95),
  person("person_phone", [-7.7, -1.9], [-9.6, -1], "#8c2f39"), person("person_photo", [-7.2, 5.2], [-10, 5.9], "#17181c"), person("person_arms", [-7.5, 7.4], [-9, 8.6], "#d9d6cc"),
  { id: "cone", at: [-7.2, 3.6] }, { id: "stool", at: [-8.7, 4.5], tint: "#c4101c" },
];
const FRONT_THINGS: Placed[] = [
  person("person_crouch", [-4.1, 8.1], [-3.4, 9.6], "#d9d6cc"), person("person_arms", [-3.6, 7.6], [-3, 9.6], "#26324a"), person("person_can", [-0.9, 7.8], [0, 7.4], "#8c2f39"), person("person_skirt", [0, 7.4], [-0.9, 7.8], "#c9b28a", 0.95),
  person("person_photo", [2.2, 7.2], [3.5, 10], "#1c1d21"), person("person_phone", [5.3, 7.9], [6.2, 10], "#2d4d3a"), { id: "cooler", at: [2.1, 8.6], tint: "#c4101c" }, { id: "cone", at: [-6.9, 7.8] }, { id: "tires", at: [7.9, 8.3] },
];
const LAMPS: Placed[] = POSTS.map(([x, z]) => ({ id: "streetlamp", at: [x, z], turn: x > 0 ? -Math.PI / 2 : Math.PI / 2 }));

export function Meet() {
  const m = model();
  const map = art();
  return (
    <group>
      <Sky look={SKY} />
      <mesh geometry={m.skyline} material={city()} dispose={null} />
      <Floor size={[90, 90]} color="#2c2b2b" ground={FLOOR} blur={[180, 40]} />
      <mesh geometry={m.lines} position-y={0.006} receiveShadow dispose={null}>
        <meshStandardMaterial vertexColors roughness={0.75} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <Pools geometry={m.pools} />
      <Lit geometry={m.wall} roughness={0.95} />
      <Lit geometry={m.poles} roughness={0.5} />
      <Glow geometry={m.lamps} />
      <Props items={LAMPS} />
      <Props items={m.barriers} />
      {ROADS.map(({ z, y, lean }) => (
        <Traffic key={z} at={[Math.sin(lean) * 4.6, y + 1.75, z + 4.75]} turn={lean} length={190} />
      ))}
      {POSTS.slice(0, 4).map(([x, z]) => (
        <Cone key={`${x} ${z}`} at={[x + (x > 0 ? -1.56 : 1.56), 6.6, z]} tall={6.6} reach={3.1} color={SODIUM} />
      ))}

      <Side axis="z" sign={-1} from={5}>
        <Cars guests={REAR} />
        <Props items={REAR_THINGS} />
        <Flag map={map.flagA} at={[-3.9, -6.9]} />
        <Flag map={map.flagB} at={[5.2, -7]} />
        {/* faixa do balcão e lâmpada da barraca */}
        <group position={[TENT.at[0], 0, TENT.at[1]]} rotation-y={TENT.turn}>
          <mesh position={[0, 0.48, 1.405]}>
            <planeGeometry args={[2.3, 0.62]} />
            <meshBasicMaterial map={map.counter} color={[1.1, 1.1, 1.1]} />
          </mesh>
          <mesh position={[0, 2.3, 0.3]}>
            <boxGeometry args={[1.6, 0.05, 0.08]} />
            <meshBasicMaterial color={[7, 6, 4.6]} />
          </mesh>
        </group>
      </Side>
      <Side axis="z" sign={1} from={6.4}>
        <Cars guests={FRONT} />
        <Props items={FRONT_THINGS} />
        <Flag map={map.flagB} at={[-7, 9.4]} />
      </Side>
      <Side axis="x" sign={-1} from={6.8}>
        <Cars guests={LEFT} />
        <Props items={LEFT_THINGS} />
        {DRINKS.map(({ face, at }) => (
          <Drinks key={face} map={map[face]} at={at} turn={Math.PI / 2} />
        ))}
        <mesh position={[-13.5, 5.2, -5]} rotation-y={1.2}>
          <planeGeometry args={[4.4, 1.1]} />
          <meshBasicMaterial map={map.parking} color={[1.7, 1.7, 1.8]} />
        </mesh>
      </Side>
    </group>
  );
}

function Flag({ map, at }: { map: ReturnType<typeof art>["flagA"]; at: [number, number] }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation-y={Math.atan2(-at[0], -at[1])}>
      <mesh position={[-0.36, 1.6, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 3.2, 6]} />
        <meshStandardMaterial color="#c9cacc" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.95, 0]}>
        <planeGeometry args={[0.6, 2.4]} />
        <meshStandardMaterial map={map} roughness={0.9} side={2} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.07} />
      </mesh>
    </group>
  );
}

/** Reflexos na lataria: fileiras de lâmpada de sódio e o branco das máquinas. */
export function MeetLight() {
  return (
    <>
      <Sky look={SKY} radius={60} />
      {[-7, 0, 7].flatMap((z) =>
        [-4.6, 4.6].map((x) => (
          <mesh key={`${x} ${z}`} position={[x, 6, z]}>
            <boxGeometry args={[1.5, 0.1, 0.6]} />
            <meshBasicMaterial color={[20, 11, 4]} />
          </mesh>
        )),
      )}
      <mesh position={[-9, 1.1, 1.4]}>
        <boxGeometry args={[0.1, 1.7, 3.4]} />
        <meshBasicMaterial color={[5, 6, 7.4]} />
      </mesh>
      {/* faixa fria no alto: separa o teto e o capô do laranja dos postes */}
      <mesh position={[1.5, 9, 3]}>
        <boxGeometry args={[3, 0.1, 12]} />
        <meshBasicMaterial color={[1.6, 2.2, 3.4]} />
      </mesh>
      <mesh position={[0, 7.5, -18]}>
        <boxGeometry args={[60, 0.25, 0.2]} />
        <meshBasicMaterial color={[13, 7, 2.4]} />
      </mesh>
      <mesh position={[0, 1, -10]}>
        <boxGeometry args={[14, 0.35, 0.2]} />
        <meshBasicMaterial color={[1.6, 1, 0.7]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.8}>
        <circleGeometry args={[55, 24]} />
        <meshBasicMaterial color="#1a120b" />
      </mesh>
    </>
  );
}
