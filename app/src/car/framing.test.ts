import { Vector3 } from "three";
import { fogRange, refit, retune, sharpnessFor } from "./framing";

test("mudar o tamanho da janela mantém o ângulo e o zoom escolhidos", () => {
  const target = new Vector3(0, 0.6, 0);
  const chosen = new Vector3(5, 1.5, -2).add(target); // lateral, mais perto que o padrão
  const before = chosen.clone().sub(target);
  const after = refit(chosen, target, 1.5).sub(target);
  expect(after.clone().normalize().distanceTo(before.clone().normalize())).toBeLessThan(1e-6);
  expect(after.length() / before.length()).toBeCloseTo(1.5);
});

test.each([2, 7.4, 22, 24])("a névoa nunca alcança o carro, com a câmera a %s m", (d) => {
  const [near, far] = fogRange(d);
  expect(near).toBeGreaterThan(d + 2.7);
  expect(far).toBeGreaterThan(near);
});

test("máquina lenta perde resolução até um mínimo e recupera quando sobra folga", () => {
  let s = sharpnessFor(3);
  expect(s.now).toBe(1.75);
  for (let i = 0; i < 10; i++) s = retune(s, false);
  expect(s.now).toBe(0.75);
  for (let i = 0; i < 10; i++) s = retune(s, true);
  expect(s.now).toBe(1.75);
});

test("a resolução para de subir depois de cair duas vezes logo após subir", () => {
  let s = retune(sharpnessFor(1), false);
  for (let i = 0; i < 6; i++) s = retune(retune(s, true), false);
  expect(s.now).toBe(0.75);
  expect(retune(s, true)).toBe(s);
});
