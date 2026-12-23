import { carOf, CARS, type CarSpec } from "../cars";
import type { Build, SlotId } from "../build/catalog";

const GTR = CARS[0];
export const WHEEL_IDS = ["fl", "fr", "rl", "rr"] as const;
const slotsIn = (car: CarSpec) => Object.keys(car.nodes) as SlotId[];

/** Todos os nós que o modelo de um carro precisa ter. */
export const nodesIn = (car: CarSpec): string[] => [...car.shell, ...car.inside, ...new Set(Object.values(car.nodes).flatMap((o) => Object.values(o).flat()))];

/** Os do GT-R. */
export const NODES = GTR.nodes as Record<SlotId, { stock: string[]; [option: string]: string[] }>;
export const SHELL = GTR.shell;
export const INSIDE = GTR.inside;
export const ALL_NODES = nodesIn(GTR);

export function nodeSlot(node: string, car = GTR): SlotId | undefined {
  return slotsIn(car).find((s) => Object.values(car.nodes[s]!).some((list) => list.includes(node)));
}

export function nodesOf(build: Build, slot: SlotId): string[] {
  const { nodes, fits } = carOf(build);
  const list = nodes[slot]?.[build[slot] ?? "stock"] ?? [];
  return list.filter((n) => {
    const fit = fits?.[n];
    return !fit || (build[fit[0]] ?? "stock") === fit[1];
  });
}

export function visibleNodes(build: Build): string[] {
  const car = carOf(build);
  return [...car.shell, ...slotsIn(car).flatMap((s) => nodesOf(build, s))];
}

export function assertNodes(found: string[], car = GTR): void {
  const missing = nodesIn(car).filter((n) => !found.includes(n));
  if (missing.length) throw new Error(`Peças ausentes no modelo 3D: ${missing.join(", ")}`);
}
