import type { PointerEvent } from "react";
import type { Build } from "../build/catalog";

/** Mostra uma montagem no carro sem escolher nada; `null` volta à atual. */
export type Preview = (parts: Build | null) => void;

/** Só o mouse passa por cima sem escolher; no toque, encostar já é a escolha. */
export const hover = (preview: Preview, parts: Build) => ({
  onPointerEnter: (e: PointerEvent) => {
    if (e.pointerType === "mouse") preview(parts);
  },
  onPointerLeave: () => preview(null),
});
