import { vi } from "vitest";
import { savedMotion, saveMotion, shakeAt } from "./motion";

const storage = (value: string | null = null) => {
  vi.stubGlobal("window", { localStorage: { getItem: () => value, setItem: (_: string, v: string) => (value = v) } });
};
afterEach(() => vi.unstubAllGlobals());

test("o movimento começa desligado e a escolha fica no aparelho", () => {
  storage();
  expect(savedMotion()).toBe(false);
  saveMotion(true);
  expect(savedMotion()).toBe(true);
  saveMotion(false);
  expect(savedMotion()).toBe(false);
});

test("navegação privada que proíbe a memória não derruba a página", () => {
  vi.stubGlobal("window", {
    get localStorage(): Storage {
      throw new Error("proibido");
    },
  });
  expect(savedMotion()).toBe(false);
  expect(() => saveMotion(true)).not.toThrow();
});

test("o tremor existe e nunca passa de 4 mm", () => {
  const samples = Array.from({ length: 2000 }, (_, i) => shakeAt(i / 97));
  expect(Math.max(...samples.map(Math.abs))).toBeLessThanOrEqual(0.004);
  expect(Math.max(...samples)).toBeGreaterThan(0.001);
  expect(Math.min(...samples)).toBeLessThan(-0.001);
});
