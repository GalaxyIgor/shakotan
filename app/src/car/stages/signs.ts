import { RepeatWrapping, type CanvasTexture } from "three";
import { fit, lettersReady, random, sign, slashes, type Ctx, type Sign } from "../garage/livery";
import { once } from "./bake";

const INK = "#0a0a0b";
const WHITE = "#f4f4f2";

/** Um conjunto de letreiros: pinta já, e de novo com a fonte certa quando ela chega. */
export function signs<K extends string>(text: string, make: () => Record<K, Sign>): () => Record<K, CanvasTexture> {
  return once(() => {
    const all = make();
    void lettersReady(text).then(() => Object.values<Sign>(all).forEach((s) => s.letter()));
    return Object.fromEntries(Object.entries<Sign>(all).map(([k, s]) => [k, s.map])) as Record<K, CanvasTexture>;
  });
}

export function repeat(s: Sign, x: number, y = 1): Sign {
  s.map.wrapS = s.map.wrapT = RepeatWrapping;
  s.map.repeat.set(x, y);
  return s;
}

/** Letras em pé, uma embaixo da outra. */
function column(c: Ctx, text: string, x: number, y: number, w: number, h: number, color: string) {
  const step = h / text.length;
  // o traço de alongamento do katakana fica em pé na escrita vertical
  [...text].forEach((ch, i) => (ch === "ー" ? ((c.fillStyle = color), c.fillRect(x + w * 0.42, y + i * step + step * 0.1, w * 0.16, step * 0.74)) : fit(c, ch, x, y + i * step, w, step * 0.86, color)));
}

/** Letreiro luminoso: painel escuro, moldura de tubo e letras com halo. */
export const neon = (text: string, color: string, tall: boolean, frame = color) =>
  sign(tall ? 192 : 640, tall ? 192 * Math.min(text.length, 5) : 192, (c, w, h, letters) => {
    c.fillStyle = "#08070c";
    c.fillRect(0, 0, w, h);
    c.shadowBlur = 26;
    c.shadowColor = c.strokeStyle = frame;
    c.lineWidth = 7;
    c.strokeRect(14, 14, w - 28, h - 28);
    if (!letters) return;
    c.shadowColor = color;
    // duas demãos: a primeira faz o halo, a segunda o miolo quase branco do tubo
    for (const ink of [color, color]) tall ? column(c, text, 40, 40, w - 80, h - 60, ink) : fit(c, text, 44, 46, w - 88, h - 92, ink);
  });

/** Caixa de luz: fundo aceso e letra escura, como em fachada de loja. */
export const lightbox = (text: string, back: string, ink: string, tall = false) =>
  sign(tall ? 192 : 768, tall ? 640 : 192, (c, w, h, letters) => {
    c.fillStyle = back;
    c.fillRect(0, 0, w, h);
    if (letters) tall ? column(c, text, 34, 34, w - 68, h - 50, ink) : fit(c, text, 40, 40, w - 80, h - 80, ink);
  });

/** Máquina de bebidas: três prateleiras acesas, preços e a faixa de cima. */
export const vending = (body: string, seed: number) =>
  sign(256, 480, (c, w, h, letters) => {
    const rnd = random(seed);
    c.fillStyle = body;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#f3f8ff";
    c.fillRect(16, 50, w - 32, 250);
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 8; i++) {
        const [x, y] = [24 + i * 26.5, 62 + row * 82];
        c.fillStyle = ["#c4101c", "#f2c010", "#1746b4", "#0f5b3a", "#f05a12", "#17181a"][Math.floor(rnd() * 6)];
        c.fillRect(x, y, 19, 48);
        c.fillStyle = "#ffffffb0";
        c.fillRect(x + 3, y + 14, 13, 12);
        c.fillStyle = "#d90d1e";
        c.fillRect(x, y + 54, 19, 8);
      }
    c.fillStyle = "#08080a";
    c.fillRect(40, h - 92, w - 80, 58);
    if (letters) fit(c, "DRINK", 60, 12, w - 120, 28, WHITE);
  });

/** Lanterna de papel vermelha, para enrolar em um cilindro. */
export const lantern = () =>
  repeat(
    sign(256, 256, (c, w, h, letters) => {
      c.fillStyle = "#e0200f";
      c.fillRect(0, 0, w, h);
      if (letters) column(c, "酒場", 84, 20, 88, 216, INK);
      c.fillStyle = "#0005";
      for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 2);
      c.fillStyle = INK;
      c.fillRect(0, 0, w, 12);
      c.fillRect(0, h - 12, w, 12);
    }),
    2,
  );

/** Muro dos boxes, 24 × 1,1 m, com as marcas da casa. */
export const pitWall = () =>
  repeat(
    sign(2048, 94, (c, w, h, letters) => {
      [WHITE, "#c4101c", INK, "#f2c010"].forEach((back, i) => {
        c.fillStyle = back;
        c.fillRect((i * w) / 4, 0, w / 4, h);
        const ink = back === WHITE || back === "#f2c010" ? INK : WHITE;
        if (letters) fit(c, ["SHAKOTAN", "車高短", "LARGO E BAIXO", "タイヤ 35"][i], (i * w) / 4 + 56, 22, w / 4 - 112, h - 44, ink);
      });
    }),
    5,
  );

export const gantry = () =>
  sign(2048, 160, (c, w, h, letters) => {
    c.fillStyle = INK;
    c.fillRect(0, 0, w, h);
    slashes(c, 60, 0, h, [90, 46, 20], 26);
    slashes(c, w - 330, 0, h, [20, 46, 90], 26);
    if (letters) fit(c, "SHAKOTAN GP 35", 420, 32, w - 840, h - 64, WHITE);
  });

export const checker = () =>
  sign(1024, 96, (c, w, h) => {
    c.fillStyle = WHITE;
    c.fillRect(0, 0, w, h);
    c.fillStyle = INK;
    for (let i = 0; i < 32; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) c.fillRect(i * 32, j * 32, 32, 32);
  });

export const curb = () =>
  repeat(
    sign(32, 128, (c, w, h) => {
      c.fillStyle = "#c21a1c";
      c.fillRect(0, 0, w, h / 2);
      c.fillStyle = "#e6e4de";
      c.fillRect(0, h / 2, w, h / 2);
    }),
    1,
    60,
  );

/** Arquibancada cheia: fileiras de cabeças e camisas. */
export const crowd = () =>
  repeat(
    sign(1024, 256, (c, w, h) => {
      const rnd = random(77);
      c.fillStyle = "#23252a";
      c.fillRect(0, 0, w, h);
      for (let row = 0; row < 11; row++)
        for (let x = 4; x < w; x += 13) {
          if (rnd() < 0.14) continue;
          const y = row * 23 + 8 + rnd() * 3;
          c.fillStyle = ["#c4101c", "#e9e6df", "#1d3f8f", "#d8a514", "#2b2d33", "#6b7079", "#e4e6ea", "#8a2f22"][Math.floor(rnd() * 8)];
          c.fillRect(x, y + 5, 9, 11);
          c.fillStyle = ["#c99a78", "#8d5f43", "#e0b594"][Math.floor(rnd() * 3)];
          c.beginPath();
          c.arc(x + 4.5, y + 2, 3.4, 0, 7);
          c.fill();
        }
    }),
    4,
  );

/** Borracha no asfalto: duas trilhas que serpenteiam e somem nas pontas. */
export const rubber = () =>
  sign(256, 1024, (c, w, h) => {
    const rnd = random(5);
    for (let k = 0; k < 5; k++) {
      const [shift, bend, phase, dark] = [(rnd() - 0.5) * 50, rnd() * 26, rnd() * 6, 0.1 + rnd() * 0.2];
      for (const side of [-46, 46])
        for (let y = 0; y < h; y += 4) {
          const fade = Math.sin((Math.PI * y) / h) ** 0.6;
          c.fillStyle = `rgba(8,8,9,${dark * fade * (0.7 + rnd() * 0.3)})`;
          c.fillRect(w / 2 + side + shift + Math.sin(y / 190 + phase) * bend - 8, y, 16, 4.5);
        }
    }
  });

/** Bandeira de evento, alta e estreita. */
export const flag = (text: string, back: string, ink: string) =>
  sign(160, 640, (c, w, h, letters) => {
    c.fillStyle = back;
    c.fillRect(0, 0, w, h);
    if (letters) column(c, text, 26, 36, w - 52, h - 64, ink);
  });

/** Clarão redondo, para luz no chão e halo de lâmpada. */
export const halo = () =>
  sign(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.35, "#777");
    g.addColorStop(0.7, "#1c1c1c");
    g.addColorStop(1, "#000");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });

/** Loja de lámen: cortina vermelha na porta, balcão aceso e fregueses de costas. */
export const ramenShop = () =>
  sign(1024, 400, (c, w, h, letters) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#ffd79a"), g.addColorStop(0.55, "#d98a3c"), g.addColorStop(1, "#4a220c");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // cardápio em tiras de papel na parede do fundo
    for (let i = 0; i < 15; i++) (c.fillStyle = i % 4 ? "#fff3d6" : "#d8402a"), c.fillRect(330 + i * 45, 104, 26, 74);
    c.fillStyle = "#3b1a0a";
    c.fillRect(300, 250, 724, 26);
    for (const x of [390, 520, 610, 800, 900]) {
      c.fillStyle = "#1a0f0c";
      c.beginPath(), c.arc(x, 214, 21, 0, 7), c.fill();
      c.beginPath(), c.ellipse(x, 290, 40, 58, 0, 0, 7), c.fill();
      c.fillRect(x - 5, 330, 10, 70);
    }
    c.fillStyle = "#24100a";
    for (const x of [0, 288, w - 14]) c.fillRect(x, 0, 14, h);
    c.fillRect(0, h - 34, w, 34);
    for (let i = 0; i < 4; i++) (c.fillStyle = "#c41c14"), c.fillRect(20 + i * 67, 20, 63, 150);
    if (letters) [..."ラーメン"].forEach((ch, i) => {
        // o traço longo é um retângulo: esticado como as outras letras, viraria um bloco
        if (ch === "ー") (c.fillStyle = WHITE), c.fillRect(34 + i * 67, 86, 35, 10);
        else fit(c, ch, 32 + i * 67, 62, 38, 58, WHITE);
      });
  });

/** Loja de conveniência: prateleiras cheias atrás do vidro. */
export const mart = () =>
  sign(1024, 400, (c, w, h) => {
    const rnd = random(91);
    c.fillStyle = "#dff1f4";
    c.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) {
      const y = 96 + row * 66;
      c.fillStyle = "#8fa3a8";
      c.fillRect(0, y + 44, w, 8);
      for (let x = 6; x < w; x += 13 + rnd() * 9) {
        const tall = 20 + rnd() * 22;
        c.fillStyle = `hsl(${Math.floor(rnd() * 360)} ${40 + rnd() * 40}% ${32 + rnd() * 34}%)`;
        c.fillRect(x, y + 44 - tall, 11, tall);
      }
    }
    for (const [x, tone] of [[210, "#27303a"], [640, "#4a2a2a"]] as const) {
      c.fillStyle = tone;
      c.beginPath(), c.arc(x, 150, 22, 0, 7), c.fill();
      c.fillRect(x - 34, 172, 68, 230);
    }
    ["#0f8a5f", "#ffffff", "#e8622a"].forEach((s, i) => ((c.fillStyle = s), c.fillRect(0, i * 20, w, 20)));
    c.fillStyle = "#30383c";
    for (const x of [0, 250, 420, 590, 840, w - 12]) c.fillRect(x, 60, 10, h);
    c.fillRect(0, h - 26, w, 26);
  });

/** Porta de enrolar fechada, pintada com lata: o apagado que faz as vitrines brilharem. */
export const shutter = () =>
  sign(1024, 400, (c, w, h, letters) => {
    c.fillStyle = "#23262c";
    c.fillRect(0, 0, w, h);
    c.lineWidth = 26;
    c.strokeStyle = "#8a1f5a";
    c.beginPath(), c.moveTo(60, 330), c.bezierCurveTo(300, 40, 420, 390, 660, 120), c.stroke();
    if (letters) c.save(), c.rotate(-0.05), fit(c, "車高短", 230, 110, 560, 220, "#19b7c9"), c.restore();
    for (let y = 0; y < h; y += 15) (c.fillStyle = "#0008"), c.fillRect(0, y, w, 4), (c.fillStyle = "#ffffff12"), c.fillRect(0, y + 5, w, 3);
  });

/** Boxe aberto e aceso: parede branca, pneus, ferramentas e a equipe. */
export const pitBox = () =>
  repeat(
    sign(1024, 340, (c, w, h, letters) => {
      const rnd = random(33);
      for (let b = 0; b < 2; b++) {
        const x0 = (b * w) / 2;
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#fffaf0"), g.addColorStop(0.75, "#c9c6c0"), g.addColorStop(1, "#6f6c68");
        c.fillStyle = g;
        c.fillRect(x0, 0, w / 2, h);
        c.fillStyle = b ? "#c4101c" : "#17181a";
        c.fillRect(x0, 70, w / 2, 44);
        if (letters) fit(c, b ? "車高短 35" : "SHAKOTAN", x0 + 150, 78, 210, 28, WHITE);
        for (let i = 0; i < 6; i++) (c.fillStyle = i % 2 ? "#c4101c" : "#2a2c31"), c.fillRect(x0 + 48 + (i % 3) * 38, 196 + Math.floor(i / 3) * 44, 34, 40);
        c.fillStyle = "#0b0b0d";
        for (let i = 0; i < 8; i++) c.beginPath(), c.ellipse(x0 + 390 + (i % 2) * 48, 300 - Math.floor(i / 2) * 34, 23, 15, 0, 0, 7), c.fill();
        for (let i = 0; i < 3; i++) {
          const x = x0 + 200 + i * 62 + rnd() * 20;
          c.fillStyle = b ? "#23252b" : "#a5141c";
          c.fillRect(x - 15, 176, 30, 70), c.fillRect(x - 13, 246, 11, 66), c.fillRect(x + 2, 246, 11, 66);
          c.fillStyle = "#b98a68";
          c.beginPath(), c.arc(x, 162, 11, 0, 7), c.fill();
        }
        c.fillStyle = "#3a3d42";
        c.fillRect(x0, 0, 16, h), c.fillRect(x0 + w / 2 - 16, 0, 16, h), c.fillRect(x0, 0, w / 2, 26);
      }
    }),
    7,
  );

/** Painel de ferramentas da garagem, desenhado em branco na chapa laranja. */
export const pegboard = () =>
  sign(768, 320, (c, w, h) => {
    c.fillStyle = "#c4611a";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#6e340c";
    for (let x = 14; x < w; x += 20) for (let y = 14; y < h; y += 20) c.fillRect(x, y, 3, 3);
    c.fillStyle = c.strokeStyle = "#c9ccd1";
    // chaves de boca, da maior para a menor
    for (let i = 0; i < 9; i++) {
      const [x, tall] = [44 + i * 36, 190 - i * 14];
      c.fillRect(x - 5, 50, 10, tall);
      for (const y of [46, 54 + tall]) {
        c.lineWidth = 8;
        c.beginPath(), c.arc(x, y, 11 - i * 0.5, 0, 7), c.stroke();
      }
    }
    for (let i = 0; i < 6; i++) (c.fillStyle = i % 2 ? "#e9e9e6" : "#8b8f96"), c.fillRect(396 + i * 30, 40, 13, 52), (c.fillStyle = "#c9ccd1"), c.fillRect(400 + i * 30, 92, 5, 74);
    c.fillStyle = "#c9ccd1";
    c.fillRect(600, 60, 130, 14), c.fillRect(600, 100, 100, 14);
    c.lineWidth = 12;
    c.beginPath(), c.arc(660, 220, 46, 0, 7), c.stroke();
    for (let i = 0; i < 7; i++) c.beginPath(), c.arc(410 + i * 28, 236, 12 - i, 0, 7), c.fill();
  });
