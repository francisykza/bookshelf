import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { X, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { useAtras } from '../../hooks/useAtras';
import { modales } from '../ui/modalesAbiertos';
import { Cover } from '../shelf/BookItem';
import { useLuzBarrio } from '../book/useLuzBarrio';
import { cuaderno, textoDiario, textoLibro } from '../../domain/exportarNotas';
import './exportarNotas.css';

const formatos = [
  ['PDF', 'PDF', 'Cuaderno ilustrado para leer o imprimir.', 'Imprimir / Guardar PDF'],
  ['M↓', 'Markdown', 'Texto con formato para tu editor de notas.', 'Descargar .md'],
  ['TXT', 'Texto', 'Texto sencillo para cualquier dispositivo.', 'Descargar .txt'],
];

function Hoja({ libro }) {
  const color = libro.notas[0].color;
  return (
    <div className="paper">
      {color && <i className="nx-ribbon" style={{ background: color }} />}
      <h2>{libro.titulo}</h2>
      <small>{libro.autor}</small>
      {libro.notas.map((n, i) => (
        <div key={i} className="entry" style={{ '--tinta': n.color ?? '#bfa470', '--ink': n.tinta ?? '#664829' }}>
          {n.meta && <small>{n.meta}</small>}
          <p>{n.texto}</p>
        </div>
      ))}
    </div>
  );
}
function descargar(libros, md) {
  const enlace = document.createElement('a');
  const contenido = new Blob([textoDiario(libros, md)], { type: (md ? 'text/markdown' : 'text/plain') + ';charset=utf-8' });
  enlace.download = 'Mi-diario.' + (md ? 'md' : 'txt');
  const url = URL.createObjectURL(contenido);
  enlace.href = url;
  document.body.append(enlace);
  try {
    enlace.click();
  } finally {
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
export default function ExportarNotas({ datos, cerrar }) {
  const { all, shown, withNotes, meanings, filtrada } = datos;
  const [scope, elegir] = useState(filtrada ? 'filtro' : 'todo');
  const [fmt, formato] = useState(0);
  // Tanto el botón como Ctrl+P necesitan el documento completo antes de que el navegador capture la página.
  const [imprimiendo, imprimir] = useState(false);
  useLayoutEffect(() => {
    const preparar = () => flushSync(() => imprimir(true));
    const liberar = () => imprimir(false);
    window.addEventListener('beforeprint', preparar);
    window.addEventListener('afterprint', liberar);
    return () => {
      window.removeEventListener('beforeprint', preparar);
      window.removeEventListener('afterprint', liberar);
    };
  }, []);
  const [opciones, cambiar] = useState({ pagina: true, fecha: true, categoria: true });
  const [preview, ver] = useState(false);
  const [indice, ir] = useState(0);
  const [error, fallo] = useState(false);
  const luz = useLuzBarrio();
  const ref = useRef(null);
  const atras = () => (preview ? ver(false) : cerrar());
  useAtras(true, cerrar);
  useAtras(preview, () => ver(false));
  useLayoutEffect(() => {
    const d = ref.current,
      soltar = modales.abrir();
    d.showModal();
    return () => {
      d.close();
      soltar();
    };
  }, []);
  useLayoutEffect(() => {
    const d = ref.current;
    d.scrollTop = 0;
    d.querySelector('header button').focus({ preventScroll: true });
  }, [preview, indice]);
  const filas = useMemo(
    () =>
      scope === 'filtro'
        ? shown
        : all
            .filter((n) => scope === 'todo' || 'libro-' + n.book.id === scope)
            .sort((a, b) => (b.quote.createdAt ?? '').localeCompare(a.quote.createdAt ?? '')),
    [scope, all, shown],
  );
  const libros = useMemo(() => cuaderno(filas, meanings, opciones), [filas, meanings, opciones]);
  const libro = libros[preview ? indice : 0];
  const muestra = preview
    ? libro
    : { ...libro, notas: [{ ...libro.notas[0], texto: libro.notas[0].texto.slice(0, 170) + (libro.notas[0].texto.length > 170 ? '…' : '') }] };
  const total = filas.length + (filas.length === 1 ? ' nota' : ' notas');
  function guardar() {
    fallo(false);
    try {
      if (fmt === 0) window.print();
      else descargar(libros, fmt === 1);
    } catch {
      fallo(true);
    }
  }
  return createPortal(
    <>
      <dialog
        className="nx"
        data-luz={luz}
        ref={ref}
        aria-labelledby="nx-title"
        onCancel={(e) => {
          e.preventDefault();
          atras();
        }}
      >
        <header>
          {preview ? (
            <button className="back" onClick={() => ver(false)}>
              <ChevronLeft /> EXPORTACIÓN
            </button>
          ) : (
            <small>MI DIARIO</small>
          )}
          <button className="close" aria-label="Cerrar exportación" onClick={cerrar}>
            <X />
          </button>
          <h1 id="nx-title">
            {preview ? (
              'Vista previa'
            ) : (
              <>
                Exportar
                <br />
                notas y citas
              </>
            )}
          </h1>
        </header>
        <section className={preview ? 'pages' : ''}>
          {!preview && (
            <>
              <h2>¿Qué quieres guardar?</h2>
              <div className="pick">
                <span className="nx-cover" aria-hidden="true">
                  {libros.length === 1 ? <Cover book={filas[0].book} reuse /> : 'Mi diario'}
                </span>
                <div>
                  <b>{scope === 'filtro' ? 'Selección actual' : scope === 'todo' ? 'Todos los libros' : libro.titulo}</b>
                  <small>
                    {total} · {libros.length === 1 ? (scope === 'filtro' ? libro.titulo : libro.autor) : libros.length + ' libros'}
                  </small>
                </div>
                <ChevronDown className="chev" />
                <select aria-label="Selección de notas" value={scope} onChange={(e) => elegir(e.target.value)}>
                  {filtrada && <option value="filtro">Selección actual · {shown.length}</option>}
                  <option value="todo">Todos los libros · {all.length}</option>
                  {withNotes.map((b) => (
                    <option key={b.id} value={'libro-' + b.id}>
                      {b.title} · {b.author} ({b.quotes.length})
                    </option>
                  ))}
                </select>
              </div>
              <h2>Formato</h2>
              <div className="formats">
                {formatos.map(([icon, name], i) => (
                  <button key={name} aria-pressed={fmt === i} onClick={() => formato(i)}>
                    <i aria-hidden="true" className="doc">
                      {icon}
                    </i>
                    {name}
                  </button>
                ))}
              </div>
              <p className="muted">{formatos[fmt][2]}</p>
              <div className="options">
                {[
                  ['pagina', 'Página'],
                  ['fecha', 'Fecha'],
                  ['categoria', 'Categoría'],
                ].map(([key, label]) => (
                  <label key={key}>
                    <input type="checkbox" checked={opciones[key]} onChange={(e) => cambiar({ ...opciones, [key]: e.target.checked })} />
                    {label}
                  </label>
                ))}
              </div>
            </>
          )}
          {fmt ? <pre className="paper">{textoLibro(muestra, fmt === 1)}</pre> : <Hoja key={preview + '-' + indice} libro={muestra} />}
          {preview ? (
            libros.length > 1 && (
              <div className="pager">
                <button aria-label="Anterior" disabled={!indice} onClick={() => ir(indice - 1)}>
                  <ChevronLeft />
                </button>
                Libro {indice + 1} de {libros.length}
                <button aria-label="Siguiente" disabled={indice === libros.length - 1} onClick={() => ir(indice + 1)}>
                  <ChevronRight />
                </button>
              </div>
            )
          ) : (
            <button
              className="previewLink"
              onClick={() => {
                ir(0);
                ver(true);
              }}
            >
              Vista previa completa <ChevronRight />
            </button>
          )}
        </section>
        {error && <p role="alert">No se pudo exportar. Prueba otro formato.</p>}
        <footer>
          <small role="status">{total}</small>
          <button className="primary" onClick={guardar}>
            {formatos[fmt][3]}
          </button>
        </footer>
      </dialog>
      {imprimiendo && fmt === 0 && (
        <div className="nx nx-print" data-luz={luz} aria-hidden="true">
          {libros.map((b, i) => (
            <article key={i}>
              <header>
                <small>LIBOTOWN · MI DIARIO</small>
                <h1>Notas y citas</h1>
              </header>
              <Hoja libro={b} />
              <aside>
                <span>Libotown · Mi cuaderno de lectura</span>
                <span>
                  Libro {i + 1} de {libros.length}
                </span>
              </aside>
            </article>
          ))}
        </div>
      )}
    </>,
    document.body,
  );
}
