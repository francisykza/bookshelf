import { parseDay } from '../../domain/dates';
import { useState } from 'react';
import { fmtNum, formatPercent } from '../../domain/books';
import { minutosSesion, progresoMeta } from '../../domain/miDiaLector';
import { equivalentePagina } from '../../domain/planLectura';
import { Cover } from '../shelf/BookItem';
import { TiempoSesion } from './TiempoSesion';
import { DialogoBalance } from './BalanceLectura';
import './sesionesDia.css';

export const posicion = (n, pct) => (pct ? formatPercent(n) : 'Pág. ' + n);
export const rango = (a, b, pct) => posicion(a, pct) + ' → ' + (pct ? formatPercent(b) : b);
export const avance = (pag, puntos) =>
  [pag > 0 ? pag + (pag === 1 ? ' página' : ' páginas') : '', puntos > 0 ? fmtNum(puntos / 10) + (puntos === 10 ? ' punto' : ' puntos') : '']
    .filter(Boolean)
    .join(' · ');
export function tramo(entries) {
  const primero = entries[0],
    ultimo = entries.at(-1),
    pct = primero.unit === 'percent';
  if (primero.from == null || !entries.every((e, i) => e.to != null && e.unit === primero.unit && (!i || entries[i - 1].to === e.from))) return '';
  return rango(primero.from, ultimo.to, pct);
}

function distancia(e) {
  return e.unit === 'percent' ? Math.round(e.delta * 10) : e.pages;
}
function resumen(e) {
  const pct = e.unit === 'percent';
  const cantidad = avance(e.pages, pct ? distancia(e) : 0);
  const rangoSesion = tramo([e]) || (e.to != null ? posicion(e.to, pct) : '');
  const tiempo = minutosSesion(e) ? e.minutes + ' min' : 'Sin tiempo';
  return { cantidad, rangoSesion, tiempo };
}

function MetaHoy({ meta }) {
  if (!meta) return null;
  if (meta.done) return <p className="sd-meta">✓ Meta de hoy cumplida</p>;
  const { percent, target, amount, total } = meta;
  return (
    <p className="sd-meta">
      <strong>Meta de hoy · {posicion(percent ? target / 10 : target, percent)}</strong>
      <br />
      {amount === (percent ? 10 : 1) ? 'Te falta ' : 'Te faltan '}
      {avance(percent ? 0 : amount, percent ? amount : 0)}
      {!percent && ' · Hasta el ' + equivalentePagina(target, total)}
    </p>
  );
}

function Detalle({ recientes, grupo, meta, today, index, choose, close }) {
  const { entries, book, pages, puntos } = grupo;
  const e = entries[index],
    pct = e.unit === 'percent';
  const { cantidad, rangoSesion, tiempo } = resumen(e);
  const recorrido = tramo(entries);
  const fecha = e.date === today ? 'Hoy' : parseDay(e.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  const grafico = recorrido && entries.every((x) => distancia(x) > 0);
  return (
    <DialogoBalance close={close} label={'Mi semana · ' + fecha} back="← Volver a Mi día lector">
      <div aria-live="polite" aria-atomic="true" className="bl-stats">
        <div>
          <b>{minutosSesion(e) ? tiempo : '—'}</b>
          {minutosSesion(e) ? 'de lectura' : 'Sin tiempo'}
        </div>
        {cantidad && (
          <div>
            <b>+{fmtNum(pct ? distancia(e) / 10 : distancia(e))}</b>
            {pct ? (distancia(e) === 10 ? 'punto' : 'puntos') : e.pages === 1 ? 'página' : 'páginas'}
          </div>
        )}
        <div>
          <b>
            {index + 1} de {entries.length}
          </b>
          sesión
        </div>
      </div>
      <article>
        <span aria-hidden="true" className="bl-cover">
          <Cover book={book} steady />
        </span>
        <div className="sd-info">
          <h2>{book.title}</h2>
          <p>{book.author}</p>
          <strong>{fecha} · {avance(pages, puntos) || 'Sin avance indicado'}</strong>
          {meta && (
            <div className="sd-bar" aria-hidden="true">
              <i style={{ width: progresoMeta(meta, today) + '%' }} />
            </div>
          )}
        </div>
      </article>
      {entries.length > 1 && (
        <div className="sd-tabs" role="group" aria-label="Sesiones del libro">
          {entries.map((x, i) => (
            <button type="button" key={x.id ?? i} aria-pressed={i === index} onClick={() => choose(x)}>
              Sesión {i + 1}
            </button>
          ))}
        </div>
      )}
      <div className="bl-route">
        <small>Esta sesión</small>
        <h2>{rangoSesion || cantidad || 'Sin posición registrada'}</h2>
        {grafico && (
          <>
            <div className="sd-track" aria-hidden="true">
              {entries.map((x, i) => (
                <i key={x.id ?? i} data-active={index === i} style={{ flex: distancia(x) }} />
              ))}
            </div>
            <div className="bl-end">
              <span>{posicion(entries[0].from, pct)}</span>
              <span>{posicion(entries.at(-1).to, pct)}</span>
            </div>
            <p>En dorado, lo que avanzaste en esta sesión.</p>
          </>
        )}
      </div>
      <MetaHoy meta={meta} />
      {e.id && <TiempoSesion key={e.id} entry={e} book={book} recientes={recientes} />}
    </DialogoBalance>
  );
}

export function SesionesDia({ recientes, grupo, meta, today }) {
  const [selected, choose] = useState(null);
  const index = selected ? grupo.entries.findIndex((e) => (selected.id != null ? e.id === selected.id : e === selected)) : -1;
  return (
    <>
      <div className="md-detail">
        {grupo.entries.map((e, i) => {
          const { cantidad, rangoSesion, tiempo } = resumen(e);
          return (
            <button type="button" key={e.id ?? i} className="sd-row" onClick={() => choose(e)}>
              <span style={{ animationDelay: Math.min(i, 5) * 90 + 'ms' }}>{i + 1}</span>
              <span>
                {rangoSesion || cantidad || 'Sesión ' + (i + 1)}
                <em>
                  {tiempo}
                  {rangoSesion && cantidad ? ' · +' + cantidad : ''}
                </em>
              </span>
              <b>Resumen ›</b>
            </button>
          );
        })}
      </div>
      {index >= 0 && <Detalle recientes={recientes} grupo={grupo} meta={meta} today={today} index={index} choose={choose} close={() => choose(null)} />}
    </>
  );
}
