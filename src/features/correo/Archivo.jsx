import { useEffect, useMemo, useRef, useState } from 'react';
import { useLibrary } from '../../state/useLibrary';
import { useConfirmedSave } from '../../components/book/Annotations';
import { useAtras } from '../../hooks/useAtras';
import { mesesConCarta, monthSummary } from '../../domain/monthSummary';
import { MonthExport } from '../monthBooks/MonthExport';
import { cartaDelMes } from './cartas';
import './archivo.css';
import Bandeja from './Bandeja';
import Futuro from './Futuro';
import { agruparCorreo } from './agruparCorreo';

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
  const [solo, setSolo] = useState(false);
  const [mes, setMes] = useState(null);
  const [destino, setDestino] = useState(null);
  const dialogo = useRef(null),
    volver = useRef(null);
  const [ultimo, recordar] = useState(null);
  const favorita = (m) => notes?.[m]?.cartaFavorita === true;
  const guardar = useConfirmedSave(({ m, valor }) => favorita(m) === valor);
  function marcar(m) {
    const valor = !favorita(m);
    guardar.save(() => actions.setMonthNote(m, { cartaFavorita: valor }), { m, valor });
  }

  const datos = agruparCorreo(archivo, state.progress.futureLetters, correo);
  const [tab, cambiar] = useState(0);
  const [personal, seleccionar] = useState(null);
  const carta = mes && cartaDelMes(mes);
  const resumen = useMemo(() => (mes ? monthSummary({ books, log, notes }, mes) : null), [mes, books, log, notes]);
  useAtras(personal !== null, () => seleccionar(null));
  useAtras(Boolean(mes), () => setMes(null));
  useAtras(Boolean(destino), () => setDestino(null));
  useEffect(() => {
    const el = dialogo.current;
    if (!el) return;
    el.showModal();
    return () => el.close();
  }, [personal]);
  useEffect(() => {
    if (destino || personal !== null) return;
    const el = dialogo.current;
    if (mes) {
      el.scrollTop = 0;
      volver.current?.focus({ preventScroll: true });
    } else if (ultimo) {
      el.scrollTop = ultimo.y;
      const boton = [...el.querySelectorAll('[data-id]')].find((item) => item.dataset.id === ultimo.id)?.querySelector('button');
      (boton ?? el.querySelector('.escribir'))?.focus({ preventScroll: true });
    }
  }, [mes, destino, personal, ultimo]);

  function abrir(c) {
    recordar({ ...c, y: dialogo.current.scrollTop });
    if (!c.mes) return seleccionar(c.personal);
    if (c.pendiente) correo.leer();
    setMes(c.mes);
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

  if (personal !== null) return <Futuro correo={{...correo, seleccion: personal, cerrar: () => seleccionar(null), desdeBandeja: true}} />;
  const error = guardar.status === 'error' && <p role="alert">No se pudo guardar la estrella. <button type="button" onClick={guardar.retry}>Reintentar</button></p>;
  return (
    <dialog
      ref={dialogo}
      className="lua-dialog"
      aria-label="Bandeja del correo"
      data-escape-local="open"
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
    >

      {!mes ? (
        <Bandeja correo={correo} datos={datos} tab={tab} cambiar={(i) => { recordar(null); cambiar(i); }} abrir={abrir} ultimo={ultimo}
          estrella={estrella} years={years} actual={actual} setYear={setYear} solo={solo} setSolo={setSolo} favorita={favorita} cerrar={cerrar} error={error} />
      ) : (
        <div className="libo-archivo" inert={Boolean(destino)}>
          <header>
            <small>✦ CORREO DEL BARRIO</small>
            <h1>Cartas de Libo</h1>
            <img src="/assets/correo/lua.webp" alt="Lúa" />
            <button type="button" className="salir" aria-label="Cerrar la carta" onClick={cerrar}>
              ×
            </button>
          </header>
          {error}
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
              ‹　Volver al correo
            </button>
        </div>
      )}
      {destino && <MonthExport summary={resumen} etiqueta={carta.etiqueta} destino={destino} onClose={() => setDestino(null)} />}
    </dialog>
  );
}
