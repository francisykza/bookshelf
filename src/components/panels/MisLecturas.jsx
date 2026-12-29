import { AccesoPausa } from '../../features/pausa/AccesoPausa';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Check, Clock3 } from 'lucide-react';
import { formatPercent, percentRead, progressLabel, shelfSort, trackUnit } from '../../domain/books';
import { dayKey, parseDay } from '../../domain/dates';
import { sesionesVigentes } from '../../domain/reading';
import { normalizeText } from '../../domain/bookSearch';
import { Cover } from '../shelf/BookItem';
import { TengoUnRato } from './TengoUnRato';
import { MiSemana } from './MiSemana';
import './misLecturas.css';

const TANDA = 20;
function ultimaFecha(fecha, hoy) {
  if (!fecha) return 'Sin sesiones registradas';
  const dias = Math.round((parseDay(hoy) - parseDay(fecha)) / 86400000);
  const cuando =
    dias === 0
      ? 'Hoy'
      : dias === 1
        ? 'Ayer'
        : dias < 8
          ? 'Hace ' + dias + ' días'
          : parseDay(fecha).toLocaleDateString('es-ES', {
              day: 'numeric',
              month: 'short',
              year: fecha.slice(0, 4) !== hoy.slice(0, 4) ? 'numeric' : undefined,
            });
  return 'Última lectura · ' + cuando;
}

function Tarjeta({ book, selected, fecha, borrador, onPick, indice, hoy, tabulable }) {
  const curso = book.status === 'reading';
  return (
    <li
      className="ml-card"
      role="option"
      aria-selected={selected}
      tabIndex={tabulable ? 0 : -1}
      style={{ '--turno': Math.min(indice, 5) }}
      onClick={() => onPick(book.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick(book.id);
        }
      }}
    >
      <span aria-hidden="true" className="log-pick__cover">
        <Cover book={book} steady />
      </span>
      <span className="ml-info">
        {borrador ? (
          <span className="ml-draft">{borrador}</span>
        ) : (
          selected && (
            <span className="ml-selected">
              <Check aria-hidden="true" /> Seleccionado
            </span>
          )
        )}
        <strong>{book.title}</strong>
        {book.author && <em>{book.author}</em>}
        <span className="ml-pos">
          <span>{progressLabel(book)}</span>
          {trackUnit(book) === 'pages' && <span>{formatPercent(percentRead(book))}</span>}
        </span>
        <span className="ml-track" aria-hidden="true">
          <i style={{ width: percentRead(book) + '%' }} />
        </span>
        <small>{curso ? ultimaFecha(fecha, hoy) : book.status === 'want' ? 'Pendiente' : 'Abandonado'}</small>
      </span>
      <ChevronRight className="ml-arrow" aria-hidden="true" />
    </li>
  );
}

export function MisLecturas({ sesion, dia, setDia, rato, setRato, books, log, selectedId, drafts, onPick, canPlan, initialWeek, onPause }) {
  const hoy = dayKey();
  const { fechas, lecturas, otros } = useMemo(() => {
    const fechas = new Map();
    for (const e of sesionesVigentes(books, log, hoy)) {
      const ultima = fechas.get(e.bookId);
      if (!ultima || e.date > ultima.date || (e.date === ultima.date && (e.createdAt || '') > (ultima.createdAt || ''))) fechas.set(e.bookId, e);
    }
    const desempate = shelfSort('reading');
    const lecturas = books
      .filter((b) => b.status === 'reading' && !b.pausedAt)
      .sort((a, b) => {
        const x = fechas.get(a.id),
          y = fechas.get(b.id);
        return (y?.date || '').localeCompare(x?.date || '') || (y?.createdAt || '').localeCompare(x?.createdAt || '') || desempate(a, b);
      });
    const otros = ['want', 'abandoned'].flatMap((status) => books.filter((b) => b.status === status).sort(shelfSort(status)));
    return { fechas, lecturas, otros };
  }, [books, log, hoy]);
  const [resto, elegir] = useState(() => !lecturas.length || otros.some((b) => b.id === selectedId));
  const entradaRato = useRef(null);
  const regresar = useRef(false);
  useEffect(() => {
    if (!rato && regresar.current) entradaRato.current?.focus({preventScroll:true});
    regresar.current = rato;
  }, [rato]);
  const [week, setWeek] = useState(initialWeek);
  const agenda = canPlan && week;
  const [filtro, filtrar] = useState('');
  const [limite, mostrar] = useState(TANDA);
  const lista = useRef(null),
    tabs = useRef(null),
    siguiente = useRef(null);
  // Un borrador de un libro pendiente debe quedar accesible incluso en bibliotecas grandes.
  const grupo = resto ? [...otros.filter((b) => drafts[b.id]), ...otros.filter((b) => !drafts[b.id])] : lecturas;
  const palabras = normalizeText(filtro).split(' ').filter(Boolean);
  const resultados = palabras.length
    ? grupo.filter((b) => {
        const texto = normalizeText(b.title + ' ' + (b.author || ''));
        return palabras.every((p) => texto.includes(p));
      })
    : grupo;
  const visibles = resultados.slice(0, limite);
  const activo = Math.max(
    0,
    visibles.findIndex((b) => b.id === selectedId),
  );
  const cambiar = (valor) => {
    setWeek(false);
    elegir(valor);
    filtrar('');
    mostrar(TANDA);
  };
  useEffect(() => {
    (lista.current?.querySelector('[tabindex="0"]') ?? tabs.current?.querySelector('[aria-pressed="true"]'))?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (siguiente.current != null) {
      lista.current?.children[siguiente.current]?.focus();
      siguiente.current = null;
    }
  }, [limite]);
  function tecla(e) {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const opciones = [...lista.current.children];
    const i = opciones.indexOf(e.target);
    opciones[Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1))]?.focus();
  }
  if (rato) return <TengoUnRato sesion={sesion} drafts={drafts} books={lecturas} log={log} today={hoy} onPick={onPick} volver={()=>setRato(false)} />;
  return (
    <div className="ml-picker">
      <div className="ml-tabs" ref={tabs}>
        <button type="button" aria-pressed={!agenda && !resto} onClick={() => cambiar(false)}>
          En curso · {lecturas.length}
        </button>
        {canPlan && <button type="button" className="ms-tab" aria-pressed={agenda} onClick={() => setWeek(true)}>Mi semana</button>}
        <button type="button" aria-pressed={!agenda && resto} onClick={() => cambiar(true)}>
          Otros libros
        </button>
      </div>
      {agenda ? <MiSemana dia={dia} setDia={setDia} log={log} books={books} drafts={drafts} onPick={onPick} /> : <>
      {canPlan && !resto && lecturas.length>0 && <button className="tr-open" type="button" ref={entradaRato} onClick={()=>setRato(true)}><Clock3 size={19} aria-hidden="true"/>Tengo un rato<ChevronRight size={17} aria-hidden="true"/></button>}
      {(lecturas.length>0 || books.some(b=>b.pausedAt)) && (
        <AccesoPausa className="ml-more" drafts={drafts} onChange={onPause}>
          Lecturas en pausa · {books.filter(b=>b.pausedAt).length}
        </AccesoPausa>
      )}
      {(resto || grupo.length > 6) && (
        <input
          type="search"
          value={filtro}
          onChange={(e) => {
            filtrar(e.target.value);
            mostrar(TANDA);
          }}
          placeholder="Buscar por título o autor"
          aria-label="Buscar en la lista de libros"
        />
      )}
      <ul role="listbox" aria-label="Lecturas" ref={lista} onKeyDown={tecla}>
        {visibles.map((book, i) => (
          <Tarjeta
            key={book.id}
            book={book}
            hoy={hoy}
            indice={i}
            tabulable={i === activo}
            selected={book.id === selectedId}
            fecha={fechas.get(book.id)?.date}
            borrador={drafts[book.id]}
            onPick={onPick}
          />
        ))}
      </ul>
      {resultados.length > limite && (
        <button
          className="ml-more"
          type="button"
          onClick={() => {
            siguiente.current = limite;
            mostrar(limite + TANDA);
          }}
        >
          Ver más ({limite} de {resultados.length})
        </button>
      )}
      <p role="status">
        {resultados.length
          ? 'Elige un libro para registrar tu lectura.'
          : filtro
            ? 'No hay coincidencias.'
            : resto
              ? 'No hay otros libros disponibles.'
              : 'No tienes lecturas en curso.'}
      </p>
      </>}
    </div>
  );
}
