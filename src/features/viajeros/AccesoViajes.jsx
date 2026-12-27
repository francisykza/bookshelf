import './billete.css';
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

export function PrestamosMenu({ loans, hide, opened, show }) {
  const out = loans.filter((v) => v.side === 'out').length;
  return (
    <>
      {opened ? (
        <Suspense fallback={null}>
          <Viajeros close={() => show(false)} />
        </Suspense>
      ) : (
        <button className="billete304" type="button" aria-haspopup="dialog" onClick={() => hide(() => show(true))}>
          <span>
            Préstamos<small>{loans.length ? 'He prestado ' + out + ' · Me han prestado ' + (loans.length - out) : 'Prestar o recibir un libro'}</small>
          </span>
        </button>
      )}
    </>
  );
}
