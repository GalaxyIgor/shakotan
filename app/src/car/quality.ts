import { create } from "zustand";
import type { Sharpness } from "./framing";

/** Modo de desempenho. Vale para o aparelho, não para a montagem. */
export type Mode = "auto" | "high" | "light";
export const MODES: { id: Mode; label: string; about: string }[] = [
  { id: "auto", label: "Automático", about: "ajusta a nitidez sozinho" },
  { id: "high", label: "Qualidade", about: "tudo no máximo" },
  { id: "light", label: "Leve", about: "para aparelho fraco" },
];

/** `mirror`: reflexo no chão. `samples`: bordas suavizadas. `shadow`: lado da sombra do carro. `drops`: gotas de chuva. */
export type Quality = { mirror: boolean; samples: 0 | 4; shadow: number; drops: number };
const FULL: Quality = { mirror: true, samples: 4, shadow: 2048, drops: 1500 };
export const QUALITY: Record<Mode, Quality> = {
  auto: FULL,
  high: FULL,
  light: { mirror: false, samples: 0, shadow: 1024, drops: 500 },
};

/** Pontos por pixel em cada modo. `auto` é a nitidez que o medidor de quadros escolheu. */
export function dprFor(mode: Mode, auto: Sharpness): number {
  if (mode === "auto") return auto.now;
  return mode === "high" ? auto.most : 1;
}

const KEY = "shakotan.desempenho";
export function savedMode(): Mode {
  try {
    const id = window.localStorage.getItem(KEY);
    return MODES.find((m) => m.id === id)?.id ?? "auto";
  } catch {
    return "auto"; // navegação privada pode proibir a leitura
  }
}
export function saveMode(id: Mode): void {
  try {
    window.localStorage.setItem(KEY, id);
  } catch {
    // sem permissão: vale só até fechar a página
  }
}

export const useMode = create<{ mode: Mode; choose: (mode: Mode) => void }>()((set) => ({
  mode: savedMode(),
  choose: (mode) => {
    saveMode(mode);
    set({ mode });
  },
}));
export const useQuality = () => QUALITY[useMode((s) => s.mode)];
