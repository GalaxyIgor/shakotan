import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import type { Build } from "./build/catalog";
import { useBuild } from "./build/store";
import { carOf, type CarSpec } from "./cars";
import Scene, { resetModel } from "./car/Scene";
import { LIGHTS_OFF, type Lights } from "./car/lamps";
import { pickAction, type OpeningId } from "./car/openings";
import { savedStage, saveStage, STAGE_IDS, STAGES, type StageId } from "./car/stages/stages";
import { stageFor } from "./car/reel";
import type { ViewId } from "./car/views";
import { failureText } from "./failure";
import { Cars } from "./ui/Cars";
import { Dock, tabsOf, type Section } from "./ui/Dock";
import { Icon } from "./ui/Icon";
import { List } from "./ui/List";
import { Reel } from "./ui/Reel";
import { Settings } from "./ui/Settings";
import { Total } from "./ui/Total";
import { useCamera } from "./ui/useCamera";
import { useReel } from "./ui/useReel";
import { useStill } from "./ui/useStill";

const CAMERAS: { id: ViewId; label: string }[] = [
  { id: "start", label: "Inteiro" },
  { id: "front", label: "Frente" },
  { id: "side", label: "Lado" },
  { id: "rear", label: "Traseira" },
];

const SHUT: ReadonlySet<OpeningId> = new Set();
const LIGHTS_ON: Lights = { headlights: true, taillights: true };
/** Onde a câmera fica em cada seção que não é uma peça. */
const SHOT: Partial<Record<Section, ViewId>> = { kit: "start", color: "start", finish: "start", decals: "fenders", plate: "plate", rim: "wheels", height: "suspension", camber: "front" };

class CarBoundary extends Component<{ car: CarSpec; children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  /** Trocar de carro é outra tentativa: a falha era do modelo anterior. */
  componentDidUpdate({ car }: { car: CarSpec }) {
    if (car !== this.props.car && this.state.error) this.setState({ error: null });
  }
  retry = () => {
    resetModel(this.props.car);
    this.setState({ error: null });
  };
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="failure" role="alert">
        <h2>Não foi possível carregar o carro</h2>
        <p>{failureText(this.state.error)}</p>
        <button type="button" onClick={this.retry}>
          Tentar de novo
        </button>
      </div>
    );
  }
}

export default function App() {
  const { build, past, undo } = useBuild();
  const { shot, current, look, grab } = useCamera();
  const still = useStill();
  const car = carOf(build);
  const [chosen, setSection] = useState<Section>("kit");
  // desfazer ou abrir um link pode trocar para um carro que não vende a peça aberta
  const section = tabsOf(car).some((t) => t.sections.includes(chosen)) ? chosen : "kit";
  const [original, setOriginal] = useState(false);
  const [preview, setPreview] = useState<Build | null>(null);
  const [listing, setListing] = useState(false);
  const [setting, setSetting] = useState(false);
  const [opened, setOpened] = useState<ReadonlySet<OpeningId>>(SHUT);
  const [lights, setLights] = useState(LIGHTS_OFF);
  const flip = useCallback((lamp: keyof Lights) => setLights((now) => ({ ...now, [lamp]: !now[lamp] })), []);
  const [stage, setStage] = useState(savedStage);
  const go = (id: StageId) => {
    setStage(id);
    saveStage(id);
  };
  const open = useCallback(
    (s: Section) => {
      setSection(s);
      look(SHOT[s] ?? (s as ViewId));
    },
    [look],
  );
  /** Toque direto no carro: abre portas, capô e tampa, acende faróis ou lanternas ou leva às opções da peça. */
  const pick = useCallback(
    (node: string) => {
      const action = pickAction(node, car);
      if (!action) return;
      if ("section" in action) return open(action.section);
      if ("lights" in action) return flip(action.lights);
      setOpened((now) => {
        const next = new Set(now);
        if (!next.delete(action.open)) next.add(action.open);
        return next;
      });
    },
    [car, open, flip],
  );
  const [ready, setReady] = useState(false);
  const { take, waking, start, next } = useReel(car, ready, !still && !listing && !setting);
  const resting = take !== null;
  // quem segurava "Ver original" solta o dedo já no modo descanso, onde o botão não escuta
  useEffect(() => {
    if (resting) setOriginal(false);
  }, [resting]);
  const place = resting ? stageFor(take, stage) : stage;
  const hold = () => setOriginal(true);
  const release = () => setOriginal(false);

  return (
    <main data-reel={resting || undefined}>
      <div className="stage">
        <div className="car">
          <CarBoundary car={car}>
            <Scene
              stage={place}
              build={(!resting && preview) || build}
              original={original}
              shot={shot}
              still={still}
              onGrab={grab}
              opened={car.openings.length && !resting ? opened : SHUT}
              lights={resting ? LIGHTS_ON : lights}
              onPick={pick}
              reel={take}
              onTakeEnd={next}
              onReady={setReady}
            />
          </CarBoundary>
        </div>
        <header>
          <Cars />
          <Total />
          <button type="button" className="gear" aria-label="Configurações" title="Configurações" onClick={() => setSetting(true)}>
            <Icon name="gear" />
          </button>
        </header>
        <div className="stages" role="group" aria-label="Cenários">
          {STAGE_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={stage === id} onClick={() => go(id)}>
              <Icon name={id} />
              {STAGES[id].label}
            </button>
          ))}
        </div>
        <nav className="cameras" aria-label="Câmeras">
          {CAMERAS.map(({ id, label }) => (
            <button key={id} type="button" aria-current={current === id || undefined} onClick={() => look(id)}>
              <Icon name={id as "start" | "front" | "side" | "rear"} />
              {label}
            </button>
          ))}
          <button type="button" aria-label="Modo descanso" disabled={!ready} onClick={start}>
            <Icon name="rest" />
            <span className="long">Modo descanso</span>
            <span className="short">Descanso</span>
          </button>
        </nav>
        <div className="lights" role="group" aria-label="Luzes">
          <button type="button" aria-pressed={lights.headlights} onClick={() => flip("headlights")}>
            <Icon name="headlights" />
            Luz da frente
          </button>
          <button type="button" aria-pressed={lights.taillights} onClick={() => flip("taillights")}>
            <Icon name="taillights" />
            Luz de trás
          </button>
        </div>
        <div className="tools">
          <button
            type="button"
            className="original"
            onPointerDown={hold}
            onPointerUp={release}
            onPointerLeave={release}
            onPointerCancel={release}
            onKeyDown={(e) => (e.key === " " || e.key === "Enter") && hold()}
            onKeyUp={release}
            onBlur={release}
            onContextMenu={(e) => e.preventDefault()}
          >
            <Icon name="original" />
            Ver original <small>segure</small>
          </button>
          <button type="button" onClick={undo} disabled={!past.length}>
            <Icon name="undo" />
            Desfazer
          </button>
          <button type="button" onClick={() => setListing(true)}>
            <Icon name="list" />
            Lista e link
          </button>
        </div>
      </div>
      <Dock section={section} open={open} preview={setPreview} />
      {(resting || waking) && <Reel car={car} place={STAGES[place].label} waking={!resting} />}
      {listing && <List onClose={() => setListing(false)} />}
      {setting && <Settings onClose={() => setSetting(false)} />}
    </main>
  );
}
