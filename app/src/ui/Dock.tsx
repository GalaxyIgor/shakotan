import { useEffect, useRef, type KeyboardEvent } from "react";
import { choose as swap, formatPrice, sameBuild, summary, total } from "../build/build";
import type { Build, SlotId } from "../build/catalog";
import { useBuild } from "../build/store";
import { carOf, type CarSpec } from "../cars";
import { Icon, type IconName } from "./Icon";
import { hover, type Preview } from "./preview";
import { Camber, Decals, Finish, Height, Plate, Swatches, TUNED } from "./Tune";

export type TuneSection = "rim" | "height" | "camber" | "color" | "finish" | "decals" | "plate";
export type Section = SlotId | TuneSection;
const TUNE_LABELS: Record<TuneSection, string> = { rim: "Cor da roda", height: "Altura", camber: "Cambagem", color: "Cor", finish: "Acabamento", decals: "Adesivos", plate: "Placa" };
const isTune = (s: Section): s is TuneSection => s in TUNE_LABELS;
type Tab = { id: IconName; label: string; sections: Section[] };
const TABS: Tab[] = [
  { id: "kit", label: "Kit", sections: ["kit", "bumper", "diffuser", "wing", "fenders", "headlights", "taillights"] },
  { id: "wheels", label: "Rodas", sections: ["wheels", "rim"] },
  { id: "stance", label: "Stance", sections: ["height", "camber", "suspension"] },
  { id: "paint", label: "Pintura", sections: ["color", "finish", "decals", "plate"] },
  { id: "exhaust", label: "Escape", sections: ["exhaust"] },
];
/** Só as abas e seções com algo para escolher neste carro. */
export const tabsOf = (car: CarSpec): Tab[] =>
  TABS.map((t) => ({ ...t, sections: t.sections.filter((s) => s === "kit" || isTune(s) || car.slots.some((x) => x.id === s)) })).filter((t) => t.sections.length);
const labelOf = (car: CarSpec, s: Section) => (s === "kit" ? "Kit completo" : isTune(s) ? TUNE_LABELS[s] : car.slots.find((x) => x.id === s)!.label);
const changed = (b: Build, s: Section) => s !== "kit" && Boolean(isTune(s) ? TUNED[s](b) : b[s]);

/** 改, "modificado": como as oficinas japonesas marcam um motor ou carro mexido. */
const Kai = () => (
  <i className="kai" lang="ja" aria-hidden="true">
    改
  </i>
);

/** Foto da opção no carro. Sem o arquivo, o cartão fica só com o texto. */
const Thumb = ({ car, name }: { car: CarSpec; name: string }) => (
  <img key={car.id} src={`${import.meta.env.BASE_URL}${car.thumbs}/${name}.webp`} alt="" width={480} height={300} loading="lazy" draggable={false} onError={(e) => (e.currentTarget.hidden = true)} />
);

/** Nome da opção, sem quebrar a linha dentro de "SE-F1M" ou "LB-WORKS". */
const Name = ({ of }: { of: string }) => (
  <span className="name">
    {of.split(/(\S+-[^\s,]+)/).map((part, i) => (i % 2 ? <span key={i} className="whole">{part}</span> : part))}
  </span>
);

function Kits({ car, preview }: { car: CarSpec; preview: Preview }) {
  const build = useBuild((s) => s.build);
  const install = useBuild((s) => s.install);
  const pick = (parts: Build) => {
    install(parts);
    preview(null);
  };
  return (
    <div className="options" role="group" aria-label="Kit completo">
      {car.kits?.map(({ id, label, about, parts }) => (
        <button key={id} type="button" className="option" aria-pressed={sameBuild(build, { ...build, ...parts })} onClick={() => pick(parts)} {...hover(preview, { ...build, ...parts })}>
          <Thumb car={car} name={`kit-${id}`} />
          <span className="about">
            <Name of={label} /> <small>{about}</small> <b>{formatPrice(total(parts))}</b>
          </span>
        </button>
      ))}
    </div>
  );
}

function Options({ slot: id, preview }: { slot: SlotId; preview: Preview }) {
  const build = useBuild((s) => s.build);
  const choose = useBuild((s) => s.choose);
  const car = carOf(build);
  const slot = car.slots.find((s) => s.id === id)!;
  const line = summary(build).find((l) => l.slot === id);
  const pick = (option: string | null) => {
    choose(id, option);
    preview(null);
  };
  const radio = (option: string | null) => ({ type: "radio", name: id, checked: (build[id] ?? null) === option, onChange: () => pick(option) }) as const;
  return (
    <>
      <div className="options" role="radiogroup" aria-label={slot.label}>
        <label className="option" {...hover(preview, swap(build, id, null))}>
          <input {...radio(null)} />
          <Thumb car={car} name={`${id}-stock`} />
          <span className="about">
            <Name of="Original" /> <small>de fábrica</small>
          </span>
        </label>
        {slot.options.map((o) => (
          <label key={o.id} className="option" {...hover(preview, swap(build, id, o.id))}>
            <input {...radio(o.id)} />
            <Thumb car={car} name={`${id}-${o.id}`} />
            <span className="about">
              <Name of={o.label} /> {o.material && <small>{o.material}</small>} <b>{formatPrice(o.price)}</b>
            </span>
          </label>
        ))}
      </div>
      {line?.raceOnly && <p className="note">Somente competição, não para vias públicas.</p>}
      {id === "kit" && car.note && <p className="note">{car.note}</p>}
      {line?.estimated && <p className="note">Preço estimado: {line.why}</p>}
    </>
  );
}

type Props = { section: Section; open: (s: Section) => void; preview?: Preview };

/** Uma posição por vez: aba, peça e opções. `open` também leva a câmera até a posição. */
export function Dock({ section, open, preview }: Props) {
  const build = useBuild((s) => s.build);
  const notice = useBuild((s) => s.notice);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const car = carOf(build);
  const shown = tabsOf(car);
  const current = shown.findIndex((t) => t.sections.includes(section));

  // a referência deixa quem usa o Dock passar uma função nova a cada render
  const latest = useRef(preview);
  useEffect(() => void (latest.current = preview));
  const show = useRef<Preview>((parts) => latest.current?.(parts)).current;
  useEffect(() => () => show(null), [section, show]);
  // sair de um controle no meio do gesto também encerra o gesto
  useEffect(() => () => useBuild.getState().drop(), [section]);

  // a peça também abre com um toque no carro: as filas rolam até ela e até a opção escolhida
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const now of [panel.current!.querySelector<HTMLElement>("[aria-current]"), panel.current!.querySelector("input:checked")?.closest("label")]) {
      const row = now?.parentElement;
      if (now && row) row.scrollLeft = now.offsetLeft - (row.clientWidth - now.offsetWidth) / 2;
    }
  }, [section]);

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (current + step + shown.length) % shown.length;
    open(shown[next].sections[0]);
    tabs.current[next]?.focus();
  };

  return (
    <section className="dock" aria-label="Montagem">
      {notice && (
        <p className="notice" role="alert">
          {notice}
        </p>
      )}
      <div className="tabs" role="tablist" aria-label="Partes do carro" onKeyDown={onKey}>
        {shown.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => void (tabs.current[i] = el)}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-controls="dock-panel"
            aria-selected={i === current}
            tabIndex={i === current ? 0 : -1}
            onClick={() => i !== current && open(t.sections[0])}
          >
            <Icon name={t.id} />
            {t.label}
          </button>
        ))}
      </div>
      <div ref={panel} id="dock-panel" className="choices" role="tabpanel" aria-labelledby={`tab-${shown[current].id}`}>
        {shown[current].sections.length > 1 && (
          <div className="parts" role="group" aria-label={shown[current].id === "kit" ? "Peças do kit" : `Opções de ${shown[current].label}`}>
            {shown[current].sections.map((s) => (
              <button key={s} type="button" aria-current={s === section || undefined} onClick={() => open(s)}>
                {labelOf(car, s)}
                {changed(build, s) && <span className="hidden">, com mudança</span>}
                {changed(build, s) && <Kai />}
              </button>
            ))}
            {shown[current].sections.some((s) => changed(build, s)) && (
              <p className="legend" aria-hidden="true">
                <Kai /> mudou
              </p>
            )}
          </div>
        )}
        <span className="livery" lang="ja" aria-hidden="true">
          車高短
        </span>
        {section === "kit" && car.kits && <Kits car={car} preview={show} />}
        {(section === "color" || section === "rim") && <Swatches key={car.id + section} tune={section === "rim" ? "rim" : "paint"} preview={show} />}
        {section === "finish" && <Finish preview={show} />}
        {section === "decals" && <Decals preview={show} />}
        {section === "plate" && <Plate />}
        {section === "height" && <Height key={car.id} />}
        {section === "camber" && <Camber />}
        {!isTune(section) && !(section === "kit" && car.kits) && <Options key={car.id + section} slot={section} preview={show} />}
      </div>
      <footer>
        Conceito não oficial. Modelos 3D modificados de{" "}
        <a href="https://sketchfab.com/3d-models/nissan-gt-r-2008-c8cd27c3c8cf4e2d86da031f1e98f8c8">PolyTigr</a>,{" "}
        <a href="https://sketchfab.com/3d-models/nissan-gtr-r35-liberty-walk-6c207e792ecf48039d1ebbb4fb8e51bb">Njan (Jan Esch)</a>,{" "}
        <a href="https://sketchfab.com/3d-models/nissan-gtr-r34-skyline-gt-r-skyline-5eed440cfd094c5a8fdc9929eb43ab02">Pooya_dh</a> e{" "}
        <a href="https://sketchfab.com/3d-models/nissan-350z-17ca0ac209fd4823878a013c0dff82bf">barking_dogo</a>,{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br">CC BY 4.0</a>.
      </footer>
    </section>
  );
}
