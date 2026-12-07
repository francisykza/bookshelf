// 1.223 · «Portada» (Francisco, 7-12-2026; maqueta aprobada, qa-report/portadas-propuesta/): se abre desde «Buscar portada» de
// la ficha. Vuelve a buscar el libro en Google Books y Open Library y enseña lo que hay, primero la de su edición; si no hay
// nada, lo dice. Siempre se le puede hacer una foto (o elegirla de la galería) y encuadrarla. Lo elegido se guarda en el libro
// con su origen («edicion», «otra» o «foto»), y la foto que deja de usarse se borra del almacén.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, ModalShell } from '../../components/ui';
import { buscarPortadas } from '../../services/portadas';
import { borrarFoto, girarFoto, leerFoto, recortarFoto, subirFoto } from './fotoPortada';
import { girarMarco, marcoInicial, moverEsquina, moverMarco } from './recorte';
import './portadas.css';

const pix = (d, w = 10, h = 10, px = 20) => (
  <svg width={(px * w) / 10} height={(px * h) / 10} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true">
    <path fill="currentColor" d={d} />
  </svg>
);
export const ICONO_LUPA = pix('M3 1h3v1H3zM2 2h1v1H2zM6 2h1v1H6zM1 3h1v3H1zM7 3h1v3H7zM2 6h1v1H2zM6 6h1v1H6zM3 7h3v1H3zM7 7h1v1H7zM8 8h1v1H8z');
const CAMARA = pix('M4 1h3v1H4zM1 2h9v1H1zM0 3h1v5H0zM10 3h1v5h-1zM1 8h9v1H1zM4 4h3v1H4zM3 5h1v2H3zM7 5h1v2H7zM4 7h3v1H4zM8 3h1v1H8z', 11, 10, 22);
const GALERIA = pix('M0 1h10v1H0zM0 2h1v6H0zM9 2h1v6H9zM0 8h10v1H0zM6 3h1v1H6zM2 6h1v1H2zM3 5h1v1H3zM4 4h1v1H4zM5 5h1v1H5zM6 6h2v1H6z');
const GIRAR = pix('M3 1h4v1H3zM2 2h1v1H2zM7 2h1v1H7zM1 3h1v4H1zM8 3h1v2H8zM2 7h1v1H2zM3 8h4v1H3zM6 4h4v1H6zM7 5h2v1H7z');

/** El encuadre: la foto entera y el marco 2:3 encima, con sus cuatro esquinas. Todo se mide en píxeles de la foto. */
function Encuadre({ foto, marco, onMarco }) {
  const caja = useRef(null);
  const [escala, setEscala] = useState({ k: 1, x: 0, y: 0 });
  const arrastre = useRef(null);
  const src = useMemo(() => foto.toDataURL('image/jpeg', 0.85), [foto]);
  useEffect(() => {
    const medir = () => {
      const r = caja.current?.getBoundingClientRect();
      if (!r) return;
      const k = Math.min(r.width / foto.width, r.height / foto.height);
      setEscala({ k, x: (r.width - foto.width * k) / 2, y: (r.height - foto.height * k) / 2 });
    };
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [foto]);
  const empezar = (que) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    arrastre.current = { que, x: e.clientX, y: e.clientY, marco };
  };
  const mover = (e) => {
    const a = arrastre.current;
    if (!a) return;
    const dx = (e.clientX - a.x) / escala.k;
    const dy = (e.clientY - a.y) / escala.k;
    onMarco(a.que === 'marco' ? moverMarco(a.marco, dx, dy, foto.width, foto.height) : moverEsquina(a.marco, a.que, dx, dy, foto.width, foto.height));
  };
  const soltar = () => {
    arrastre.current = null;
  };
  const { k } = escala;
  return (
    <div ref={caja} className="por-encuadre" onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}>
      <img className="por-encuadre__foto" src={src} alt="" style={{ left: escala.x, top: escala.y, width: foto.width * k, height: foto.height * k }} />
      <div
        className="por-encuadre__marco"
        role="presentation"
        style={{ left: escala.x + marco.x * k, top: escala.y + marco.y * k, width: marco.w * k, height: marco.h * k }}
        onPointerDown={empezar('marco')}
        onPointerMove={mover}
        onPointerUp={soltar}
      >
        {['ni', 'ne', 'so', 'se'].map((q) => (
          <span key={q} className={`por-encuadre__esquina por-encuadre__esquina--${q}`} onPointerDown={empezar(q)} onPointerMove={mover} onPointerUp={soltar} />
        ))}
      </div>
    </div>
  );
}

/**
 * book: el libro; userId: la cuenta (sin ella no hay fotos); onGuardar(patch): guarda lo elegido en el libro; onCerrar.
 * `buscar` se puede cambiar en pruebas.
 */
export function PortadaHoja({ book, userId, onGuardar, onCerrar, buscar = buscarPortadas }) {
  const [fase, setFase] = useState('buscando');
  const [opciones, setOpciones] = useState([]);
  const [elegida, setElegida] = useState(null);
  const [foto, setFoto] = useState(null);
  const [marco, setMarco] = useState(null);
  const [error, setError] = useState('');
  const camara = useRef(null);
  const galeria = useRef(null);
  const vivo = useRef(true);

  useEffect(() => {
    vivo.current = true;
    const ctl = new AbortController();
    buscar(book, { signal: ctl.signal })
      .catch(() => [])
      .then((lista) => {
        if (ctl.signal.aborted) return;
        setOpciones(lista);
        setElegida(lista[0]?.url ?? null);
        setFase('elegir');
      });
    return () => {
      vivo.current = false;
      ctl.abort();
    };
    // Se busca una vez al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id]);

  // Una portada que no carga (o que es el píxel vacío de Open Library) se quita de la fila
  const quitar = (url) => {
    setOpciones((lista) => {
      const resto = lista.filter((o) => o.url !== url);
      setElegida((e) => (e === url ? (resto[0]?.url ?? null) : e));
      return resto;
    });
  };

  const guardar = (patch) => {
    if (book.coverRuta && book.coverRuta !== patch.coverRuta) borrarFoto(book.coverRuta);
    onGuardar({ coverRuta: null, ...patch });
  };

  const usarElegida = () => {
    const o = opciones.find((x) => x.url === elegida);
    if (o) guardar({ cover: o.url, coverOrigen: o.origen });
  };

  const abrirFoto = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    setError('');
    try {
      const c = await leerFoto(archivo);
      if (!vivo.current) return;
      setFoto(c);
      setMarco(marcoInicial(c.width, c.height));
      setFase('recortar');
    } catch (err) {
      setError(err?.message || 'No se ha podido abrir la foto.');
    }
  };

  const girar = () => {
    setMarco(girarMarco(marco, foto.width, foto.height));
    setFoto(girarFoto(foto));
  };

  const usarFoto = async () => {
    setFase('guardando');
    setError('');
    try {
      const blob = await recortarFoto(foto, marco);
      const { url, ruta } = await subirFoto({ userId, bookId: book.id, blob });
      if (!vivo.current) return;
      guardar({ cover: url, coverOrigen: 'foto', coverRuta: ruta });
    } catch (err) {
      if (!vivo.current) return;
      setError(err?.message || 'No se ha podido guardar la foto.');
      setFase('recortar');
    }
  };

  const botonesFoto = userId ? (
    <div className="por-botones">
      <Button variant="secondary" icono={CAMARA} onClick={() => camara.current?.click()}>
        Hacer foto
      </Button>
      <Button variant="secondary" icono={GALERIA} onClick={() => galeria.current?.click()}>
        De la galería
      </Button>
    </div>
  ) : (
    <p className="por-nota">Para hacerle una foto tienes que entrar con tu cuenta de Libotown.</p>
  );

  const recortando = fase === 'recortar' || fase === 'guardando';
  const conLista = fase === 'elegir' && opciones.length > 0;
  const pie = recortando ? (
    <div className="por-botones por-botones--recorte">
      <Button variant="secondary" disabled={fase === 'guardando'} onClick={() => galeria.current?.click()}>
        Otra foto
      </Button>
      <Button variant="secondary" className="por-girar" aria-label="Girar la foto" disabled={fase === 'guardando'} onClick={girar} icono={GIRAR} />
      <Button disabled={fase === 'guardando'} onClick={usarFoto}>
        {fase === 'guardando' ? 'Guardando…' : 'Usar esta foto'}
      </Button>
    </div>
  ) : conLista ? (
    <Button ancho disabled={!elegida} onClick={usarElegida}>
      Usar esta portada
    </Button>
  ) : null;

  return (
    <ModalShell abierto titulo={recortando ? 'Encuadra la portada' : 'Portada'} onCerrar={recortando && fase !== 'guardando' ? () => setFase('elegir') : onCerrar} etiquetaCerrar={recortando ? 'Volver' : 'Cerrar'} className={`por-hoja${recortando ? ' por-hoja--recorte' : ''}`} pie={pie}>
      <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={abrirFoto} data-portada-camara />
      <input ref={galeria} type="file" accept="image/*" hidden onChange={abrirFoto} data-portada-galeria />
      {fase === 'buscando' && (
        <p className="por-buscando" role="status">
          {ICONO_LUPA} Buscando <b>{book.title}</b> en Google Books y Open Library…
        </p>
      )}
      {conLista && (
        <>
          <p className="por-texto">
            {book.cover ? 'Estas son las portadas que hay de' : 'Al añadirlo no tenía portada. Hemos vuelto a buscar'} <b>{book.title}</b>
            {book.cover ? ':' : ' y hay estas:'}
          </p>
          <div className="por-fila" role="radiogroup" aria-label="Portadas encontradas">
            {opciones.map((o) => (
              <button key={o.url} type="button" role="radio" aria-checked={elegida === o.url} className="por-op" onClick={() => setElegida(o.url)}>
                <img src={o.url} alt="" referrerPolicy="no-referrer" onError={() => quitar(o.url)} onLoad={(e) => e.currentTarget.naturalWidth < 10 && quitar(o.url)} />
                <span className={`por-sello${o.origen === 'edicion' ? '' : ' por-sello--otra'}`}>{o.origen === 'edicion' ? 'Tu edición' : 'Otra edición'}</span>
                <small>{o.origen === 'edicion' ? 'mismo ISBN' : o.detalle || (o.fuente === 'google' ? 'Google Books' : 'Open Library')}</small>
              </button>
            ))}
          </div>
          {opciones.some((o) => o.origen !== 'edicion') && <p className="por-nota">Las de otra edición pueden no ser como la tuya: se quedan marcadas como «de otra edición».</p>}
          <div className="por-o">o hazle una foto a la tuya</div>
          {botonesFoto}
        </>
      )}
      {fase === 'elegir' && !opciones.length && (
        <>
          <div className="por-vacio">
            <span className="por-hueco">{ICONO_LUPA}</span>
            <p>
              Todavía no hay portada de <b>{book.title}</b> ni en Google Books ni en Open Library. Pasa mucho con los libros recién salidos.
            </p>
          </div>
          <div className="por-o">hazle una foto a la tuya</div>
          {botonesFoto}
          <p className="por-nota por-nota--fin">Mientras, la seguiremos buscando sola una vez a la semana. Si aparece la de tu edición, te la ponemos y te avisamos.</p>
        </>
      )}
      {recortando && foto && marco && (
        <>
          <Encuadre foto={foto} marco={marco} onMarco={setMarco} />
          <p className="por-nota por-nota--recorte">Arrastra el marco o sus esquinas. Se guarda pequeña, unos 70 KB.</p>
        </>
      )}
      {error && (
        <p className="por-error" role="alert">
          {error}
        </p>
      )}
    </ModalShell>
  );
}
