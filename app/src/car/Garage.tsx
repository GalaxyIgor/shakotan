import { Lightformer } from "@react-three/drei";
import { CylinderGeometry, Vector3, type CanvasTexture } from "three";
import { endWall, numberDoor, roadWord, sideWall, sloganDoor, zebra } from "./garage/livery";
import { bake, box, once, type Part } from "./stages/bake";
import { Floor, Glow, Lit } from "./stages/Common";
import { Props, type Placed } from "./stages/models";
import { pegboard, signs } from "./stages/signs";

const W = 13; // largura, no eixo X
const L = 17; // comprimento, no eixo Z
const H = 4.4;
/** Luminárias de LED em colmeia no teto: cada aresta é uma barra. O desenho aparece inteiro no capô. */
const HIVE = (() => {
  const [r, bars] = [1.15, new Map<string, { at: [number, number]; turn: number }>()];
  for (let q = -2; q <= 2; q++)
    for (let p = -1; p <= 1; p++) {
      const [cx, cz] = [p * r * Math.sqrt(3) + (q % 2 ? (r * Math.sqrt(3)) / 2 : 0), q * r * 1.5];
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const at: [number, number] = [cx + Math.cos(a) * r * 0.866, cz + Math.sin(a) * r * 0.866];
        // arestas vizinhas coincidem: a chave guarda uma só
        bars.set(at.map((v) => v.toFixed(1)).join(), { at, turn: -a });
      }
    }
  return { bars: [...bars.values()], edge: r * 0.94 };
})();
const hive = once(() => bake(HIVE.bars.map(({ at: [x, z], turn }) => box([0.05, 0.04, HIVE.edge], [x, 3.7, z], "#eef4ff", { turn: [0, turn, 0], gain: 6 }))));
const FLOOR = { wet: 0.3, rain: 0, mirror: 0.9, grain: 0.5 };
const LOOK = new Vector3(0, 0.5, 0);
const art = signs("車高短 35 LARGO E BAIXO DEVAGAR", () => ({ side: sideWall(), end: endWall(), front: numberDoor(), back: sloganDoor(), zebra: zebra(), word: roadWord(), tools: pegboard() }));

/** Tinta na parede: um pouco de luz própria mantém as letras legíveis fora do alcance das lâmpadas. */
const Painted = ({ map, glow = 0.16, metal = 0 }: { map: CanvasTexture; glow?: number; metal?: number }) => (
  <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={glow} color="#c4c6ca" roughness={metal ? 0.55 : 0.92} metalness={metal} />
);

/** Tinta no chão. Fica fora da área do carro e das portas abertas (|x| < 2,2). */
function FloorPaint({ map, at, size }: { map: CanvasTexture; at: [number, number]; size: [number, number] }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[at[0], 0.004, at[1]]} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial map={map} color="#a2a4a8" roughness={0.9} transparent depthWrite={false} />
    </mesh>
  );
}

/** Paredes só têm o lado de dentro: de longe, a câmera enxerga através delas. */
export function Garage() {
  const map = art();

  return (
    <group>
      <Floor size={[60, 60]} color="#26272a" ground={FLOOR} roughness={0.8} />
      <FloorPaint map={map.zebra} at={[-3.2, 0]} size={[1.7, 6.8]} />
      <FloorPaint map={map.zebra} at={[3.2, 0]} size={[1.7, 6.8]} />
      <FloorPaint map={map.word} at={[0, 4.6]} size={[4.4, 2.2]} />
      <Glow geometry={hive()} />

      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[(s * W) / 2, H / 2, 0]} rotation-y={(-s * Math.PI) / 2}>
            <planeGeometry args={[L, H]} />
            <Painted map={map.side} />
          </mesh>
          <mesh position={[0, H / 2, (s * L) / 2]} rotation-y={s > 0 ? Math.PI : 0}>
            <planeGeometry args={[W, H]} />
            <Painted map={map.end} />
          </mesh>
          {/* a de número fica atrás do carro visto de frente; a da frase, visto de trás */}
          <mesh position={[0, 1.75, s * (L / 2 - 0.02)]} rotation-y={s > 0 ? Math.PI : 0}>
            <planeGeometry args={[6.4, 3.5]} />
            <Painted map={s > 0 ? map.back : map.front} metal={0.25} />
          </mesh>
          {[-3.4, 3.4].map((x) => (
            <mesh key={x} position={[x, H / 2, s * (L / 2 - 0.12)]}>
              <boxGeometry args={[0.34, H, 0.24]} />
              <meshStandardMaterial color="#0c0c0d" roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}

      <Lit geometry={workshop()} roughness={0.42} metalness={0.2} />
      <Props items={TOOLS} />
      <mesh position={[-6.46, 1.72, -2.2]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[3.1, 1.3]} />
        <Painted map={map.tools} glow={0.3} metal={0.3} />
      </mesh>
    </group>
  );
}

/** O que a lataria reflete na garagem: a colmeia de LED e o claro das paredes. */
export function GarageLight() {
  return (
    <>
      <color attach="background" args={["#141517"]} />
      {HIVE.bars.map(({ at: [x, z], turn }) => (
        <mesh key={`${x} ${z}`} position={[x * 1.25, 4, z * 1.25]} rotation-y={turn}>
          <boxGeometry args={[0.17, 0.05, HIVE.edge * 1.25]} />
          <meshBasicMaterial color={[17, 18, 20]} />
        </mesh>
      ))}
      <Lightformer form="rect" intensity={1.3} color="#dfe6f2" position={[-9, 0.9, -5]} scale={[4, 1, 1]} target={LOOK} />
      <Lightformer form="rect" intensity={1.1} color="#dfe6f2" position={[8, 2.2, 6]} scale={[7, 2, 1]} target={LOOK} />
      <Lightformer form="rect" intensity={1} color="#dfe6f2" position={[5, 2.2, -8]} scale={[7, 2, 1]} target={LOOK} />
    </>
  );
}

const STEEL = "#8d9197";
const BLACK = "#0c0c0d";
/** Oficina: bancada com gavetas, carrinho, estante de rodas, compressor e pneus. Tudo em branco, preto e aço. */
const TOOLS: Placed[] = [
  ...[0.145, 0.885, 1.625].flatMap((y, row) => [-1.3, -0.44, 0.44, 1.3].map((d, i): Placed => ({ id: "wheel", at: [-6.08, y, 4.4 + d], turn: Math.PI / 2, tint: ["#c3c7cc", "#e8e8e5", "#2b2d31"][(row + i) % 3] }))),
  { id: "toolbox", at: [-5.6, 1.5], turn: Math.PI / 2, tint: "#e4e5e7" }, { id: "toolbox", at: [5.7, -1.2], turn: -Math.PI / 2, tint: "#17181a" },
  { id: "tires", at: [5.5, -5.4] }, { id: "tires", at: [4.7, -5.8] }, { id: "tires", at: [5.6, 5.6] },
  { id: "stool", at: [-5.2, -1.6], tint: "#17181a" }, { id: "stool", at: [-5.1, 0.4], tint: "#e4e5e7" }, { id: "wheel", at: [5.3, -4.5], turn: -1.1, tint: "#e8e8e5" },
];
const workshop = once(() => {
  const disc = new CylinderGeometry(1, 1, 1, 24);
  const bench = -2.2;
  return bake([
    // bancada
    box([0.72, 0.07, 4.6], [-6.08, 0.94, bench], "#b9bcc1"),
    ...[-1.55, 0, 1.55].flatMap((d, i) => [
      box([0.62, 0.86, 1.42], [-6.12, 0.47, bench + d], i === 1 ? "#dcdde0" : "#1b1c1f"),
      ...[0.2, 0.42, 0.64, 0.82].map((y) => box([0.03, 0.03, 1.2], [-5.8, y, bench + d], i === 1 ? BLACK : STEEL)),
    ]),
    // sobre a bancada: morsa, caixa e latas
    box([0.16, 0.2, 0.3], [-5.95, 1.07, bench - 1.7], STEEL),
    box([0.34, 0.26, 0.5], [-6.1, 1.1, bench + 1.6], "#e8e8e5"),
    ...[0.3, 0.44, 0.58, 0.76].map((d, i): Part => ({ geo: disc, scale: [0.05, 0.2 + (i % 2) * 0.05, 0.05], at: [-6.2, 1.08, bench + d], color: ["#e8e8e5", "#2b2d31", "#9a9da2", "#e8e8e5"][i] })),
    // estante com rodas
    ...[-1.75, 0, 1.75].map((d) => box([0.5, 2.3, 0.05], [-6.15, 1.15, 4.4 + d], STEEL)),
    ...[0.12, 0.86, 1.6].map((y) => box([0.5, 0.05, 3.5], [-6.15, y, 4.4], STEEL)),
    // compressor
    { geo: disc, turn: [Math.PI / 2, 0, 0], scale: [0.26, 1, 0.26], at: [5.9, 0.42, -2.4], color: "#dfe0e2" },
    box([0.3, 0.3, 0.42], [5.9, 0.82, -2.4], BLACK),
    // macaco e cavaletes ao lado da vaga
    box([0.34, 0.1, 0.9], [4.9, 0.1, 1.3], "#dcdde0"),
    box([0.04, 0.04, 0.9], [4.9, 0.42, 2.05], STEEL, { turn: [-0.7, 0, 0] }),
    // caibros do teto e eletrocalha
    ...[-6, -3, 0, 3, 6].map((z) => box([13, 0.24, 0.14], [0, 4.25, z], "#141517")),
    box([0.12, 0.12, 17], [-6.3, 3.5, 0], STEEL),
  ]);
});
