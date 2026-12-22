import { vi } from "vitest";
import { sharpnessFor } from "./framing";
import { dprFor, QUALITY, savedMode, saveMode } from "./quality";

const storage = (value: string | null = null) => {
  vi.stubGlobal("window", { localStorage: { getItem: () => value, setItem: (_: string, v: string) => (value = v) } });
};
afterEach(() => vi.unstubAllGlobals());

test("sem escolha salva, ou com valor estranho, o modo é o automático", () => {
  storage();
  expect(savedMode()).toBe("auto");
  storage("turbo");
  expect(savedMode()).toBe("auto");
});

test("a escolha fica no aparelho", () => {
  storage();
  saveMode("light");
  expect(savedMode()).toBe("light");
});

test("navegação privada que proíbe a memória não derruba a página", () => {
  vi.stubGlobal("window", {
    get localStorage(): Storage {
      throw new Error("proibido");
    },
  });
  expect(savedMode()).toBe("auto");
  expect(() => saveMode("high")).not.toThrow();
});

test("o automático e o de qualidade desenham tudo; o leve corta o que pesa", () => {
  const full = { mirror: true, samples: 4, shadow: 2048, drops: 1500 };
  expect(QUALITY.auto).toEqual(full);
  expect(QUALITY.high).toEqual(full);
  expect(QUALITY.light).toEqual({ mirror: false, samples: 0, shadow: 1024, drops: 500 });
});

test("nitidez: o automático segue a máquina, qualidade fica no teto e leve em 1 ponto por pixel", () => {
  const slowed = { ...sharpnessFor(3), now: 0.75 };
  expect(dprFor("auto", slowed)).toBe(0.75);
  expect(dprFor("high", slowed)).toBe(1.75);
  expect(dprFor("light", slowed)).toBe(1);
});
