import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { choose as swap, formatPrice, sameBuild, summary, total } from "../build/build";
import type { Build, SlotId } from "../build/catalog";
import { useBuild } from "../build/store";
import { carOf, type CarSpec } from "../cars";
import { Credits } from "./Credits";
import { Icon, type IconName } from "./Icon";
import { hover, type Preview } from "./preview";
import { Camber, Decals, Finish, Height, Plate, Swatches, TUNED } from "./Tune";
import { useGlide } from "./useGlide";

export type TuneSection = "rim" | "height" | "camber" | "color" | "finish" | "decals" | "plate";
/** `kit` não é uma posição: junta os atalhos que instalam várias. */
export type Section = "kit" | SlotId | TuneSection;
const TUNE_LABELS: Record<TuneSection, string> = { rim: "Cor da roda", height: "Altura", camber: "Cambagem", color: "Cor", finish: "Acabamento", decals: "Adesivos", plate: "Placa" };
const isTune = (s: Section): s is TuneSection => s in TUNE_LABELS;
type Tab = { id: IconName; label: string; sections: Section[] };
const TABS: Tab[] = [
  { id: "kit", label: "Kit", sections: ["kit", "bumper", "splitter", "hood", "fenders", "sides", "tail", "diffuser", "wing", "headlights", "taillights"] },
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
const Kai = ({ off }: { off?: boolean }) => (
  <i className="kai" lang="ja" aria-hidden="true" data-off={off || undefined}>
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
  const none: Build = Object.fromEntries(car.kits.flatMap((k) => Object.keys(k.parts)).map((slot) => [slot, undefined]));
  const cards = [{ id: "stock", label: "Original", about: "sem peças de kit", parts: none }, ...car.kits];
  return (
    <>
      <div className="options" role="group" aria-label="Kit completo">
        {cards.map(({ id, label, about, parts }) => (
          <button key={id} type="button" className="option" aria-pressed={sameBuild(build, { ...build, ...parts })} onClick={() => pick(parts)} {...hover(preview, { ...build, ...parts })}>
            <Thumb car={car} name={`kit-${id}`} />
            <span className="about">
              <Name of={label} /> <small>{about}</small> {parts !== none && <b>{formatPrice(total({ ...parts, car: car.id }))}</b>}
            </span>
          </button>
        ))}
      </div>
      {car.note && <p className="note">{car.note}</p>}
    </>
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

  // para que lado se andou nas abas e peças: o conteúdo novo entra por ele
  const place = shown.flatMap((t) => t.sections).indexOf(section);
  const [seen, setSeen] = useState({ section, place, dir: 1 });
  if (seen.section !== section) setSeen({ section, place, dir: place < seen.place ? -1 : 1 });
  const strip = useGlide<HTMLDivElement>(shown[current].id);
  const parts = useGlide<HTMLDivElement>(section);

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
      <div ref={strip} className="tabs" role="tablist" aria-label="Partes do carro" onKeyDown={onKey}>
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
      <div ref={panel} id="dock-panel" className="choices" style={{ "--dir": seen.dir } as CSSProperties} role="tabpanel" aria-labelledby={`tab-${shown[current].id}`}>
        {shown[current].sections.length > 1 && (
          <div ref={parts} className="parts" role="group" aria-label={shown[current].id === "kit" ? "Peças do kit" : `Opções de ${shown[current].label}`}>
            {shown[current].sections.map((s) => (
              <button key={s} type="button" aria-current={s === section || undefined} onClick={() => open(s)}>
                {labelOf(car, s)}
                {changed(build, s) && <span className="hidden">, com mudança</span>}
                {/* sempre montado: assim o carimbo só anima quando a peça muda, não quando a aba abre */}
                {s !== "kit" && <Kai off={!changed(build, s)} />}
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
        {section === "kit" && <Kits key={car.id} car={car} preview={show} />}
        {(section === "color" || section === "rim") && <Swatches key={car.id + section} tune={section === "rim" ? "rim" : "paint"} preview={show} />}
        {section === "finish" && <Finish preview={show} />}
        {section === "decals" && <Decals preview={show} />}
        {section === "plate" && <Plate />}
        {section === "height" && <Height key={car.id} />}
        {section === "camber" && <Camber />}
        {!isTune(section) && section !== "kit" && <Options key={car.id + section} slot={section} preview={show} />}
      </div>
      <Credits />
    </section>
  );
}
