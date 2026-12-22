type V3 = [number, number, number];
export type StageId = "garage" | "track" | "meet" | "tokyo";
/** `flicker`: lâmpada com mau contato. */
export type Lamp = { at: V3; color: string; power: number; reach: number; flicker?: true };
export type StageLook = {
  label: string;
  /** Fundo e névoa; `fog` são os metros além do carro onde ela começa e termina. */
  sky: string;
  haze: string;
  fog: [number, number];
  /** Luz que faz a sombra do carro. */
  sun: { at: V3; color: string; power: number };
  /** Sempre quatro: mudar o número de luzes obriga a recompilar todos os materiais do carro. */
  lamps: [Lamp, Lamp, Lamp, Lamp];
  /** Chuva, de 0 a 1: gotas no carro e ondas no chão. */
  rain: number;
  /** Brilho em volta das luzes: força e a partir de que luminância. */
  bloom: { strength: number; from: number };
  /** Revelação da imagem: cor somada às sombras, cor que multiplica as luzes. */
  grade: { exposure: number; shadows: string; lights: string; saturation: number; vignette: number };
};

export const STAGES: Record<StageId, StageLook> = {
  garage: {
    label: "Garagem",
    sky: "#0d0e10",
    haze: "#0d0e10",
    fog: [6.6, 30.6],
    sun: { at: [1.5, 6, 2], color: "#ffffff", power: 1.3 },
    lamps: [
      { at: [-4.6, 3, -3.5], color: "#f2f4ff", power: 26, reach: 11 },
      { at: [4.6, 3, 3.5], color: "#f2f4ff", power: 22, reach: 11 },
      { at: [0, 3.2, -6], color: "#f2f4ff", power: 34, reach: 11 },
      { at: [0, 3.2, 6], color: "#f2f4ff", power: 34, reach: 11 },
    ],
    rain: 0,
    bloom: { strength: 0.1, from: 1.4 },
    grade: { exposure: 1, shadows: "#000000", lights: "#ffffff", saturation: 1, vignette: 0.22 },
  },
  // fim de tarde: sol baixo e quente de um lado, céu frio do outro
  track: {
    label: "Pista",
    sky: "#8fa9c8",
    haze: "#e3c3a4",
    fog: [30, 330],
    sun: { at: [7.2, 3.1, 1.2], color: "#ffd0a0", power: 5 },
    lamps: [
      { at: [-13.5, 2.6, -8], color: "#fff0d8", power: 60, reach: 16 },
      { at: [-13.5, 2.6, 6], color: "#fff0d8", power: 60, reach: 16 },
      { at: [1.5, 4.5, 8], color: "#d6e4f2", power: 55, reach: 16 },
      { at: [-4.5, 5, 4], color: "#d2e0f0", power: 30, reach: 14 },
    ],
    rain: 0,
    bloom: { strength: 0.12, from: 1.6 },
    grade: { exposure: 1.02, shadows: "#010403", lights: "#fffcf4", saturation: 1.06, vignette: 0.2 },
  },
  // estacionamento de via expressa: vapor de sódio e o branco das máquinas de bebida
  meet: {
    label: "Evento JDM",
    sky: "#07080d",
    haze: "#17120f",
    fog: [12, 95],
    sun: { at: [2.2, 7, 4.2], color: "#bcd2ff", power: 1.5 },
    lamps: [
      { at: [-5.4, 5.4, -5.2], color: "#ffae62", power: 52, reach: 15 },
      { at: [5.6, 5.4, 5.4], color: "#ffa14a", power: 38, reach: 15 },
      { at: [-6.6, 1.9, 1.8], color: "#d4e6ff", power: 46, reach: 11 },
      { at: [2.6, 3, -7], color: "#9fc4ff", power: 26, reach: 11 },
    ],
    rain: 0,
    bloom: { strength: 0.2, from: 1.1 },
    grade: { exposure: 1.08, shadows: "#03060f", lights: "#fff4e6", saturation: 1.08, vignette: 0.3 },
  },
  // chuva e letreiros: cada lado do carro recebe uma cor
  tokyo: {
    label: "Tokyo",
    sky: "#07060f",
    haze: "#170f2b",
    fog: [10, 85],
    sun: { at: [-1.6, 7, 2.4], color: "#9fb4ff", power: 0.7 },
    lamps: [
      { at: [-5.6, 3.2, -1.5], color: "#ff2470", power: 72, reach: 14 },
      { at: [5.6, 3.4, 1.8], color: "#19c9ff", power: 52, reach: 14 },
      { at: [-3.4, 2.6, 6.6], color: "#ffab45", power: 42, reach: 11, flicker: true },
      { at: [2.5, 4, -7.5], color: "#8a4bff", power: 50, reach: 14 },
    ],
    rain: 1,
    bloom: { strength: 0.26, from: 1 },
    grade: { exposure: 1.1, shadows: "#07040f", lights: "#f6f4ff", saturation: 1.12, vignette: 0.34 },
  },
};
export const STAGE_IDS = Object.keys(STAGES) as StageId[];

const KEY = "shakotan.cenario";
/** O cenário não faz parte da montagem: fica neste aparelho, fora do link. */
export function savedStage(): StageId {
  try {
    const id = window.localStorage.getItem(KEY) as StageId;
    return STAGE_IDS.includes(id) ? id : "garage";
  } catch {
    return "garage"; // navegação privada pode proibir a leitura
  }
}
export function saveStage(id: StageId): void {
  try {
    window.localStorage.setItem(KEY, id);
  } catch {
    // sem permissão: vale só até fechar a página
  }
}
