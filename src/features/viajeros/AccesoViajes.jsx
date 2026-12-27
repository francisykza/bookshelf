import { lazy, Suspense, useState } from 'react';
const Viajeros = lazy(() => import('./Viajeros'));
export function AccesoViajes({ className, book, children, mail, hidden, onOpen }) {
  const [open, show] = useState(false);
  return (
    <>
      {!hidden && (
        <button
          type="button"
          className={className}
          aria-haspopup="dialog"
          onClick={() => {
            onOpen?.();
            show(true);
          }}
        >
          {children}
        </button>
      )}
      {open && (
        <Suspense fallback={null}>
          <Viajeros initial={book} mail={mail} close={() => show(false)} />
        </Suspense>
      )}
    </>
  );
}
