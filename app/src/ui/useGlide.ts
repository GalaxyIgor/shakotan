import { useLayoutEffect, useRef } from "react";

const ACTIVE = '[aria-current], [aria-selected="true"], [aria-pressed="true"]';
const EASE = "cubic-bezier(0.2, 0.9, 0.3, 1)";

/** Onde o adesivo (`::before`) está agora, mesmo no meio de um deslize: centro e tamanho. */
function plate(button: HTMLElement, moving: boolean) {
  const r = button.getBoundingClientRect();
  const style = getComputedStyle(button, "::before");
  const read = (value: string) => (moving ? value.split(" ").map(parseFloat) : []);
  const [x = 0, y = 0] = read(style.translate).map((v) => v || 0);
  const [sx = 1, sy = sx] = read(style.scale).map((v) => v || 1);
  return { x: r.left + r.width / 2 + x, y: r.top + r.height / 2 + y, width: r.width * sx, height: r.height * sy };
}

/** Numa fila com um só botão ativo, o adesivo desliza do botão anterior até o novo. `active` diz quando ele muda. */
export function useGlide<T extends HTMLElement>(active: string | null) {
  const box = useRef<T>(null);
  const last = useRef<HTMLElement | null | undefined>(undefined);
  useLayoutEffect(() => {
    const now = box.current?.querySelector<HTMLElement>(ACTIVE) ?? null;
    const before = last.current;
    last.current = now;
    // na primeira vez, ou quando a fila inteira trocou, não há de onde sair
    if (!now || before === undefined || before === now || (before && !before.isConnected)) return;
    if (!now.animate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let from: Keyframe = { scale: "0 1" };
    if (before) {
      const [a, b] = [plate(before, true), plate(now, false)];
      // fila escondida, como no modo foco: não há medida
      if (!a.width || !b.width) return;
      from = { translate: `${a.x - b.x}px ${a.y - b.y}px`, scale: `${a.width / b.width} ${a.height / b.height}` };
    }
    now.animate([from, { translate: "0px 0px", scale: "1 1" }], { duration: 280, easing: EASE, pseudoElement: "::before" });
  }, [active]);
  return box;
}
