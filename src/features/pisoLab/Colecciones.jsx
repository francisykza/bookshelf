import { useEffect, useMemo, useRef } from 'react';
import { Cover } from '../../components/shelf/BookItem';
import { cycles } from '../../domain/monthSummary';
import { useAtras } from '../../hooks/useAtras';
import { CollectionsEditor } from '../social/components/HuellasEditor';
import './colecciones.css';

const paisajes = [
  ['verano-noche', '#103e4e'],
  ['otono-dia', '#74331e'],
  ['primavera-dia', '#214d3d'],
  ['invierno-noche', '#3d3860'],
];
const angulos = [[0], [-8, 8], [-10, 9, -2]];

function Tarjeta({ c, indice, editar, elegir }) {
  const [imagen, tinta] = paisajes[Array.from(c.id).reduce((n, l) => n + l.codePointAt(0), 0) % paisajes.length];
  const portadas = c.books.slice(0, 3);
  const leidos = c.books.filter((item) => {
    const b = indice.get(item.id);
    return b && cycles(b).length > 0;
  }).length;
  return (
    <div className="pc-card" style={{ '--ink': tinta, '--img': 'url(/assets/library/calendario-266/' + imagen + '.webp)' }}>
      <button className="pc-elegir" type="button" onClick={() => elegir(c)}>
        <span className="pc-spines" aria-hidden="true">
          {portadas.map((b, j) => (
            <span
              className="pc-tomo"
              key={b.id}
              style={{
                '--offset': (portadas.length === 2 ? [6, 31] : [2, 38, 21])[j] + 'px',
                '--angle': angulos[portadas.length - 1][j] + 'deg',
                '--turno': j * 70 + 'ms',
              }}
            >
              <Cover book={indice.get(b.id) ?? b} reuse />
            </span>
          ))}
        </span>
        <span>
          <small>{c.visible ? 'EN MI RINCÓN' : 'PRIVADA'}</small>
          <strong>{c.title}</strong>
          <em>
            {leidos} de {c.books.length} {c.books.length === 1 ? 'leído' : 'leídos'}
          </em>
          <span className="rail">
            <b style={{ width: (100 * leidos) / c.books.length + '%' }} />
          </span>
        </span>
        <i aria-hidden="true">›</i>
      </button>
      <button type="button" className="pc-editar" aria-label={'Editar ' + c.title} onClick={() => editar(c)}>
        Editar
      </button>
    </div>
  );
}

export default function Colecciones({ books, cerrar, elegir, guardada }) {
  const ref = useRef(null);
  const indice = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);
  useAtras(true, cerrar);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  const inicio = () => {
    ref.current?.scrollTo(0, 0);
  };
  return (
    <dialog
      ref={ref}
      className="pc-sheet"
      aria-labelledby="collections-title"
      data-escape-local="open"
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
    >
      <header>
        <small>MI BIBLIOTECA</small>
        <h2 id="collections-title">Mis colecciones</h2>
        <button type="button" aria-label="Cerrar colecciones" onClick={cerrar}>
          ×
        </button>
      </header>
      <CollectionsEditor
        panel={{
          inicio,
          guardada: (c) => {
            inicio();
            guardada(c);
          },
          lista: (list, editar) => (
            <>
              <div className="pc-list">
                {list.map((c) => (
                  <Tarjeta key={c.id} c={c} indice={indice} editar={editar} elegir={elegir} />
                ))}
              </div>
              <footer>
                <button type="button" onClick={() => editar(null)}>
                  ＋ Crear colección
                </button>
                <span>Las nuevas colecciones empiezan siendo privadas.</span>
              </footer>
            </>
          ),
        }}
      />
    </dialog>
  );
}
