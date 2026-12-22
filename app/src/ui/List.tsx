import { useEffect, useRef, useState } from "react";
import { formatPrice, summary, total, type Build } from "../build/build";
import { carOf } from "../cars";
import { shareUrl } from "../build/link";
import { useBuild } from "../build/store";
import { tuneSummary } from "../build/tune";

function Share({ build }: { build: Build }) {
  const [result, setResult] = useState<"copied" | "manual" | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl(build));
      setResult("copied");
    } catch {
      // sem permissão, ou página aberta por http na rede local
      setResult("manual");
    }
  };
  return (
    <div className="share">
      <button type="button" className="primary" onClick={copy}>
        Copiar link
      </button>
      <span role="status">{result === "copied" ? "Link copiado" : ""}</span>
      {result === "manual" && (
        <label>
          Link da montagem
          <input readOnly value={shareUrl(build)} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </div>
  );
}

export function List({ onClose }: { onClose: () => void }) {
  const build = useBuild((s) => s.build);
  const dialog = useRef<HTMLDialogElement>(null);
  const car = carOf(build);
  const lines = summary(build);
  const tunes = tuneSummary(build);
  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="list" aria-labelledby="list-title" onClose={onClose} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
      <div>
        <div className="list-head">
          <h2 id="list-title">Sua montagem</h2>
          <button type="button" onClick={() => dialog.current!.close()}>
            Fechar
          </button>
        </div>
        <p className="which">
          {car.name} {car.chassis}
        </p>
        {lines.length === 0 ? (
          <p>{tunes.length ? "Nenhuma peça escolhida." : "O carro está original. Escolha uma peça para começar."}</p>
        ) : (
          <table>
            <tbody>
              {lines.map((l) => (
                <tr key={l.slot}>
                  <th scope="row" colSpan={2}>
                    <span>{l.label}</span> {l.material && <small>{l.material}</small>}
                    {l.raceOnly && <small className="line-note">Somente competição, não para vias públicas.</small>}
                    {l.estimated && <small className="line-note">Preço estimado: {l.why}</small>}
                  </th>
                  <td>{formatPrice(l.price)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td colSpan={2}>{formatPrice(total(build))}</td>
              </tr>
            </tfoot>
          </table>
        )}
        {tunes.length > 0 && (
          <dl className="tunes">
            <dt className="tunes-head">Ajustes, fora do total</dt>
            {tunes.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {car.note && <p className="note-list">{car.note}</p>}
        <Share key={shareUrl(build)} build={build} />
        <p className="fine">
          Preços em dólar lidos em {car.source.readOn}, sem frete, pintura, instalação e impostos. Confira na <a href={car.source.url}>página oficial</a>.
        </p>
        <p className="fine">Projeto pessoal, sem vínculo com a Liberty Walk ou a Nissan. Nada é enviado a ninguém.</p>
      </div>
    </dialog>
  );
}
