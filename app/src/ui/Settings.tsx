import { useEffect, useRef } from "react";
import { MODES, useMode } from "../car/quality";

export function Settings({ onClose }: { onClose: () => void }) {
  const { mode, choose } = useMode();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="list" aria-labelledby="settings-title" onClose={onClose} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
      <div>
        <div className="list-head">
          <h2 id="settings-title">Configurações</h2>
          <button type="button" onClick={() => dialog.current!.close()}>
            Fechar
          </button>
        </div>
        <fieldset className="modes">
          <legend>Desempenho</legend>
          {MODES.map(({ id, label, about }) => (
            <label key={id}>
              <input type="radio" name="mode" checked={mode === id} onChange={() => choose(id)} />
              <span>
                {label} <small>{about}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <p className="fine">A escolha fica neste aparelho e não vai no link da montagem.</p>
      </div>
    </dialog>
  );
}
