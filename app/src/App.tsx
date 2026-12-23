import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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
import { Choose } from "./ui/Choose";
import { useChoosing } from "./ui/choosing";
import { Dock, tabsOf, type Section } from "./ui/Dock";
import { Focus } from "./ui/Focus";
import { Icon } from "./ui/Icon";
import { List } from "./ui/List";
import { Reel } from "./ui/Reel";
import { Settings } from "./ui/Settings";
import { Sheet } from "./ui/Sheet";
import { Total } from "./ui/Total";
import { useCamera } from "./ui/useCamera";
import { useGlide } from "./ui/useGlide";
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

/** A escolha do carro abre a visita. O configurador só é montado depois dela e, dali em diante, espera parado por baixo. */
export default function App() {
  const { open, entered, leaving } = useChoosing();
  return (
    <>
      {entered && <Configurator covered={open} leaving={leaving} />}
      {(open || leaving) && <Choose />}
    </>
  );
}

function Configurator({ covered, leaving }: { covered: boolean; leaving: boolean }) {
  const { build, past, undo } = useBuild();
  const { shot, current, look, grab } = useCamera();
  const still = useStill();
  const cameras = useGlide<HTMLElement>(current);
  const car = carOf(build);
  const [chosen, setSection] = useState<Section>("kit");
  // desfazer ou abrir um link pode trocar para um carro que não vende a peça aberta
  const section = tabsOf(car).some((t) => t.sections.includes(chosen)) ? chosen : "kit";
  const [original, setOriginal] = useState(false);
  const [preview, setPreview] = useState<Build | null>(null);
  const [listing, setListing] = useState(false);
  const [setting, setSetting] = useState(false);
  const [focus, setFocus] = useState(false);
  const gear = useRef<HTMLButtonElement>(null);
  const left = useRef(false);
  const leaveFocus = useCallback(() => {
    left.current = true;
    setFocus(false);
  }, []);
  // a engrenagem só volta a aceitar o teclado depois de reaparecer
  useEffect(() => {
    if (focus || !left.current) return;
    left.current = false;
    gear.current!.focus();
  }, [focus]);
  const [opened, setOpened] = useState<ReadonlySet<OpeningId>>(SHUT);
  const [lights, setLights] = useState(LIGHTS_OFF);
  const flip = useCallback((lamp: keyof Lights) => setLights((now) => ({ ...now, [lamp]: !now[lamp] })), []);
  const [stage, setStage] = useState(savedStage);
  const stages = useGlide<HTMLDivElement>(stage);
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
      // no foco não há menu para abrir, e a câmera é de quem está olhando
      if ("section" in action) return focus ? undefined : open(action.section);
      if ("lights" in action) return flip(action.lights);
      setOpened((now) => {
        const next = new Set(now);
        if (!next.delete(action.open)) next.add(action.open);
        return next;
      });
    },
    [car, focus, open, flip],
  );
  const [ready, setReady] = useState(false);
  const { take, waking, start, next } = useReel(car, ready, !still && !listing && !setting && !focus && !covered);
  const resting = take !== null;
  // quem segurava "Ver original" solta o dedo já no modo descanso, onde o botão não escuta
  useEffect(() => {
    if (resting) setOriginal(false);
  }, [resting]);
  const place = resting ? stageFor(take, stage) : stage;
  const hold = () => setOriginal(true);
  const release = () => setOriginal(false);

  return (
    <main inert={covered} data-reel={resting || undefined} data-focus={focus || undefined}>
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
              paused={covered}
              veiled={leaving}
            />
          </CarBoundary>
        </div>
        <header>
          <Cars />
          <Total />
          <button ref={gear} type="button" className="gear" aria-label="Configurações" title="Configurações" onClick={() => setSetting(true)}>
            <Icon name="gear" />
          </button>
        </header>
        <div ref={stages} className="stages" role="group" aria-label="Cenários">
          {STAGE_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={stage === id} onClick={() => go(id)}>
              <Icon name={id} />
              {STAGES[id].label}
            </button>
          ))}
        </div>
        <nav ref={cameras} className="cameras" aria-label="Câmeras">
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
      <Sheet open={listing} title="Sua montagem" onClose={() => setListing(false)}>
        <List />
      </Sheet>
      <Sheet open={setting} title="Configurações" onClose={() => setSetting(false)}>
        <Settings onFocus={() => setFocus(true)} />
      </Sheet>
      {focus && <Focus onLeave={leaveFocus} />}
    </main>
  );
}
