import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import "./picker.css";
import { readHex, toHex, toHsv, type Hsv } from "./color";

type Props = { label: string; hex: string; onChange: (hex: string) => void; onDrop: () => void; onClose: () => void };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const percent = (v: number) => `${Math.round(v * 100)}%`;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

/** Seletor de cor da página: campo de saturação e brilho, faixa de tom e código. */
export function Picker({ label, hex, onChange, onDrop, onClose }: Props) {
  // o tom fica guardado aqui: preto, branco e cinza não têm tom, e a faixa voltaria ao vermelho
  const [kept, setKept] = useState<Hsv>(() => toHsv(hex));
  const color = toHex(kept) === hex ? kept : toHsv(hex);
  const [typed, setTyped] = useState<string | null>(null);
  const field = useRef<HTMLDivElement>(null);
  useEffect(() => field.current?.focus({ preventScroll: true }), []);

  const go = (next: Hsv) => {
    setKept(next);
    setTyped(null);
    onChange(toHex(next));
  };
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    go({ h: color.h, s: clamp((e.clientX - r.left) / r.width), v: clamp(1 - (e.clientY - r.top) / r.height) });
  };
  const nudge = (e: KeyboardEvent) => {
    const step = ARROWS[e.key];
    if (!step) return;
    e.preventDefault();
    const size = e.shiftKey ? 0.1 : 0.01;
    go({ h: color.h, s: clamp(color.s + step[0] * size), v: clamp(color.v + step[1] * size) });
  };
  /** Num preto, branco ou cinza, a faixa não mudaria nada: ela passa a uma cor viva. */
  const turn = (h: number) => go(color.s * color.v < 0.08 ? { h, s: 0.85, v: 0.85 } : { ...color, h });

  return (
    <div className="picker" role="group" aria-label={label} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div
        ref={field}
        className="field"
        role="slider"
        tabIndex={0}
        aria-label="Saturação e brilho"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(color.v * 100)}
        aria-valuetext={`saturação ${percent(color.s)}, brilho ${percent(color.v)}`}
        style={{ backgroundColor: `hsl(${color.h} 100% 50%)` }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          point(e);
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && point(e)}
        onLostPointerCapture={onDrop}
        onKeyDown={nudge}
        onKeyUp={onDrop}
        onBlur={onDrop}
      >
        <i style={{ left: percent(color.s), top: percent(1 - color.v), background: `#${hex}` }} />
      </div>
      <div className="picker-side">
        <input className="hue" type="range" aria-label="Tom" min={0} max={360} value={Math.round(color.h)} onChange={(e) => turn(Number(e.target.value))} onPointerUp={onDrop} onKeyUp={onDrop} onBlur={onDrop} />
        <div className="picker-row">
          <i className="chip" style={{ background: `#${hex}` }} />
          <input
            className="code"
            type="text"
            aria-label="Código da cor"
            aria-invalid={typed !== null && !readHex(typed)}
            value={typed ?? `#${hex.toUpperCase()}`}
            maxLength={9}
            autoComplete="off"
            spellCheck={false}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const text = e.target.value;
              const next = readHex(text);
              if (next) onChange(next);
              setTyped(text);
            }}
            onBlur={() => (setTyped(null), onDrop())}
          />
          <button type="button" className="primary" onClick={onClose}>
            Cores prontas
          </button>
        </div>
      </div>
    </div>
  );
}
