import type { Build, Slot, SlotId } from "../build/catalog";
import type { Spot, SpotId } from "../car/Hotspots";
import type { OpeningId } from "../car/openings";
import type { Framing, ViewId } from "../car/views";

export type CarId = "gtr" | "r34" | "z33";
type V3 = [number, number, number];
/** Curso até o pneu encostar, em mm. Por eixo (frente, traseira): linhas de 0° a 8° de cambagem, de 2 em 2; colunas de −20 a +20 mm de offset, de 10 em 10. */
export type Travel = [number[][], number[][]];

/** Altura do chão em mm e distância do meio do carro em m. */
type Tip = { clear: number; reach: number };

/** Tudo o que muda de um carro para outro. Um carro novo é um arquivo destes, um modelo em `public/models` e uma linha em index.ts. */
export type CarSpec = {
  id: CarId;
  /** Vai no link. Nunca mude nem reaproveite. O GT-R não tem: os links dele são anteriores à escolha de carro. */
  code?: string;
  name: string;
  chassis: string;
  /** Número de corrida, no adesivo de porta e capô. */
  number: string;
  /** Altura do centro do número e das letras na porta, em metros. */
  decalAt: [number, number];
  /** Aviso da ficha sobre o que os preços cobrem. */
  note?: string;

  source: { url: string; readOn: string };
  slots: Slot[];
  /** Atalhos que juntam peças avulsas. `code`: o que os links antigos traziam no lugar das peças. Continua abrindo; nunca mude nem reaproveite. */
  kits: { id: string; label: string; about: string; parts: Build; code?: string }[];
  /** Pasta das fotos das opções, dentro de `public`. */
  thumbs: string;
  /** Cor de fábrica das rodas originais. A das LB é sempre preta. */
  rim: string;

  travel: { stock: Travel; wide: Travel };
  /** Cambagem que ainda deixa o carro rodar na altura original, em graus. */
  camber: { stock: number; wide: number };
  /** Pontas que chegam ao chão antes de o pneu encostar, na frente e atrás, conforme a peça da posição `slot`. Valem com os para-lamas largos. `tyre`: curso, em mm, até o pneu encostar nela, de 0° a 8° de cambagem. */
  ground?: { slot: SlotId; stock: Tip & { tyre: number[] }; lb: Tip }[];
  /** Como a página diz que o carro largo desce mais. */
  wideHint: string;

  model: string;
  /** Nós do modelo 3D de cada opção. `stock` é o que aparece sem escolha. */
  nodes: Partial<Record<SlotId, { stock: string[]; [option: string]: string[] }>>;
  /** Nós que só aparecem com a posição vizinha nesta opção: é como uma peça se ajusta à do lado. */
  fits?: Record<string, [slot: SlotId, option: string]>;
  /** Lataria comum a todas as montagens. */
  shell: string[];
  /** Só aparecem com alguma parte aberta. */
  inside: string[];
  /** Em metros. `axle` e `track`: metades da distância entre eixos e da bitola. `inset`: quanto recuar a roda larga para ela ficar rente ao para-lama. */
  size: { axle: number; track: number; radius: number; inset: number };
  /** Centro da placa traseira. */
  plate: V3;
  openings: OpeningId[];
  spots: Partial<Record<SpotId, Spot>>;
  /** Vistas diferentes das do GT-R. */
  views?: Partial<Record<ViewId, Framing>>;
};
