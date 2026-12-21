import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Eye,
  Feather,
  LockKeyhole,
  Minus,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { Cover } from '../../../components/shelf/BookItem';
import { modales } from '../../../components/ui/modalesAbiertos';
import { filterLibrary } from '../../../domain/library';
import { useAtras } from '../../../hooks/useAtras';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { COLLECTION_MAX, PHRASE_MAX, collectionPayload } from '../huellas';
import './editorColeccion.css';

function Ventana({ titulo, volver, pequena = false, children }) {
  const ref = useRef(null);
  useAtras(true, volver);
  useLayoutEffect(() => {
    const d = ref.current;
    const quitar = modales.abrir();
    d.showModal();
    return () => {
      d.close();
      quitar();
    };
  }, []);
  return createPortal(
    <dialog
      className={pequena ? 'ce ce-campo' : 'ce'}
      aria-label={titulo}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        volver();
      }}
    >
      {children}
    </dialog>,
    document.body,
  );
}

function Selector({ books, items, volver, confirmar }) {
  const [buscar, consulta] = useState('');
  const [limite, ampliar] = useState(40);
  const [elegidos, elegir] = useState(items);
  const ordenados = useMemo(() => [...books].sort((a, b) => a.title.localeCompare(b.title, 'es')), [books]);
  const resultados = useMemo(() => filterLibrary(ordenados, { query: buscar }), [ordenados, buscar]);
  const rejilla = useRef(null);
  const [reciente, destacar] = useState(null);
  function marcar(id, activo) {
    destacar(activo ? null : id);
    if (activo) elegir(elegidos.filter((item) => item.id !== id));
    else if (elegidos.length < COLLECTION_MAX) elegir([...elegidos, items.find((i) => i.id === id) ?? { id, phrase: '' }]);
  }
  return (
    <Ventana titulo="Añadir libros" volver={volver}>
      <header>
        <nav>
          <button onClick={volver}>
            <ChevronLeft /> Volver
          </button>
        </nav>
        <h2>Añadir libros</h2>
        <div className="ce-tag">Elige las portadas de tu biblioteca</div>
      </header>
      <section>
        <label className="ce-search">
          <Search />
          <input
            type="search"
            aria-label="Buscar en mi biblioteca"
            placeholder="Título, autor o ISBN"
            value={buscar}
            onChange={(e) => {
              destacar(null);
              consulta(e.target.value);
              ampliar(40);
              rejilla.current.scrollTop = 0;
            }}
          />
        </label>
        <div className="line">
          <h2>Mi biblioteca</h2>
          <span className="num" role="status">
            {elegidos.length} de {COLLECTION_MAX}
          </span>
        </div>
        {elegidos.length === COLLECTION_MAX && <p className="hint">Colección completa. Desmarca un libro para elegir otro.</p>}
        <div ref={rejilla} className="ce-grid">
          {resultados.slice(0, limite).map((b) => {
            const activo = elegidos.some((i) => i.id === b.id);
            return (
              <button
                key={b.id}
                className={reciente === b.id ? 'tile reciente' : 'tile'}
                aria-label={b.title + ', ' + b.author}
                aria-pressed={activo}
                disabled={!activo && elegidos.length >= COLLECTION_MAX}
                onClick={() => marcar(b.id, activo)}
              >
                <span className="ce-cover">
                  <Cover book={b} reuse />
                </span>
                <b>{activo ? <Check /> : <Plus />}</b>
                <small>{b.author}</small>
              </button>
            );
          })}
          {!resultados.length && <p className="hint">No hay coincidencias.</p>}
          {resultados.length > limite && (
            <button className="add" onClick={() => ampliar(limite + 40)}>
              Mostrar más libros
            </button>
          )}
        </div>
      </section>
      <footer>
        <button className="cancel" onClick={volver}>
          Cancelar
        </button>
        <button className="save" onClick={() => confirmar(elegidos)}>
          <Check />
          Confirmar selección
        </button>
      </footer>
    </Ventana>
  );
}

function Detalle({ campo, volver, aplicar, retirar }) {
  const [valor, cambiar] = useState(campo.valor);
  const visibilidad = campo.tipo === 'visible';
  const titulo = campo.tipo === 'title';
  return (
    <Ventana pequena titulo={campo.titulo} volver={volver}>
      <h2>{campo.titulo}</h2>
      {visibilidad ? (
        <label>
          <input type="checkbox" checked={valor} onChange={(e) => cambiar(e.target.checked)} />
          Mostrarla en mi rincón
        </label>
      ) : titulo ? (
        <input aria-label="Título" value={valor} placeholder="Nombre de la colección" maxLength={80} onChange={(e) => cambiar(e.target.value)} />
      ) : (
        <textarea
          aria-label={campo.tipo === 'phrase' ? 'Frase del libro' : 'Dedicatoria'}
          placeholder={campo.tipo === 'phrase' ? 'Frase del libro (opcional)' : 'Dedicatoria (opcional)'}
          maxLength={campo.tipo === 'phrase' ? PHRASE_MAX : 300}
          rows={3}
          value={valor}
          onChange={(e) => cambiar(e.target.value)}
        />
      )}
      <button className="save" disabled={titulo && !valor.trim()} onClick={() => aplicar(titulo ? valor.trim() : valor)}>
        Listo
      </button>
      {campo.tipo === 'phrase' && (
        <button onClick={retirar}>
          <Minus />
          Quitar de la colección
        </button>
      )}
      <button onClick={volver}>Cancelar</button>
    </Ventana>
  );
}

export function EditorColeccion({ original, books, cancelar, guardar }) {
  const [form, setForm] = useState(() => ({
    title: original.title,
    dedication: original.dedication ?? '',
    visible: original.visible,
    items: original.books.map((b) => ({ id: b.id, phrase: b.phrase ?? '' })),
  }));
  const [campo, abrir] = useState(null);
  const [ordenando, ordenar] = useState(false);
  const [ocupado, esperar] = useState(false);
  const [error, fallo] = useState('');
  const indice = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);
  const ausente = form.items.some((i) => !indice.has(i.id));
  const filas = useRef(null);
  const posiciones = useRef(null);
  const reducido = useReducedMotion();
  const volver = () => abrir(null);
  const salir = () => {
    if (ocupado) return false;
    cancelar();
  };
  const actualizar = (patch) => {
    setForm({ ...form, ...patch });
    fallo('');
    volver();
  };
  const editar = (tipo, titulo) => abrir({ tipo, titulo, valor: form[tipo] });
  const titulo = original.id ? 'Editar colección' : 'Crear colección';

  function mover(i, paso) {
    if (!reducido) posiciones.current = new Map(Array.from(filas.current.children, (el) => [el, el.getBoundingClientRect().top]));
    const items = [...form.items];
    items.splice(i + paso, 0, ...items.splice(i, 1));
    actualizar({ items });
  }
  useLayoutEffect(() => {
    if (!posiciones.current) return;
    for (const [el, top] of posiciones.current) {
      const delta = top - el.getBoundingClientRect().top;
      if (delta && !reducido) el.animate([{ transform: 'translateY(' + delta + 'px)' }, { transform: 'translateY(0)' }], { duration: 260, easing: 'ease-out' });
    }
    posiciones.current = null;
  }, [form.items, reducido]);

  async function enviar() {
    if (ocupado || ausente) return;
    const { errors, payload } = collectionPayload({ ...form, books });
    if (errors.title) {
      editar('title', 'Nombre de la colección');
      return;
    }
    if (errors.books) {
      fallo(errors.books);
      return;
    }
    esperar(true);
    try {
      await guardar(original.id, payload);
    } catch (e) {
      fallo(e.message || 'No se pudo guardar. Inténtalo otra vez.');
      esperar(false);
    }
  }
  return (
    <Ventana titulo={titulo} volver={salir}>
      <header>
        <nav>
          {titulo.toUpperCase()}
          <button disabled={ocupado} aria-label="Cancelar edición" onClick={salir}>
            <X />
          </button>
        </nav>
        <button className="ce-name" disabled={ocupado} aria-label="Editar nombre" onClick={() => editar('title', 'Nombre de la colección')}>
          {form.title || 'Ponle un nombre'}
          <Pencil />
        </button>
        <div className="ce-tag">
          {form.visible ? (
            <>
              <Eye />
              En mi rincón
            </>
          ) : (
            <>
              <LockKeyhole />
              Privada
            </>
          )}
        </div>
      </header>
      <section inert={ocupado}>
        <div className="line">
          <h2>Libros</h2>
          <span className="num">
            {form.items.length} / {COLLECTION_MAX}
          </span>
          {form.items.length > 1 && (
            <button onClick={() => ordenar(!ordenando)}>
              {ordenando ? (
                <>
                  <Check />
                  Listo
                </>
              ) : (
                <>
                  <ArrowDownUp />
                  Ordenar
                </>
              )}
            </button>
          )}
        </div>
        {ordenando && <p className="hint">Las tres primeras portadas aparecerán en tu colección.</p>}
        {ausente && <p role="alert">Hay libros que ya no están en tu biblioteca. Retíralos de la colección para guardar.</p>}
        <div ref={filas}>
          {form.items.map((item, i) => {
            const b = indice.get(item.id) ?? original.books.find((x) => x.id === item.id) ?? { id: item.id, title: 'Libro ausente' };
            const opciones = () => abrir({ tipo: 'phrase', titulo: b.title, id: item.id, valor: item.phrase });
            return (
              <div key={item.id} className="row">
                <span className="mini" aria-hidden="true">
                  <span className="ce-cover">
                    <Cover book={b} reuse />
                  </span>
                  <b>{i + 1}</b>
                </span>
                <button className="data" onClick={opciones}>
                  <strong>{b.title}</strong>
                  <small>{indice.has(item.id) ? b.author : 'Ausente de la biblioteca'}</small>
                  {item.phrase && <i>{item.phrase}</i>}
                </button>
                {ordenando ? (
                  <>
                    <button className="move" disabled={!i} aria-label={'Subir ' + b.title} onClick={() => mover(i, -1)}>
                      <ArrowUp />
                    </button>
                    <button className="move" disabled={i === form.items.length - 1} aria-label={'Bajar ' + b.title} onClick={() => mover(i, 1)}>
                      <ArrowDown />
                    </button>
                  </>
                ) : (
                  <button className="more" aria-label={'Opciones de ' + b.title} onClick={opciones}>
                    <Ellipsis />
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <button className="add" onClick={() => abrir({ tipo: 'libros' })}>
          <Plus />
          Añadir libros
        </button>
        <button className="choice" onClick={() => editar('dedication', 'Dedicatoria')}>
          <Feather />
          Dedicatoria <span>{form.dedication ? 'Editar' : 'Opcional'}</span>
          <ChevronRight />
        </button>
        <button className="choice" onClick={() => editar('visible', 'Visibilidad')}>
          {form.visible ? <Eye /> : <LockKeyhole />}Visibilidad <span>{form.visible ? 'En mi rincón' : 'Privada'}</span>
          <ChevronRight />
        </button>
      </section>
      {error && <p role="alert">{error}</p>}
      <footer>
        <button className="cancel" disabled={ocupado} onClick={salir}>
          Cancelar
        </button>
        <button className="save" disabled={ocupado || ausente || !form.items.length} onClick={enviar}>
          <Check />
          {ocupado ? 'Guardando…' : 'Guardar colección'}
        </button>
      </footer>
      {campo?.tipo === 'libros' ? (
        <Selector books={books} items={form.items} volver={volver} confirmar={(items) => actualizar({ items })} />
      ) : (
        campo && (
          <Detalle
            campo={campo}
            volver={volver}
            retirar={() => actualizar({ items: form.items.filter((i) => i.id !== campo.id) })}
            aplicar={(valor) =>
              actualizar(
                campo.tipo === 'phrase' ? { items: form.items.map((i) => (i.id === campo.id ? { ...i, phrase: valor } : i)) } : { [campo.tipo]: valor },
              )
            }
          />
        )
      )}
    </Ventana>
  );
}
