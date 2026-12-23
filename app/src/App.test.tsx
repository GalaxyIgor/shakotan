// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { existsSync } from "node:fs";
import { useEffect } from "react";
import { vi } from "vitest";
import type { Build } from "./build/catalog";
import { encode } from "./build/link";
import { useFilters } from "./car/filters";
import { useMotion } from "./car/motion";
import { useMode } from "./car/quality";

const state = vi.hoisted(() => ({ fail: false, retries: 0 }));
vi.mock("./car/Scene", () => ({
  default: ({ stage, build, original, shot, still, onGrab, opened, lights, onPick, reel, onTakeEnd, onReady }: SceneProps) => {
    if (state.fail) throw new Error("falha de rede");
    useEffect(() => {
      onReady(true);
      return () => onReady(false);
    }, [onReady, build.car]);
    return (
      <div data-testid="cena" data-cenario={stage} data-vista={shot.id} data-parado={still} data-tomada={reel ?? ""} data-abertas={[...opened].join(" ")} data-luzes={Object.entries(lights).filter(([, on]) => on).map(([id]) => id).join(" ")} onPointerDown={onGrab}>
        <button type="button" aria-label="fim da tomada" onClick={onTakeEnd} />
        <input aria-label="toque no carro" onChange={(e) => onPick(e.target.value)} />
        {original ? "original" : encode(build)}
      </div>
    );
  },
  resetModel: () => {
    state.retries++;
    state.fail = false;
  },
}));

import App from "./App";
import { useChoosing } from "./ui/choosing";

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};

type SceneProps = { stage: string; build: Build; original: boolean; shot: { id: string }; still: boolean; onGrab: () => void; opened: ReadonlySet<string>; lights: Record<string, boolean>; onPick: (node: string) => void; reel: number | null; onTakeEnd: () => void; onReady: (ready: boolean) => void };
const touch = (node: string) => fireEvent.change(screen.getByLabelText("toque no carro"), { target: { value: node } });
const openLink = (hash: string) =>
  act(() => {
    window.history.replaceState(null, "", hash || "/");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
const scene = () => screen.getByTestId("cena").textContent;
const view = () => screen.getByTestId("cena").dataset.vista;
const total = () => screen.getByLabelText("Total").textContent;
const KIT_PARTS = ["Kit completo", "Para-choque", "Difusor", "Asa", "Para-lamas", "Faróis", "Lanternas"];
const open = (slot: string) => {
  fireEvent.click(screen.getByRole("tab", { name: KIT_PARTS.includes(slot) ? "Kit" : slot === "Suspensão" ? "Stance" : slot }));
  if (slot === "Suspensão") fireEvent.click(within(screen.getByRole("group", { name: "Opções de Stance" })).getByRole("button", { name: /^Suspensão/ }));
  if (KIT_PARTS.includes(slot)) fireEvent.click(within(screen.getByRole("group", { name: "Peças do kit" })).getByRole("button", { name: new RegExp(`^${slot}`) }));
};
const pick = (slot: string, option: RegExp) => {
  open(slot);
  fireEvent.click(within(screen.getByRole("radiogroup", { name: slot })).getByRole("radio", { name: option }));
};
const list = () => {
  fireEvent.click(screen.getByRole("button", { name: /^Lista/ }));
  return within(screen.getByRole("dialog"));
};

beforeEach(() => {
  window.localStorage.clear();
  useMode.setState({ mode: "auto" });
  useMotion.setState({ on: false });
  useFilters.setState({ depth: false, blur: false });
  Object.assign(state, { fail: false, retries: 0 });
  openLink("");
  useChoosing.setState({ open: false, entered: true }); // a página de escolha tem os testes dela
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("dá para montar o carro inteiro e o total fecha com a tabela", () => {
  render(<App />);
  pick("Para-choque", /dianteiro LB/);
  pick("Difusor", /traseiro LB/);
  pick("Asa", /ver\.1/);
  pick("Para-lamas", /largos LB/);
  pick("Faróis", /AlphaRex/);
  pick("Lanternas", /AlphaRex/);
  pick("Rodas", /SE-F1M/);
  pick("Suspensão", /D2/);
  pick("Escape", /Fi Exhaust/);
  expect(total()).toBe("US$ 50,330");
  expect(scene()).toBe("1.fb.rd.w1.wf.hl.tl.sw.as.ex");
});

test("falha ao carregar mostra mensagem, permite tentar de novo e não perde a montagem", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  state.fail = true;
  openLink("#1.fb");
  render(<App />);
  expect(await screen.findByText("Não foi possível carregar o carro")).toBeTruthy();
  pick("Escape", /Fi Exhaust/);
  expect(total()).toBe("US$ 14,250");
  fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
  expect((await screen.findByTestId("cena")).textContent).toBe("1.fb.ex");
  expect(state.retries).toBe(1);
});

test("aviso de não oficial e créditos sempre à vista", () => {
  render(<App />);
  expect(screen.getByText(/não oficial/i)).toBeTruthy();
  expect(screen.getByRole("link", { name: /PolyTigr/ })).toBeTruthy();
  expect(screen.getByRole("link", { name: /Jan Esch/ })).toBeTruthy();
  expect(screen.getByRole("link", { name: /Pooya_dh/ })).toBeTruthy();
  expect(screen.getByRole("link", { name: "CC BY 4.0" })).toBeTruthy();
});

test("a asa troca de versão e de material sem somar", () => {
  render(<App />);
  pick("Asa", /ver\.1/);
  pick("Asa", /ver\.2.*CFRP/);
  expect(total()).toBe("US$ 3,580");
  pick("Asa", /Original/);
  expect(total()).toBe("US$ 0");
});

test("a câmera vai até a peça ao abrir e ao trocar", () => {
  render(<App />);
  expect(view()).toBe("start");
  open("Asa");
  expect(view()).toBe("wing");
  open("Rodas");
  expect(view()).toBe("wheels");
  fireEvent.click(screen.getByRole("button", { name: "Lado" }));
  expect(view()).toBe("side");
  pick("Rodas", /SE-F1M/);
  expect(view()).toBe("wheels");
});

test("kit completo: a câmera mostra a frente e depois a traseira", () => {
  vi.useFakeTimers();
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /Kit ver\.1/ }));
  expect(view()).toBe("start");
  act(() => vi.advanceTimersByTime(2500));
  expect(view()).toBe("rear34");
});

test("escolher uma câmera durante o kit cancela a volta automática", () => {
  vi.useFakeTimers();
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /Kit ver\.1/ }));
  fireEvent.click(screen.getByRole("button", { name: "Frente" }));
  act(() => vi.advanceTimersByTime(5000));
  expect(view()).toBe("front");
});

test("girar o carro com o dedo durante o kit cancela a volta automática", () => {
  vi.useFakeTimers();
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /Kit ver\.1/ }));
  expect(screen.getByRole("button", { name: "Inteiro" }).getAttribute("aria-current")).toBe("true");
  fireEvent.pointerDown(screen.getByTestId("cena"));
  act(() => vi.advanceTimersByTime(5000));
  expect(view()).toBe("start");
  expect(screen.getByRole("button", { name: "Inteiro" }).getAttribute("aria-current")).toBeNull();
});

describe("pré-visualização", () => {
  const card = (name: RegExp) => screen.getByRole("radio", { name }).closest("label")!;
  test("passar o mouse mostra a peça no carro sem escolher; sair desfaz", () => {
    render(<App />);
    open("Asa");
    fireEvent.pointerEnter(card(/ver\.1/), { pointerType: "mouse" });
    expect(scene()).toBe("1.w1");
    expect(total()).toBe("US$ 0");
    fireEvent.pointerLeave(card(/ver\.1/), { pointerType: "mouse" });
    expect(scene()).toBe("");
  });
  test("no toque não pré-visualiza: o toque já escolhe", () => {
    render(<App />);
    open("Asa");
    fireEvent.pointerEnter(card(/ver\.1/), { pointerType: "touch" });
    expect(scene()).toBe("");
  });
  test("escolher durante a prévia fica; trocar de seção com o mouse em cima não deixa rastro", () => {
    render(<App />);
    open("Asa");
    fireEvent.pointerEnter(card(/ver\.1/), { pointerType: "mouse" });
    pick("Asa", /ver\.1/);
    fireEvent.pointerLeave(card(/ver\.1/), { pointerType: "mouse" });
    expect(scene()).toBe("1.w1");
    fireEvent.pointerEnter(card(/CFRP/), { pointerType: "mouse" });
    open("Rodas");
    expect(scene()).toBe("1.w1");
  });
  test("cada opção tem a foto dela no projeto", () => {
    render(<App />);
    for (const slot of ["Kit completo", "Para-choque", "Difusor", "Asa", "Para-lamas", "Faróis", "Lanternas", "Rodas", "Suspensão", "Escape"]) {
      open(slot);
      const photos = [...document.querySelectorAll<HTMLImageElement>("#dock-panel img")];
      expect(photos.length, slot).toBeGreaterThanOrEqual(2);
      for (const p of photos) expect(existsSync("public" + new URL(p.src).pathname), p.src).toBe(true);
    }
  });
});

describe("tocar no carro", () => {
  test("abre e fecha cada parte, sem mexer na montagem nem na câmera", () => {
    render(<App />);
    touch("door_l");
    touch("hood");
    expect(screen.getByTestId("cena").dataset.abertas).toBe("door_l hood");
    expect(total()).toBe("US$ 0");
    expect(view()).toBe("start");
  });
  test("tocar de novo fecha", () => {
    render(<App />);
    touch("trunk");
    touch("");
    touch("trunk");
    expect(screen.getByTestId("cena").dataset.abertas).toBe("");
  });
  test("farol e lanterna acendem e apagam cada um por si, no carro ou no botão", () => {
    render(<App />);
    const lit = () => screen.getByTestId("cena").dataset.luzes;
    touch("headlights_stock");
    expect(lit()).toBe("headlights");
    fireEvent.click(screen.getByRole("button", { name: "Luz de trás" }));
    expect(lit()).toBe("headlights taillights");
    fireEvent.click(screen.getByRole("button", { name: "Luz da frente" }));
    expect(lit()).toBe("taillights");
    touch("");
    touch("taillights_lb");
    expect(lit()).toBe("");
  });
  test("tocar numa peça abre as opções dela", () => {
    render(<App />);
    touch("wheel_fl");
    expect(screen.getByRole("radiogroup", { name: "Rodas" })).toBeTruthy();
    expect(view()).toBe("wheels");
    touch("wing_stock");
    expect(screen.getByRole("radiogroup", { name: "Asa" })).toBeTruthy();
  });
});

test("atalho de kit e desfazer", () => {
  render(<App />);
  const undo = screen.getByRole("button", { name: "Desfazer" }) as HTMLButtonElement;
  expect(undo.disabled).toBe(true);
  const kit = screen.getByRole("button", { name: /Kit ver\.1/ });
  fireEvent.click(kit);
  expect(total()).toBe("US$ 15,500");
  expect(kit.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(undo);
  expect(total()).toBe("US$ 0");
  expect(undo.disabled).toBe(true);
});

test("abas andam com as setas do teclado", () => {
  render(<App />);
  const kit = screen.getByRole("tab", { name: "Kit" });
  kit.focus();
  fireEvent.keyDown(kit, { key: "ArrowRight" });
  expect(screen.getByRole("tab", { name: "Rodas" }).getAttribute("aria-selected")).toBe("true");
  expect(document.activeElement?.textContent).toMatch(/Rodas/);
  fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
  fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
  expect(screen.getByRole("tab", { name: "Escape" }).getAttribute("aria-selected")).toBe("true");
});

test("quem reduz animações recebe cortes simples", () => {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
  render(<App />);
  expect(screen.getByTestId("cena").dataset.parado).toBe("true");
});

test("abrir um link monta o carro e avisa o que ficou de fora", () => {
  openLink("#1.fb.wf.as.zz9");
  render(<App />);
  expect(scene()).toBe("1.fb.wf.as");
  expect(total()).toBe("US$ 14,150");
  expect(screen.getByRole("alert").textContent).toMatch(/zz9/);
});

describe("lista", () => {
  test("peças, avisos, total e origem dos preços", () => {
    openLink("#1.w1.wf");
    render(<App />);
    const l = list();
    expect(l.getByText("Asa ver.1")).toBeTruthy();
    expect(l.getByText(/não para vias públicas/)).toBeTruthy();
    expect(l.getByText(/preço estimado/i)).toBeTruthy();
    expect(l.getByText("US$ 7,800")).toBeTruthy();
    expect(l.getByText(/22\/12\/2026/)).toBeTruthy();
    expect(l.getByText(/frete, pintura, instalação e impostos/i)).toBeTruthy();
    expect(l.getByText(/Nada é enviado/)).toBeTruthy();
    expect(l.getByRole("link", { name: /página oficial/i }).getAttribute("href")).toBe("https://libertywalk.co.jp/bodykit/nissan-r35-gtr/");
  });
  test("vazia, diz o que fazer", () => {
    render(<App />);
    expect(list().getByText(/carro está original/i)).toBeTruthy();
  });
  test("copia o endereço da montagem", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    openLink("#1.w1");
    render(<App />);
    fireEvent.click(list().getByRole("button", { name: "Copiar link" }));
    expect(await screen.findByText("Link copiado")).toBeTruthy();
    expect(writeText.mock.calls[0][0]).toMatch(/#1\.w1$/);
  });
  test.each([
    ["recusado", { clipboard: { writeText: () => Promise.reject(new Error("negado")) } }],
    ["inexistente, como em http na rede local", {}],
  ])("com o copiar %s, mostra o link para copiar à mão", async (_, nav) => {
    vi.stubGlobal("navigator", nav);
    openLink("#1.w1");
    render(<App />);
    fireEvent.click(list().getByRole("button", { name: "Copiar link" }));
    expect(((await screen.findByLabelText("Link da montagem")) as HTMLInputElement).value).toMatch(/#1\.w1$/);
  });
});

describe("ver original", () => {
  function withKit() {
    openLink("#1.fb.wf.as");
    render(<App />);
    return screen.getByRole("button", { name: /Ver original/ });
  }
  test.each([
    ["soltar", (b: HTMLElement) => fireEvent.pointerUp(b)],
    ["o dedo sair do botão", (b: HTMLElement) => fireEvent.pointerLeave(b)],
    ["o toque ser cancelado", (b: HTMLElement) => fireEvent.pointerCancel(b)],
    ["perder o foco", (b: HTMLElement) => fireEvent.blur(b)],
  ])("segurar mostra o de fábrica sem mudar o total; %s volta ao seu", (_, end) => {
    const b = withKit();
    fireEvent.pointerDown(b);
    expect(scene()).toBe("original");
    expect(total()).toBe("US$ 14,150");
    end(b);
    expect(scene()).toBe("1.fb.wf.as");
  });
  test("funciona com a barra de espaço", () => {
    const b = withKit();
    fireEvent.keyDown(b, { key: " " });
    expect(scene()).toBe("original");
    fireEvent.keyUp(b, { key: " " });
    expect(scene()).toBe("1.fb.wf.as");
  });
});

test("trocar o cenário não mexe na montagem e vale na próxima visita", () => {
  const { unmount } = render(<App />);
  const before = scene();
  const places = () => within(screen.getByRole("group", { name: "Cenários" }));
  expect(places().getAllByRole("button").map((b) => b.textContent)).toEqual(["Garagem", "Pista", "Evento JDM", "Tokyo"]);
  fireEvent.click(places().getByRole("button", { name: "Tokyo" }));
  expect(screen.getByTestId("cena").dataset.cenario).toBe("tokyo");
  expect(places().getByRole("button", { pressed: true }).textContent).toBe("Tokyo");
  expect(scene()).toBe(before);
  unmount();
  render(<App />);
  expect(screen.getByTestId("cena").dataset.cenario).toBe("tokyo");
});

describe("modo descanso", () => {
  const data = () => screen.getByTestId("cena").dataset;
  const resting = () => data().tomada !== "";
  const wait = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000));
  const button = () => screen.getByRole<HTMLButtonElement>("button", { name: "Modo descanso" });
  const rest = () => fireEvent.click(button());
  const endTakes = (n: number) => Array.from({ length: n }, () => fireEvent.click(screen.getByLabelText("fim da tomada")));
  beforeEach(() => void vi.useFakeTimers());

  test("entra sozinho depois de 45 segundos sem uso", () => {
    render(<App />);
    wait(44);
    expect(resting()).toBe(false);
    wait(2);
    expect(resting()).toBe(true);
    expect(screen.getByText("Toque para voltar")).toBeTruthy();
  });

  test("qualquer uso recomeça a contagem; mouse parado, não", () => {
    render(<App />);
    fireEvent.pointerMove(window, { screenX: 50, screenY: 50 });
    wait(40);
    fireEvent.keyDown(window, { key: "Tab" });
    wait(40);
    expect(resting()).toBe(false);
    fireEvent.pointerMove(window, { screenX: 50, screenY: 50 });
    wait(6);
    expect(resting()).toBe(true);
  });

  test("não entra sozinho com a lista aberta, com a página escondida ou com falha", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<App />);
    list();
    wait(120);
    expect(resting()).toBe(false);
    cleanup();

    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    render(<App />);
    wait(120);
    expect(resting()).toBe(false);
    hidden.mockRestore();
    cleanup();

    state.fail = true;
    render(<App />);
    wait(120);
    expect(screen.queryByText("Toque para voltar")).toBeNull();
    expect(button().disabled).toBe(true);
  });

  test("com menos animação, só entra pelo botão", () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
    render(<App />);
    wait(120);
    expect(resting()).toBe(false);
    rest();
    expect(resting()).toBe(true);
  });

  test("passeia pelos cenários com as luzes acesas e volta como estava, sem mudar nada", () => {
    openLink("#1.fb");
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Pista" }));
    fireEvent.click(screen.getByRole("button", { name: "Lado" }));
    touch("door_l");
    const before = { ...data() };
    const [link, sum] = [window.location.hash, total()];

    rest();
    expect({ ...data() }).toMatchObject({ cenario: "track", luzes: "headlights taillights", abertas: "", tomada: "0" });
    endTakes(5);
    expect({ ...data() }).toMatchObject({ cenario: "meet", tomada: "5" });
    endTakes(5);
    expect(data().cenario).toBe("tokyo");
    expect(scene()).toBe("1.fb");

    fireEvent.pointerDown(window);
    expect({ ...data() }).toEqual(before);
    expect([window.location.hash, total()]).toEqual([link, sum]);
    expect(window.localStorage.getItem("shakotan.cenario")).toBe("track");
  });

  test("o toque que acorda a tela não aperta o que está embaixo", () => {
    const { container } = render(<App />);
    rest();
    fireEvent.pointerDown(window);
    expect(resting()).toBe(false);
    expect(container.querySelector(".reel")).toBeTruthy();
    wait(1);
    expect(container.querySelector(".reel")).toBeNull();
  });

  test("a tecla que acorda não age na página, mas atalhos do navegador passam", () => {
    render(<App />);
    rest();
    expect(fireEvent.keyDown(document.body, { key: "Enter" })).toBe(false);
    expect(resting()).toBe(false);
    rest();
    expect(fireEvent.keyDown(document.body, { key: "r", ctrlKey: true })).toBe(true);
  });

  test("tremida do mouse logo depois do clique não encerra; movimento de verdade, sim", () => {
    render(<App />);
    rest();
    fireEvent.pointerMove(window, { screenX: 300, screenY: 300 });
    wait(2);
    fireEvent.pointerMove(window, { screenX: 100, screenY: 100 });
    fireEvent.pointerMove(window, { screenX: 104, screenY: 100 });
    expect(resting()).toBe(true);
    fireEvent.pointerMove(window, { screenX: 140, screenY: 100 });
    expect(resting()).toBe(false);
  });

  test("abrir um link de outro carro durante o passeio encerra o modo", () => {
    render(<App />);
    rest();
    openLink("#1.r34");
    expect(resting()).toBe(false);
  });
});

describe("configurações", () => {
  const openSettings = () => {
    fireEvent.click(screen.getByRole("button", { name: "Configurações" }));
    return within(screen.getByRole("dialog", { name: "Configurações" }));
  };
  const radio = (name: RegExp) => screen.getByRole<HTMLInputElement>("radio", { name });

  test("abre no modo automático e guarda a escolha no aparelho, fora do link", () => {
    render(<App />);
    const hash = window.location.hash;
    const panel = openSettings();
    expect(radio(/^Automático/).checked).toBe(true);
    fireEvent.click(radio(/^Leve/));
    expect(radio(/^Leve/).checked).toBe(true);
    expect(useMode.getState().mode).toBe("light");
    expect(window.localStorage.getItem("shakotan.desempenho")).toBe("light");
    expect(window.location.hash).toBe(hash);
    fireEvent.click(panel.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    openSettings();
    expect(radio(/^Leve/).checked).toBe(true);
  });

  test("o modo descanso não entra com as configurações abertas", () => {
    vi.useFakeTimers();
    render(<App />);
    openSettings();
    act(() => void vi.advanceTimersByTime(120_000));
    expect(screen.getByTestId("cena").dataset.tomada).toBe("");
  });
});

describe("modos movimento e foco", () => {
  const settings = () => {
    fireEvent.click(screen.getByRole("button", { name: "Configurações" }));
    return within(screen.getByRole("dialog", { name: "Configurações" }));
  };
  const box = (name: RegExp) => screen.getByRole<HTMLInputElement>("checkbox", { name });
  const focused = () => screen.getByRole("main").hasAttribute("data-focus");
  const leave = () => screen.queryByRole("button", { name: "Sair" });
  const focusMode = () => {
    settings();
    fireEvent.click(box(/^Modo foco/));
  };

  test("o movimento liga e desliga nas configurações, fica no aparelho e fora do link", () => {
    render(<App />);
    const hash = window.location.hash;
    const panel = settings();
    expect(box(/^Modo movimento/).checked).toBe(false);
    fireEvent.click(box(/^Modo movimento/));
    expect(box(/^Modo movimento/).checked).toBe(true);
    expect(useMotion.getState().on).toBe(true);
    expect(window.localStorage.getItem("shakotan.movimento")).toBe("1");
    expect(window.location.hash).toBe(hash);
    fireEvent.click(panel.getByRole("button", { name: "Fechar" }));
    settings();
    fireEvent.click(box(/^Modo movimento/));
    expect(useMotion.getState().on).toBe(false);
  });

  test("ligar o foco fecha as configurações; Sair traz a interface de volta", () => {
    render(<App />);
    expect(leave()).toBeNull();
    focusMode();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(focused()).toBe(true);
    fireEvent.click(leave()!);
    expect(focused()).toBe(false);
    expect(leave()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Configurações" }));
  });

  test("Esc também sai do foco", () => {
    render(<App />);
    focusMode();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(focused()).toBe(false);
  });

  test("no foco, o toque abre portas e acende faróis, mas não troca de peça nem de vista", () => {
    render(<App />);
    focusMode();
    const before = view();
    touch("wheel_fl");
    expect(view()).toBe(before);
    touch("door_l");
    expect(screen.getByTestId("cena").dataset.abertas).not.toBe("");
    touch("headlights_stock");
    expect(screen.getByTestId("cena").dataset.luzes).toBe("headlights");
  });

  test("no foco, o modo descanso não entra sozinho", () => {
    vi.useFakeTimers();
    render(<App />);
    focusMode();
    act(() => void vi.advanceTimersByTime(120_000));
    expect(screen.getByTestId("cena").dataset.tomada).toBe("");
  });

  test("os filtros ligam nas configurações, ficam no aparelho e não mudam o link", () => {
    render(<App />);
    const hash = window.location.hash;
    settings();
    expect(box(/^Filtro de foco/).checked).toBe(false);
    expect(box(/^Borrão de movimento/).checked).toBe(false);
    fireEvent.click(box(/^Filtro de foco/));
    fireEvent.click(box(/^Borrão de movimento/));
    expect(box(/^Filtro de foco/).checked).toBe(true);
    expect(box(/^Borrão de movimento/).checked).toBe(true);
    expect(window.localStorage.getItem("shakotan.filtro-foco")).toBe("1");
    expect(window.localStorage.getItem("shakotan.borrao")).toBe("1");
    expect(window.location.hash).toBe(hash);
    expect(useMotion.getState().on).toBe(false);
  });

  test("os dois modos ficam ligados juntos", () => {
    render(<App />);
    settings();
    fireEvent.click(box(/^Modo movimento/));
    fireEvent.click(box(/^Modo foco/));
    expect(focused()).toBe(true);
    expect(useMotion.getState().on).toBe(true);
  });
});
