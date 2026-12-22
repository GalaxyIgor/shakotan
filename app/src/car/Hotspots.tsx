import type { RefObject } from "react";
import "./hotspots.css";
import type { CarSpec } from "../cars";
import type { Lights } from "./lamps";
import { OPENINGS, type OpeningId } from "./openings";

type V3 = [number, number, number];
export type SpotId = OpeningId | keyof Lights;
/** Ponto de toque, com a direção para onde ele olha. */
export type Spot = { at: V3; faces: V3 };

type Props = { car: CarSpec; spots: RefObject<Map<SpotId, HTMLElement>>; opened: ReadonlySet<OpeningId>; lights: Lights; onPick: (node: string) => void };

/** Pontos de toque sobre o carro. `Car` cuida da posição deles a cada quadro. */
export function Hotspots({ car, spots, opened, lights, onPick }: Props) {
  const button = (id: SpotId, node: string, label: string, on: boolean) => (
    <button
      key={id}
      type="button"
      className="spot"
      data-on={on}
      ref={(el) => {
        if (el) spots.current.set(id, el);
        else spots.current.delete(id);
      }}
      onClick={() => onPick(node)}
    >
      <span>{label}</span>
    </button>
  );
  return (
    <div className="spots">
      {car.openings.map((id) => button(id, OPENINGS[id].node, opened.has(id) ? OPENINGS[id].close : OPENINGS[id].open, opened.has(id)))}
      {button("headlights", "headlights_stock", `${lights.headlights ? "Apagar" : "Acender"} faróis`, lights.headlights)}
      {button("taillights", "taillights_stock", `${lights.taillights ? "Apagar" : "Acender"} lanternas`, lights.taillights)}
    </div>
  );
}
