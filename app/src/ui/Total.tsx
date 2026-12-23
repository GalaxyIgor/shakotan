import { useState } from "react";
import { formatPrice, summary, total } from "../build/build";
import { useBuild } from "../build/store";

/** Faixa do topo: o lema e o total, sempre visível, com a diferença da última troca. */
export function Total() {
  const build = useBuild((s) => s.build);
  const now = total(build);
  const [seen, setSeen] = useState({ total: now, change: 0, n: 0 });
  if (seen.total !== now) setSeen({ total: now, change: now - seen.total, n: seen.n + 1 });
  return (
    <>
      <p className="motto">
        <span lang="ja">車高短</span> shakotan: carro rebaixado
      </p>
      <div className="total">
        <span className="caption">{summary(build).some((l) => l.estimated) ? "Total, com valor estimado" : "Total"}</span>
        <output aria-label="Total">{formatPrice(now)}</output>
        {seen.change !== 0 && (
          <span key={seen.n} className="change" aria-hidden="true" onAnimationEnd={() => setSeen({ ...seen, change: 0 })}>
            {seen.change > 0 ? "+" : "−"}
            {formatPrice(Math.abs(seen.change)).replace("US$ ", "")}
          </span>
        )}
      </div>
    </>
  );
}
