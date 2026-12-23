import { useFilters } from "../car/filters";
import { useMotion } from "../car/motion";
import { MODES, useMode } from "../car/quality";

export function Settings({ onFocus }: { onFocus: () => void }) {
  const { mode, choose } = useMode();
  const { on: rolling, turn } = useMotion();
  const { depth, blur, toggle } = useFilters();

  return (
    <>
      <fieldset className="modes">
        <legend>Modos</legend>
        <label>
          <input type="checkbox" checked={rolling} onChange={() => turn(!rolling)} />
          <span>
            Modo movimento <small>as rodas giram e o chão passa</small>
          </span>
        </label>
        <label>
          <input
            type="checkbox"
            checked={false}
            onChange={(e) => {
              onFocus();
              e.target.closest("dialog")!.close();
            }}
          />
          <span>
            Modo foco <small>só o carro na tela; Sair ou Esc traz os menus</small>
          </span>
        </label>
      </fieldset>
      <fieldset className="modes">
        <legend>Filtros</legend>
        <label>
          <input type="checkbox" checked={depth} onChange={() => toggle("depth")} />
          <span>
            Filtro de foco <small>carro nítido, fundo desfocado</small>
          </span>
        </label>
        <label>
          <input type="checkbox" checked={blur} onChange={() => toggle("blur")} />
          <span>
            Borrão de movimento <small>fundo e rodas borrados, como em foto de carro andando</small>
          </span>
        </label>
      </fieldset>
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
      <p className="fine">Movimento, filtros e desempenho ficam neste aparelho e não vão no link da montagem.</p>
    </>
  );
}
