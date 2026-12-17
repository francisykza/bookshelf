import { useEffect, useRef, useState } from 'react';
import { useLibrary } from '../../state/useLibrary';
import { parseDay } from '../../domain/dates';
import { monthSummary, shiftMonth } from '../../domain/monthSummary';
import { MonthExport } from '../monthBooks/MonthExport';
import { useAtras } from '../../hooks/useAtras';

export default function Carta({ correo }) {
  const { state } = useLibrary();
  const [resumen] = useState(() => monthSummary({ books: state.books, log: state.progress.readingLog, notes: state.progress.monthNotes }, correo.mes));
  const [abierta, setAbierta] = useState(false);
  const [destino, setDestino] = useState(null);
  const postal = Boolean(destino);
  const [saliendo, setSaliendo] = useState(false);
  const dialogo = useRef(null),
    ver = useRef(null),
    abrir = useRef(null);
  const fecha = parseDay(correo.mes + '-01');
  const mes = fecha.toLocaleDateString('es-ES', { month: 'long' });
  const envio = parseDay(shiftMonth(correo.mes, 1) + '-01').toLocaleDateString('es-ES', { dateStyle: 'long' });
  const etiqueta = mes[0].toUpperCase() + mes.slice(1) + ' ' + fecha.getFullYear();
  const cifras = [
    ['Libros', resumen.finishedCount],
    ['Sesiones', resumen.sessions],
    ['Páginas', resumen.pages],
    ['Días', resumen.days],
  ];
  useAtras(postal, () => setDestino(null));
  useEffect(() => {
    const el = dialogo.current;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (postal) return;
    dialogo.current.scrollTop = 0;
    (abierta ? ver : abrir).current?.focus({ preventScroll: true });
  }, [abierta, postal]);
  const leer = () => {
    correo.leer();
    setAbierta(true);
  };
  function cerrar() {
    if (postal) {
      setDestino(null);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) correo.cerrar();
    else setSaliendo(true);
  }
  useEffect(() => {
    if (!saliendo) return;
    const t = setTimeout(correo.cerrar, 290);
    return () => clearTimeout(t);
  }, [saliendo, correo.cerrar]);
  return (
    <dialog
      className="lua-dialog"
      ref={dialogo}
      aria-label="Correo del barrio"
      data-escape-local="open"
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
    >
      <div className="lua-carta" data-abierta={abierta} data-salida={saliendo} inert={postal}>
        <header>
          <small>✦　Libotown　✦</small>
          <h1>Correo del barrio</h1>
          <button type="button" className="lua-cerrar" aria-label="Volver al piso" onClick={cerrar}>
            ×
          </button>
        </header>
        <figure>
          <img alt="Lúa trae un sobre al puerto" width="960" height="1440" src="/assets/correo/mensajera.webp" />
          {!abierta && (
            <>
              <div>Hay una carta para ti</div>
              <button type="button" className="lua-lacre" aria-label="Romper el lacre" onClick={leer} />
            </>
          )}
        </figure>
        {!abierta ? (
          <footer>
            <button type="button" className="action" ref={abrir} onClick={leer}>
              ✦　Abrir la carta　✦
            </button>
            <span>De Libo　·　{envio}</span>
          </footer>
        ) : (
          <>
            <article>
              <small>✦　Desde el puerto　✦</small>
              <h2>Tu {mes} en libros</h2>
              <p>¡Hola desde el barrio!</p>
              <p>
                {resumen.hasActivity
                  ? 'Anoche, mientras apagaba las luces del puerto, vi que en tu ventana aún quedaba una encendida.'
                  : 'Este mes no tengo lecturas anotadas. En el puerto siempre habrá una luz encendida para cuando quieras volver.'}
              </p>
              <section>
                {cifras.map(([label, n]) => (
                  <div key={label}>
                    <b>{n.toLocaleString('es-ES', { useGrouping: 'always' })}</b>
                    {label}
                  </div>
                ))}
              </section>
              <p>
                {resumen.hasActivity
                  ? 'He guardado tus lecturas de ' + mes + ' en una postal. ¿La abrimos juntos?'
                  : 'También los meses tranquilos tienen su postal.'}
              </p>
              <em>Con cariño, Libo</em>
              <button type="button" className="action" ref={ver} onClick={() => setDestino(dialogo.current)}>
                Ver mi postal　›
              </button>
            </article>
            <button type="button" className="lua-volver" onClick={() => setAbierta(false)}>
              ‹　Volver al sobre
            </button>
          </>
        )}
      </div>
      {postal && <MonthExport summary={resumen} etiqueta={etiqueta} destino={destino} onClose={() => setDestino(null)} />}
    </dialog>
  );
}
