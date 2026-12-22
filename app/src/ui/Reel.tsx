import type { CarSpec } from "../cars";
import "./reel.css";

/** Tela do modo descanso, por cima de tudo. Acordando, fica invisível e só segura o último toque. */
export function Reel({ car, place, waking }: { car: CarSpec; place: string; waking: boolean }) {
  return (
    <div className="reel" data-waking={waking || undefined}>
      {!waking && (
        <>
          <p className="reel-car">
            {car.name} <span>{car.chassis}</span>
          </p>
          <p className="reel-place">{place}</p>
          <p className="reel-back">Toque para voltar</p>
          <p className="reel-fine">Conceito não oficial</p>
        </>
      )}
    </div>
  );
}
