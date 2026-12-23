import { useEffect, useRef } from "react";
import "./focus.css";

/** Modo foco: o que fica na tela além do carro. Sai pelo botão ou por Esc. */
export function Focus({ onLeave }: { onLeave: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    button.current!.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onLeave();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onLeave]);
  return (
    <button ref={button} type="button" className="leave" onClick={onLeave}>
      Sair
    </button>
  );
}
