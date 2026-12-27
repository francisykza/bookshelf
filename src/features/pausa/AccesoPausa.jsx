import { lazy, Suspense, useState } from 'react';
const Pausas = lazy(() => import('./Pausas'));
export function AccesoPausa({ book, children, className, hidden, drafts, onChange }) {
  const [open, show] = useState(false);
  return (
    <>
      {!hidden && (
        <button type="button" className={className} aria-haspopup="dialog" onClick={() => show(true)}>
          {children}
        </button>
      )}
      {open && (
        <Suspense fallback={null}>
          <Pausas initial={book} drafts={drafts} close={() => show(false)} onChange={onChange} />
        </Suspense>
      )}
    </>
  );
}
