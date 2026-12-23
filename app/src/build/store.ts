import { create } from "zustand";
import { carOf, factory, type CarSpec } from "../cars";
import { choose, sameBuild, type Build } from "./build";
import type { SlotId } from "./catalog";
import { decode, shareUrl } from "./link";
import { tidy } from "./tune";

type State = {
  build: Build;
  past: Build[];
  /** Aviso sobre o link aberto, até a primeira escolha. */
  notice: string | null;
  choose: (slot: SlotId, option: string | null) => void;
  /** Primeiro carro da visita: não há outro antes dele para desfazer. */
  start: (car: CarSpec) => void;
  /** Troca de carro. Volta à última montagem dele nesta visita, se houver. */
  drive: (car: CarSpec) => void;
  /** Instala várias peças de uma vez, sem mexer nas outras posições. */
  install: (parts: Build) => void;
  /** Muda ajustes. Com `drag`, tudo até `drop()` vira um passo só do desfazer. */
  tweak: (tune: Build, drag?: boolean) => void;
  drop: () => void;
  undo: () => void;
};

function fromLink(): Pick<State, "build" | "past" | "notice"> {
  const { build, dropped, newer } = decode(window.location.hash);
  const notice = [
    newer && "Este link é de uma versão mais nova do configurador.",
    dropped.length > 0 && `Não reconheci no link: ${dropped.slice(0, 5).map((c) => c.slice(0, 12)).join(", ")}. O resto da montagem foi aberto.`,
  ].filter(Boolean);
  return { build, past: [], notice: notice.join(" ") || null };
}

/** Só escolhas mudam o endereço: abrir um link não pode apagar peças que esta versão não conhece. */
function writeLink(build: Build) {
  window.history.replaceState(window.history.state, "", shareUrl(build));
}

/** A montagem mais recente deste carro na visita, se houver. */
export const lastBuild = (car: CarSpec, { build, past }: Pick<State, "build" | "past">): Build | undefined => [...past, build].reverse().find((b) => carOf(b) === car);

export const useBuild = create<State>()((set, get) => {
  let dragging = false;
  // o navegador limita trocas de endereço por segundo: arrastando, só ao soltar
  const drop = () => {
    if (dragging) writeLink(get().build);
    dragging = false;
  };
  const change = (build: Build) => {
    drop();
    if (sameBuild(build, get().build)) return;
    writeLink(build);
    set((s) => ({ build, past: [...s.past, s.build], notice: null }));
  };
  return {
    ...fromLink(),
    choose: (slot, option) => change(choose(get().build, slot, option)),
    start: (car) => {
      const build = factory(car);
      writeLink(build);
      set({ build, past: [], notice: null });
    },
    drive: (car) => {
      if (carOf(get().build) !== car) change(lastBuild(car, get()) ?? factory(car));
    },
    install: (parts) => change(tidy({ ...get().build, ...parts })),
    tweak: (tune, drag = false) => {
      const build = tidy({ ...get().build, ...tune });
      if (!drag) return change(build);
      if (sameBuild(build, get().build)) return;
      const first = !dragging;
      dragging = true;
      set((s) => ({ build, past: first ? [...s.past, s.build] : s.past, notice: null }));
    },
    drop,
    undo: () => {
      drop();
      const { past } = get();
      const build = past.at(-1);
      if (!build) return;
      writeLink(build);
      set({ build, past: past.slice(0, -1), notice: null });
    },
  };
});

window.addEventListener("hashchange", () => useBuild.setState(fromLink()));
