import { create } from "zustand";
import { savedFlag, saveFlag } from "./flag";

/** Filtros da imagem. `depth`: fundo desfocado. `blur`: borrão de movimento. */
export type FilterId = "depth" | "blur";
const KEYS: Record<FilterId, string> = { depth: "shakotan.filtro-foco", blur: "shakotan.borrao" };

export const useFilters = create<Record<FilterId, boolean> & { toggle: (id: FilterId) => void }>()((set, get) => ({
  depth: savedFlag(KEYS.depth),
  blur: savedFlag(KEYS.blur),
  toggle: (id) => {
    const on = !get()[id];
    saveFlag(KEYS[id], on);
    set({ [id]: on });
  },
}));
