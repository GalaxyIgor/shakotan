import { create } from "zustand";

type State = {
  /** A página de escolha está na tela. */
  open: boolean;
  /** Já há um carro no configurador para onde voltar. */
  entered: boolean;
  /** Já se escolheu, mas a página ainda desliza para fora (ui/choose.css). */
  leaving: boolean;
  show: () => void;
  close: () => void;
  /** A página acabou de sair da tela. */
  gone: () => void;
};

/** Quem pediu menos animação no sistema troca de página de uma vez. */
const moves = () => !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Sem montagem no endereço, a visita começa pela escolha do carro. */
const linked = () => window.location.hash.length > 1;
export const useChoosing = create<State>()((set) => ({
  open: !linked(),
  entered: linked(),
  leaving: false,
  show: () => set({ open: true, leaving: false }),
  close: () => set((s) => ({ open: false, entered: true, leaving: s.leaving || (s.open && moves()) })),
  gone: () => set({ leaving: false }),
}));

window.addEventListener("hashchange", () => linked() && useChoosing.getState().close());
