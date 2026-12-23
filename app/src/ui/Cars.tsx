import { useEffect, useRef } from "react";
import { useBuild } from "../build/store";
import { carOf } from "../cars";
import { useChoosing } from "./choosing";
import "./cars.css";

/** O nome do carro na faixa do topo. Tocar nele leva à página de escolha. */
export function Cars() {
  const car = carOf(useBuild((s) => s.build));
  const { open, show } = useChoosing();
  const button = useRef<HTMLButtonElement>(null);
  const was = useRef(open);
  useEffect(() => {
    if (!open) document.title = `Shakotan: ${car.name} ${car.chassis}`;
  }, [car, open]);
  // quem voltou da escolha retoma o teclado de onde saiu
  useEffect(() => {
    if (was.current && !open) button.current!.focus({ preventScroll: true });
    was.current = open;
  }, [open]);
  return (
    <div className="cars">
      <h1 data-long={car.name.length > 5}>
        <button ref={button} type="button" title="Trocar de carro" onClick={show}>
          {car.name} <span>{car.chassis}</span>
          <i aria-hidden="true" />
        </button>
      </h1>
    </div>
  );
}
