import { useEffect, useRef } from "react";
import { formatPrice, sameBuild, total } from "../build/build";
import { lastBuild, useBuild } from "../build/store";
import { carOf, CARS, factory, type CarSpec } from "../cars";
import { useChoosing } from "./choosing";
import { Credits } from "./Credits";
import "./choose.css";

/** O que a pessoa já montou neste carro ou, sem nada, por quanto sai o kit. */
function Price({ car }: { car: CarSpec }) {
  const mine = useBuild((s) => lastBuild(car, s));
  if (mine && !sameBuild(mine, factory(car))) {
    const sum = total(mine);
    return <>Sua montagem{sum > 0 && <>: <b>{formatPrice(sum)}</b></>}</>;
  }
  const prices = car.kits.map(({ parts }) => total({ ...parts, car: car.id }));
  return (
    <>
      {prices.length > 1 ? "Kit a partir de" : "Kit por"} <b>{formatPrice(Math.min(...prices))}</b>
    </>
  );
}

/** Página de escolha do carro: por onde a visita começa, e para onde o nome do carro traz de volta. */
export function Choose() {
  const { entered, leaving, close, gone } = useChoosing();
  const { start, drive } = useBuild();
  const now = carOf(useBuild((s) => s.build));
  const current = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (leaving) return;
    document.title = "Shakotan: escolha o carro";
    current.current?.focus({ preventScroll: true });
  }, [leaving]);
  useEffect(() => {
    if (!entered || leaving) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [entered, leaving, close]);

  const pick = (car: CarSpec) => {
    if (entered) drive(car);
    else start(car);
    close();
  };

  // da primeira vez a página já está lá; depois, chega e sai com as listras
  const move = leaving ? "out" : entered ? "in" : undefined;

  return (
    <>
      <section className="choose" aria-labelledby="choose-title" data-move={move} inert={leaving} onAnimationEnd={(e) => e.animationName === "page-out" && gone()}>
        <div className="choose-head">
          <h1 id="choose-title">Escolha o carro</h1>
          <p className="motto">
            <span lang="ja">車高短</span> shakotan: carro rebaixado
          </p>
          {entered && !leaving && (
            <button type="button" onClick={close}>
              Voltar
            </button>
          )}
        </div>
        <div className="lanes" role="group" aria-label="Carros">
          {CARS.map((car) => {
            const here = entered && car === now;
            return (
              <button key={car.id} ref={here ? current : undefined} type="button" className="lane" aria-current={here || undefined} onClick={() => pick(car)}>
                <span className="lane-back" aria-hidden="true">
                  <b>{car.number}</b>
                </span>
                <img src={`${import.meta.env.BASE_URL}covers/${car.id}.webp`} alt="" width={1100} height={618} draggable={false} onError={(e) => (e.currentTarget.hidden = true)} />
                <span className="lane-text">
                  <span className="lane-name">
                    {car.name} <span>{car.chassis}</span>
                  </span>{" "}
                  <span className="lane-price">
                    <Price car={car} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <Credits />
      </section>
      {move && <i className="streaks" data-move={move} aria-hidden="true" />}
    </>
  );
}
