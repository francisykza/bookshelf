import { useState } from 'react';
import { Moon, Sun, Pencil } from 'lucide-react';
import { formatRating, hash } from '../../domain/books';
import { parseDay } from '../../domain/dates';
import { ModalShell } from '../ui/ModalShell';
import { Cover } from '../shelf/BookItem';
import { useLuzBarrio } from '../book/useLuzBarrio';
import './retoAnual.css';

const colors = ['#225d58', '#883f32', '#284568', '#84612d', '#5a3c56', '#29605a', '#864134', '#324d65', '#744557', '#345350', '#995932', '#3d5072'];
const capacity = 24;
const percent = (done, goal) => Math.floor((done * 100) / goal);
function remaining(done, goal) {
  const left = goal - done;
  return left <= 0 ? '¡Meta alcanzada!' : left === 1 ? 'Te queda una lectura.' : 'Te quedan ' + left + ' lecturas.';
}

function EditorMeta({ goal, done, year, dark, close, save }) {
  const [draft, setDraft] = useState(String(goal));
  const n = Number(draft);
  const valid = /^[0-9]+$/.test(draft) && n >= 1 && n <= 365;
  return (
    <ModalShell abierto titulo={'Mi meta de ' + year} className={'meta-anual' + (dark ? ' nocturna' : '')} onCerrar={close} etiquetaCerrar="Cerrar sin guardar">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) {
            if (n !== goal) save(n);
            close();
          }
        }}
      >
        <p>{done === 1 ? 'Has terminado una lectura.' : 'Has terminado ' + done + ' lecturas.'} Cambiar la meta conserva todo tu historial.</p>
        <label htmlFor="meta-lecturas">Lecturas este año</label>
        <div className="ra-row">
          <button type="button" aria-label="Restar una" disabled={!valid || n === 1} onClick={() => setDraft(String(n - 1))}>
            −
          </button>
          <input
            id="meta-lecturas"
            value={draft}
            type="text"
            inputMode="numeric"
            aria-invalid={!valid}
            aria-describedby="meta-previa"
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="button" aria-label="Sumar una" disabled={!valid || n === 365} onClick={() => setDraft(String(n + 1))}>
            +
          </button>
        </div>
        <p id="meta-previa" aria-live="polite">
          {valid ? 'Con esta meta llevarías un ' + percent(done, n) + ' %. ' + remaining(done, n) : 'Elige un número entero entre 1 y 365.'}
        </p>
        <button className="ra-save" disabled={!valid} type="submit">
          Guardar meta
        </button>
        <button type="button" onClick={close}>
          Cancelar
        </button>
      </form>
    </ModalShell>
  );
}

function Detalle({ book, index }) {
  const date = parseDay(book.finishedAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <div className="ra-detail">
      <div className="ra-cover" aria-hidden="true">
        <Cover book={book} />
      </div>
      <div>
        <div className="ra-cap">
          {book.ciclo > 1 ? 'Relectura ' + (book.ciclo - 1) : 'Lectura ' + (index + 1)} · {date}
        </div>
        <h3>{book.title}</h3>
        <small>{book.author}</small>
        {book.rating > 0 ? (
          <span className="ra-stars" aria-label={formatRating(book.rating) + ' de 5 estrellas'} role="img">
            {'★'.repeat(Math.round(book.rating)) + '☆'.repeat(Math.max(0, 5 - Math.round(book.rating)))} {formatRating(book.rating)}
          </span>
        ) : (
          <small>Sin valoración</small>
        )}
      </div>
    </div>
  );
}

function Estante({ books, goal }) {
  const size = Math.max(books.length, goal);
  const last = Math.max(0, books.length - 1);
  const [chosen, setChosen] = useState(last);
  const [page, setPage] = useState(Math.floor(last / capacity));
  const current = Math.min(page, Math.ceil(size / capacity) - 1);
  const start = current * capacity,
    end = Math.min(start + capacity, size);
  const selected = chosen >= start && chosen < end ? chosen : start;
  const rows = [];
  for (let j = start; j < end; j += 8) {
    const slots = [];
    for (let i = j; i < Math.min(j + 8, end); i++) {
      const b = books[i];
      if (!b) {
        slots.push(
          <div className="ra-gap" key={i} aria-hidden="true">
            <span>{i + 1}</span>
          </div>,
        );
        continue;
      }
      const seed = hash(String(b.id));
      slots.push(
        <button
          key={i}
          aria-label={i + 1 + ' · ' + b.title + (b.ciclo > 1 ? ', relectura ' + (b.ciclo - 1) : '')}
          aria-pressed={i === selected}
          onClick={() => setChosen(i)}
        >
          <span className="ra-spine" style={{ '--h': 54 + (seed % 11) + 'px', '--c': colors[seed % colors.length] }}>
            <i aria-hidden="true">{['✦', '❧', '☾', '✧'][seed % 4]}</i>
            {i + 1}
          </span>
        </button>,
      );
    }
    rows.push(
      <div className="ra-shelf" key={j}>
        {slots}
      </div>,
    );
  }
  return (
    <>
      <div className="ra-library">{rows}</div>
      {size > capacity && (
        <div className="ra-row ra-nav">
          <button disabled={current === 0} aria-label="Estante anterior" onClick={() => setPage(current - 1)}>
            ‹
          </button>
          <small aria-live="polite">
            {start + 1} – {end} de {size}
          </small>
          <button aria-label="Estante siguiente" disabled={end === size} onClick={() => setPage(current + 1)}>
            ›
          </button>
        </div>
      )}
      <p className="ra-hint">{books[selected] ? 'Toca un lomo para recordar la lectura.' : 'Aquí aparecerán tus próximas lecturas.'}</p>
      <div aria-live="polite">{books[selected] && <Detalle key={selected} book={books[selected]} index={selected} />}</div>
    </>
  );
}

export function RetoAnual({ year, goal, books, pages, save }) {
  const luz = useLuzBarrio();
  const [theme, setTheme] = useState(null);
  const [editing, setEditing] = useState(false);
  const dark = (theme ?? luz) === 'noche';
  const done = books.length;
  return (
    <div className={'reto-anual' + (dark ? ' nocturna' : '')}>
      <header>
        <b>Libotown · {year}</b>
        <h2>
          Mi reto
          <br />
          anual
        </h2>
        <button aria-label={dark ? 'Ver de día' : 'Ver de noche'} onClick={() => setTheme(dark ? 'dia' : 'noche')}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>
      <section aria-label="Progreso anual">
        <div className="ra-summary">
          <div className="ra-row">
            <div aria-live="polite">
              <strong>{done}</strong> <em>de {goal}</em>
            </div>
            <button className="ra-edit" onClick={() => setEditing(true)}>
              <Pencil />
              Editar meta
            </button>
          </div>
          <div className="ra-track" aria-hidden="true">
            <div key={goal} style={{ width: Math.min(100, (done * 100) / goal) + '%' }} />
          </div>
          <div className="ra-row">
            <p>{remaining(done, goal)}</p>
            <span className="ra-percent">{percent(done, goal)} %</span>
          </div>
        </div>
        <div className="ra-row ra-heading">
          <h2>Mi estantería</h2>
          <small className="pc-goal__pages">
            {pages.toLocaleString('es-ES', { useGrouping: 'always' })} {pages === 1 ? 'página' : 'páginas'}
          </small>
        </div>
        <Estante books={books} goal={goal} />
      </section>
      {editing && <EditorMeta goal={goal} done={done} year={year} dark={dark} close={() => setEditing(false)} save={save} />}
    </div>
  );
}
