import { useEffect, useId, useRef, useState, type ReactNode } from "react";

type Props = { open: boolean; title: string; onClose: () => void; children: ReactNode };

/** Ficha por cima de tudo. Ao fechar, a página volta a responder na hora; o conteúdo só sai quando a animação acaba. */
export function Sheet({ open, title, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  useEffect(() => {
    if (open && !dialog.current!.open) dialog.current!.showModal();
  }, [open]);

  const closed = async () => {
    onClose();
    const leaving = dialog.current!.getAnimations?.({ subtree: true }) ?? [];
    if (leaving.length) await Promise.allSettled(leaving.map((a) => a.finished));
    // pode ter sido aberta de novo no meio da saída
    if (!dialog.current?.open) setShown(false);
  };

  if (!shown) return null;
  return (
    <dialog ref={dialog} className="list" aria-labelledby={id} onClose={closed} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
      <div>
        <div className="list-head">
          <h2 id={id}>{title}</h2>
          <button type="button" onClick={() => dialog.current!.close()}>
            Fechar
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
