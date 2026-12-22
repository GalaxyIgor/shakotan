import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { PerspectiveCamera, type Fog } from "three";
import type { CarSpec } from "../cars";
import { fogRange } from "./framing";
import { lensFor, shootAt, takeAt } from "./reel";

/** Numa máquina lenta, a tomada dura o mesmo; só o engasgo da troca de cenário não conta inteiro. */
const MAX_FRAME = 0.25;
/** Num detalhe, a névoa conta como se a câmera estivesse aqui: perto demais, ela apagaria o fundo. */
const FAR = 7;

/** Câmera do modo descanso. É outra câmera: a da pessoa fica parada onde estava. `still` mostra só o meio de cada tomada. */
export function ReelCamera({ car, n, still, haze, onEnd }: { car: CarSpec; n: number; still: boolean; haze: [number, number]; onEnd: () => void }) {
  const get = useThree((s) => s.get);
  const set = useThree((s) => s.set);
  const { width, height } = useThree((s) => s.size);
  const [camera] = useState(() => new PerspectiveCamera(40, 1, 0.1, 700));
  const elapsed = useRef(0);
  const take = takeAt(n);

  useLayoutEffect(() => {
    const before = get().camera;
    set({ camera });
    return () => set({ camera: before });
  }, [get, set, camera]);

  const place = useCallback(() => {
    const { position, target } = shootAt(take, car, still ? 0.5 : Math.min(1, elapsed.current / take.seconds));
    camera.position.set(...position);
    camera.lookAt(...target);
    return Math.hypot(...position.map((v, i) => v - target[i]));
  }, [camera, car, take, still]);

  useLayoutEffect(() => {
    elapsed.current = 0;
    place();
  }, [n, place]);
  useLayoutEffect(() => {
    camera.aspect = width / height;
    camera.fov = lensFor(take.fov, camera.aspect);
    camera.updateProjectionMatrix();
  }, [camera, take, width, height]);

  useFrame(({ scene }, delta) => {
    const before = elapsed.current;
    elapsed.current += Math.min(delta, MAX_FRAME);
    const fog = scene.fog as Fog | null;
    if (fog) [fog.near, fog.far] = fogRange(Math.max(FAR, place()), haze);
    else place();
    if (before < take.seconds && elapsed.current >= take.seconds) onEnd();
  });
  return null;
}
