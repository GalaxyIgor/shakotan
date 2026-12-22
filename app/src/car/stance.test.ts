import { Vector3 } from "three";
import { Glide, lean, LEVEL, seat } from "./stance";

const at = (drop: number[], x: number, z: number) => {
  const { y, tilt } = seat(drop);
  return new Vector3(x, 0, z).applyQuaternion(tilt).y + y;
};
test("carroceria reta desce por igual", () => {
  expect(at([50, 50, 50, 50], 0.8, 1.3)).toBeCloseTo(-0.05);
});
test("frente baixa: o bico desce, a traseira fica", () => {
  expect(at([80, 80, 20, 20], 0, 1.39)).toBeCloseTo(-0.08, 3);
  expect(at([80, 80, 20, 20], 0, -1.39)).toBeCloseTo(-0.02, 3);
});
test("lado esquerdo baixo inclina para a esquerda", () => {
  expect(at([80, 20, 80, 20], 0.85, 0)).toBeCloseTo(-0.08, 3);
  expect(at([80, 20, 80, 20], -0.85, 0)).toBeCloseTo(-0.02, 3);
});
test("uma roda só: nenhuma ponta passa do que foi pedido", () => {
  for (const d of [[80, 0, 0, 0], [0, 80, 80, 0], [10, 80, 30, 60]])
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([x, z], i) => expect(at(d, x * 0.85, z * 1.39)).toBeGreaterThan(-d[i] / 1000 - 0.001));
});
test("cambagem negativa: o topo entra dos dois lados e o pneu segue no chão", () => {
  for (const side of [1, -1]) {
    const { rise, turn } = lean(6, side);
    expect(new Vector3(0, 0.372, 0).applyQuaternion(turn).x * side).toBeLessThan(-0.02);
    const low = Math.min(...[-0.12, 0.12].map((x) => new Vector3(x, -0.372, 0).applyQuaternion(turn).y));
    expect(0.372 + rise + low).toBeCloseTo(0, 5);
  }
});
test("desliza até a postura pedida e para; corte é imediato", () => {
  const to = { ...LEVEL, drop: [80, 80, 90, 90] };
  const g = new Glide(LEVEL);
  g.go(to);
  g.tick(1 / 60);
  expect(g.stance.drop[0]).toBeGreaterThan(0);
  expect(g.stance.drop[0]).toBeLessThan(20);
  for (let i = 0; i < 180; i++) g.tick(1 / 60);
  expect(g.busy).toBe(false);
  expect(g.stance).toEqual(to);
  g.go(LEVEL, true);
  expect(g.stance).toEqual(LEVEL);
});
