import { useEffect, useState } from "react";

const query = () => window.matchMedia?.("(prefers-reduced-motion: reduce)");

/** Verdadeiro para quem pediu menos animação no sistema. */
export function useStill(): boolean {
  const [still, setStill] = useState(() => query()?.matches ?? false);
  useEffect(() => {
    const q = query();
    if (!q) return;
    const update = () => setStill(q.matches);
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, []);
  return still;
}
