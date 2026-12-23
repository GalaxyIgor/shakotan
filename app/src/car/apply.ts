import { Quaternion, Vector3, type Mesh, type Object3D } from "three";
import { CLOSED, openingOf, OPENING_IDS, OPENINGS, windowOf, type Amounts } from "./openings";
import { PARKED, type Ride } from "./motion";
import { leanAt, type Pane } from "./pane";
import { lean, LEVEL, seat } from "./stance";
import { CARS } from "../cars";
import type { Pose } from "./timeline";
import type { Stance } from "../build/tune";

const AXLE = new Vector3(1, 0, 0);
/** Presas no eixo: a pinça e o que vai escrito nela não giram com a roda. */
const HELD = /^(caliper|trim)/;
const turn = new Quaternion();
const back = new Quaternion();
const pivot = new Vector3();
const axis = new Vector3();

/** Peça tocada: a visível mais próxima. O toque também atravessa peças escondidas, que não contam. */
export function touched(hits: { object: Object3D }[], nodes: Map<string, Object3D>): string | undefined {
  for (const { object } of hits) {
    let name: string | undefined;
    let shown = true;
    for (let o: Object3D | null = object; o; o = o.parent) {
      shown &&= o.visible;
      if (nodes.has(o.name)) name ??= o.name;
    }
    if (shown && name) return name;
  }
}

type Hinge = { hinge: [number, number, number]; axis: [number, number, number]; angle: number };

/** Leva um ponto da lataria para onde ele está com as partes abertas. */
export function follow(point: Vector3, node: string, nodes: Map<string, Object3D>, open: Amounts): void {
  const part = openingOf(node);
  if (part) swing(point, nodes.get(part)!, open[part]);
}

/** Gira um ponto da peça em torno da dobradiça. `turn` sai com a rotação usada. */
export function swing(point: Vector3, part: Object3D, amount: number): Quaternion {
  const { hinge, axis: a, angle } = part.userData as Hinge;
  turn.setFromAxisAngle(axis.set(...a), (angle * amount * Math.PI) / 180);
  point.sub(pivot.set(...hinge)).applyQuaternion(turn).add(pivot);
  return turn;
}

/** Aplica a pose ao modelo. Pode ser chamada quantas vezes for preciso: nada se acumula. */
export function applyPose(nodes: Map<string, Object3D>, pose: Pose, open: Amounts = CLOSED, stance: Stance = LEVEL, size = CARS[0].size, ride: Ride = PARKED): void {
  const { inset } = size;
  const { trackOffsetFront = inset, trackOffsetRear = inset } = nodes.get("fenders_lb")!.userData;
  const { y: level, tilt } = seat(stance.drop, size);
  const height = level + pose.bob + ride.shake;

  for (const [name, node] of nodes) {
    const p = pose.nodes.get(name);
    const revealed = OPENING_IDS.some((id) => OPENINGS[id].reveals === name && open[id] > 0);
    node.visible = p !== undefined || revealed;
    if (!node.visible) continue;
    if (!p) {
      node.position.set(0, height, 0);
      node.quaternion.copy(tilt);
      continue;
    }
    const [x, y, z] = p.offset;
    if (name.startsWith("wheel_")) {
      // a suspensão desce a carroceria; as rodas ficam no chão
      const base: { position: Vector3; turn: Quaternion } = (node.userData.base ??= { position: node.position.clone(), turn: node.quaternion.clone() });
      const axle = /_f[lr]$/.test(name) ? 0 : 1;
      const side = Math.sign(base.position.x);
      const out = ((axle ? trackOffsetRear : trackOffsetFront) - inset) * pose.wide + stance.offset[axle] / 1000;
      const { rise, turn: camber } = lean(stance.camber[axle], side, size);
      node.position.set(base.position.x + side * out + x, base.position.y + rise + y, base.position.z + z);
      node.quaternion.copy(base.turn).premultiply(turn.setFromAxisAngle(AXLE, p.spin + ride.roll)).premultiply(camber);
      for (const part of node.children) {
        const { material } = part as Mesh;
        // desfaz só o giro de rodar, no eixo como a roda o vê (as de um lado são a mesma peça virada)
        if (material && !Array.isArray(material) && HELD.test(material.name)) part.quaternion.setFromAxisAngle(pivot.copy(AXLE).applyQuaternion(back.copy(base.turn).invert()), -ride.roll);
      }
      continue;
    }
    node.position.set(x, y, z);
    node.quaternion.identity();
    node.scale.x = p.stretch;
    const window = windowOf(name);
    const pane = node.userData.pane as Pane | undefined;
    if (window && pane) {
      const down = (pane.sunk.value = pane.drop * open[window]);
      node.position.x += leanAt(pane, down);
      node.position.y -= down;
      node.visible = open[window] < 1; // guardado dentro da porta
    }
    const part = openingOf(name);
    if (part && open[part] > 0) node.quaternion.copy(swing(node.position, nodes.get(part)!, open[part]));
    node.position.applyQuaternion(tilt).y += height;
    node.quaternion.premultiply(tilt);
  }
}
