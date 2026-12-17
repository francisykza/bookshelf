import { useEffect, useMemo, useRef, useState } from 'react';
import { useLibrary } from '../../state/useLibrary';
import { useConfirmedSave } from '../../components/book/Annotations';
import { useAtras } from '../../hooks/useAtras';
import { mesesConCarta, monthSummary } from '../../domain/monthSummary';
import { MonthExport } from '../monthBooks/MonthExport';
import { cartaDelMes } from './cartas';
import './archivo.css';

const cantidad = (n, uno, varios) => n.toLocaleString('es-ES', { useGrouping: 'always' }) + ' ' + (n === 1 ? uno : varios);
const libros = (m) => cantidad(m.finishedCount, 'libro', 'libros');
const paginas = (m) => cantidad(m.pages, 'página', 'páginas');

export default function Archivo({ correo }) {
  const { state, actions } = useLibrary();
  const {
    books,
    progress: { readingLog: log, monthNotes: notes },
  } = state;
  const archivo = useMemo(() => mesesConCarta({ books, log, notes }, correo.mes), [books, log, notes, correo.mes]);
  const years = [...new Set(archivo.map((m) => m.month.slice(0, 4)))];
  const [year, setYear] = useState(years[0]);
  const actual = years.includes(year) ? year : years[0];
  const index = years.indexOf(actual);
  const [solo, setSolo] = useState(false);
  const [mes, setMes] = useState(null);
  const [destino, setDestino] = useState(null);
  const dialogo = useRef(null),
    lista = useRef(null),
    volver = useRef(null),
    ultimo = useRef(null);
  const favorita = (m) => notes?.[m]?.cartaFavorita === true;
  const guardar = useConfirmedSave(({ m, valor }) => favorita(m) === valor);
  function marcar(m) {
    const valor = !favorita(m);
    guardar.save(() => actions.setMonthNote(m, { cartaFavorita: valor }), { m, valor });
  }
  const visibles = archivo.filter((m) => m.month.startsWith(actual) && (!solo || favorita(m.month)));
  const total = archivo.filter((m) => favorita(m.month)).length;
  const carta = mes && cartaDelMes(mes);
  const resumen = useMemo(() => (mes ? monthSummary({ books, log, notes }, mes) : null), [mes, books, log, notes]);
  useAtras(Boolean(mes), () => setMes(null));
  useAtras(Boolean(destino), () => setDestino(null));
  useEffect(() => {
    const el = dialogo.current;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (destino) return;
    const el = dialogo.current;
    if (mes) {
      el.scrollTop = 0;
      volver.current?.focus({ preventScroll: true });
    } else if (ultimo.current) {
      el.scrollTop = ultimo.current.y;
      const boton = lista.current?.querySelector('[data-mes="' + ultimo.current.m + '"]');
      (boton ?? lista.current?.querySelector('button'))?.focus({ preventScroll: true });
    }
  }, [mes, destino]);
  function abrir(m) {
    ultimo.current = { m, y: dialogo.current.scrollTop };
    if (m === correo.mes && correo.pendiente) correo.leer();
    setMes(m);
  }
  function cerrar() {
    if (destino) setDestino(null);
    else if (mes) setMes(null);
    else correo.cerrar();
  }
  function estrella(m) {
    return (
      <button type="button" className="star" aria-label={'Favorita de ' + cartaDelMes(m).etiqueta} aria-pressed={favorita(m)} onClick={() => marcar(m)}>
        {favorita(m) ? '★' : '☆'}
      </button>
    );
  }
  return (
    <dialog
      ref={dialogo}
      className="lua-dialog"
      aria-label="Cartas de Libo"
      data-escape-local="open"
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
    >
      <div className="libo-archivo" inert={Boolean(destino)}>
        <header>
          <small>✦ CORREO DEL BARRIO</small>
          <h1>Cartas de Libo</h1>
          <span aria-live="polite">
            {cantidad(archivo.length, 'carta', 'cartas')} · {cantidad(total, 'favorita', 'favoritas')}
          </span>
          <img src="/assets/correo/lua.webp" alt="Lúa" />
          <button type="button" className="salir" aria-label={mes ? 'Cerrar la carta' : 'Volver al piso'} onClick={cerrar}>
            ×
          </button>
        </header>
        {guardar.status === 'error' && (
          <p role="alert">
            No se pudo guardar la estrella.{' '}
            <button type="button" onClick={guardar.retry}>
              Reintentar
            </button>
          </p>
        )}
        {mes ? (
          <>
            <article>
              <small>DESDE EL PUERTO　✦　{mes.slice(0, 4)}</small>
              <h2>Tu {carta.nombre} en libros</h2>
              <aside aria-hidden="true" style={{ backgroundImage: 'url(' + carta.imagen + ')' }} />
              <p>{carta.mensaje}</p>
              <p>
                {resumen.hasActivity ? (
                  <>
                    En tu postal de este mes has reunido{' '}
                    <strong>
                      {libros(resumen)} y {paginas(resumen)}
                    </strong>
                    .
                  </>
                ) : (
                  'También los meses tranquilos tienen su postal.'
                )}
              </p>
              <em>Con cariño, Libo</em>
              <div className="acciones">
                {estrella(mes)}
                <button type="button" className="postal" onClick={() => setDestino(dialogo.current)}>
                  Ver mi postal ›
                </button>
              </div>
            </article>
            <button type="button" ref={volver} className="back" onClick={cerrar}>
              ‹　Volver a mis cartas
            </button>
          </>
        ) : (
          <div ref={lista}>
            <nav>
              <button type="button" aria-pressed={!solo} onClick={() => setSolo(false)}>
                Todas
              </button>
              <button type="button" aria-pressed={solo} onClick={() => setSolo(true)}>
                ★ Favoritas
              </button>
            </nav>
            <div className="year">
              <button type="button" aria-label="Año anterior" disabled={index === years.length - 1} onClick={() => setYear(years[index + 1])}>
                ‹
              </button>
              <span aria-live="polite">{actual}</span>
              <button type="button" aria-label="Año siguiente" disabled={index === 0} onClick={() => setYear(years[index - 1])}>
                ›
              </button>
            </div>
            {visibles.map(({ month: m, ...stats }, i) => {
              const datos = cartaDelMes(m);
              return (
                <div key={m} className="row" style={{ '--turno': i * 42 + 'ms' }}>
                  <button type="button" className="letter" data-mes={m} onClick={() => abrir(m)}>
                    <span className="stamp" style={{ backgroundImage: 'url(' + datos.imagen + ')', backgroundPosition: datos.posicion }} />
                    <span>
                      <small>DE LIBO　·　{actual}</small>
                      <b>{datos.titulo}</b>
                      {libros(stats)} · {paginas(stats)}
                    </span>
                  </button>
                  {estrella(m)}
                </div>
              );
            })}
            {!visibles.length && (
              <p className="empty">
                Todavía no tienes favoritas de este año.
                <br />
                Toca ☆ en una carta para guardarla aquí.
              </p>
            )}
          </div>
        )}
      </div>
      {destino && <MonthExport summary={resumen} etiqueta={carta.etiqueta} destino={destino} onClose={() => setDestino(null)} />}
    </dialog>
  );
}
