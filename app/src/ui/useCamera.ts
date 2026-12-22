import { useCallback, useEffect, useRef, useState } from "react";
import { useBuild } from "../build/store";
import type { Shot } from "../car/Scene";
import { shotsFor, type ViewId } from "../car/views";

/** Vista atual. Segue as mudanças da montagem; uma escolha manual cancela o que estava programado. */
export function useCamera() {
  const [shot, setShot] = useState<Shot>({ id: "start" });
  const [grabbed, setGrabbed] = useState(false);
  const timers = useRef<number[]>([]);
  const cancel = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const show = (id: ViewId) => {
    setShot({ id });
    setGrabbed(false);
  };
  const look = useCallback((id: ViewId) => {
    cancel();
    show(id);
  }, []);
  /** A pessoa girou o carro: nada programado pode tirar a câmera da mão dela. */
  const grab = useCallback(() => {
    cancel();
    setGrabbed(true);
  }, []);

  useEffect(() => {
    const stop = useBuild.subscribe((now, before) => {
      const shots = shotsFor(before.build, now.build);
      if (!shots.length) return;
      cancel();
      for (const { id, at } of shots) {
        if (at === 0) show(id);
        else timers.current.push(window.setTimeout(() => show(id), at * 1000));
      }
    });
    return () => {
      stop();
      cancel();
    };
  }, []);

  return { shot, current: grabbed ? null : shot.id, look, grab };
}
