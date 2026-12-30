import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Cover } from '../../components/shelf/BookItem';
import { modales } from '../../components/ui/modalesAbiertos';
import { dayKey } from '../../domain/dates';
import { fmtNum, formatPercent } from '../../domain/books';
import { semanaLectora } from '../../domain/semanaLectora';
import { equivalentePagina } from '../../domain/planLectura';
import './metaMesa.css';

export function useMetasMesa(books, reading) {
  const [date, setDate] = useState(dayKey);
  const enabled = Boolean(reading?.readingPlan && !reading.pausedAt);
  useEffect(() => {
    if (!enabled) return;
    let timer;
    function update() {
      clearTimeout(timer);
      const now = new Date();
      setDate(dayKey(now));
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(update, midnight - now + 100);
    }
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [enabled]);
  return useMemo(() => {
    if (!enabled) return [];
    const items = semanaLectora(books, date).days[0].items;
    const first = items.find((i) => i.book.id === reading.id);
    return first ? [first, ...items.filter((i) => i !== first)] : [];
  }, [books, date, enabled, reading]);
}

function goal(item, short = false) {
  if (item.done) return '✓ Meta cumplida';
  if (item.percent) return (short ? '' : 'Hasta el ') + formatPercent(item.target / 10);
  return (short ? 'Pág. ' : 'Hasta la pág. ') + item.target + ' · ' + equivalentePagina(item.target, item.total);
}

export function MetaMesa({ item, apiRef, scene, open }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const api = apiRef.current,
      el = ref.current;
    if (!api?.metaLibro) {
      el.hidden = true;
      return;
    }
    function place() {
      const b = api.metaLibro(item.book.id);
      if (!b) {
        if (!el.hidden) el.hidden = true;
        return;
      }
      const r = el.parentElement.getBoundingClientRect();
      const x = b.x - r.left,
        y = b.y - r.top;
      const w = el.offsetWidth,
        h = el.offsetHeight;
      const right = b.right - r.left + 5,
        left = b.left - r.left - w - 5;
      let side = 'right',
        u = right,
        v = y - h / 2;
      if (right + w > r.width - 8 || (v + h > r.height - 176 && right + w > r.width - 115)) {
        if (left >= 8) {
          side = 'left';
          u = left;
        } else {
          side = 'above';
          u = Math.max(9, Math.min(x - w / 2, r.width - w - 9));
          v = b.top - r.top - h - 8;
        }
      }
      // Con poca altura, reservar la franja entre los controles y la cubierta.
      const compact = r.height < 450 && r.width > r.height;
      if (compact) {
        side = 'above';
        u = Math.max(9, Math.min(x - w / 2, r.width - w - 9));
        v = Math.min(b.top - r.top - h - 9, r.height - h - 100);
      }
      if (x < 8 || x > r.width - 8 || y < 80 || y > r.height - (compact ? 72 : 105) || v < 80 || v + h > r.height - (compact ? 100 : 115) || u < 5 || u + w > r.width - 5) {
        if (!el.hidden) el.hidden = true;
        return;
      }
      if (el.dataset.side !== side) el.dataset.side = side;
      el.style.transform = 'translate(' + Math.round(u) + 'px,' + Math.round(v) + 'px)';
      if (el.hidden) el.hidden = false;
    }
    place();
    const unbind = api.giroDesdeMarca(ref.current);
    api.onFrame(place, 'meta325');
    const resize = new ResizeObserver(place);
    resize.observe(el);
    return () => {
      unbind();
      resize.disconnect();
      api.onFrame(null, 'meta325');
    };
  }, [apiRef, scene, item]);
  return (
    <button
      type="button"
      className="marca325"
      ref={ref}
      aria-haspopup="dialog"
      aria-label={'Meta de hoy de ' + item.book.title + ', ' + goal(item) + '. Ver mis metas'}
      onClick={open}
    >
      <span className="papel">
        <svg className="ship" viewBox="0 0 40 40" aria-hidden="true">
          <path fill="#ffe5a0" d="M5 25h30l-7 7H13zM18 7v16H7zM21 5v18h12z" />
          <path fill="#ec7943" d="M21 4h10l-5 4h-5z" />
          <path stroke="#e5b55d" d="M12 35h16" />
        </svg>
        <span>
          <small>META DE HOY</small>
          <b>{goal(item, true)}</b>
        </span>
        <em>›</em>
      </span>
    </button>
  );
}

export function MetasHoy({ items, close, select }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current,
      release = modales.abrir();
    el.showModal();
    return () => {
      el.close();
      release();
    };
  }, []);
  return createPortal(
    <dialog
      className="metas325"
      ref={ref}
      aria-labelledby="heading325"
      data-escape-local="open"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) close();
      }}
    >
      <header>
        <span>
          HOY · {items.filter((i) => i.done).length} DE {items.length} {items.length === 1 ? 'CUMPLIDA' : 'CUMPLIDAS'}
        </span>
        <h1 id="heading325">Mis metas de hoy</h1>
        <button className="cerrar" aria-label="Cerrar" onClick={close}>
          ×
        </button>
      </header>
      <div className="rows">
        {!items.length && <p>Ya no hay metas para esta lectura hoy.</p>}
        {items.map((item) => {
          const { book, percent, current, total, amount, target, done } = item;
          const pos = percent ? formatPercent(current / 10) : 'Pág. ' + current;
          const remaining = percent ? fmtNum(amount / 10) + (amount === 10 ? ' punto' : ' puntos') : amount + (amount === 1 ? ' pág.' : ' págs.');
          const active = book.status === 'reading' && !book.pausedAt;
          return (
            <button key={book.id} className="fila" disabled={!active} onClick={() => select('registro:meta:' + book.id)}>
              <span aria-hidden="true" className="tapa">
                <Cover book={book} steady />
              </span>
              <span className="info">
                <b>{book.title}</b>
                <small>
                  {pos} · {done ? (active ? 'Objetivo alcanzado' : 'Terminado') : (amount === (percent ? 10 : 1) ? 'Falta ' : 'Faltan ') + remaining}
                </small>
                <span className="track" style={{ '--p': (100 * current) / total + '%', '--goal': (100 * target) / total + '%' }}>
                  <i />
                </span>
                <strong>{goal(item)}</strong>
              </span>
              {active && <em>›</em>}
            </button>
          );
        })}
      </div>
      <button className="week" onClick={() => select('registro:semana')}>
        Ver mi semana ›
      </button>
    </dialog>,
    document.body,
  );
}
