import { OrbitControls, PerformanceMonitor, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Object3D, type Fog, type PerspectiveCamera, type Light, MathUtils, type Vector3 } from "three";
import type { Build } from "../build/catalog";
import { carOf, type CarSpec } from "../cars";
import { Car, modelUrl } from "./Car";
import { fogRange, refit, retune, sharpnessFor } from "./framing";
import { Hotspots, type SpotId } from "./Hotspots";
import { useMotion } from "./motion";
import { dprFor, useMode } from "./quality";
import type { Lights } from "./lamps";
import { OPENINGS, type OpeningId } from "./openings";
import { ReelCamera } from "./ReelCamera";
import { Road } from "./Road";
import { preloadGuests } from "./stages/models";
import { Stage } from "./stages/Stage";
import { STAGES, type StageId } from "./stages/stages";
import { FOV, lensOf, travel, viewFor, type View, type ViewId } from "./views";

const TRAVEL = 0.95;
const MAX_FRAME = 0.05;
/** Quadros por segundo: abaixo do primeiro a imagem perde pontos, acima do segundo ganha. */
const PACE = (): [number, number] => [40, 57];
export type Shot = { id: ViewId };

export function resetModel(car: CarSpec) {
  useGLTF.clear(modelUrl(car));
}

/** Leva a câmera à vista pedida. Quem gira o carro com o dedo assume o controle. `away`: o modo descanso está com a tela. */
function CameraRig({ car, shot, still, away, haze, onGrab }: { car: CarSpec; shot: Shot; still: boolean; away: boolean; haze: [number, number]; onGrab: () => void }) {
  // sempre a mesma: o modo descanso põe outra câmera no lugar desta por um tempo
  const get = useThree((s) => s.get);
  const [camera] = useState(() => get().camera as PerspectiveCamera);
  const { width, height } = useThree((s) => s.size);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const trip = useRef<{ from: View; to: View; t: number } | null>(null);
  const last = useRef<{ shot: Shot; aspect: number } | null>(null);
  const free = useRef(false);
  /** Onde a câmera estava ao começar o descanso. A tela muda de tamanho na ida e na volta; a conta parte sempre daqui. */
  const kept = useRef<{ position: Vector3; aspect: number } | null>(null);
  const aspect = width / height;

  const place = useCallback(
    (v: View) => {
      camera.position.set(...v.position);
      controls.current!.target.set(...v.target);
      controls.current!.update();
    },
    [camera],
  );

  useLayoutEffect(() => {
    if (away) kept.current = { position: camera.position.clone(), aspect: last.current!.aspect };
  }, [away, camera]);

  useLayoutEffect(() => {
    // o Canvas só cuida da proporção da câmera que está em uso
    camera.aspect = aspect;
    camera.fov = lensOf(aspect);
    camera.updateProjectionMatrix();
    const goal = viewFor(shot.id, aspect, car);
    const before = last.current;
    last.current = { shot, aspect };
    if (before && before.shot === shot) {
      // só a tela mudou de tamanho
      if (!free.current) return void ((trip.current = null), place(goal));
      const base = kept.current ?? { position: camera.position, aspect: before.aspect };
      const ratio = viewFor("start", aspect).position[2] / viewFor("start", base.aspect).position[2];
      camera.position.copy(refit(base.position, controls.current!.target, ratio));
      return;
    }
    free.current = false;
    kept.current = null;
    if (!before || still) return void ((trip.current = null), place(goal));
    trip.current = { from: { position: camera.position.toArray(), target: controls.current!.target.toArray() }, to: goal, t: 0 };
  }, [car, shot, aspect, still, camera, place]);

  useFrame(({ scene }, delta) => {
    const go = trip.current;
    if (go) {
      go.t = Math.min(1, go.t + Math.min(delta, MAX_FRAME) / TRAVEL);
      const eased = go.t < 0.5 ? 4 * go.t ** 3 : 1 - (-2 * go.t + 2) ** 3 / 2;
      place(travel(go.from, go.to, eased));
      if (go.t === 1) trip.current = null;
    }
    const fog = scene.fog as Fog | null;
    if (fog && !away) [fog.near, fog.far] = fogRange(camera.position.distanceTo(controls.current!.target), haze);
  });

  return (
    <OrbitControls
      ref={controls}
      camera={camera}
      enablePan={false}
      minDistance={1.9}
      maxDistance={24}
      minPolarAngle={0.5}
      maxPolarAngle={1.52}
      onStart={() => {
        trip.current = null;
        free.current = true;
        kept.current = null;
        onGrab();
      }}
    />
  );
}

/** Luz dos faróis no chão e na parede. Fica sempre na cena: criar luz na hora engasga. */
function Beams({ on, cabin }: { on: Lights; cabin: boolean }) {
  const aims = useMemo(
    () =>
      [-1, 1].map((side) => {
        const o = new Object3D();
        o.position.set(side * 0.95, 0, 8);
        return o;
      }),
    [],
  );
  const lamps = useRef<(Light | null)[]>([]);
  // brilho de cada luz e a rapidez com que ela chega lá; a da cabine espera o vidro terminar de subir
  const goals = [[on.headlights ? 85 : 0, 14], [on.headlights ? 85 : 0, 14], [on.taillights ? 0.9 : 0, 14], [cabin ? 1.6 : 0, cabin ? 8 : 2.5]];
  useFrame((_, delta) => {
    goals.forEach(([goal, speed], i) => {
      const lamp = lamps.current[i];
      if (lamp) lamp.intensity = MathUtils.damp(lamp.intensity, goal, speed, Math.min(delta, MAX_FRAME));
    });
  });
  const lamp = (i: number) => (l: Light | null) => void (lamps.current[i] = l);
  return (
    <>
      {aims.map((aim, i) => (
        <group key={i}>
          <primitive object={aim} />
          <spotLight ref={lamp(i)} position={[aim.position.x * 0.72, 0.7, 2.3]} target={aim} angle={0.58} penumbra={0.8} distance={14} color="#cfe0ff" intensity={0} />
        </group>
      ))}
      <pointLight ref={lamp(2)} position={[0, 0.55, -3]} color="#ff2010" distance={5} intensity={0} />
      {/* luz de cortesia, com porta ou vidro aberto */}
      <pointLight ref={lamp(3)} position={[0, 1.12, -0.05]} color="#fff1dc" distance={2} intensity={0} />
    </>
  );
}

/** Símbolo de carregamento: uma roda de cinco raios duplos, em traço fino. O arco claro do pneu mostra o giro. */
function Wheel() {
  return (
    <svg viewBox="-32 -32 64 64" aria-hidden="true">
      <circle r="30" opacity="0.35" />
      <path d="M0 -30A30 30 0 0 1 28.5 9.3" />
      <circle r="23" />
      <circle r="4.5" />
      {[0, 72, 144, 216, 288].map((turn) => (
        <path key={turn} d="M-1.8 -4.2L-4.6 -22.5M1.8 -4.2L4.6 -22.5" transform={`rotate(${turn})`} />
      ))}
    </svg>
  );
}

/** `reel`: número da tomada do modo descanso, ou nada. `paused`: a página de escolha cobre a cena, que para de ser desenhada. `veiled`: a página está saindo, e o carro espera por ela para surgir. */
type Props = { stage: StageId; build: Build; original: boolean; shot: Shot; still: boolean; onGrab: () => void; opened: ReadonlySet<OpeningId>; lights: Lights; onPick: (node: string) => void; reel: number | null; onTakeEnd: () => void; onReady: (ready: boolean) => void; paused: boolean; veiled: boolean };

export default function Scene({ stage, build, original, shot, still, onGrab, opened, lights, onPick, reel, onTakeEnd, onReady, paused, veiled }: Props) {
  const spots = useRef(new Map<SpotId, HTMLElement>());
  const car = carOf(build);
  const [loaded, setLoaded] = useState<CarSpec | null>(null);
  const ready = loaded === car;
  const onLoad = useCallback(() => setLoaded(car), [car]);
  const [seen, setSeen] = useState<CarSpec | null>(null);
  const onShown = useCallback(() => setSeen(car), [car]);
  useEffect(() => {
    if (!ready) return;
    onReady(true);
    return () => onReady(false);
  }, [ready, onReady]);
  const resting = reel !== null;
  // o passeio muda de cenário sozinho: o que falta baixar vem antes, para não interromper
  useEffect(() => {
    if (resting) preloadGuests();
  }, [resting]);
  const [sharpness, setSharpness] = useState(() => sharpnessFor(window.devicePixelRatio));
  const mode = useMode((s) => s.mode);
  const rolling = useMotion((s) => s.on);

  return (
    <>
      <Canvas frameloop={paused ? "never" : "always"} shadows="percentage" dpr={dprFor(mode, sharpness)} camera={{ fov: FOV, near: 0.1, far: 700 }}>
        {/* só mede depois de o carro carregar: a espera pareceria lentidão */}
        {ready && mode === "auto" && <PerformanceMonitor bounds={PACE} onDecline={() => setSharpness((s) => retune(s, false))} onIncline={() => setSharpness((s) => retune(s, true))} />}
        <CameraRig car={car} shot={shot} still={still} away={resting} haze={STAGES[stage].fog} onGrab={onGrab} />
        {reel !== null && <ReelCamera car={car} n={reel} still={still} haze={STAGES[stage].fog} onEnd={onTakeEnd} />}
        <Suspense fallback={null}>
          {/* espera separada: ao trocar de carro, o cenário continua na tela */}
          <Suspense fallback={null}>
            <Car key={car.id} car={car} rain={STAGES[stage].rain} build={build} original={original} still={still} opened={opened} lights={lights} spots={spots} onPick={onPick} veiled={veiled} onReady={onLoad} onShown={onShown} />
          </Suspense>
          <Beams on={lights} cabin={[...opened].some((id) => OPENINGS[id].reveals === "interior")} />
          <Stage id={stage} still={still} size={car.size} />
          {rolling && <Road />}
        </Suspense>
      </Canvas>
      {/* depois da cena, para ficar na frente: ao trocar de carro, o cenário continua na tela */}
      {seen !== car && (
        <p className="loading" role="status" data-done={ready || undefined}>
          <span className="hidden">Carregando o carro</span>
          <Wheel />
        </p>
      )}
      {ready && seen === car && !resting && <Hotspots car={car} spots={spots} opened={opened} lights={lights} onPick={onPick} />}
    </>
  );
}
