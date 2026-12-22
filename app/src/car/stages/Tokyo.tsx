import { CatmullRomCurve3, CylinderGeometry, TubeGeometry, Vector3, type CanvasTexture } from "three";
import type { SkyLook } from "../shaders/sky";
import { bake, box, dice, FLAT, once, plane, type Part, type V3 } from "./bake";
import { facadeMaterial } from "./city";
import { Drinks, Floor, Glow, Lit, Pools, Side, Sky, Umbrella } from "./Common";
import { facing, Props, type Placed } from "./models";
import { Rain, Screen, Steam, Traffic } from "./effects";
import { lantern, lightbox, mart, neon, ramenShop, shutter, signs, vending } from "./signs";

const SKY: SkyLook = { top: "#06050f", low: "#2c1740", glow: "#4a1f52", sun: [0, 0.05, -1], disk: 0, clouds: 0.9, stars: 0 };
const FLOOR = { wet: 0.8, rain: 1, mirror: 1.35, grain: 1 };
const EDGE = 8.6; // fachadas, dos dois lados da rua
const CURB = 5.6;
const PINK = "#ff2f7c";
const CYAN = "#27d3ff";
const AMBER = "#ffb14a";
const LIME = "#9dff5a";

const art = signs("電脳東京酒場ラーメンカラオケホテル営業中深夜改造車高短 35 DRINK LOW", () => ({
  ramen: neon("ラーメン", AMBER, true, "#ff4a2a"),
  karaoke: neon("カラオケ", PINK, true),
  hotel: neon("ホテル", CYAN, true, PINK),
  dennou: neon("電脳", CYAN, true),
  sakaba: neon("酒場", "#ff4a35", true, AMBER),
  night: neon("深夜", LIME, true, CYAN),
  tokyo: neon("東京改造", PINK, false, CYAN),
  open: neon("営業中", "#ff4a35", false),
  low: neon("車高短 35", CYAN, false, PINK),
  gate: neon("東京改造", "#ff3a4e", false, AMBER),
  standA: lightbox("酒場", "#fff0d6", "#b3140c", true),
  standB: lightbox("カラオケ", "#ff5a96", "#14040a", true),
  standC: lightbox("改造", "#27d3ff", "#04121a", true),
  shopA: ramenShop(),
  shopB: mart(),
  shopC: shutter(),
  shop: lightbox("ラーメン 営業中", "#ffd9a0", "#1a0a05"),
  bar: lightbox("カラオケ", "#ff5a96", "#14040a"),
  screen: neon("車高短", "#ffffff", false),
  red: vending("#c4101c", 5),
  white: vending("#dfe4ea", 9),
  lantern: lantern(),
}));

const SHOP_KINDS = ["shopA", "shopB", "shopC"] as const;
type Shop = (typeof SHOP_KINDS)[number];
const SHOPS: { map: Shop; glow?: string }[] = [{ map: "shopA", glow: AMBER }, { map: "shopB", glow: "#cfeaff" }, { map: "shopC" }, { map: "shopA", glow: AMBER }];

const model = once(() => {
  const rnd = dice(1234);
  const towers: Part[] = [];
  const trims: Part[] = [];
  const rails: [Part[], Part[]] = [[], []];
  const fronts: Record<Shop, Part[]> = { shopA: [], shopB: [], shopC: [] };
  const pools: Part[] = [];
  const street: Part[] = [];
  for (const s of [-1, 1]) {
    street.push(box([EDGE - CURB, 0.14, 110], [(s * (EDGE + CURB)) / 2, 0.07, 0], "#34333a"), box([0.16, 0.17, 110], [s * CURB, 0.085, 0], "#57555c"));
    let z = -34;
    while (z < 40) {
      const w = 5 + rnd() * 4;
      const tall = 11 + rnd() * 17;
      const mid = z + w / 2;
      const set = rnd() * 0.7;
      // fundos de 24 m: a câmera que atravessa a fachada fica dentro do prédio e enxerga através dele
      towers.push(box([24, tall, w - 0.14], [s * (EDGE + set + 12), tall / 2, mid], "#ffffff", { gain: 0.012 + rnd() * 0.02 }));
      const kind = SHOPS[Math.floor(rnd() * SHOPS.length)];
      fronts[kind.map].push(plane([w - 0.7, 2.5], [s * (EDGE + set - 0.06), 1.36, mid], "#fff", { turn: [0, (-s * Math.PI) / 2, 0] }));
      if (kind.glow) pools.push(plane([5.4, w + 1.5], [s * (EDGE - 1.9), 0.16, mid], kind.glow, { turn: FLAT, gain: 0.34 }));
      // tubo de neon na borda do toldo: a linha que desenha a rua em perspectiva
      const x = s * (EDGE + set - 0.03);
      trims.push(box([0.05, 0.05, w - 0.6], [x - s * 1.03, 2.9, mid], [PINK, CYAN, AMBER, "#8a5bff"][Math.floor(rnd() * 4)], { gain: 4 }));
      street.push(box([1.1, 0.1, w - 0.5], [s * (EDGE + set - 0.5), 2.95, mid], ["#2a1015", "#101a26", "#1d1d20"][Math.floor(rnd() * 3)]));
      for (let k = 0; k < 3; k++) street.push(box([0.5, 0.55, 0.8], [x - s * 0.22, 4.4 + Math.floor(rnd() * 4) * 2.9, z + 0.8 + rnd() * (w - 1.6)], "#4a4b50"));
      z += w;
    }
  }
  // fim da rua: o prédio do telão e a cidade atrás
  towers.push(box([17, 40, 12], [-1, 20, -44], "#ffffff", { gain: 0.016 }));
  for (let i = 0; i < 30; i++) {
    const [side, tall] = [rnd() > 0.5 ? 1 : -1, 26 + rnd() * 34];
    towers.push(box([9 + rnd() * 7, tall, 9], [(rnd() - 0.5) * 80, tall / 2, side * (62 + rnd() * 22)], "#ffffff", { gain: 0.02 + rnd() * 0.02 }));
  }
  // fiação: o que mais diz "rua japonesa" depois dos letreiros
  const pole = new CylinderGeometry(1, 1.15, 1, 10);
  const wire = (a: V3, b: V3, sag: number) => new TubeGeometry(new CatmullRomCurve3([new Vector3(...a), new Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2), new Vector3(...b)]), 14, 0.018, 4);
  for (const z of [-24, -11, 12, 25])
    for (const s of [-1, 1]) {
      const x = s * (CURB + 0.5);
      street.push({ geo: pole, scale: [0.14, 9, 0.14], at: [x, 4.5, z], color: "#3a3a3f" }, box([1.7, 0.1, 0.1], [x, 8.3, z], "#2b2b2f"), { geo: pole, scale: [0.24, 0.8, 0.24], at: [x + s * 0.35, 7.1, z], color: "#55565b" });
      for (const k of [-0.7, 0, 0.7]) if (z < 25) street.push({ geo: wire([x + k, 8.35, z], [x + k * 0.8, 8.35, z === -11 ? 12 : z + 13], 0.7), color: "#050506" });
      if (s < 0) for (const k of [0, 0.25]) street.push({ geo: wire([x, 7.7 + k, z], [-x, 7.4 + k, z + 3], 0.6), color: "#050506" });
    }
  // portal da rua: duas colunas e a viga dos letreiros
  street.push(...[-1, 1].map((s) => box([0.36, 5.4, 0.36], [s * 5.1, 2.7, GATE], "#7a0f18")), box([11.4, 0.3, 0.5], [0, 5.45, GATE], "#7a0f18"), box([10, 0.18, 0.4], [0, 3.75, GATE], "#7a0f18"));
  trims.push(box([11.5, 0.06, 0.06], [0, 5.66, GATE + 0.26], CYAN, { gain: 4 }), box([10, 0.06, 0.06], [0, 3.62, GATE + 0.22], PINK, { gain: 4 }), ...[-1, 1].map((s) => box([0.06, 5.2, 0.06], [s * 4.88, 2.7, GATE + 0.2], PINK, { gain: 4 })));
  // linha elevada cruzando o fim da rua
  street.push(box([120, 1.1, 5], [0, 8.4, -36], "#2a2a31"));
  // semáforo de pedestres e grades da calçada
  for (const s of [-1, 1]) {
    street.push(box([0.09, 3.4, 0.09], [s * (CURB + 0.35), 1.7, -7.4], "#3a3a40"), box([0.36, 0.74, 0.24], [s * (CURB + 0.35), 2.9, -7.3], "#121216"));
    trims.push(box([0.24, 0.24, 0.04], [s * (CURB + 0.35), 3.06, -7.16], "#ff2010", { gain: 6 }));
    for (let k = 0; k < 7; k++) for (const y of [0.45, 0.85]) rails[s < 0 ? 0 : 1].push(box([0.05, 0.05, 1.5], [s * (CURB + 0.25), y, -4.6 + k * 1.75], "#8f929a"), box([0.05, 0.8, 0.05], [s * (CURB + 0.25), 0.5, -5.3 + k * 1.75], "#8f929a"));
  }
  // faixa de pedestres atrás e linhas da rua
  const lines = bake([
    ...Array.from({ length: 11 }, (_, i) => plane([0.5, 3], [-5 + i, 0, -9.5], "#b5b3ad", { turn: FLAT })),
    plane([10.6, 0.3], [0, 0, -7.2], "#b5b3ad", { turn: FLAT }),
    ...[-1, 1].map((s) => plane([0.12, 90], [s * 4.9, 0, 6], "#b5b3ad", { turn: FLAT })),
  ]);
  return { towers: bake(towers), trims: bake(trims), fronts: SHOP_KINDS.filter((kind) => fronts[kind].length).map((kind) => ({ kind, geometry: bake(fronts[kind]) })), pools: bake(pools), street: bake(street), rails: rails.map(bake), lines };
});
const city = once(() => facadeMaterial("#170a1e", 0.36));

type Hung = { sign: keyof ReturnType<typeof art>; at: V3; size: [number, number]; gain?: number };
/** Letreiros em pé, presos na fachada e virados para quem vem pela rua. */
const TALL: Hung[] = [
  { sign: "karaoke", at: [-7.5, 4.1, -6.4], size: [0.8, 3.2], gain: 3 },
  { sign: "ramen", at: [-7.6, 3.9, -10.6], size: [0.75, 3], gain: 3 },
  { sign: "dennou", at: [-7.3, 4.7, -14.5], size: [1.5, 3], gain: 3 },
  { sign: "sakaba", at: [-7.5, 4.3, -19], size: [1.4, 2.8], gain: 3 },
  { sign: "hotel", at: [-7.3, 6.6, -24], size: [1.9, 5.7], gain: 3 },
  { sign: "ramen", at: [-7.6, 3.9, 4.2], size: [0.75, 3], gain: 2.6 },
  { sign: "night", at: [-7.4, 4.4, 10], size: [1.4, 2.8], gain: 2.4 },
  { sign: "karaoke", at: [-7.4, 5, 17], size: [1.2, 4.8], gain: 3 },
  { sign: "sakaba", at: [7.5, 3.9, -5.6], size: [1.1, 2.2], gain: 3 },
  { sign: "hotel", at: [7.4, 4.6, -10], size: [1.2, 3.6], gain: 3 },
  { sign: "night", at: [7.5, 4.4, -15], size: [1.4, 2.8], gain: 2.6 },
  { sign: "karaoke", at: [7.3, 5.6, -21], size: [1.4, 5.6], gain: 3 },
  { sign: "hotel", at: [7.4, 4.6, 3], size: [1.1, 3.3], gain: 2.8 },
  { sign: "ramen", at: [7.4, 4.4, 11], size: [1, 4], gain: 2.6 },
];
/** Letreiros deitados, colados na fachada. */
const WIDE: Hung[] = [
  { sign: "tokyo", at: [-8.4, 3.75, -8.6], size: [3.8, 1.14], gain: 3 },
  { sign: "shop", at: [-8.35, 3.42, -3.6], size: [3.4, 0.8], gain: 1.7 },
  { sign: "low", at: [-8.35, 3.75, 0.4], size: [3.4, 1.02], gain: 3 },
  { sign: "open", at: [-8.35, 3.5, 6.6], size: [2.6, 0.78], gain: 2.8 },
  { sign: "low", at: [8.4, 3.75, -8.6], size: [3.8, 1.14], gain: 3 },
  { sign: "bar", at: [8.35, 3.45, 0], size: [3.4, 0.85], gain: 1.7 },
  { sign: "open", at: [8.35, 3.5, 6], size: [2.6, 0.78], gain: 2.8 },
];
/** Placas acesas na calçada: a luz mais baixa da rua, a que melhor reflete no chão molhado. */
const STANDS: { sign: "standA" | "standB" | "standC"; at: [number, number]; turn: number }[] = [
  { sign: "standB", at: [-6.3, -8.4], turn: 0.5 }, { sign: "standA", at: [-6.4, -2.6], turn: 0.9 }, { sign: "standC", at: [-6.4, 2.9], turn: 1.4 }, { sign: "standA", at: [-6.3, -13], turn: 0.3 },
  { sign: "standC", at: [6.3, -9.6], turn: -0.4 }, { sign: "standA", at: [6.4, -3.4], turn: -0.9 }, { sign: "standB", at: [6.4, 4.4], turn: -1.7 }, { sign: "standB", at: [-6.3, 9.5], turn: 2.4 },
];
const walker = (at: [number, number], to: [number, number], tint: string, tall = 1): Placed => ({ id: "person_umbrella", at, turn: facing(at, to), tint, tall });
/** Atravessando a faixa e nas calçadas. Todos de guarda-chuva, menos quem está sob o toldo. */
const CROSSING = [walker([-4.2, -9.3], [6, -9], "#26324a"), walker([-2.9, -10.1], [6, -10], "#8c2f39", 0.96), walker([0.6, -9.2], [-6, -9.4], "#1c1d21", 1.03), walker([2.6, -10], [-6, -10], "#c9b28a", 0.95), walker([5, -9.4], [-6, -9], "#4a4f5a")];
const WALKERS = [walker([-6.5, -6.6], [-6.4, 4], "#c4101c", 0.97), walker([-6.7, 0.6], [-6.7, 9], "#26324a"), walker([6.7, -6.6], [6.6, 3], "#1c1d21"), walker([-6.6, 7.6], [-6.4, 0], "#6b4a2c"), walker([6.8, 5.8], [6.6, -5], "#8c2f39", 0.96)];
const SIDEWALK: Placed[] = [
  { id: "vending", at: [-7.95, -0.6], turn: Math.PI / 2, tint: "#b80f18" }, { id: "vending", at: [-7.95, -1.72], turn: Math.PI / 2, tint: "#d5d9de" },
  { id: "person_can", at: [-7, -1.3], turn: 2.2, tint: "#d9d6cc" }, { id: "person_phone", at: [-7.7, -8], turn: 1.2, tint: "#4a4f5a" }, { id: "person_pocket", at: [-7.6, 3.6], turn: 1.9, tint: "#1c1d21" }, { id: "person_skirt", at: [7.6, -3], turn: -1.3, tint: "#26324a" }, { id: "person_phone", at: [7.6, 1.6], turn: -1.7, tint: "#8c2f39" },
  { id: "bicycle", at: [-6.1, -4.4], turn: 0.25, tint: "#1746b4" }, { id: "bicycle", at: [-6, 1.7], turn: 0.15, tint: "#c4101c" }, { id: "bicycle", at: [6.1, -1.6], turn: -0.2, tint: "#d5d9de" }, { id: "stool", at: [-7.4, -3.4], tint: "#c4101c" }, { id: "stool", at: [-7.4, -4.1], tint: "#c4101c" }, { id: "stool", at: [-7.4, -4.8], tint: "#c4101c" }, { id: "cone", at: [5.9, -7.9] }, { id: "cone", at: [6.3, -7.6] }, { id: "tires", at: [7.8, -5.4] },
].map((p) => ({ ...p, at: [p.at[0], 0.15, p.at[1]] }) as Placed);
const LEFT_WALK = [...SIDEWALK, ...WALKERS].filter((p) => p.at[0] < 0);
const RIGHT_WALK = [...SIDEWALK, ...WALKERS].filter((p) => p.at[0] > 0);
const GATE = -20;

const Panel = ({ map, size, gain, turn = 0 }: { map: CanvasTexture; size: [number, number]; gain: number; turn?: number }) => (
  <mesh rotation-y={turn} position-z={turn ? -0.09 : 0.09}>
    <planeGeometry args={size} />
    <meshBasicMaterial map={map} color={[gain, gain, gain]} />
  </mesh>
);

function Hanging({ side }: { side: 1 | -1 }) {
  const map = art();
  return (
    <>
      {TALL.filter((t) => t.at[0] * side > 0).map(({ sign, at, size, gain = 2.5 }, i) => (
        <group key={i} position={at}>
          <mesh>
            <boxGeometry args={[size[0] + 0.08, size[1] + 0.08, 0.17]} />
            <meshStandardMaterial color="#101014" roughness={0.5} metalness={0.4} />
          </mesh>
          <Panel map={map[sign]} size={size} gain={gain} />
          <Panel map={map[sign]} size={size} gain={gain} turn={Math.PI} />
        </group>
      ))}
      {WIDE.filter((t) => t.at[0] * side > 0).map(({ sign, at, size, gain = 2 }, i) => (
        <group key={i} position={at} rotation-y={(-side * Math.PI) / 2}>
          <Panel map={map[sign]} size={size} gain={gain} />
        </group>
      ))}
    </>
  );
}

const Umbrellas = ({ people }: { people: Placed[] }) => people.map((p, i) => <Umbrella key={i} at={[p.at[0], p.at[p.at.length - 1]]} turn={p.turn ?? 0} />);

export function Tokyo() {
  const m = model();
  const map = art();
  return (
    <group>
      <Sky look={SKY} />
      <Floor size={[2 * CURB, 120]} color="#26262b" ground={FLOOR} blur={[340, 70]} roughness={0.8} />
      <mesh geometry={m.lines} position-y={0.006} receiveShadow dispose={null}>
        <meshStandardMaterial vertexColors roughness={0.35} polygonOffset polygonOffsetFactor={-2} transparent opacity={0.72} />
      </mesh>
      <mesh geometry={m.towers} material={city()} dispose={null} />
      <Lit geometry={m.street} roughness={0.42} metalness={0.1} />
      <Glow geometry={m.trims} />
      {m.fronts.map(({ kind, geometry }) => (
        <mesh key={kind} geometry={geometry} dispose={null}>
          <meshBasicMaterial map={map[kind]} color={kind === "shopC" ? [0.5, 0.5, 0.55] : [1.15, 1.15, 1.2]} />
        </mesh>
      ))}
      <Pools geometry={m.pools} />
      <Screen map={map.screen} at={[-1, 13.2, -37.9]} turn={0} size={[13, 8]} tint={["#ff2470", "#1c7dff"]} />
      <Screen map={map.screen} at={[4.2, 15.5, 38]} turn={Math.PI} size={[10, 6]} tint={["#ff7a24", "#7a2cff"]} />

      <Traffic at={[0, 9.1, -33.4]} turn={0} length={110} />
      <Side axis="z" sign={-1} from={19}>
        {[0, Math.PI].map((turn) => (
          <mesh key={turn} position={[0, 4.62, GATE + (turn ? -0.12 : 0.12)]} rotation-y={turn}>
            <planeGeometry args={[7.2, 1.44]} />
            <meshBasicMaterial map={map.gate} color={[3.2, 3.2, 3.2]} />
          </mesh>
        ))}
      </Side>
      <Side axis="z" sign={-1} from={7}>
        <Props items={CROSSING} />
        <Umbrellas people={CROSSING} />
      </Side>
      {/* o que fica na beira da calçada some do lado em que a câmera está */}
      {([-1, 1] as const).map((side) => (
        <Side key={side} axis="x" sign={side} from={4.4}>
          <Lit geometry={m.rails[side < 0 ? 0 : 1]} roughness={0.4} metalness={0.3} />
          {STANDS.filter((p) => p.at[0] * side > 0).map(({ sign, at, turn }, i) => (
            <group key={i} position={[at[0], 0.76, at[1]]} rotation-y={turn}>
              <mesh>
                <boxGeometry args={[0.46, 1.24, 0.2]} />
                <meshStandardMaterial color="#17171b" roughness={0.5} />
              </mesh>
              {[0, Math.PI].map((back) => (
                <mesh key={back} position-z={back ? -0.105 : 0.105} rotation-y={back}>
                  <planeGeometry args={[0.4, 1.14]} />
                  <meshBasicMaterial map={map[sign]} color={[2, 2, 2]} />
                </mesh>
              ))}
            </group>
          ))}
          <Props items={side < 0 ? LEFT_WALK : RIGHT_WALK} />
          <Umbrellas people={WALKERS.filter((p) => p.at[0] * side > 0)} />
        </Side>
      ))}
      <Side axis="x" sign={-1} from={6.6}>
        <Hanging side={-1} />
        {[-6.2, -5.2, -4.2, -3.2, -2.2].map((z) => (
          <mesh key={z} position={[-7.55, 2.45, z + 0.4]} rotation-y={z * 0.6}>
            <cylinderGeometry args={[0.2, 0.2, 0.5, 14]} />
            <meshBasicMaterial map={map.lantern} color={[2.2, 1.9, 1.7]} />
          </mesh>
        ))}
        <Drinks map={map.red} at={[-7.95, -0.6]} turn={Math.PI / 2} y={0.15} />
        <Drinks map={map.white} at={[-7.95, -1.72]} turn={Math.PI / 2} y={0.15} />
      </Side>
      <Side axis="x" sign={1} from={6.6}>
        <Hanging side={1} />
      </Side>
      <Steam at={[-4.9, 1.7, -7.8]} size={[2.6, 3.6]} color="#c58aa8" />
      <Steam at={[5.2, 1.6, -11]} size={[2.8, 3.4]} color="#7fa9c4" />
      <Rain />
    </group>
  );
}

/** Reflexos na lataria: tubos cor-de-rosa de um lado, azuis do outro, âmbar embaixo. */
export function TokyoLight() {
  const tubes: { at: V3; size: V3; color: [number, number, number] }[] = [
    { at: [-7, 4.6, -3.6], size: [0.2, 4.2, 1], color: [15, 1.2, 5] },
    { at: [-7, 3.8, 3.4], size: [0.2, 3.4, 0.9], color: [11, 5, 1.2] },
    { at: [-7, 2, 0.4], size: [0.2, 1.8, 6], color: [2.6, 1.5, 0.8] },
    { at: [-7, 7, -10], size: [0.2, 4, 1.6], color: [1, 9, 13] },
    { at: [7, 4.8, -4], size: [0.2, 3, 1.2], color: [14, 2, 1.4] },
    { at: [7, 5.4, 2.6], size: [0.2, 4.4, 1.2], color: [1.2, 11, 15] },
    { at: [7, 2, 0], size: [0.2, 1.8, 7], color: [0.8, 1.7, 2.6] },
    { at: [7, 6, 9], size: [0.2, 4, 1.4], color: [8, 2, 13] },
    { at: [0, 9, -24], size: [10, 6, 0.2], color: [2.6, 1, 4] },
    { at: [0, 9, 26], size: [8, 5, 0.2], color: [3, 1.6, 3.6] },
    // luz entre os prédios: desenha a linha do teto e do capô
    { at: [0, 13, 0], size: [2.4, 0.2, 40], color: [1.1, 0.8, 1.7] },
  ];
  return (
    <>
      <Sky look={SKY} radius={60} />
      {tubes.map(({ at, size, color }, i) => (
        <mesh key={i} position={at}>
          <boxGeometry args={size} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.8}>
        <circleGeometry args={[55, 24]} />
        <meshBasicMaterial color="#120c18" />
      </mesh>
    </>
  );
}
