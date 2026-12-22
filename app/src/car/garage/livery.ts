import { CanvasTexture, SRGBColorSpace } from "three";

export type Ctx = CanvasRenderingContext2D;
type Paint = (c: Ctx, w: number, h: number, letters: boolean) => void;
/** Uma superfície pintada. `letter()` refaz a pintura quando a fonte já chegou. */
export type Sign = { map: CanvasTexture; letter: () => void };

const FONT = '"Dela Gothic One", Impact, sans-serif';
const WHITE = "#f4f4f2";
/** Cores da oficina: parede azul, listras de corrida e o amarelo de marcação de piso. */
const WALL = "#14305e";
const RED = "#d1232a";
const YELLOW = "#ffc21a";
const RACE = [YELLOW, "#ff7a1a", RED, WHITE];
/** Inclinação dos cortes, igual à da interface (--slant). */
const LEAN = Math.tan((16 * Math.PI) / 180);

/** As letras entram depois que a fonte carrega; se ela falhar, entram na do sistema. */
export const lettersReady = (text = "車高短 35 ABÇ"): Promise<unknown> => Promise.resolve(document.fonts?.load(`100px ${FONT}`, text)).catch(() => undefined);

export function sign(w: number, h: number, paint: Paint): Sign {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  const map = new CanvasTexture(canvas);
  map.anisotropy = 8;
  map.colorSpace = SRGBColorSpace;
  const run = (letters: boolean) => {
    c.clearRect(0, 0, w, h);
    c.save();
    paint(c, w, h, letters);
    c.restore();
    map.needsUpdate = true;
  };
  run(false);
  return { map, letter: () => run(true) };
}

export function random(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** Texto ajustado a uma caixa: ocupa exatamente a largura e a altura pedidas. */
export function fit(c: Ctx, text: string, x: number, y: number, w: number, h: number, color: string) {
  c.font = `400 200px ${FONT}`;
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  const m = c.measureText(text);
  c.save();
  c.translate(x, y);
  c.scale(w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
  c.fillStyle = color;
  c.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  c.restore();
}

/** Listras inclinadas, de grossa a fina. `x` é a borda esquerda embaixo; `colors` se repete na ordem das listras. */
export function slashes(c: Ctx, x: number, top: number, bottom: number, widths: number[], gap: number, colors = [WHITE]) {
  const lean = (bottom - top) * LEAN;
  for (const [i, w] of widths.entries()) {
    c.fillStyle = colors[i % colors.length];
    c.beginPath();
    c.moveTo(x, bottom);
    c.lineTo(x + lean, top);
    c.lineTo(x + lean + w, top);
    c.lineTo(x + w, bottom);
    c.fill();
    x += w + gap;
  }
}

/** Tinta sobre concreto: manchas largas e poros. */
function age(c: Ctx, w: number, h: number, seed: number) {
  const rnd = random(seed);
  for (let i = 0; i < 40; i++) {
    const [x, y, r] = [rnd() * w, rnd() * h, h * (0.2 + rnd() * 0.5)];
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() > 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.14)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 1800; i++) {
    c.fillStyle = `rgba(0,0,0,${rnd() * 0.3})`;
    c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

/** Parede comprida, 17 × 4,4 m: o lema em kanji entre cortes de listra. */
export const sideWall = () =>
  sign(2048, 530, (c, w, h, letters) => {
    c.fillStyle = WALL;
    c.fillRect(0, 0, w, h);
    slashes(c, 1630, 0, h, [120, 62, 26, 10], 34, RACE);
    slashes(c, 60, 0, h, [10, 26, 62, 120], 34, [...RACE].reverse());
    if (letters) fit(c, "車高短", 470, 34, 1110, 350, WHITE);
    age(c, w, h, 11);
  });

/** Parede do fundo, 13 × 4,4 m: só tinta preta, a porta leva a pintura. */
export const endWall = () =>
  sign(1024, 346, (c, w, h) => {
    c.fillStyle = WALL;
    c.fillRect(0, 0, w, h);
    age(c, w, h, 23);
  });

function slats(c: Ctx, w: number, h: number) {
  const step = h / 24;
  for (let y = 0; y < h; y += step) {
    c.fillStyle = "rgba(0,0,0,.5)";
    c.fillRect(0, y, w, step * 0.14);
    c.fillStyle = "rgba(255,255,255,.08)";
    c.fillRect(0, y + step * 0.3, w, step * 0.2);
  }
}

/** Porta de aço da frente, 6,4 × 3,5 m: placa de número, como na lateral de um carro de corrida. */
export const numberDoor = () =>
  sign(1024, 560, (c, w, h, letters) => {
    c.fillStyle = RED;
    c.fillRect(0, 0, w, h);
    slashes(c, 40, 0, h, [16, 40, 90], 30, [YELLOW]);
    slashes(c, 690, 0, h, [90, 40, 16], 30, [YELLOW]);
    c.fillStyle = WHITE;
    c.fillRect(262, 24, 500, 330);
    c.strokeStyle = "#050505";
    c.lineWidth = 14;
    c.strokeRect(276, 38, 472, 302);
    if (letters) fit(c, "35", 316, 74, 392, 230, "#050505");
    slats(c, w, h);
  });

/** Porta de trás: a frase da casa. */
export const sloganDoor = () =>
  sign(1024, 560, (c, w, h, letters) => {
    c.fillStyle = YELLOW;
    c.fillRect(0, 0, w, h);
    if (letters) {
      fit(c, "LARGO", 40, 34, 944, 170, "#050505");
      fit(c, "E BAIXO", 40, 232, 944, 170, "#050505");
    }
    c.fillStyle = "#050505";
    c.fillRect(0, 436, w, h);
    slats(c, w, h);
  });

function wear(c: Ctx, w: number, h: number, seed: number) {
  const rnd = random(seed);
  c.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = `rgba(0,0,0,${0.15 + rnd() * 0.4})`;
    c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
  }
}

/** Zebra ao lado da vaga, como em estacionamento de estrada. Fundo transparente. */
export const zebra = () =>
  sign(256, 1024, (c, w, h) => {
    c.fillStyle = YELLOW;
    c.fillRect(0, 0, 18, h);
    c.fillRect(w - 18, 0, 18, h);
    for (let y = -w; y < h + w; y += 150) {
      c.beginPath();
      c.moveTo(0, y + w);
      c.lineTo(w, y);
      c.lineTo(w, y + 62);
      c.lineTo(0, y + w + 62);
      c.fill();
    }
    wear(c, w, h, 31);
  });

/** Letreiro de rua, esticado para quem olha de longe. Fundo transparente. */
export const roadWord = () =>
  sign(1024, 512, (c, w, h, letters) => {
    if (letters) fit(c, "DEVAGAR", 8, 8, w - 16, h - 16, YELLOW);
    wear(c, w, h, 47);
  });
