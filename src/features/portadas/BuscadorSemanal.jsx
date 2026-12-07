// 1.223 · La búsqueda semanal de portadas, en marcha sola: un rato después de abrir la app, una vez al día y con conexión, busca
// la portada de su edición de unos pocos libros que no la tienen (buscarSemanal.js). Si pone alguna, lo dice con un aviso.
// No corre con el navegador automatizado (las pruebas no deben salir a Google Books) salvo que la prueba lo pida.
import { useEffect, useRef, useState } from 'react';
import { ToastNotification } from '../../components/ui';
import { watchCover } from '../../components/shelf/BookItem';
import { dayKey } from '../../domain/dates';
import { useLibrary } from '../../state/useLibrary';
import { buscarSemanal } from './buscarSemanal';
import './portadas.css';

const DIA = 'bookshelf:portadas-dia';
const PRUEBAS = 'bookshelf:portadas-semanal-pruebas';
const ESPERA_MS = 15000;

/** Lo que dice la portada al cargar: 'loaded' o 'failed' (si tarda, cuenta como que se ve: no se toca). */
const estado = (url) =>
  new Promise((ok) => {
    let parar = () => {};
    parar = watchCover(url, (e) => {
      if (e === 'loading') return;
      ok(e);
      queueMicrotask(() => parar());
    });
  });

export function textoAviso(puestas) {
  if (puestas.length === 1) return `Ya tiene portada: ${puestas[0].title}`;
  return `${puestas.length} libros ya tienen portada`;
}

export function BuscadorSemanal() {
  const { state, actions } = useLibrary();
  const libros = useRef(state.books);
  libros.current = state.books;
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    const pruebas = localStorage.getItem(PRUEBAS);
    if (navigator.webdriver && !pruebas) return undefined;
    if (localStorage.getItem(DIA) === dayKey()) return undefined;
    const ctl = new AbortController();
    const t = setTimeout(
      async () => {
        if (!navigator.onLine) return;
        localStorage.setItem(DIA, dayKey());
        const puestas = await buscarSemanal(libros.current, {
          signal: ctl.signal,
          sinPortada: async (b) => !b.cover || (await estado(b.cover)) === 'failed',
          carga: async (url) => (await estado(url)) === 'loaded',
        });
        if (ctl.signal.aborted || !puestas.length) return;
        for (const p of puestas) actions.updateBook(p.id, { cover: p.cover, coverOrigen: 'edicion', coverRuta: null });
        setAviso(textoAviso(puestas));
      },
      pruebas ? Number(pruebas) || 500 : ESPERA_MS,
    );
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
    // Una vez por arranque
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ToastNotification className="por-aviso" abierto={Boolean(aviso)} onCerrar={() => setAviso('')} duracion={6000}>
      {aviso}
    </ToastNotification>
  );
}
