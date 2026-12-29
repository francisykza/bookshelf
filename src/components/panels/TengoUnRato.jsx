import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { formatPercent } from '../../domain/books';
import { equivalentePagina } from '../../domain/planLectura';
import { metasPendientes, opcionesRato } from '../../domain/tengoUnRato';
import { Cover } from '../shelf/BookItem';
import './tengoUnRato.css';

function Portada({ book }) {
  return (
    <span aria-hidden="true" className="log-pick__cover">
      <Cover book={book} steady />
    </span>
  );
}

function Recomendacion({ meta, time, onPick, sesion, borrador }) {
  const { book, current, target, percent, goal, goalTime, fits } = meta;
  const pos = (n) => (percent ? formatPercent(n / 10) : 'Pág. ' + n);
  const avance = (n) => (percent ? (n / 10).toLocaleString('es-ES') + (n === 10 ? ' punto' : ' puntos') : n + (n === 1 ? ' página' : ' páginas'));
  const sobra = time - goalTime;
  return (
    <>
      <article>
        <small>{fits ? 'Puedes completar tu meta' : 'Un paso hacia tu meta'}</small>
        <div className="tr-book">
          <Portada book={book} />
          <div>
            <h4>{book.title}</h4>
            {book.author && <span>{book.author}</span>}
            <strong>
              {pos(current)} → {pos(target)}
            </strong>
            <span>{percent ? 'Avance de ' + avance(target - current) : equivalentePagina(target, book.pageCount) + ' del libro'}</span>
          </div>
        </div>
        <div className="tr-bar" aria-hidden="true">
          <i style={{ width: (current / goal) * 100 + '%' }} />
          <b style={{ left: (current / goal) * 100 + '%', width: ((target - current) / goal) * 100 + '%' }} />
        </div>
        <div className="tr-ends">
          <strong>Ahora · {pos(current)}</strong>
          <span>Meta · {pos(goal)}</span>
        </div>
        <div className="tr-note">
          <div className="tr-clock" aria-hidden="true" style={{ '--giro': Math.min(time, goalTime) * 6 + 'deg' }} />
          <div>
            <b>{fits ? 'Meta en unos ' + goalTime + ' min' : target === current ? 'Un rato corto' : 'Avance de ' + avance(target - current)}</b>
            {fits
              ? sobra
                ? 'Te quedarían ' + sobra + ' min libres.'
                : 'Encaja justo en tu rato.'
              : target === current
                ? 'Necesitarías más tiempo para registrar un avance.'
                : 'Te faltarían ' + avance(goal - target) + ' para hoy.'}
          </div>
        </div>
        {borrador ? <p className="mr-warning">Guarda o descarta el borrador de este libro antes de iniciar el reloj.</p> :
          sesion?.available ? <button type="button" className="mr-start" onClick={()=>sesion.start(meta,time)}>Empezar a leer · {time} min</button> :
          <p className="mr-warning">Ya hay un temporizador o una sesión pendiente. Termínala antes de iniciar otra.</p>}
        <button type="button" className="tr-go" onClick={() => onPick(book.id)}>
          Registrar lo que he leído
        </button>
      </article>
    </>
  );
}

export function TengoUnRato({ sesion, drafts, books, log, today, onPick, volver }) {
  const [time, elegir] = useState(20);
  const [id, cambiar] = useState(null);
  const inicio = useRef(null);
  const metas = useMemo(() => metasPendientes(books, log, today), [books, log, today]);
  const opciones = useMemo(() => opcionesRato(metas, time), [metas, time]);
  const elegida = opciones.find((m) => m.book.id === id) ?? opciones[0];
  const otras = opciones.filter((m) => m !== elegida);
  const sinRitmo = metas.filter((m) => !m.ritmo);
  useEffect(() => {
    inicio.current?.focus({ preventScroll: true });
  }, []);
  function seleccionar(bookId) {
    cambiar(bookId);
    inicio.current?.focus({ preventScroll: true });
    inicio.current?.closest('.log-sheet')?.scrollTo(0, 0);
  }
  return (
    <div className="tr-body">
      <h3 ref={inicio} tabIndex={-1}>
        {elegida ? '¿Cuánto tiempo tienes?' : metas.length ? 'Conozcamos tu ritmo' : 'Sin metas pendientes para hoy'}
      </h3>
      {elegida && (
        <>
          <div className="tr-times" role="group" aria-label="Tiempo disponible">
            {[10, 20, 30, 45].map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={time === n}
                onClick={() => {
                  elegir(n);
                  cambiar(null);
                }}
              >
                {n} min
              </button>
            ))}
          </div>
          <div aria-live="polite" aria-atomic="true">
            <Recomendacion sesion={sesion} borrador={drafts[elegida.book.id]} key={time + '-' + elegida.book.id} meta={elegida} time={time} onPick={onPick} />
          </div>
          {otras.length > 0 && <small>También estás leyendo</small>}
          {otras.map((m) => (
            <button key={m.book.id} type="button" className="tr-alt" onClick={() => seleccionar(m.book.id)}>
              <Portada book={m.book} />
              <span>
                <b>{m.book.title}</b>Meta en {m.goalTime} min aprox.
              </span>
              <ChevronRight aria-hidden="true" size={18} />
            </button>
          ))}
          <p>Según tus últimas {elegida.ritmo.count} sesiones con tiempo y avance. Tu plan sigue igual.</p>
        </>
      )}
      {!metas.length && <p>Para ver una previsión necesitas un plan con lectura pendiente hoy. Puedes revisar tus planes desde el registro rápido.</p>}
      {sinRitmo.length > 0 && (
        <>
          <p>Registra al menos dos sesiones con minutos y avance en cada libro para estimar su ritmo.</p>
          {sinRitmo.map(({ book }) => (
            <button type="button" className="tr-alt" key={book.id} onClick={() => onPick(book.id)}>
              <Portada book={book} />
              <span>
                <b>{book.title}</b>Registrar lectura
              </span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          ))}
        </>
      )}
      <button type="button" className="tr-back" onClick={volver}>
        Volver a mis lecturas
      </button>
    </div>
  );
}
