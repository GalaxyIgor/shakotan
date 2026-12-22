import { useCallback, useEffect, useRef, useState } from "react";
import type { CarSpec } from "../cars";

const IDLE = 45_000;
/** Tempo em que a tela ainda segura o toque que a acordou: o clique chega depois de o dedo sair. */
const SHIELD = 500;
/** O mouse ainda se mexe logo depois de clicar no botão; e mesa que treme não é gente. */
const SETTLE = 800;
const SHAKE = 12;
const USES = ["pointerdown", "keydown", "wheel", "scroll", "input"] as const;

/**
 * Modo descanso: número da tomada em cena, ou nada.
 * `ready`: há carro para mostrar. `auto`: pode entrar sozinho por falta de uso.
 */
export function useReel(car: CarSpec, ready: boolean, auto: boolean) {
  const [take, setTake] = useState<number | null>(null);
  const [waking, setWaking] = useState(false);
  const shield = useRef(0);
  const on = take !== null;
  const start = useCallback(() => setTake(0), []);
  const next = useCallback(() => setTake((n) => (n === null ? n : n + 1)), []);
  const stop = useCallback(() => {
    setTake(null);
    setWaking(true);
    window.clearTimeout(shield.current);
    shield.current = window.setTimeout(() => setWaking(false), SHIELD);
  }, []);
  useEffect(() => () => window.clearTimeout(shield.current), []);

  // um link aberto no meio do passeio troca o carro: a pessoa voltou
  useEffect(() => setTake(null), [car, ready]);

  useEffect(() => {
    if (on || !ready || !auto) return;
    let timer = 0;
    let mouse = "";
    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => (document.hidden ? arm() : start()), IDLE);
    };
    // o navegador avisa de "movimento" quando a página muda embaixo do mouse parado
    const move = ({ screenX, screenY }: PointerEvent) => {
      const at = `${screenX} ${screenY}`;
      if (at !== mouse) arm();
      mouse = at;
    };
    arm();
    USES.forEach((e) => window.addEventListener(e, arm, { capture: true, passive: true }));
    window.addEventListener("pointermove", move, true);
    document.addEventListener("visibilitychange", arm);
    return () => {
      window.clearTimeout(timer);
      USES.forEach((e) => window.removeEventListener(e, arm, true));
      window.removeEventListener("pointermove", move, true);
      document.removeEventListener("visibilitychange", arm);
    };
  }, [on, ready, auto, start]);

  useEffect(() => {
    if (!on) return;
    const since = performance.now();
    let from: [number, number] | null = null;
    const move = ({ screenX, screenY }: PointerEvent) => {
      if (performance.now() - since < SETTLE) return;
      from ??= [screenX, screenY];
      if (Math.hypot(screenX - from[0], screenY - from[1]) > SHAKE) stop();
    };
    const key = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
      }
      stop();
    };
    window.addEventListener("pointermove", move, true);
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerdown", stop, true);
    window.addEventListener("wheel", stop, { capture: true, passive: true });
    return () => {
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("pointerdown", stop, true);
      window.removeEventListener("wheel", stop, true);
    };
  }, [on, stop]);

  return { take, waking, start, next };
}
