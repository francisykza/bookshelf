import { useEffect, useRef, useState } from 'react';
import { useLibrary } from '../../state/useLibrary';
import { currentBook } from '../../domain/books';
import { dayKey, parseDay } from '../../domain/dates';
import { useConfirmedSave } from '../../components/book/Annotations';
import { cartasValidas, entregaDesde } from './cartasFuturas';
import './futuro.css';

const fecha = (dia, corta = false) => parseDay(dia).toLocaleDateString('es-ES', { dateStyle: corta ? 'medium' : 'long' });
export default function Futuro({ correo }) {
  const { state, actions } = useLibrary();
  const lista = cartasValidas(state.progress.futureLetters);
  const libro = currentBook(state.books, state.settings)?.title || '';
  const [texto, escribir] = useState('');
  const [meses, elegir] = useState(6);
  const [id, seleccionar] = useState(correo.seleccion);
  const [vista, ver] = useState(id ? 'sobre' : 'escribir');
  const carta = lista.find((c) => c.id === id);
  const hoy = correo.hoy;
  const entrega = entregaDesde(hoy, meses);
  const dialogo = useRef(null);
  const guardar = useConfirmedSave(({ id, lectura }) => lista.some((c) => c.id === id && (!lectura || c.leida)));
  const ocupado = guardar.status === 'saving' || guardar.status === 'error';
  useEffect(() => {
    const el = dialogo.current;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    dialogo.current.scrollTop = 0;
    dialogo.current.querySelector('h1')?.focus({ preventScroll: true });
  }, [vista]);
  function sellar() {
    if (!texto.trim() || ocupado) return;
    const dia = dayKey();
    const nueva = { id: crypto.randomUUID(), texto: texto.trim(), fecha: dia, libro, entrega: entregaDesde(dia, meses) };
    guardar.save(
      () => actions.sellarCarta(nueva),
      { id: nueva.id },
      () => {
        seleccionar(nueva.id);
        escribir('');
        ver('sellada');
      },
    );
  }
  function abrir() {
    if (!carta || carta.entrega > hoy || ocupado) return;
    guardar.save(
      () => actions.abrirCarta(id),
      { id, lectura: true },
      () => ver('leer'),
    );
  }
  const papel = (dia, titulo, contenido) => (
    <article>
      <div className="datos">
        <small>{fecha(dia, true)}</small>
        {titulo && <small>✦ Leyendo {titulo}</small>}
      </div>
      <h2>Querido yo del futuro,</h2>
      {contenido}
      <footer>
        <span>{vista === 'escribir' ? texto.length + ' / 400' : '✦ Libotown'}</span>
        <i>Con cariño, yo</i>
      </footer>
    </article>
  );
  const sobre = (
    <aside aria-hidden="true">
      <b>✦</b>
    </aside>
  );
  return (
    <dialog
      ref={dialogo}
      aria-label="Una carta al futuro"
      className="lua-dialog"
      onCancel={(e) => {
        e.preventDefault();
        correo.cerrar();
      }}
    >
      <div className="lua-futuro">
        <nav>
          CORREO DEL BARRIO{' '}
          <button type="button" onClick={correo.cerrar} aria-label="Cerrar carta">
            ×
          </button>
        </nav>
        <header>
          <small>LIBOTOWN · LÚA</small>
          <h1 tabIndex={-1}>
            Una carta
            <br />
            al futuro
          </h1>
          <img alt="" src="/assets/correo/lua.webp" />
        </header>
        {guardar.status === 'error' && (
          <p role="alert">
            No se pudo guardar en el dispositivo. <button onClick={guardar.retry}>Reintentar</button>
          </p>
        )}
        {vista === 'escribir' ? (
          <>
            {papel(
              hoy,
              libro,
              <textarea
                aria-label="Tu mensaje"
                placeholder="¿Qué te gustaría recordar de hoy?"
                maxLength={400}
                value={texto}
                disabled={ocupado}
                onChange={(e) => escribir(e.target.value)}
              />,
            )}
            <h3>¿Cuándo te la trae Lúa?</h3>
            <div className="row">
              {[1, 6, 12].map((n, i) => (
                <button key={n} disabled={ocupado} aria-pressed={meses === n} onClick={() => elegir(n)}>
                  {['1 mes', '6 meses', '1 año'][i]}
                </button>
              ))}
            </div>
            <p aria-live="polite">
              El <strong>{fecha(entrega)}</strong>
            </p>
            <button className="gold" disabled={!texto.trim() || ocupado} onClick={sellar}>
              ✦　Sellar mi carta
            </button>
            {!!lista.length && (
              <>
                <h3>Mis cartas</h3>
                {lista
                  .slice()
                  .sort((a, b) => b.entrega.localeCompare(a.entrega))
                  .map((c) => (
                    <button
                      key={c.id}
                      className="fila"
                      disabled={ocupado || c.entrega > hoy}
                      onClick={() => {
                        seleccionar(c.id);
                        ver(c.leida ? 'archivo' : 'sobre');
                      }}
                    >
                      {c.entrega > hoy ? 'Sellada' : c.leida ? 'Volver a leer' : 'Abrir'} · {fecha(c.entrega)}
                    </button>
                  ))}
              </>
            )}
          </>
        ) : !carta ? (
          <p>Esta carta ya no está disponible.</p>
        ) : vista === 'sellada' ? (
          <section className="sellando">
            <h2>En las alas de Lúa</h2>
            {sobre}
            <small>ENTREGA EN LIBOTOWN</small>
            <h2>{fecha(carta.entrega)}</h2>
            <p>Cuando vuelvas a tu piso a partir de ese día, Lúa te esperará en la ventana.</p>
            <button onClick={correo.cerrar}>Volver al piso</button>
          </section>
        ) : carta.entrega > hoy ? (
          <p>Tu carta sigue sellada hasta el {fecha(carta.entrega)}.</p>
        ) : vista === 'sobre' ? (
          <section>
            <h2>Una carta de tu pasado</h2>
            {sobre}
            <p>La escribiste el {fecha(carta.fecha)}</p>
            <button className="gold" disabled={ocupado} onClick={abrir}>
              Abrir mi carta
            </button>
          </section>
        ) : (
          <div className={vista === 'leer' ? 'reencuentro' : ''}>
            {vista === 'leer' && sobre}
            {papel(carta.fecha, carta.libro, <div className="mensaje">{carta.texto}</div>)}
            <p>Entrega del {fecha(carta.entrega)}</p>
            <button className="gold" onClick={correo.cerrar}>
              Volver al piso
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
