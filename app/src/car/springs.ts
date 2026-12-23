import { Curve, CylinderGeometry, Group, Mesh, MeshStandardMaterial, TubeGeometry, Vector3, type BufferGeometry, type Object3D } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Stance } from "../build/tune";
import type { CarSpec } from "../cars";
import { WHEEL_IDS } from "./parts";
import { lean } from "./stance";

/** Do centro da roda de fábrica para dentro, em metros: logo atrás do disco de freio. */
export const INBOARD = 0.14;
/** Quanto a torre passa do topo do pneu, em metros: o apoio some no teto da caixa de roda, e no vão fica só a espiral. */
export const TOWER = 0.11;

const COIL = 0.066; // raio da espiral
const WIRE = 0.0085; // raio do arame
const TURNS = 8;
const FLAT = 0.75; // volta deitada em cada ponta, como em mola de verdade
const SEAT = 0.09; // altura do prato de baixo
const CAP = 0.03; // do topo até onde a mola encosta
const UP = new Vector3(0, 1, 0);

/** Espiral de altura `height`, a partir de y = 0. */
class Helix extends Curve<Vector3> {
  height: number;
  constructor(height: number) {
    super();
    this.height = height;
  }
  getPoint(t: number, out = new Vector3()): Vector3 {
    const turn = t * TURNS;
    const climb = Math.min(1, Math.max(0, (turn - FLAT) / (TURNS - 2 * FLAT)));
    return out.set(Math.cos(turn * Math.PI * 2) * COIL, this.height * climb, Math.sin(turn * Math.PI * 2) * COIL);
  }
}

/** Cilindros empilhados: raio, começo e fim no eixo y. */
const lathe = (...rings: [number, number, number][]): BufferGeometry =>
  mergeGeometries(rings.map(([radius, from, to]) => new CylinderGeometry(radius, radius, to - from, 24).translate(0, (from + to) / 2, 0)))!;

/** As quatro molas, atrás das rodas. `settle` vem depois de `applyPose`: o pé fica no cubo, o topo segue a carroceria e só a espiral encurta. */
export function buildSprings(nodes: Map<string, Object3D>, size: CarSpec["size"]) {
  const reach = size.radius + TOWER;
  const free = reach - SEAT - CAP;
  const coil = new TubeGeometry(new Helix(free), TURNS * 28, WIRE, 8);
  const tube = lathe([0.027, 0, 0.21], [0.034, SEAT - 0.03, SEAT - 0.018], [COIL + 0.014, SEAT - 0.018, SEAT - WIRE]);
  // medidos a partir do topo: a haste entra no tubo quando o carro desce
  const mount = lathe([0.011, -0.24, 0], [0.02, -0.1, -CAP], [COIL + 0.014, WIRE - CAP, 0]);
  // um pouco de brilho próprio, para não sumir no escuro da caixa de roda
  const red = new MeshStandardMaterial({ name: "spring", color: "#e01020", roughness: 0.35, metalness: 0.1, emissive: "#e01020", emissiveIntensity: 0.25 });
  const steel = new MeshStandardMaterial({ name: "damper", color: "#a9afb6", roughness: 0.35, metalness: 0.6, emissive: "#a9afb6", emissiveIntensity: 0.08 });

  const corners = WHEEL_IDS.map((id, i) => {
    // o lugar é guardado agora: depois a roda se move, vira ou dá lugar à da LB
    const foot = nodes.get(`wheel_${id}`)!.position.clone();
    const side = Math.sign(foot.x);
    foot.x -= side * INBOARD;
    const part = new Group();
    part.name = `spring_${id}`;
    const [spring, , rod] = [new Mesh(coil, red), new Mesh(tube, steel), new Mesh(mount, steel)].map((m) => (part.add(m), m));
    spring.position.y = SEAT;
    return { part, spring, rod, foot, side, axle: i >> 1 };
  });

  const top = new Vector3();
  const settle = ({ camber }: Stance) => {
    const body = nodes.get("body")!;
    for (const { part, spring, rod, foot, side, axle } of corners) {
      part.position.copy(foot);
      part.position.y += lean(camber[axle], side, size).rise;
      top.copy(foot).setY(foot.y + reach).applyQuaternion(body.quaternion).add(body.position).sub(part.position);
      const length = top.length();
      part.quaternion.setFromUnitVectors(UP, top.divideScalar(length));
      rod.position.y = length;
      spring.scale.y = (length - SEAT - CAP) / free;
    }
  };
  return { parts: corners.map((c) => c.part), settle };
}
