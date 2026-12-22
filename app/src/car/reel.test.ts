import { getBounds } from "@gltf-transform/core";
import { PerspectiveCamera, Vector3 } from "three";
import { CARS } from "../cars";
import { openModel } from "./measure";
import { nodesIn } from "./parts";
import { lensFor, shootAt, stageFor, takeAt, TAKES, TAKES_PER_STAGE } from "./reel";
import { STAGE_IDS } from "./stages/stages";

const MOMENTS = Array.from({ length: 21 }, (_, i) => i / 20);
/** Onde nenhum cenário tem obstáculo nem esconde peças quando a câmera passa. */
const FREE = { min: [-4.3, 0.15, -4.9], max: [4.3, 3.4, 6.2] };
const SCREENS = { computador: 16 / 9, ultralargo: 21 / 9, quadrado: 1, celular: 375 / 812 };

describe.each(CARS.map((car) => [car.name, car] as const))("%s", (_, car) => {
  let min: number[];
  let max: number[];
  beforeAll(async () => {
    const { gltf } = await openModel(`public/models/${car.model}`, nodesIn(car));
    const boxes = nodesIn(car).map((n) => getBounds(gltf.get(n)!)).filter((b) => b.min.every(Number.isFinite));
    min = [0, 1, 2].map((k) => Math.min(...boxes.map((b) => b.min[k])));
    max = [0, 1, 2].map((k) => Math.max(...boxes.map((b) => b.max[k])));
  }, 30_000);

  test.each(TAKES.map((take) => [take.id, take] as const))("%s: câmera livre, fora do carro e olhando para ele", (_, take) => {
    for (const t of MOMENTS) {
      const { position, target } = shootAt(take, car, t);
      position.forEach((v, k) => {
        expect(v, `eixo ${"xyz"[k]} em ${t}`).toBeGreaterThanOrEqual(FREE.min[k]);
        expect(v, `eixo ${"xyz"[k]} em ${t}`).toBeLessThanOrEqual(FREE.max[k]);
      });
      const gap = Math.max(...position.map((v, k) => Math.max(min[k] - v, v - max[k])));
      expect(gap, `distância do carro em ${t}`).toBeGreaterThan(0.3);
      target.forEach((v, k) => {
        expect(v).toBeGreaterThanOrEqual(min[k] - 0.05);
        expect(v).toBeLessThanOrEqual(max[k] + 0.05);
      });
    }
  });
});

test("cada tomada se move, sem disparar", () => {
  for (const take of TAKES) {
    const [a, b] = [shootAt(take, CARS[0], 0), shootAt(take, CARS[0], 1)].map((v) => new Vector3(...v.position));
    expect(a.distanceTo(b), take.id).toBeGreaterThan(0.3);
    expect(a.distanceTo(b) / take.seconds, take.id).toBeLessThan(1.6);
    expect(take.seconds).toBeGreaterThanOrEqual(5);
    expect(take.seconds).toBeLessThanOrEqual(7);
  }
});

test("a lente abre na tela estreita, até um limite", () => {
  for (const { fov } of TAKES) {
    expect(lensFor(fov, SCREENS.computador)).toBeCloseTo(fov);
    expect(lensFor(fov, SCREENS.ultralargo)).toBeCloseTo(fov);
    expect(lensFor(fov, SCREENS.quadrado)).toBeGreaterThan(fov);
    expect(lensFor(fov, SCREENS.celular)).toBeLessThanOrEqual(72);
  }
});

test("o plano aberto mostra o carro inteiro no computador", () => {
  const take = TAKES.find((t) => t.id === "wide")!;
  const cam = new PerspectiveCamera(lensFor(take.fov, SCREENS.computador), SCREENS.computador, 0.1, 80);
  for (const t of MOMENTS) {
    const { position, target } = shootAt(take, CARS[0], t);
    cam.position.set(...position);
    cam.lookAt(...target);
    cam.updateMatrixWorld();
    for (const x of [-1, 1]) for (const y of [0, 1.35]) for (const z of [-2.35, 2.35]) {
      const p = new Vector3(x, y, z).project(cam);
      expect(Math.max(Math.abs(p.x), Math.abs(p.y)), `${x} ${y} ${z} em ${t}`).toBeLessThan(0.95);
    }
  }
});

test("muda de cenário a cada cinco tomadas, começando pelo atual, e passa por todos", () => {
  const seen = Array.from({ length: STAGE_IDS.length * TAKES_PER_STAGE }, (_, n) => stageFor(n, "meet"));
  expect(seen.slice(0, 6)).toEqual(["meet", "meet", "meet", "meet", "meet", "tokyo"]);
  expect(new Set(seen).size).toBe(STAGE_IDS.length);
  expect(stageFor(seen.length, "meet")).toBe("meet");
});

test("na volta seguinte, o mesmo cenário recebe outras tomadas", () => {
  const round = STAGE_IDS.length * TAKES_PER_STAGE;
  expect(takeAt(0).id).toBe("wide");
  expect(takeAt(round).id).not.toBe(takeAt(0).id);
});
