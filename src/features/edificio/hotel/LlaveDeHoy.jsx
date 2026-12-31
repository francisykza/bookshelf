import { useEffect, useMemo, useState } from 'react';
import { currentBook, formatPercent } from '../../../domain/books';
import { dayKey } from '../../../domain/dates';
import { equivalentePagina } from '../../../domain/planLectura';
import { semanaLectora } from '../../../domain/semanaLectora';
import { diaLector, siguienteMeta } from '../../../domain/miDiaLector';
import { useLibrary } from '../../../state/useLibrary';

export function useFechaVestibulo() {
  const [fecha, setFecha] = useState(dayKey);
  useEffect(() => {
    let timer;
    function renovar() {
      clearTimeout(timer);
      const ahora = new Date();
      setFecha(dayKey(ahora));
      timer = setTimeout(renovar, new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1) - ahora + 100);
    }
    renovar();
    document.addEventListener('visibilitychange', renovar);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', renovar);
    };
  }, []);
  return fecha;
}

function destino(m) {
  if (m.done) return '✓ Meta cumplida';
  if (m.percent) return 'Hasta el ' + formatPercent(m.target / 10);
  return 'Hasta la pág. ' + m.target + ' · ' + equivalentePagina(m.target, m.total);
}

export function LlaveDeHoy({ fecha, onFloor, enSesion }) {
  const { state, actions } = useLibrary();
  const actual = currentBook(state.books, state.settings);
  const metas = useMemo(() => semanaLectora(state.books, fecha).days[0].items, [state.books, fecha]);
  const { sesiones, minutos } = useMemo(() => diaLector(state.books, state.progress.readingLog, fecha), [state.books, state.progress.readingLog, fecha]);
  const sugerida = useMemo(() => siguienteMeta(metas, state.progress.readingLog, fecha), [metas, state.progress.readingLog, fecha]);
  const pendientes = metas.filter((m) => !m.done);
  const libres = state.books.filter((b) => b.status === 'reading' && !b.pausedAt && !b.readingPlan);
  const opciones = pendientes.length ? pendientes.map((m) => m.book) : libres;
  const [id, elegir] = useState(null);
  const elegido = opciones.find((b) => b.id === id) ?? (sugerida?.minutos ? sugerida.book : null) ?? opciones.find((b) => b.id === actual?.id) ?? opciones[0];
  const cambia = elegido && elegido.id !== actual?.id && !enSesion;
  const ir = () => {
    if (cambia) actions.setSettings({ currentBookId: elegido.id });
    onFloor('cafe');
  };
  return (
    <section className="llave341" aria-label="La llave de hoy">
      <header>
        <small>{new Date(fecha + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</small>
        <strong>{pendientes.length ? 'Tu próxima lectura' : metas.length ? '¡Metas del día cumplidas!' : 'Hoy, a tu ritmo'}</strong>
        <span>
          {sesiones ? sesiones + (sesiones === 1 ? ' sesión' : ' sesiones') + (minutos ? ' · ' + minutos + ' min' : '') : 'Aún no has registrado lectura hoy'}
        </span>
      </header>
      {opciones.length > 0 && !enSesion && (
        <fieldset>
          <legend>{pendientes.length ? 'Elige una meta para el café' : 'Lecturas sin plan'}</legend>
          {opciones.map((b) => {
            const m = pendientes.find((item) => item.book.id === b.id);
            return (
              <label key={b.id}>
                <input type="radio" name="libro341" checked={elegido.id === b.id} onChange={() => elegir(b.id)} />
                <span>
                  <b>{b.title}</b>
                  {sugerida?.minutos && sugerida.book.id === b.id && <small>El conserje sugiere esta meta · unos {sugerida.minutos} min</small>}
                  {m && (
                    <small>
                      {destino(m)}
                      {!m.percent && ' · ' + m.amount + ' pág. más'}
                    </small>
                  )}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}
      {cambia && <p>Al entrar, «{elegido.title}» será tu lectura actual.</p>}
      <button className="llave341-ir" type="button" onClick={ir}>
        {enSesion ? 'Volver al café-biblioteca' : elegido ? 'Leer en el café' : 'Visitar el café-biblioteca'}
      </button>
      {metas
        .filter((m) => m.done || enSesion)
        .map((m) => (
          <p key={m.book.id}>
            <b>{m.book.title}</b> · {destino(m)}
          </p>
        ))}
      {!opciones.length && !metas.length && !enSesion && <p>No tienes metas para hoy. Puedes descansar o pasar por el café.</p>}
      <small>El temporizador y la visibilidad de tu libro se gestionan en el café.</small>
    </section>
  );
}
