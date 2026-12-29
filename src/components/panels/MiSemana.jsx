import { MiDiaLector } from './MiDiaLector';
import { ultimosSieteDias } from '../../domain/miDiaLector';
import { sesionesTexto } from '../../domain/calendario';
import { OrganizarSemana } from './OrganizarSemana';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { dayKey, parseDay } from '../../domain/dates';
import { fmtNum, formatPercent } from '../../domain/books';
import { equivalentePagina } from '../../domain/planLectura';
import { semanaLectora } from '../../domain/semanaLectora';
import { Cover } from '../shelf/BookItem';
import { Velero } from '../book/PlanLectura';
import './miSemana.css';
import './organizarSemana.css';

const colors = ['#d78b37', '#809bda', '#52a48b', '#bd738d', '#9580bc', '#699294'];
const styleFor = (item) => ({ '--dot': colors[item.color % colors.length] });
const label = (date, weekday = false) => parseDay(date).toLocaleDateString('es-ES', { weekday: weekday ? 'long' : undefined, day: 'numeric', month: 'short' });
const countLabel = (n) => (n === 1 ? '1 lectura prevista' : n + ' lecturas previstas');

function Meta({ item, today, draft, onPick, index }) {
  const { book, percent, current, total, amount, target, done } = item;
  const pos = percent ? formatPercent(current / 10) : 'Pág. ' + current;
  const delta = percent ? fmtNum(amount / 10) + ' pp' : amount + ' pág.';
  const info = !today
    ? 'Avance previsto · ' + delta
    : done
      ? pos + ' · Objetivo alcanzado'
      : pos + ' · ' + (amount === 1 && !percent ? 'Falta ' : 'Faltan ') + delta;
  const goal = done ? '✓ Meta cumplida' : percent ? 'Hasta el ' + formatPercent(target / 10) : 'Hasta la página ' + target + ' · ' + equivalentePagina(target, total);
  const canPick = today && book.status === 'reading';
  const Tag = canPick ? 'button' : 'article';
  return (
    <Tag
      className="ms-book"
      style={{ ...styleFor(item), '--delay': Math.min(index, 5) * 50 + 'ms' }}
      onClick={canPick ? () => onPick(book.id, true) : undefined}
    >
      <span className="ms-cover" aria-hidden="true">
        <Cover book={book} steady />
      </span>
      <span className="ms-body">
        <b>{book.title}</b>
        <small>{info}</small>
        <span aria-hidden="true" className="ms-track" style={{ '--target': (100 * target) / total + '%' }}>
          <i key={current} style={{ width: (100 * current) / total + '%' }} />
        </span>
        <strong>
          <span className="ms-dot" />
          {goal}
        </strong>
        {draft && canPick && <small>{draft}</small>}
      </span>
      {canPick && <ChevronRight aria-hidden="true" />}
    </Tag>
  );
}

export function MiSemana({ books, drafts, onPick, log, dia, setDia }) {
  const entrada = useRef(null);
  const anterior = useRef(null);
  useEffect(()=>{
    if (anterior.current && !dia) entrada.current?.focus({preventScroll:true});
    anterior.current=dia;
  },[dia]);
  const [today, setToday] = useState(() => dayKey());
  const [index, select] = useState(0);
  const [organizing, organize] = useState(false);
  const opener = useRef(null);
  useEffect(() => {
    const refresh = () => {
      const next = dayKey();
      if (next !== today) {
        organize(false);
        setDia(null);
        setToday(next);
        select(0);
      }
    };
    const timer = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [today,setDia]);
  const recientes = useMemo(() => ultimosSieteDias(books, log, today), [books, log, today]);
  const diario = recientes.at(-1);
  const { days, planned, expired } = useMemo(() => semanaLectora(books, today), [books, today]);
  const { date, items } = days[index];
  const canOrganize = planned > expired && (days.some((day) => day.items.some((x) => x.book.status === 'reading')) ||
    books.some((b) => b.status === 'reading' && !b.pausedAt && b.readingPlan?.restDate === today));
  const pending = items.filter((item) => !item.done);
  const pages = pending.reduce((n, item) => n + (item.percent ? 0 : item.amount), 0);
  const ebooks = pending.filter((item) => item.percent);
  const detail = [
    pages ? fmtNum(pages) + ' pág.' : '',
    ebooks.length === 1 ? 'eBook hasta el ' + formatPercent(ebooks[0].target / 10) : ebooks.length ? ebooks.length + ' eBooks' : '',
  ].filter(Boolean).join(' · ');
  if (organizing) return <OrganizarSemana days={days} today={today} drafts={drafts} close={() => {
    organize(false);
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  }} />;
  const done = items.filter((item) => item.done).length;
  if(dia) return <MiDiaLector key={today} today={today} recientes={recientes} dia={dia} setDia={setDia} items={items} log={log} onPick={onPick} volver={()=>setDia(null)}/>;
  const Balance=index?'div':'button';
  const summary = !items.length
    ? 'Sin metas para este día'
    : index
      ? countLabel(items.length)
      : done === items.length
        ? items.length === 1
          ? '¡Meta cumplida!'
          : '¡Metas cumplidas!'
        : done + ' de ' + items.length + (items.length === 1 ? ' meta cumplida' : ' metas cumplidas');
  return (
    <section className="mi-semana" aria-label="Mi semana">
      <div className="ms-row">
        <h3>{label(today)} – {label(days[6].date)}</h3>
        {canOrganize && <button className="ms-organize" type="button" ref={opener} onClick={() => organize(true)}>Organizar ›</button>}
      </div>
      <div className="ms-days" role="group" aria-label="Elegir día">
        {days.map((day, k) => {
          const d = parseDay(day.date);
          return (
            <button
              key={day.date}
              aria-label={(k ? '' : 'Hoy, ') + label(day.date, true) + ', ' + countLabel(day.items.length)}
              aria-pressed={k === index}
              onClick={() => select(k)}
            >
              <span>{k ? 'LMXJVSD'[(d.getDay() + 6) % 7] : 'Hoy'}</span>
              <strong>{d.getDate()}</strong>
              <i aria-hidden="true">{day.items.length > 4 ? day.items.length : day.items.map((item) => <em key={item.book.id} style={styleFor(item)} />)}</i>
            </button>
          );
        })}
      </div>
      <Balance className="ms-balance" {...(index?{role:'status'}:{type:'button',ref:entrada,onClick:()=>setDia(today)})}>
        <small>
          {!index && 'Hoy · '}
          {label(date, true)}
        </small>
        <b>{summary}</b>
        {detail && <span className="ms-detail">{detail}</span>}
        {!index && <span className="md-entry">Ver mi día lector{diario.minutos>0?' · '+diario.minutos+' min':''} · {sesionesTexto(diario.sesiones)} ›</span>}
        <Velero key={date} />
      </Balance>
      <div key={date}>
        {items.map((item, k) => (
          <Meta key={item.book.id} item={item} index={k} today={!index} draft={drafts[item.book.id]} onPick={onPick} />
        ))}
      </div>
      {!planned ? (
        <p>Crea un plan desde la ficha de un libro en curso para ver aquí tus metas.</p>
      ) : (
        <>
          {items.length > 0 && (index > 0 || items.some((i) => i.book.status === 'reading')) && (
            <p>{index ? 'Previsión según tus planes. Los puntos identifican cada libro.' : 'Toca un libro en curso para registrar tu lectura.'}</p>
          )}
          {items.some((i) => i.percent && !i.done) && <p>pp = puntos porcentuales de avance.</p>}
          {expired > 0 && <p>Revisa las fechas de {expired === 1 ? 'un plan pendiente' : expired + ' planes pendientes'} en las fichas de tus libros.</p>}
        </>
      )}
    </section>
  );
}
