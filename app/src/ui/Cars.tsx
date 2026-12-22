import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { carOf, CARS, type CarSpec } from "../cars";
import { useBuild } from "../build/store";
import "./cars.css";

const Name = ({ car }: { car: CarSpec }) => (
  <>
    {car.name} <span>{car.chassis}</span>
  </>
);

/** O nome do carro na faixa do topo. Tocar nele abre a lista para trocar. */
export function Cars() {
  const car = carOf(useBuild((s) => s.build));
  const drive = useBuild((s) => s.drive);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    toggle.current?.focus();
  };
  useEffect(() => void (document.title = `Shakotan: ${car.name} ${car.chassis}`), [car]);

  // toque fora fecha. O Safari não dá foco a botões tocados: sem destino, a perda de foco não diz nada
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !box.current!.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const onBlur = (e: FocusEvent) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false);
  const onKey = (e: KeyboardEvent) => e.key === "Escape" && open && close();
  return (
    <div ref={box} className="cars" onBlur={onBlur} onKeyDown={onKey}>
      <h1 data-long={car.name.length > 5}>
        <button ref={toggle} type="button" aria-expanded={open} aria-controls="cars" title="Trocar de carro" onClick={() => setOpen(!open)}>
          <Name car={car} />
          <i aria-hidden="true" />
        </button>
      </h1>
      <div id="cars" role="group" aria-label="Carros" hidden={!open}>
        {CARS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c === car}
            onClick={() => {
              drive(c);
              close();
            }}
          >
            <Name car={c} />
          </button>
        ))}
      </div>
    </div>
  );
}
