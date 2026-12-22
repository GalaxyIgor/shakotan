import { useRef, useState, type ReactNode } from "react";
import { formatPrice } from "../build/build";
import type { Build } from "../build/catalog";
import { useBuild } from "../build/store";
import { carOf } from "../cars";
import { decalName, DECALS, factoryRim, FINISHES, isWide, MAX_CAMBER, MAX_OFFSET, maxCamber, maxDrop, PAINTS, pair, RIMS, setHeight, signed, stanceOf, toggleDecal } from "../build/tune";
import { Picker } from "./Picker";
import { hover, type Preview } from "./preview";

type Props = { preview: Preview };

/** Cores prontas e uma livre. A de fábrica não ocupa o link. */
export function Swatches({ tune, preview }: Props & { tune: "paint" | "rim" }) {
  const { build, tweak, drop } = useBuild();
  const list = tune === "paint" ? PAINTS : RIMS;
  const plain = tune === "paint" ? PAINTS[0].hex : factoryRim(build);
  const now = build[tune];
  const known = !now || list.some((t) => t.hex === now);
  const pick = (hex: string) => (hex === plain ? undefined : hex);
  const label = tune === "paint" ? "Cor da pintura" : "Cor da roda";
  const [mixing, setMixing] = useState(false);
  const other = useRef<HTMLButtonElement>(null);
  const close = () => {
    drop();
    setMixing(false);
    requestAnimationFrame(() => other.current?.focus());
  };
  if (mixing) return <Picker label={label} hex={now ?? plain} onChange={(hex) => tweak({ [tune]: pick(hex) }, true)} onDrop={drop} onClose={close} />;
  return (
    <div className="swatches" role="radiogroup" aria-label={label}>
      {list.map(({ hex, label }) => (
        <label key={hex} className="swatch" {...hover(preview, { ...build, [tune]: pick(hex) })}>
          <input type="radio" name={tune} checked={(now ?? plain) === hex} onChange={() => (tweak({ [tune]: pick(hex) }), preview(null))} />
          <i style={{ background: `#${hex}` }} />
          <span>{label}</span>
        </label>
      ))}
      <button ref={other} type="button" className="swatch" data-on={!known} onClick={() => (preview(null), setMixing(true))}>
        <i style={{ background: known ? "conic-gradient(#e33, #ee3, #3c3, #3cc, #33e, #c3c, #e33)" : `#${now}` }} />
        <span>Outra cor</span>
      </button>
    </div>
  );
}

const Card = ({ name, about }: { name: string; about: string }) => (
  <span className="about">
    <span className="name" lang={name === "車高短" ? "ja" : undefined}>{name}</span> <small>{about}</small>
  </span>
);

export function Finish({ preview }: Props) {
  const { build, tweak } = useBuild();
  return (
    <div className="options plain" role="radiogroup" aria-label="Acabamento">
      {FINISHES.map(({ id, label, about }) => (
        <label key={label} className="option" {...hover(preview, { ...build, finish: id ?? undefined })}>
          <input type="radio" name="finish" checked={(build.finish ?? null) === id} onChange={() => (tweak({ finish: id ?? undefined }), preview(null))} />
          <Card name={label} about={about} />
        </label>
      ))}
    </div>
  );
}

export function Decals({ preview }: Props) {
  const { build, tweak } = useBuild();
  return (
    <div className="options plain decals" role="group" aria-label="Adesivos">
      {DECALS.map((decal) => {
        const { id, about } = decal;
        const next = { decals: toggleDecal(build.decals, id) };
        return (
          <label key={id} className="option" {...hover(preview, { ...build, ...next })}>
            <input type="checkbox" checked={build.decals?.includes(id) ?? false} onChange={() => (tweak(next), preview(null))} />
            <Card name={decalName(decal, carOf(build))} about={about} />
          </label>
        );
      })}
    </div>
  );
}

export function Plate() {
  const { build, tweak, drop } = useBuild();
  return (
    <div className="controls">
      <label className="plate">
        Texto da placa traseira
        <input
          type="text"
          value={build.plate?.toUpperCase() ?? ""}
          placeholder="SEM PLACA"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby="plate-help"
          onChange={(e) => tweak({ plate: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 7) || undefined }, true)}
          onBlur={drop}
        />
        <small id="plate-help">Até 7 letras sem acento e números. O texto vai no link.</small>
      </label>
    </div>
  );
}

type SliderProps = { label: string; min: number; max: number; step: number; value: number; text: string; onChange: (v: number) => void };
function Slider({ label, min, max, step, value, text, onChange }: SliderProps) {
  const drop = useBuild((s) => s.drop);
  return (
    <label className="slider">
      <span>
        {label} <b>{text}</b>
      </span>
      <input type="range" {...{ min, max, step, value }} aria-valuetext={text} onChange={(e) => onChange(Number(e.target.value))} onPointerUp={drop} onKeyUp={drop} onBlur={drop} />
    </label>
  );
}

const Hint = ({ children }: { children: ReactNode }) => <p className="note">{children}</p>;
const AXLES = ["Frente", "Traseira"];
const WHEELS = ["Frente esquerda", "Frente direita", "Traseira esquerda", "Traseira direita"];

export function Height() {
  const { build, tweak } = useBuild();
  const { drop } = stanceOf(build);
  const car = carOf(build);
  const D2 = car.slots.find((s) => s.id === "suspension")!.options[0];
  const uneven = drop[0] !== drop[1] || drop[2] !== drop[3];
  const [single, setSingle] = useState(uneven);
  const groups = single || uneven ? WHEELS.map((label, i) => ({ label, which: [i] })) : AXLES.map((label, i) => ({ label, which: [i * 2, i * 2 + 1] }));
  const together = () => {
    if (uneven) tweak({ ...setHeight(build, [0, 1], drop[0]), ...setHeight({ ...build, ...setHeight(build, [0, 1], drop[0]) }, [2, 3], drop[2]) });
    setSingle(false);
  };
  return (
    <>
      <div className="controls">
        <div className="sliders">
          {groups.map(({ label, which }) => {
            const value = drop[which[0]];
            return <Slider key={label} label={label} min={0} max={maxDrop(build, which[0] >> 1)} step={1} value={value} text={value ? `−${value} mm` : "original"} onChange={(v) => tweak(setHeight(build, which, v), true)} />;
          })}
        </div>
        <div className="buttons">
          <button type="button" className="primary" aria-pressed={Boolean(build.air)} onClick={() => tweak({ suspension: "d2", air: build.air ? undefined : "1" })}>
            {build.air ? "Encher o ar" : "Arriar"}
          </button>
          <label className="check">
            <input type="checkbox" checked={single || uneven} onChange={(e) => (e.target.checked ? setSingle(true) : together())} />
            Uma roda por vez
          </label>
        </div>
      </div>
      <Hint>
        {!build.suspension && `Baixar o carro instala a ${D2.label.toLowerCase().replace("d2", "D2")}, ${formatPrice(D2.price)}. `}
        {!isWide(build) && `${car.wideHint} `}
        Limites visuais, não medidas de oficina.
      </Hint>
    </>
  );
}

const degrees = (v: number) => (v ? `−${String(v).replace(".", ",")}°` : "0°");

export function Camber() {
  const { build, tweak } = useBuild();
  const { camber, offset } = stanceOf(build);
  return (
    <>
      <div className="controls">
        <div className="sliders">
          {AXLES.map((axle, i) => (
            <Slider key={axle} label={`Cambagem, ${axle.toLowerCase()}`} min={0} max={maxCamber(build)} step={0.5} value={camber[i]} text={degrees(camber[i])} onChange={(v) => tweak(pair(build, "camber", i, v), true)} />
          ))}
          {AXLES.map((axle, i) => (
            <Slider key={axle} label={`Para fora, ${axle.toLowerCase()}`} min={-MAX_OFFSET} max={MAX_OFFSET} step={1} value={offset[i]} text={`${signed(offset[i])} mm`} onChange={(v) => tweak(pair(build, "offset", i, v), true)} />
          ))}
        </div>
      </div>
      <Hint>
        {maxCamber(build) < MAX_CAMBER && `${carOf(build).wideHint.replace(/,.*/, "")}, a cambagem vai até ${MAX_CAMBER}°. `}
        Se o pneu for bater no para-lama, o carro sobe o necessário. Limites visuais, não medidas de oficina.
      </Hint>
    </>
  );
}

/** O ajuste desta seção foi mexido? */
export const TUNED: Record<string, (b: Build) => unknown> = {
  color: (b) => b.paint,
  finish: (b) => b.finish,
  decals: (b) => b.decals,
  plate: (b) => b.plate,
  rim: (b) => b.rim,
  height: (b) => b.height || b.air,
  camber: (b) => b.camber || b.offset,
};
