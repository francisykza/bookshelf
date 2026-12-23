import { useMemo, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Moon, Shuffle, Sparkles, Sun } from 'lucide-react';
import { ModalShell } from '../../components/ui/ModalShell';
import { Cover } from '../../components/shelf/BookItem';
import { motivoLectura, opcionesLectura, otroIndice } from '../../domain/queLeo';
import './queLeo.css';

const modes = [
  ['azar', 'Sorpresa'],
  ['breve', 'Hasta 250 pág.'],
  ['saga', 'Seguir saga'],
];

export default function QueLeo({ books, candidates, custom, light, close, open }) {
  const [theme, setTheme] = useState(null);
  const dark = (theme ?? light) === 'noche';
  const [mode, setMode] = useState('azar');
  const options = useMemo(() => opcionesLectura(mode, candidates, books, custom), [mode, candidates, books, custom]);
  const count = options.length;
  const [pos, setPos] = useState(() => Math.floor(Math.random() * count));
  const index = count ? pos % count : 0;
  const selected = options[index];
  const book = selected?.book;
  const [shift, setShift] = useState(0);
  const move = (d) => {
    setShift(d);
    setPos((index + d + count) % count);
  };
  const offsets = count === 1 ? [0] : count === 2 ? [0, 1] : [-1, 0, 1];
  const toggle = (
    <button type="button" className="ql-theme" aria-label={dark ? 'Ver de día' : 'Ver de noche'} onClick={() => setTheme(dark ? 'dia' : 'noche')}>
      {dark ? <Sun /> : <Moon />}
    </button>
  );
  return (
    <ModalShell
      abierto
      className={'que-leo' + (dark ? ' ql-dark' : '')}
      titulo="¿Qué leo ahora?"
      cabeceraAntes={toggle}
      etiquetaCerrar="Volver a Pendientes"
      onCerrar={close}
    >
      <nav aria-label="Tipo de lectura">
        {modes.map(([key, label]) => (
          <button
            key={key}
            aria-pressed={mode === key}
            onClick={() => {
              if (key !== mode) {
                setShift(0);
                setMode(key);
                setPos(key === 'azar' ? Math.floor(Math.random() * candidates.length) : 0);
              }
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className="ql-scene">
        {book ? (
          <>
            <div className={'ql-trio ql-size-' + Math.min(3, count)}>
              {offsets.map((offset) => {
                const b = options[(index + offset + count) % count].book;
                return (
                  <button
                    key={offset}
                    className="ql-volume"
                    aria-label={offset ? 'Elegir ' + b.title : 'Abrir ficha de ' + b.title}
                    onClick={() => (offset ? move(offset) : open(book))}
                    data-center={!offset || undefined}
                  >
                    <span key={b.id} className={shift ? 'ql-jacket ql-slide' : 'ql-jacket'} style={{ '--shift': shift * 24 + 'px' }} aria-hidden="true">
                      <Cover book={b} reuse />
                    </span>
                  </button>
                );
              })}
            </div>
            <span className="ql-indicator" aria-live="polite">
              {index + 1} de {count} {count === 1 ? 'opción' : 'opciones'}
            </span>
          </>
        ) : (
          <div className="ql-empty" role="status">
            {mode === 'saga'
              ? 'No hay un siguiente tomo disponible en esta selección.'
              : mode === 'breve'
                ? 'No hay pendientes con un total conocido de hasta 250 páginas en esta selección.'
                : 'No quedan libros en esta selección.'}
          </div>
        )}
      </div>
      {book ? (
        <section>
          <div className="ql-pick">
            <button disabled={count < 2} aria-label="Libro anterior" onClick={() => move(-1)}>
              <ChevronLeft />
            </button>
            <div aria-live="polite">
              <h2>{book.title}</h2>
              <p>
                {book.author}
                {book.pageCount > 0 ? ' · ' + book.pageCount + ' pág.' : ''}
              </p>
            </div>
            <button disabled={count < 2} aria-label="Libro siguiente" onClick={() => move(1)}>
              <ChevronRight />
            </button>
          </div>
          <div className="ql-reason" key={mode + '-' + index}>
            <Sparkles aria-hidden="true" />
            <div>
              <b>{mode === 'saga' ? 'Tu siguiente tomo' : mode === 'breve' ? 'Una lectura breve' : 'De tus pendientes'}</b>
              <p>{motivoLectura(selected, mode)}</p>
            </div>
          </div>
          <button className="ql-primary" onClick={() => open(book)}>
            <BookOpen />
            Abrir ficha
          </button>
          {count > 1 && (
            <button
              className="ql-secondary"
              onClick={() => {
                setShift(1);
                setPos(otroIndice(index, count, Math.random()));
              }}
            >
              <Shuffle />
              Otra selección
            </button>
          )}
        </section>
      ) : (
        <section>
          <button
            className="ql-secondary"
            onClick={() => {
              setMode('azar');
              setPos(0);
            }}
          >
            Volver a Sorpresa
          </button>
        </section>
      )}
    </ModalShell>
  );
}
