import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { useLibrary } from '../../state/useLibrary';
import { useAtras } from '../../hooks/useAtras';
import { Cover } from '../shelf/BookItem';
import { PanelShell } from './PanelShell';
import { formatPercent, percentRead, positionOf, trackUnit } from '../../domain/books';
import { conLibroRecuperado, librosAusentes } from '../../domain/recuperarLibro';
import './recuperarLibro.css';

function Ficha({ libro, elegir }) {
  const Tag = elegir ? 'button' : 'div';
  const pct = percentRead(libro);
  const citas = libro.quotes?.length ?? 0;
  return (
    <Tag className="rl-card" {...(elegir ? { type: 'button', onClick: elegir } : {})}>
      <span className="bn-cover" aria-hidden="true">
        <Cover book={libro} steady />
      </span>
      <span className="rl-text">
        <b>{libro.title}</b>
        <span>{libro.author}</span>
        <strong>{trackUnit(libro) === 'pages' && libro.pageCount > 0 ? 'Pág. ' + positionOf(libro) + ' de ' + libro.pageCount : 'Progreso de lectura'}</strong>
        <span className="bn-bar">
          <i style={{ width: Math.min(100, Math.max(0, pct)) + '%' }} />
        </span>
        {citas} {citas === 1 ? 'cita' : 'citas'} · {formatPercent(pct)}
      </span>
      {elegir && <ChevronRight size={20} aria-hidden="true" />}
    </Tag>
  );
}

export function RecuperarLibro({ copia, cloud, volver }) {
  const { state } = useLibrary();
  const lista = useMemo(() => librosAusentes(state.books, copia.libros), [state.books, copia]);
  const [revision, revisar] = useState(null);
  const [limite, ampliar] = useState(8);
  const [error, avisar] = useState('');
  const [busy, guardar] = useState(false);
  const [hecho, terminar] = useState(false);
  const titulo = useRef(null);
  const elegido = revision?.libro;
  const cambio = revision && revision.estado !== state && !hecho;
  const salir = () => {
    if (busy) return;
    if (elegido && !hecho) {
      revisar(null);
      avisar('');
    } else volver();
  };
  useAtras(true, salir);
  useLayoutEffect(() => {
    titulo.current?.focus({ preventScroll: true });
    titulo.current?.closest('.panel-veil')?.scrollTo(0, 0);
    titulo.current?.closest('.panel')?.scrollTo(0, 0);
  }, [elegido, hecho, error]);
  async function confirmar() {
    if (busy || cambio) return;
    guardar(true);
    avisar('');
    try {
      await cloud.restaurar(conLibroRecuperado(state, elegido), state);
      terminar(true);
    } catch (e) {
      avisar(e.message);
    } finally {
      guardar(false);
    }
  }
  return (
    <PanelShell label="Recuperar un libro" variant="account" onClose={salir}>
      <div className={'bn-pane rl-pane ' + (hecho ? 'rl-done' : elegido ? 'rl-review' : 'rl-list')}>
        <header>
          <small>Mi cuenta · Copias</small>
          <h2>
            Recuperar
            <br />
            un libro
          </h2>
          <button type="button" aria-label="Volver" disabled={busy} onClick={salir}>
            <X size={20} />
          </button>
        </header>
        <section>
          <h3 ref={titulo} tabIndex={-1}>
            {hecho ? 'De vuelta en tu estantería' : elegido ? '¿Recuperar este libro?' : 'Libros que te faltan'}
          </h3>
          {!hecho && <span className="rl-date">Copia del {copia.fecha}</span>}
          {error && <p role="alert">{error}</p>}
          {cambio && <p role="alert">La biblioteca ha cambiado. Vuelve a la lista para revisar tu elección.</p>}
          {!elegido ? (
            <>
              <p>{lista.length ? 'Elige un libro que ya no está en tu biblioteca para revisar su ficha.' : 'No hay libros que recuperar de esta copia.'}</p>
              {lista.slice(0, limite).map((libro) => (
                <Ficha key={libro.id} libro={libro} elegir={() => revisar({ libro, estado: state })} />
              ))}
              {lista.length > limite && (
                <button type="button" onClick={() => ampliar((n) => n + 8)}>
                  Ver más libros ({lista.length - limite})
                </button>
              )}
            </>
          ) : (
            <Ficha key={hecho ? 'fin' : 'revisar'} libro={elegido} />
          )}
          {elegido && !hecho && (
            <>
              <div className="rl-row">
                Libros en tu biblioteca
                <strong>
                  {state.books.length} → {state.books.length + 1}
                </strong>
              </div>
              <div className="rl-row">
                Citas recuperadas<strong>+ {elegido.quotes?.length ?? 0}</strong>
              </div>
              <div className="rl-row">
                Libros que se sustituyen<strong>Ninguno</strong>
              </div>
              <p>Se añadirá la ficha con su progreso y sus citas. Los archivos EPUB se guardan aparte.</p>
            </>
          )}
          <div className={'bn-info' + (hecho ? ' bn-ok' : '')} role="status">
            <img alt="" src="/assets/correo/lua.webp" />
            <b>{hecho ? 'Libro recuperado' : elegido ? 'Antes de añadirlo' : 'El resto queda igual'}</b>
            {hecho
              ? 'Tu biblioteca anterior está en el historial de copias de este dispositivo.'
              : elegido
                ? 'Guardaremos una copia de tu biblioteca actual en este dispositivo.'
                : 'Se omiten los posibles duplicados y los préstamos temporales.'}
          </div>
          {elegido && !hecho && (
            <button type="button" className="bn-go" disabled={busy || cambio || ['syncing', 'loading'].includes(cloud.status)} onClick={confirmar}>
              {busy ? 'Guardando…' : 'Recuperar este libro'}
            </button>
          )}
          <button type="button" onClick={salir} disabled={busy}>
            {elegido && !hecho ? 'Volver sin cambios' : 'Volver al historial'}
          </button>
        </section>
      </div>
    </PanelShell>
  );
}
