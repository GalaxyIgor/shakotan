import { create } from "zustand";
import { savedFlag, saveFlag } from "./flag";

/** Giro das rodas no modo movimento, em radianos por segundo. Mais rápido, os raios parecem andar para trás. */
export const ROLL = 12;
/** Velocidade do chão, em metros por segundo: a de um pneu de 33 cm nesse giro. */
export const ROAD = ROLL * 0.33;

/** Como o carro está rodando agora: ângulo das rodas e quanto a carroceria subiu, em metros. */
export type Ride = { roll: number; shake: number };
export const PARKED: Ride = { roll: 0, shake: 0 };

/** Tremor da carroceria: duas ondas fora de compasso, para não parecer relógio. */
export const shakeAt = (seconds: number): number => 0.0025 * Math.sin(seconds * 23) + 0.0015 * Math.sin(seconds * 37 + 1);

const KEY = "shakotan.movimento";
export const savedMotion = (): boolean => savedFlag(KEY);
export const saveMotion = (on: boolean): void => saveFlag(KEY, on);

export const useMotion = create<{ on: boolean; turn: (on: boolean) => void }>()((set) => ({
  on: savedMotion(),
  turn: (on) => {
    saveMotion(on);
    set({ on });
  },
}));
