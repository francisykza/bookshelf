import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLibrary } from '../../state/useLibrary';
import { useCloud } from '../../state/cloudSync';
import { useAtras } from '../../hooks/useAtras';
import { dayKey, parseDay } from '../../domain/dates';
import { fmtNum, formatPercent } from '../../domain/books';
import { equivalentePagina, planValido, repartirHoy } from '../../domain/planLectura';
import { Cover } from '../shelf/BookItem';
import { Velero } from '../book/PlanLectura';
import { useConfirmedSave } from '../book/Annotations';

const fecha = (date, weekday = false) => parseDay(date).toLocaleDateString('es-ES', { weekday: weekday ? 'long' : undefined, day: 'numeric', month: 'short' });
const letra = (date) => 'DLMXJVS'[parseDay(date).getDay()] + ' ' + parseDay(date).getDate();
const objetivo = (row, percent) => (percent ? formatPercent(row.target / 10) : fmtNum(row.amount) + ' pág.');

function Fila({ days, cells, percent, preview = false }) {
  return (
    <span className="os-days">
      {days.map(({ date }, i) => {
        const row = cells.get(date);
        const desc = !row ? 'Descanso' : row.done ? 'Meta cumplida' : objetivo(row, percent);
        return (
          <span key={date} style={{ '--i': i }} data-active={!!row} aria-label={fecha(date, true) + ' · ' + desc} role="img">
            {preview && <small>{letra(date)}</small>}
            <strong>{!row ? '–' : row.done ? '✓' : fmtNum(percent ? row.target / 10 : row.amount)}</strong>
          </span>
        );
      })}
    </span>
  );
}

function Titulo({ book, children, end }) {
  return (
    <span className="os-title">
      <span className="ms-cover" aria-hidden="true">
        <Cover book={book} steady />
      </span>
      <span>
        <b>{book.title}</b>
        <small>{children}</small>
      </span>
      {end}
    </span>
  );
}

// Agrupar las metas ya calculadas para la agenda. Una excepción puede dejar los siete días en blanco.
function agrupar(books, days, today) {
  const map = new Map();
  for (const day of days)
    for (const item of day.items) {
      if (item.book.status !== 'reading') continue;
      if (!map.has(item.book.id)) map.set(item.book.id, { book: item.book, color: item.color, percent: item.percent, cells: new Map() });
      map.get(item.book.id).cells.set(day.date, item);
    }
  return books.flatMap((book) => {
    const row = map.get(book.id);
    if (row) return [row];
    if (book.status !== 'reading' || book.pausedAt || book.readingPlan?.restDate !== today || !planValido(book.readingPlan)) return [];
    return [{ book, color: map.size, percent: book.readingPlan.unit === 'percent', cells: new Map() }];
  });
}

export function OrganizarSemana({ days, today, drafts, close }) {
  const { state, actions } = useLibrary();
  const cloud = useCloud();
  const [selected, select] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const heading = useRef(null);
  const books = state.books;
  const rows = useMemo(() => agrupar(books, days, today), [books, days, today]);
  const { save, status, retry } = useConfirmedSave(({ id, plan }) => books.some((b) => b.id === id && b.readingPlan === plan));
  const busy = status === 'saving';
  const blocked = cloud.conflict || ['loading', 'conflict'].includes(cloud.status);
  const loanFor = (book) => state.settings.viajes?.find((v) => v.bookId === book.id && v.side === 'in');
  function back() {
    if (busy) return;
    if (selected) select(null);
    else close();
  }
  useAtras(true, back);
  useLayoutEffect(() => {
    const title = heading.current;
    title.closest('.log-sheet')?.scrollTo(0, 0);
    title.focus({ preventScroll: true });
  }, [selected, receipt, status === 'error']);
  const chosen = selected?.book;
  const stale = chosen && (!books.includes(chosen) || selected.loan !== loanFor(chosen));
  const result = selected?.result;
  const preview = result?.preview;
  const count = days[0].items.length;
  const others = days[0].items.filter((x) => x.book !== chosen);
  const error = blocked ? 'Espera a que se resuelva la sincronización.' : stale ? 'Tu biblioteca ha cambiado. Vuelve a elegir el libro.' : result?.error;
  const start = (book) => {
    const loan = loanFor(book);
    const result = drafts[book.id] ? { error: 'Guarda o descarta el borrador de este libro antes de cambiar su plan.' } : repartirHoy(book, today, loan);
    select({ book, loan, result });
    setReceipt(null);
  };
  function apply(book, result) {
    if (busy || blocked || !result.plan || !books.includes(book) || dayKey() !== today || drafts[book.id]) return;
    const { plan, undo } = result;
    save(
      () => actions.updateBook(book.id, { readingPlan: plan }),
      { id: book.id, plan },
      () => {
        select(null);
        setReceipt({ id: book.id, plan, undo, title: book.title });
      },
    );
  }
  const last = receipt && books.find((b) => b.id === receipt.id && b.readingPlan === receipt.plan && b.status === 'reading' && !b.pausedAt);
  const next = preview?.rows[0];
  const title = error ? 'Revisa esta lectura' : preview ? 'Hoy, más ligero' : rows.length + (rows.length === 1 ? ' libro en curso' : ' libros en curso');
  return (
    <section className="mi-semana os-week" aria-label="Organizar mi semana">
      <div className="ms-row">
        <h3 tabIndex={-1} ref={heading}>
          Organizar mi semana
        </h3>
        <button type="button" className="os-back" onClick={back} disabled={busy}>
          {selected ? 'Cancelar' : 'Volver'}
        </button>
      </div>
      <div key={receipt ? (receipt.undo ? 'undo' : 'saved') : selected ? 'preview' : 'overview'} className={'ms-balance' + (receipt ? ' os-saved' : '')} role="status">
        <small>
          {preview ? 'Vista previa · ' : ''}
          {fecha(today)} – {fecha(days[6].date)}
        </small>
        <b>{receipt ? (receipt.undo ? 'Plan restaurado' : 'Semana ajustada') : title}</b>
        <span className="ms-detail">
          {error
            ? chosen?.title
            : receipt
              ? receipt.title
              : preview
                ? `De ${count} ${count === 1 ? 'meta' : 'metas'} a ${count - 1} · mismos descansos`
                : 'Elige qué lectura quieres ajustar'}
        </span>
        <Velero />
      </div>
      {status === 'error' ? (
        <div role="alert" className="os-note">
          No se pudo guardar en el dispositivo.
          <button type="button" className="os-apply" onClick={retry}>
            Reintentar guardado
          </button>
        </div>
      ) : (
        <>
          {error && (
            <p role="alert" className="os-note">
              {error}
            </p>
          )}
          {!selected ? (
            <>
              {last && !receipt.undo && (
                <button className="os-undo" disabled={busy || !!blocked} type="button" onClick={() => apply(last, repartirHoy(last, today, loanFor(last)))}>
                  Deshacer reparto
                </button>
              )}
              <div className="os-days os-labels" aria-hidden="true">
                {days.map(({ date }, i) => (
                  <span key={date}>{i ? letra(date) : 'Hoy'}</span>
                ))}
              </div>
              {rows.map(({ book, cells, color, percent }, k) => {
                const moved = book.readingPlan.restDate === today;
                const row = cells.get(today);
                const reason = moved ? 'Deshacer reparto' : row?.done ? 'Meta cumplida' : !row ? 'Hoy descansas' : null;
                return (
                  <button
                    type="button"
                    key={book.id}
                    disabled={busy || !!blocked || (!moved && (!row || row.done))}
                    className="os-card os-book"
                    data-color={color % 6}
                    style={{ '--k': Math.min(k, 5) }}
                    onClick={() => start(book)}
                  >
                    <Titulo book={book} end={reason ? null : <em aria-hidden="true">›</em>}>
                      {moved ? 'Hoy descansas · Deshacer reparto' : (percent ? 'Meta en %' : 'Páginas al día') + ' · hasta el ' + fecha(book.readingPlan.end)}
                    </Titulo>
                    <Fila days={days} cells={cells} percent={percent} />
                  </button>
                );
              })}
              <p className="os-note">✓ Meta cumplida · – Descanso</p>
              {!days[0].items.some((x) => !x.done) && <p className="os-note">Hoy no quedan metas pendientes.</p>}
            </>
          ) : (
            !error && (
              <>
                {result.undo ? (
                  <article className="os-card">
                    <Titulo book={chosen}>Vuelve al reparto anterior sin cambiar lo que ya has leído.</Titulo>
                  </article>
                ) : (
                  <>
                    <h4>
                      Repartir{' '}
                      {preview.percent
                        ? fmtNum(result.amount / 10) + ' puntos porcentuales'
                        : result.amount === 1
                          ? '1 página'
                          : fmtNum(result.amount) + ' páginas'}{' '}
                      de hoy
                    </h4>
                    <article className="os-card os-preview">
                      <Titulo book={chosen}>Mantienes el plazo del {fecha(result.plan.end)}</Titulo>
                      <Fila days={days} cells={new Map(preview.rows.map((r) => [r.date, r]))} percent={preview.percent} preview />
                      <div className="os-note">
                        Próxima meta · {fecha(next.date, true)}
                        <b>
                          {preview.percent
                            ? 'Hasta el ' + formatPercent(next.target / 10)
                            : 'Pág. ' + next.target + ' de ' + preview.total + ' · ' + equivalentePagina(next.target, preview.total)}
                        </b>
                      </div>
                    </article>
                    {!!others.length && <h4>Sin cambios hoy</h4>}
                    {others.map((item) => (
                      <div className="os-card os-other" key={item.book.id}>
                        <Titulo
                          book={item.book}
                          end={<strong>{item.done ? '✓ Hecho' : item.percent ? fmtNum(item.amount / 10) + ' pp' : item.amount + ' pág.'}</strong>}
                        >
                          {item.percent
                            ? (item.done ? '' : 'Hasta el ') + formatPercent(item.target / 10)
                            : 'Página ' + item.target + ' · ' + equivalentePagina(item.target, item.total)}
                        </Titulo>
                      </div>
                    ))}
                  </>
                )}
                <button className="os-apply" type="button" disabled={busy} onClick={() => apply(chosen, result)}>
                  {busy ? 'Guardando…' : result.undo ? 'Deshacer reparto' : 'Confirmar reparto'}
                </button>
              </>
            )
          )}
        </>
      )}
    </section>
  );
}
