// El café-librería del bajo, 1.133 (encargo de Francisco del 14-11-2026; plan en docs/qa/cafe-libreria.md §16.3, bloque 2 de
// §16.6): el taller de la trastienda. Detrás de la barra, una puerta baja lleva al banco de don Celestino. Cada encargo es un
// libro que ha dejado un cliente, con sus daños (de 2 a 5 según el nivel), y cada daño se arregla con su gesto, su objeto y su
// sonido sobre el propio libro (`cafeTallerGestos.js`): la brocha, la goma de miga y el canto de la mano, la plegadera, la cola
// y la prensa, y el hierro con el pan de oro. Al final, el ex libris del taller en la guarda y la ficha «antes / después» en
// una cartulina sobre el banco. Las estrellas salen del mimo de cada daño y el servidor paga (`cafe_restaurar`). Sin reloj ni
// prisas: lo que se deja a medias se recuerda mientras la app sigue abierta. Con movimiento reducido o con el teclado, cada
// gesto se hace de una vez. Pilar no restaura.
// 1.228 (Francisco, 8-12-2026, «Sí, así»; §16.8): tres daños más (la página rasgada, el cuadernillo suelto y las esquinas
// rotas), el hallazgo que a veces aparece entre las páginas (en la ficha) y, desde el banco, la caja de los hallazgos y el
// libro del taller.
// 1.229 (entrega 3b, §16.4): el libro de un amigo. Si hay uno esperando, va al banco antes que el del cliente (salvo el primer
// encargo de todos, el que enseña don Celestino); se restaura igual, paga la mitad y vuelve a su dueño. Y desde el banco,
// «Mandar un libro a…»: uno de tus leídos al banco de un amigo que también tenga el taller.
import { useEffect, useMemo, useRef, useState } from 'react';
import { CELESTINO_FIN, CELESTINO_PRIMERA, CELESTINO_SIN, CLIENTES_TALLER, DANO, DANOS, EXLIBRIS, HALLAZGOS, LIBROS_TALLER, estrellasTaller, hallazgoDe } from './cafeTaller';
import {
  CENTRO_DESGARRO,
  COSIDO,
  DESGARRO,
  PLIEGUE,
  TIRA_INICIAL,
  crearGestoTaller,
  esquinasDe,
  gestosDano,
  letrasTapa,
  manchasDe,
  semillaEncargo,
  superficieDe,
} from './cafeTallerGestos';
import { pintarFicha, vistasDe } from './cafeTallerPintura';
import { AYUDA_PARADO_MS, ladoNota, verAyuda } from './cafeGestos';
import { crearSfxBarra } from './cafeSfx';
import { cargarAmigosTaller, cargarLibroTaller, errorCafe, mandarLibro, restaurarAmigo, restaurarEncargo } from './cafeService';
import { iconoHallazgo } from './cafeHallazgosArte';
import { DON_CELESTINO } from './cafeIconos';
import { PixelArt } from './PixelArt';
import { Pista } from './Pista';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const reloj = () => performance.now();
const minus = (s = '') => s.charAt(0).toLowerCase() + s.slice(1);
/** «de» delante de quién era el libro, con la contracción («del cartero del muelle», no «de el…»). */
const deQuien = (s = '') => (/^El /.test(s) ? `del ${s.slice(3)}` : `de ${minus(s)}`);
/** «a», «a y b», «a, b y c». */
const enLista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : (xs[0] ?? ''));

/**
 * Lo de cada gesto en el banco: la vista de la cámara, el libro abierto (1) o cerrado (0), si va a la prensa, la herramienta en
 * la mano (y la nota del golpe de madera al cogerla), la pista del dedo y el bucle que suena mientras se trabaja.
 */
const GESTO_T = {
  polvo: { vista: 'tapa', abre: 0, herramienta: 'brocha', tono: 330, pista: 'pasadas', bucle: 'brocha' },
  manchas: { vista: 'pliego', abre: 1, herramienta: 'goma', tono: 294, pista: 'circulos', bucle: 'goma' },
  arrugas: { vista: 'derecha', abre: 1, herramienta: 'plegadera', tono: 392, pista: 'vaiven-vertical', bucle: 'plegadera' },
  cola: { vista: 'lomo', abre: 0, herramienta: 'pincel', tono: 262, pista: 'vaiven-vertical', bucle: 'cola' },
  prensa: { vista: 'prensa', abre: 0, enPrensa: 1, herramienta: null, pista: 'giro', bucle: null },
  dorado: { vista: 'titulo', abre: 0, herramienta: 'hierro', tono: 440, pista: 'mantener', bucle: null },
  exlibris: { vista: 'izquierda', abre: 1, herramienta: 'sello', tono: 196, pista: 'mantener', bucle: null },
  // 1.228: la tira de papel japonés (luego el pincel del engrudo y el dedo), la aguja curva y la piel nueva
  desgarro: { vista: 'derecha', abre: 1, herramienta: 'tira', tono: 349, pista: 'arrastrar', bucle: null },
  coser: { vista: 'cosido', abre: 1, herramienta: 'aguja', tono: 523, pista: 'vaiven-vertical', bucle: 'hilo' },
  esquinas: { vista: 'tapa', abre: 0, herramienta: 'piel', tono: 196, pista: 'diagonal', bucle: null },
};
const BUCLES_T = ['brocha', 'goma', 'plegadera', 'cola', 'engrudo', 'dedo', 'hilo'];
/** Lo que suena al hacer un gesto de una vez (movimiento reducido o teclado), antes del «hecho». */
const ATAJO_SUENA = { polvo: ['moho'], manchas: ['migas'], arrugas: ['alisado', { ultima: true }], dorado: ['oro', { k: 4 }], esquinas: ['esquina', { k: 2 }] };
/** El bucle que suena en cada momento del gesto (la página rasgada cambia de herramienta: el pincel y luego el dedo). */
function bucleDe(s, tipo) {
  if (s.fase === 'barrer') return 'plegadera';
  if (tipo === 'desgarro') return { pincelar: 'engrudo', asentar: 'dedo' }[s.fase] ?? null;
  return GESTO_T[tipo].bucle;
}
/** La pista de cada momento del gesto. */
function pistaDe(tipo, g) {
  if (g?.fase === 'barrer') return 'barrer';
  if (tipo === 'desgarro' && g && g.fase !== 'colocar') return 'vaiven';
  if (tipo === 'coser' && g?.fase === 'tirar') return 'derecha-recta';
  return GESTO_T[tipo].pista;
}
/** ¿Aún no se ha empezado lo de ahora? (para enseñar la pista; los gestos de varios momentos, en cada uno) */
function sinEmpezarDe(g) {
  if (!g) return true;
  if (g.fase === 'barrer') return !(g.vista.barrido > 0);
  if (g.tipo === 'desgarro') {
    if (g.fase === 'colocar') return !g.pulsado;
    if (g.fase === 'pincelar') return !g.vista.engrudo.some((x) => x > 0);
    return !(g.vista.asentada > 0);
  }
  if (g.tipo === 'coser') return g.fase === 'tirar' ? !(g.vista.tension > 0) : !g.vista.orden.length;
  if (g.tipo === 'esquinas') return !g.pulsado && (g.vista.esquinas.find((e) => e.piel < 1)?.piel ?? 1) === 0;
  return !(g.progreso > 0);
}
/** Las marcas de la tira ya puesta y de la esquina de abajo (la pista va girada sobre ellas). */
const MARCA_TIRA = `pliego:${CENTRO_DESGARRO.u}:${CENTRO_DESGARRO.v}`;
const MARCA_ESQUINA = { arriba: 'tapa:0.84:0.1', abajo: 'tapa:0.84:0.9' };

/** Lo que se deja a medias, por encargo, mientras la app siga abierta: { i, mimo, hechas, colaMimo }. */
const A_MEDIAS = new Map();

/** Los pasos de un encargo, en el orden del banco (`DANOS`): cada daño con sus gestos y, al final, el ex libris. */
function pasosDe(encargo) {
  if (!encargo) return [];
  const out = [];
  for (const d of DANOS.filter((x) => encargo.danos.includes(x))) for (const tipo of gestosDano(d)) out.push({ dano: d, tipo });
  out.push({ dano: null, tipo: 'exlibris' });
  return out;
}

/** Dónde se apoya la herramienta antes de tocar: junto a lo que hay que arreglar. */
function poseInicial(tipo, encargo) {
  if (tipo === 'polvo') return { u: 0.7, v: 0.66, baja: 0 };
  if (tipo === 'manchas') {
    const m = manchasDe(semillaEncargo(encargo))[0];
    return { u: m.u, v: m.v, baja: 0 };
  }
  if (tipo === 'arrugas') return { u: PLIEGUE.a[0], v: PLIEGUE.a[1], baja: 0 };
  if (tipo === 'cola') return { u: 0.08, v: 0.12, baja: 0 };
  if (tipo === 'dorado') {
    const l = letrasTapa(encargo?.tapa ?? '')[0];
    return l ? { u: l.u, v: l.v + 0.08, baja: 0 } : null;
  }
  if (tipo === 'desgarro') return { ...TIRA_INICIAL, baja: 0 };
  if (tipo === 'coser') return { u: COSIDO.u + 0.04, v: COSIDO.v[0] - 0.06, baja: 0 };
  if (tipo === 'esquinas') return { u: 0.86, v: esquinasDe(semillaEncargo(encargo))[0] === 'arriba' ? 0.12 : 0.88, baja: 0 };
  return null;
}

/** La marca de la escena sobre la que va la pista (y la «!»): lo siguiente que hay que tocar. */
function marcaDe(tipo, g) {
  if (tipo === 'polvo') return 'tapa:0.58:0.52';
  if (tipo === 'manchas') {
    if (g?.fase === 'barrer') return 'pliego:0.5:0.55';
    const k = g ? g.vista.manchas.findIndex((m) => m.alfa > 0.05) : 0;
    return `mancha:${Math.max(0, k)}`;
  }
  if (tipo === 'arrugas') return 'pliegue';
  if (tipo === 'cola') return 'tapa:0.08:0.5';
  if (tipo === 'prensa') return 'husillo';
  if (tipo === 'dorado') {
    const k = g ? g.vista.oro.findIndex((o) => o < 1) : 0;
    return `letra:${Math.max(0, k)}`;
  }
  if (tipo === 'desgarro') {
    if (g && g.fase !== 'colocar') return MARCA_TIRA;
    const t = g?.vista.tira ?? TIRA_INICIAL;
    return `pliego:${t.u.toFixed(2)}:${t.v.toFixed(2)}`;
  }
  if (tipo === 'coser') {
    if (g?.fase === 'tirar') return `pliego:${COSIDO.u + 0.07}:${COSIDO.v[COSIDO.v.length - 1]}`;
    const k = g ? g.vista.puntadas.findIndex((x) => !x) : 0;
    return `pliego:${COSIDO.u}:${COSIDO.v[Math.max(0, k)]}`;
  }
  if (tipo === 'esquinas') {
    const e = g ? g.vista.esquinas.find((x) => x.piel < 1) : null;
    return MARCA_ESQUINA[e?.c ?? 'arriba'];
  }
  return 'guarda';
}

/** Lo que se pide en cada paso (y su cómo, en la notita junto al objeto). */
function ordenDe(paso, g) {
  if (!paso) return { orden: '', ayuda: '' };
  if (paso.tipo === 'exlibris') return EXLIBRIS;
  const d = DANO[paso.dano];
  if (paso.tipo === 'prensa') return { orden: d.prensa, ayuda: d.ayudaPrensa };
  if (paso.tipo === 'manchas' && g?.fase === 'barrer') return { orden: d.barrer, ayuda: d.ayudaBarrer };
  if (paso.tipo === 'desgarro' && g?.fase === 'pincelar') return { orden: d.pincelar, ayuda: d.ayudaPincelar };
  if (paso.tipo === 'desgarro' && g?.fase === 'asentar') return { orden: d.asentar, ayuda: d.ayudaAsentar };
  if (paso.tipo === 'coser' && g?.fase === 'tirar') return { orden: d.tirar, ayuda: d.ayudaTirar };
  return d;
}

/** Una fecha del servidor (`2026-12-08`), corta y en español. */
const fechaCorta = (dia) => {
  if (!dia) return '';
  const f = new Date(`${dia}T12:00:00`);
  return Number.isNaN(f.getTime()) ? dia : f.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
};

/**
 * 1.228: la caja de los hallazgos (los doce, con los que aún faltan en blanco; al tocar uno, lo que cuenta) y el libro del
 * taller (cada restauración: fecha, libro, de quién era, estrellas y hallazgo). `datos`, de `cargarLibroTaller` (undefined
 * mientras llega).
 */
function Cuaderno({ que, datos }) {
  const [visto, setVisto] = useState(null);
  if (datos === undefined) return <p className="cf3-cuaderno__vacio">Abriendo…</p>;
  if (que === 'caja') {
    const tiene = new Set(datos?.hallazgos ?? []);
    const h = visto != null ? HALLAZGOS[visto] : null;
    return (
      <div className="cf3-cuaderno" data-cuaderno="caja">
        <ul className="cf3-caja-hallazgos" aria-label={`La caja de los hallazgos: ${tiene.size} de ${HALLAZGOS.length}`}>
          {HALLAZGOS.map((x, k) => (
            <li key={x.id} data-tiene={tiene.has(k) ? 'true' : undefined}>
              {tiene.has(k) ? (
                <button type="button" className="cf3-caja-hallazgos__boton" aria-pressed={visto === k} onClick={() => setVisto(visto === k ? null : k)}>
                  <PixelArt icono={iconoHallazgo(x.id)} titulo={x.nombre} />
                </button>
              ) : (
                <span className="cf3-caja-hallazgos__hueco">
                  <span className="px-sr">Aún sin encontrar</span>
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="cf3-cuaderno__dice" aria-live="polite">
          {h ? (
            <>
              <b>{h.nombre}.</b> {h.dice}
            </>
          ) : tiene.size ? (
            'Toca uno para verlo de cerca.'
          ) : (
            'Aún está vacía. A veces, entre las páginas de un libro, aparece algo de su dueño.'
          )}
        </p>
      </div>
    );
  }
  const registro = datos?.registro ?? [];
  return (
    <div className="cf3-cuaderno" data-cuaderno="libro">
      {registro.length ? (
        <ol className="cf3-libro-taller" aria-label="El libro del taller">
          {registro.map((r) => {
            const h = r.amigo ? null : hallazgoDe(r.hallazgo);
            return (
              <li key={r.amigo ? `a${r.id}` : r.n} data-amigo={r.amigo ? 'true' : undefined}>
                <span className="cf3-libro-taller__fecha">{fechaCorta(r.dia)}</span>
                <span className="cf3-libro-taller__que">
                  <cite>{r.amigo ? r.titulo : LIBROS_TALLER[r.libro]?.titulo}</cite>
                  {/* 1.229: los de tus amigos, con su nombre tal cual */}
                  <span className="cf3-libro-taller__de"> · {r.amigo ? `de ${r.alias}` : deQuien(CLIENTES_TALLER[r.quien]?.quien)}</span>
                </span>
                <Estrellas n={r.estrellas} />
                {h && (
                  <span className="cf3-libro-taller__hallazgo">
                    <PixelArt icono={iconoHallazgo(h.id)} titulo={`Hallazgo: ${h.nombre.toLowerCase()}`} />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="cf3-cuaderno__vacio">Aún no hay ningún libro apuntado.</p>
      )}
    </div>
  );
}

/** 1.229: tus libros que están en el banco de algún amigo. */
function Fuera({ fuera }) {
  if (!fuera?.length) return null;
  return <p className="cf3-mandar__fuera">Fuera de casa: {fuera.map((f) => `«${f.titulo}», en el banco de ${f.alias}`).join('; ')}.</p>;
}

/**
 * 1.229: «Mandar un libro a…». Primero el amigo (los que tienen el taller; los que ya tienen uno esperando o hoy ya recibieron
 * uno, sin poder elegirlos), luego uno de tus leídos y el botón de mandarlo. Uno al día. `datos`, de `cargarAmigosTaller`.
 */
function Mandar({ datos, enviando, onMandar }) {
  const [para, setPara] = useState(null);
  const [clave, setClave] = useState(null);
  if (datos === undefined) return <p className="cf3-cuaderno__vacio">Abriendo…</p>;
  if (datos.mandado)
    return (
      <div className="cf3-cuaderno" data-cuaderno="mandar">
        <p className="cf3-cuaderno__vacio">Hoy ya has mandado un libro. Mañana podrás mandar otro.</p>
        <Fuera fuera={datos.fuera} />
      </div>
    );
  if (!datos.amigos.length)
    return (
      <div className="cf3-cuaderno" data-cuaderno="mandar">
        <p className="cf3-cuaderno__vacio">Aún no tienes amigos con el taller. Cuando un amigo llegue a la Librería (el nivel 3), podrás mandarle uno de tus leídos.</p>
        <Fuera fuera={datos.fuera} />
      </div>
    );
  const amigo = datos.amigos.find((a) => a.user_id === para && !a.motivo) ?? null;
  const libro = amigo ? (datos.libros.find((b) => b.clave === clave) ?? null) : null;
  return (
    <div className="cf3-cuaderno" data-cuaderno="mandar">
      <p className="cf3-mandar__paso">¿A quién?</p>
      <ul className="cf3-mandar__lista" aria-label="Tus amigos con el taller">
        {datos.amigos.map((a) => (
          <li key={a.user_id}>
            <button type="button" className="cf3-mandar__opcion" aria-pressed={para === a.user_id} disabled={Boolean(a.motivo)} onClick={() => setPara(a.user_id)}>
              <span className="cf3-mandar__nombre">{a.alias}</span>
              {a.motivo && <span className="cf3-mandar__motivo">{a.motivo === 'espera' ? 'Ya tiene uno en su banco' : 'Hoy ya le llegó uno'}</span>}
            </button>
          </li>
        ))}
      </ul>
      {amigo && (
        <>
          <p className="cf3-mandar__paso">¿Cuál de tus leídos?</p>
          {datos.libros.length ? (
            <ul className="cf3-mandar__lista cf3-mandar__lista--libros" aria-label="Tus leídos">
              {datos.libros.map((b) => (
                <li key={b.clave}>
                  <button type="button" className="cf3-mandar__opcion" aria-pressed={clave === b.clave} onClick={() => setClave(b.clave)}>
                    <cite>{b.titulo}</cite>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="cf3-cuaderno__vacio">Aún no tienes leídos en tu café. Cuando termines un libro, podrás mandarlo.</p>
          )}
        </>
      )}
      {amigo && libro && (
        <button type="button" className="cf3-btn cf3-btn--verde cf3-mandar__ya" disabled={enviando} onClick={() => onMandar(amigo.user_id, libro.clave)}>
          Mandar «{libro.titulo}» a {amigo.alias}
        </button>
      )}
      <Fuera fuera={datos.fuera} />
    </div>
  );
}

/** Cuando la cámara ha llegado (la escena está quieta), una vez. Devuelve cómo cancelarlo. */
function alQuedarQuieta(escena, fn) {
  let vivo = true;
  let id = 0;
  const mira = () => {
    if (!vivo) return;
    if (escena && !escena.settled()) {
      id = requestAnimationFrame(mira);
      return;
    }
    fn();
  };
  id = requestAnimationFrame(mira);
  return () => {
    vivo = false;
    cancelAnimationFrame(id);
  };
}

function Estrellas({ n }) {
  return (
    <span className="cf3-estrellas" role="img" aria-label={`${n} de 3 estrellas`}>
      {[1, 2, 3].map((k) => (
        <span key={k} className="cf3-estrella" data-llena={k <= n ? 'true' : undefined} aria-hidden="true" />
      ))}
    </span>
  );
}

/**
 * `estado`: el taller del día ({ encargo, hechos, hoy }, de `cargarTaller`); `dia`, el día que juegas; `onHecho(r)`, con lo que
 * devuelve el servidor al terminar un encargo (el café, el día, los libros, el taller y el progreso). `nombre`, el del café (va
 * en el ex libris).
 */
export function Taller({ escena, estado, dia, nombre = null, soundOn = false, ayudas = 'auto', nivel = 3, onHecho, onCerrar }) {
  // El encargo de cuando entraste (al terminarlo, el servidor ya no lo tiene pendiente, pero la ficha sigue siendo suya). 1.229:
  // si un amigo te ha mandado un libro, va antes que el del cliente, salvo el primero de todos (el que enseña don Celestino)
  const [encargo] = useState(() => (estado?.encargo?.primero ? estado.encargo : (estado?.amigo ?? estado?.encargo ?? null)));
  const [primera] = useState(() => Boolean(encargo?.primero && !estado?.hechos));
  const medias = encargo ? (A_MEDIAS.get(encargo.n) ?? null) : null;
  const pasos = useMemo(() => pasosDe(encargo), [encargo]);
  // 'entrando', 'primera' (lo que cuenta don Celestino la primera vez), 'encargo', 'sin' (no hay encargo), 'gesto', 'respiro'
  // (un daño arreglado), 'guardando', 'ficha' (el resultado) y 'error'
  const [fase, setFase] = useState('entrando');
  const [habla, setHabla] = useState(0);
  const [pi, setPi] = useState(0);
  const [g, setG] = useState(null);
  const [listo, setListo] = useState(false);
  const [pistaEn, setPistaEn] = useState(null);
  const [parado, setParado] = useState(false);
  const [toques, setToques] = useState(0);
  const [mimoV, setMimoV] = useState(() => medias?.mimo ?? {});
  const [comenta, setComenta] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  // 1.133.2: el ex libris recién puesto (el sello en grande sobre la pantalla y lo que dice don Celestino)
  const [sellado, setSellado] = useState(false);
  // 1.228: la caja de los hallazgos o el libro del taller, abiertos ('caja', 'libro' o null), y lo que hay en ellos (undefined
  // mientras llega; null si el servidor aún no tiene la migración: entonces no se enseñan)
  const [cuaderno, setCuaderno] = useState(null);
  const [libroT, setLibroT] = useState(undefined);
  // 1.229: «Mandar un libro a…» (undefined mientras llega; null sin la migración) y si acabas de mandar uno
  const [amigosT, setAmigosT] = useState(undefined);
  const [enviando, setEnviando] = useState(false);
  const [mandadoAhora, setMandadoAhora] = useState(false);
  const [sfx] = useState(() => crearSfxBarra());
  const zona = useRef(null);
  const rec = useRef(null);
  const raf = useRef(0);
  const anim = useRef(0);
  const pinta = useRef(0);
  const espera = useRef(0);
  const entrando = useRef(null);
  const terminado = useRef(false);
  const piRef = useRef(0);
  const ultimaNube = useRef(0);
  const cuartos = useRef(0);
  const borradas = useRef(0);
  // Lo hecho en cada gesto (sus vistas), cómo quedó cada daño y lo que se ve en la escena
  const hechas = useRef(medias?.hechas ? { ...medias.hechas } : {});
  const mimo = useRef(medias?.mimo ? { ...medias.mimo } : {});
  const colaMimo = useRef(medias?.colaMimo ?? null);
  const sc = useRef({ vista: 'entrada', abre: 0, enPrensa: 0, herramienta: null, superficie: null, pose: null, nube: [], golpe: 0, levanta: 0, brillo: null });

  const paso = fase === 'gesto' ? (pasos[pi] ?? null) : null;
  const actual = paso && g?.tipo === paso.tipo ? g : null;

  useEffect(() => sfx.setActivo(soundOn), [sfx, soundOn]);
  const leerLibroT = () =>
    cargarLibroTaller().then(
      (d) => setLibroT(d),
      () => setLibroT(null),
    );
  useEffect(() => {
    leerLibroT();
    cargarAmigosTaller(dia).then(
      (d) => setAmigosT(d),
      () => setAmigosT(null),
    );
    // Solo al entrar (al terminar un encargo se vuelve a leer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── La escena: lo que se ve en el banco ──
  const estadoEscena = () => {
    const s = sc.current;
    const vivas = { ...hechas.current };
    const r = rec.current?.estado;
    if (r && !r.hecho) vivas[r.tipo] = r.vista;
    const vistas = encargo ? { ...vistasDe(encargo, vivas), nombre } : null;
    // El brillo de la tinta fresca, que cruza el ex libris al levantar el sello
    if (vistas?.exlibris?.exlibris && s.brillo != null) vistas.exlibris = { exlibris: { ...vistas.exlibris.exlibris, brillo: s.brillo } };
    return {
      vista: s.vista,
      encargo,
      vistas,
      abre: s.abre,
      enPrensa: s.enPrensa,
      herramienta: s.herramienta,
      superficie: s.superficie,
      pose: s.pose,
      nube: s.nube,
      golpe: s.golpe,
      levanta: s.levanta,
      ahora: reloj(),
    };
  };
  const pintarYa = () => escena?.setTaller(estadoEscena());
  const pintar = () => {
    if (!escena || pinta.current) return;
    pinta.current = requestAnimationFrame(() => {
      pinta.current = 0;
      pintarYa();
    });
  };
  /** Animaciones cortas una detrás de otra ([ms, fn(t), alEmpezar]); directas con movimiento reducido o sin escena. */
  const encadenar = (lista, fin) => {
    cancelAnimationFrame(anim.current);
    const directo = reduced() || !escena;
    let k = 0;
    const siguiente = () => {
      if (k >= lista.length) {
        pintarYa();
        fin?.();
        return;
      }
      const [ms, fn, alEmpezar] = lista[k];
      k += 1;
      alEmpezar?.();
      if (directo) {
        fn(1);
        siguiente();
        return;
      }
      const t0 = reloj();
      const paso_ = () => {
        const t = Math.min(1, (reloj() - t0) / ms);
        fn(t);
        pintarYa();
        if (t < 1) anim.current = requestAnimationFrame(paso_);
        else siguiente();
      };
      anim.current = requestAnimationFrame(paso_);
    };
    siguiente();
  };

  // Entrar por la puerta (con el libro ya en el banco) y, al irte, salir por ella hacia el café
  const montado = useRef(false);
  useEffect(() => {
    let vivo = true;
    montado.current = true;
    const dentro = () => {
      if (!vivo) return;
      setFase(!encargo ? 'sin' : primera && !medias ? 'primera' : 'encargo');
      pintarYa();
    };
    if (!escena) dentro();
    else {
      entrando.current = escena.taller(true, { vista: 'entrada', encargo, vistas: encargo ? { ...vistasDe(encargo, hechas.current), nombre } : null });
      entrando.current.then(dentro);
    }
    return () => {
      vivo = false;
      montado.current = false;
      cancelAnimationFrame(raf.current);
      cancelAnimationFrame(anim.current);
      cancelAnimationFrame(pinta.current);
      clearTimeout(espera.current);
      sfx.apagar();
      // Se sale por la puerta al llegar (si aún estabas entrando) y solo si de verdad te has ido (el modo estricto de React
      // desmonta y vuelve a montar en desarrollo)
      Promise.resolve(entrando.current).then(() => {
        if (!montado.current) escena?.taller(false);
      });
    };
    // Solo al abrir y cerrar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escena]);
  // Con el encargo delante, la cámara mira el libro en el banco
  useEffect(() => {
    if (fase !== 'encargo') return;
    sc.current = { ...sc.current, vista: 'ficha' };
    pintarYa();
    // Solo al cambiar de fase
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase]);

  // Don Celestino habla (un «mm» amable) cada vez que dice algo nuevo
  useEffect(() => {
    if (['primera', 'encargo', 'respiro', 'ficha', 'sin'].includes(fase)) sfx.play('celestino');
  }, [fase, habla, sfx]);

  // ── Los pasos ──
  const apagarBucles = () => {
    for (const b of BUCLES_T) sfx.bucle(b, false);
  };
  const irAPaso = (i) => {
    const p = pasos[i];
    if (!p) return;
    const t = GESTO_T[p.tipo];
    const antes = { ...sc.current };
    cancelAnimationFrame(raf.current);
    clearTimeout(espera.current);
    apagarBucles();
    rec.current = null;
    terminado.current = false;
    cuartos.current = 0;
    borradas.current = 0;
    piRef.current = i;
    setPi(i);
    setG(null);
    setPistaEn(null);
    setComenta(null);
    setListo(false);
    setSellado(false);
    setFase('gesto');
    // 1.133.2: la herramienta se coge al terminar de abrir (o cerrar) el libro, no mientras gira la tapa
    sc.current = { ...sc.current, vista: t.vista, herramienta: null, superficie: superficieDe(p.tipo), pose: poseInicial(p.tipo, encargo), nube: [], golpe: 0, levanta: 0, brillo: null };
    const abre = t.abre;
    const prensa = t.enPrensa ?? 0;
    const lista = [];
    // De la prensa al banco: el husillo sube y el libro vuelve a su sitio
    if (antes.enPrensa > 0 && prensa === 0) {
      lista.push([
        1000,
        (k) => {
          hechas.current.prensa = { ...(hechas.current.prensa ?? { angulo: 0 }), prensa: Math.max(0, 1 - k * 2) };
          sc.current.enPrensa = Math.min(1, Math.max(0, 2 - k * 2));
        },
      ]);
    }
    if (antes.abre !== abre)
      lista.push([
        650,
        (k) => {
          sc.current.abre = abre ? k : 1 - k;
        },
        () => sfx.play('libroAbre'),
      ]);
    if (prensa > antes.enPrensa)
      lista.push([
        1100,
        (k) => {
          sc.current.enPrensa = k;
        },
      ]);
    encadenar(lista, () => {
      if (t.herramienta) {
        sc.current.herramienta = t.herramienta;
        sfx.play('herramienta', { f: t.tono });
        pintarYa();
      }
      setListo(true);
    });
  };
  const empezar = () => irAPaso(medias?.i ?? 0);

  /** Un gesto terminado: lo que deja en el libro, cómo quedó el daño y lo que dice don Celestino. */
  const terminarPaso = (s) => {
    cancelAnimationFrame(raf.current);
    apagarBucles();
    const p = pasos[piRef.current];
    hechas.current[p.tipo] = s.vista;
    sc.current.nube = [];
    if (p.tipo === 'exlibris') {
      // 1.133.2 (Francisco: «el sello necesito que sea mas impactante»): el golpe (el sonido, la vista que se sacude y el
      // polvillo), el sello que se queda un instante apretado, se despega ladeándose y deja la tinta fresca brillando
      sc.current = { ...sc.current, golpe: reloj(), levanta: 0, brillo: 0 };
      encadenar(
        [
          [300, () => {}],
          [
            650,
            (k) => {
              sc.current.levanta = k;
              sc.current.brillo = k * 0.55;
            },
            () => sfx.play('selloLevanta'),
          ],
          [
            550,
            (k) => {
              sc.current.brillo = 0.55 + k * 0.45;
            },
          ],
        ],
        () => {
          sc.current = { ...sc.current, herramienta: null, levanta: 0, brillo: null };
          pintarYa();
          espera.current = setTimeout(guardar, reduced() ? 1100 : 900);
        },
      );
      return;
    }
    if (p.tipo === 'cola') {
      // El lomo sigue en la prensa: el pincel vuelve al cazo y el libro va hacia la prensa
      colaMimo.current = s.mimo;
      sc.current.herramienta = null;
      pintar();
      sfx.play('herramienta', { f: 220 });
      espera.current = setTimeout(() => irAPaso(piRef.current + 1), reduced() ? 0 : 450);
      return;
    }
    const m = p.tipo === 'prensa' ? Math.min(colaMimo.current ?? 2, s.mimo) : s.mimo;
    mimo.current = { ...mimo.current, [p.dano]: m };
    setMimoV(mimo.current);
    sfx.play('danoHecho', { bien: m === 2 });
    // La herramienta vuelve al banco
    sc.current.herramienta = null;
    pintar();
    setComenta({ dano: p.dano, bien: m === 2 });
    setFase('respiro');
  };
  const aplicar = (s) => {
    setG(s);
    if (terminado.current) return;
    const p = pasos[piRef.current];
    for (const ev of s.eventos) {
      if (ev === 'moho') sfx.play('moho');
      else if (ev.startsWith('claro:')) sfx.play('polvoClaro', { k: Number(ev.slice(6)) });
      else if (ev === 'mancha') {
        sfx.play('manchaFuera', { k: borradas.current });
        borradas.current += 1;
      } else if (ev === 'barrer') {
        // Las manchas, fuera: la goma vuelve al banco y se barren las migas con el canto de la mano
        sfx.play('herramienta', { f: 247 });
        sc.current.herramienta = 'mano';
      } else if (ev === 'migas') sfx.play('migas');
      else if (ev.startsWith('aplana:')) sfx.play('aplana', { k: Number(ev.slice(7)) });
      else if (ev.startsWith('liso:')) sfx.play('liso', { k: Number(ev.slice(5)) });
      else if (ev === 'alisado') sfx.play('alisado', { ultima: s.hecho });
      else if (ev === 'husillo') {
        sfx.play('husillo', { k: cuartos.current });
        cuartos.current += 1;
      } else if (ev === 'tope') sfx.play('tope');
      else if (ev === 'hierro') sfx.play('hierro');
      else if (ev.startsWith('oro:')) sfx.play('oro', { k: Number(ev.slice(4)) });
      // 1.228: la página rasgada (la tira, el engrudo y el dedo), el cuadernillo y las esquinas
      else if (ev === 'tiraCoge') sfx.play('tiraCoge');
      else if (ev === 'tiraPosa') {
        sfx.play('tiraPosa');
        sc.current.herramienta = 'engrudo';
      } else if (ev === 'tiraSuelta') sfx.play('herramienta', { f: 300 });
      else if (ev.startsWith('engrudo:')) sfx.play('engrudo', { k: Number(ev.slice(8)) });
      else if (ev === 'engrudado') {
        sfx.play('herramienta', { f: 330 });
        sc.current.herramienta = 'dedo';
      } else if (ev.startsWith('asienta:')) {
        const k = Number(ev.slice(8));
        if (k % 2 === 0) sfx.play('asienta', { k });
      } else if (ev === 'asentado') sfx.play('asentado');
      else if (ev.startsWith('puntada:')) sfx.play('puntada', { k: Number(ev.slice(8)) });
      else if (ev === 'cosido') sfx.play('herramienta', { f: 392 });
      else if (ev.startsWith('tira:')) sfx.play('hiloTira', { k: Number(ev.slice(5)) });
      else if (ev === 'tensado') sfx.play('tensado');
      else if (ev === 'piel') sfx.play('pielCoge');
      else if (ev.startsWith('esquina:')) sfx.play('esquina', { k: Number(ev.slice(8)) });
      else if (ev === 'sellado') {
        sfx.play('exlibris');
        escena?.tallerGolpe?.(1);
        setSellado(true);
        espera.current = setTimeout(() => sfx.play('celestino'), reduced() ? 300 : 650);
      }
    }
    const bucle = bucleDe(s, p.tipo);
    for (const b of BUCLES_T) sfx.bucle(b, b === bucle && s.frota && !s.hecho);
    if (s.tipo !== 'prensa' && s.tipo !== 'exlibris' && s.pose?.u != null) sc.current.pose = { ...s.pose };
    if (s.tipo === 'polvo') {
      sc.current.nube = s.vista.nube;
      if (s.frota) ultimaNube.current = reloj();
    }
    pintar();
    if (s.hecho) {
      terminado.current = true;
      terminarPaso(s);
    }
  };
  const reconocedor = () => {
    if (!rec.current) {
      const p = pasos[piRef.current];
      const r = zona.current?.getBoundingClientRect();
      const m = p.tipo === 'prensa' ? escena?.tallerMarca('husillo') : null;
      rec.current = crearGestoTaller(p.tipo, {
        tapa: encargo.tapa,
        semilla: semillaEncargo(encargo),
        centro: m ? { x: m.x, y: m.y } : null,
        escala: Math.min(r?.width || 390, 600) / 390,
      });
    }
    return rec.current;
  };
  /** Lo que se mantiene (el oro y el sello) avanza con el tiempo; el polvo que levanta la brocha sigue flotando un rato. */
  const latido = () => {
    const r = rec.current;
    if (!r || terminado.current) return;
    const s0 = r.estado;
    if (s0.pulsado && (s0.tipo === 'dorado' || s0.tipo === 'exlibris')) aplicar(r.paso(reloj()));
    else if (s0.tipo === 'polvo') pintarYa();
    const s = r.estado;
    const sigue = (s.pulsado && !s.hecho) || (s.tipo === 'polvo' && !s.hecho && reloj() - ultimaNube.current < 1700);
    if (sigue && !terminado.current) raf.current = requestAnimationFrame(latido);
  };
  const punto = (e) => {
    const sup = superficieDe(pasos[piRef.current]?.tipo);
    const uv = sup && escena ? escena.tallerPunto(e.clientX, e.clientY, sup) : null;
    return { u: uv?.u, v: uv?.v, x: e.clientX, y: e.clientY, t: reloj() };
  };
  const completar = () => {
    if (fase !== 'gesto' || !listo || terminado.current) return;
    const p = pasos[piRef.current];
    const [son, datos] = ATAJO_SUENA[p.tipo] ?? [];
    if (son) sfx.play(son, datos);
    aplicar(reconocedor().completar());
  };
  const onDown = (e) => {
    if (fase !== 'gesto' || !listo || terminado.current) return;
    e.preventDefault();
    setToques((n) => n + 1);
    if (reduced() || !escena) {
      completar();
      return;
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (pasos[piRef.current]?.tipo === 'exlibris') sfx.play('selloApoya');
    aplicar(reconocedor().abajo(punto(e)));
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(latido);
  };
  const onMove = (e) => {
    const r = rec.current;
    if (r?.estado.pulsado) {
      aplicar(r.mover(punto(e)));
      return;
    }
    // Con ratón, sin apretar, la herramienta sigue a la mano por encima del libro
    if (e.pointerType !== 'mouse' || fase !== 'gesto' || !listo || terminado.current || !sc.current.superficie || sc.current.herramienta === 'sello' || sc.current.herramienta === 'tira') return;
    const p = punto(e);
    if (p.u == null || p.u < -0.1 || p.u > 1.1 || p.v < -0.1 || p.v > 1.1) return;
    sc.current.pose = { u: p.u, v: p.v, baja: 0 };
    pintar();
  };
  const onUp = () => {
    const r = rec.current;
    if (!r || !r.estado.pulsado) return;
    aplicar(r.arriba());
    if (r.estado.tipo === 'polvo' && !terminado.current) {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(latido);
    }
  };

  // ── Terminar: el ex libris puesto, el libro se cierra y el servidor apunta el encargo ──
  const enviar = () => {
    setError('');
    setFase('guardando');
    const lista = encargo.danos.map((d) => (mimo.current[d] === 1 ? 1 : 2));
    (encargo.amigo ? restaurarAmigo(dia, encargo.id, lista) : restaurarEncargo(dia, encargo.n, lista)).then(
      (r) => {
        A_MEDIAS.delete(encargo.n);
        const hallazgo = hallazgoDe(r.dado?.hallazgo);
        setResultado({ granos: r.dado?.granos ?? 0, reputacion: r.dado?.reputacion ?? 0, estrellas: r.dado?.estrellas ?? estrellasTaller(lista), hallazgo });
        onHecho?.(r);
        sfx.play('ficha');
        espera.current = setTimeout(() => {
          sfx.play('entregaTaller');
          // 1.228: lo que había entre las páginas
          if (hallazgo) espera.current = setTimeout(() => sfx.play('hallazgo'), reduced() ? 0 : 900);
        }, reduced() ? 0 : 700);
        setFase('ficha');
        if (libroT !== null) leerLibroT();
      },
      (e) => {
        setError(errorCafe(e));
        setFase('error');
      },
    );
  };
  const guardar = () => {
    sc.current = { ...sc.current, vista: 'ficha', herramienta: null, superficie: null, pose: null };
    encadenar([
      [
        650,
        (k) => {
          sc.current.abre = 1 - k;
        },
        () => sfx.play('libroAbre'),
      ],
    ]);
    enviar();
  };

  /** Irse a medias: lo hecho se recuerda (el gesto empezado, no) y el encargo sigue en el banco. */
  const salir = () => {
    if (encargo && (fase === 'gesto' || fase === 'respiro' || fase === 'error')) {
      const h = { ...hechas.current };
      // Sin poder apuntarlo, al volver solo queda poner otra vez el ex libris
      const i = fase === 'respiro' ? pi + 1 : fase === 'error' ? pasos.length - 1 : pi;
      delete h[pasos[i]?.tipo];
      A_MEDIAS.set(encargo.n, { i, mimo: { ...mimo.current }, hechas: h, colaMimo: colaMimo.current });
    }
    onCerrar?.();
  };

  // ── La pista, la nota y la «!» sobre lo siguiente que hay que tocar, cuando la cámara ya ha llegado ──
  const objetivo = paso && listo ? marcaDe(paso.tipo, actual) : null;
  useEffect(() => {
    if (!objetivo || !escena) return undefined;
    return alQuedarQuieta(escena, () => {
      const r = zona.current?.getBoundingClientRect();
      if (!r) return;
      const m = escena.tallerMarca(objetivo);
      let ang = 0;
      if (objetivo === 'pliegue') {
        const a = escena.tallerMarca('pliegue:a');
        const b = escena.tallerMarca('pliegue:b');
        if (a && b) ang = Math.atan2(-(b.x - a.x), b.y - a.y);
      }
      // 1.228: a lo largo de la tira puesta; y en la esquina de abajo, la diagonal hacia arriba
      if (objetivo === MARCA_TIRA) {
        const a = escena.tallerMarca(`pliego:${DESGARRO.a[0]}:${DESGARRO.a[1]}`);
        const b = escena.tallerMarca(`pliego:${DESGARRO.b[0]}:${DESGARRO.b[1]}`);
        if (a && b) ang = Math.atan2(b.y - a.y, b.x - a.x);
      }
      if (objetivo === MARCA_ESQUINA.abajo) ang = Math.PI / 2;
      if (m) setPistaEn({ clave: objetivo, x: m.x - r.left, y: m.y - r.top, ang });
    });
  }, [objetivo, escena]);
  const progreso10 = Math.floor((actual?.progreso ?? 0) * 10);
  // Mientras aprietas no se está parado: una pasada lenta de brocha no saca la «!» a mitad
  const apretando = Boolean(actual?.pulsado);
  useEffect(() => {
    setParado(false);
    if (fase !== 'gesto' || !listo || ayudas !== 'auto' || apretando) return undefined;
    const id = setTimeout(() => setParado(true), AYUDA_PARADO_MS);
    return () => clearTimeout(id);
  }, [fase, listo, ayudas, objetivo, toques, progreso10, apretando]);
  const pista = pistaEn && pistaEn.clave === objetivo ? pistaEn : null;
  const sinEmpezar = sinEmpezarDe(actual);
  const ayuda = Boolean(paso && listo && !apretando && verAyuda(ayudas, nivel, parado));

  // ── La ficha «antes / después»: dos tapas pintadas en su cartulina ──
  const ficha = useMemo(() => {
    if (fase !== 'ficha' || !encargo || typeof document === 'undefined') return null;
    try {
      const { antes, despues } = pintarFicha(encargo);
      return { antes: antes.toDataURL(), despues: despues.toDataURL() };
    } catch {
      return null;
    }
  }, [fase, encargo]);

  // ── El cuadro de abajo ──
  // 1.229: el libro de un amigo trae su título (y «De la balda de…» en vez de autoría)
  const libro = encargo ? (encargo.amigo ? encargo : LIBROS_TALLER[encargo.libro]) : null;
  const que = ordenDe(paso, actual);
  const progreso = Math.round((actual?.progreso ?? 0) * 100);
  const trabajando = fase === 'gesto';
  const danosOrden = encargo ? DANOS.filter((d) => encargo.danos.includes(d)) : [];
  const etapaAhora = paso ? (paso.dano ?? 'exlibris') : null;
  // Lo que falta del encargo que dejaste a medias: cada daño una vez (el lomo son dos pasos), sin el ex libris
  const faltan = medias ? [...new Set(pasos.slice(medias.i).map((p) => p.dano).filter(Boolean))].map((d) => DANO[d].nombre.toLowerCase()) : [];
  const texto =
    fase === 'entrando'
      ? ''
      : fase === 'primera'
        ? `«${CELESTINO_PRIMERA[habla]}»`
        : fase === 'encargo'
          ? medias
            ? `«Lo dejaste a medias y aquí sigue, esperándote. ${faltan.length ? `Te falta: ${enLista(faltan)}` : 'Solo falta el ex libris'}.»`
            : encargo.amigo
              ? `«Ha llegado un paquete de ${encargo.amigo.alias}: uno de sus libros, para que se lo restaures.»`
              : encargo.primero
              ? `«Mira, tu primer encargo: lo ha traído ${minus(encargo.cliente.quien)}.»`
              : `«Te han dejado un libro en el banco: lo ha traído ${minus(encargo.cliente.quien)}.»`
          : fase === 'sin'
            ? `«${CELESTINO_SIN}»`
            : fase === 'respiro' && comenta
              ? comenta.bien
                ? DANO[comenta.dano].bien
                : `«Bien hecho. ${DANO[comenta.dano].mejor}»`
              : fase === 'guardando'
                ? '«Deja que lo mire a la luz…»'
                : fase === 'ficha' && resultado
                  ? CELESTINO_FIN[resultado.estrellas]
                  : fase === 'error'
                    ? '«Vaya, no he podido apuntarlo. ¿Lo intentamos otra vez?»'
                    : trabajando && sellado
                      ? EXLIBRIS.sellado
                      : que.orden
                      ? `${que.orden}.`
                      : '';
  const hoy = estado?.hoy && fase === 'sin' ? estado.hoy : null;
  // 1.228: la caja de los hallazgos y el libro del taller, desde el banco (con el encargo delante, sin encargo o con la ficha)
  const enBanco = fase === 'encargo' || fase === 'sin' || fase === 'ficha';
  const conCuadernos = libroT !== null && enBanco;
  // 1.229: «Mandar un libro a…», con la migración del encargo del amigo
  const conMandar = Boolean(amigosT) && enBanco;
  const verCuaderno = cuaderno === 'mandar' ? conMandar : conCuadernos && Boolean(cuaderno);
  const nHallazgos = libroT?.hallazgos?.length ?? 0;
  const abrirCuaderno = (que) => {
    sfx.play('cuaderno');
    setMandadoAhora(false);
    setError('');
    setCuaderno(que);
  };
  const mandar = (para, clave) => {
    setEnviando(true);
    setError('');
    mandarLibro(dia, para, clave)
      .then(
        (d) => {
          setAmigosT(d);
          setMandadoAhora(true);
          sfx.play('ficha');
        },
        (e) => setError(errorCafe(e)),
      )
      .finally(() => setEnviando(false));
  };
  const dice = verCuaderno
    ? cuaderno === 'mandar'
      ? mandadoAhora
        ? '«Lo envuelvo en papel de estraza y se lo llevo esta tarde. Cuando lo termine, vuelve a tu balda.»'
        : '«¿A quién se lo mandamos? Elige un amigo y uno de tus leídos.»'
      : cuaderno === 'caja'
      ? `«Lo que aparece entre las páginas, aquí lo guardo. Llevas ${nHallazgos} de ${HALLAZGOS.length}.»`
      : '«Aquí apunto cada libro que pasa por este banco. Da gusto hojearlo.»'
    : texto;

  return (
    <>
      <div
        ref={zona}
        className="cf3-gesto cf3-taller"
        data-activo={trabajando && listo ? 'true' : undefined}
        data-gesto={trabajando ? (actual?.fase === 'barrer' ? 'barrer' : paso.tipo) : undefined}
        data-momento={trabajando ? (actual?.fase ?? undefined) : undefined}
        data-fase={fase}
        role={trabajando && listo ? 'button' : undefined}
        tabIndex={trabajando && listo ? 0 : -1}
        aria-hidden={trabajando && listo ? undefined : 'true'}
        aria-label={trabajando && listo ? `${que.orden}. Con el teclado, Intro lo hace de una vez.` : undefined}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onLostPointerCapture={onUp}
        onKeyDown={(e) => {
          if (trabajando && (e.key === 'Enter' || e.key === ' ') && !e.repeat) {
            e.preventDefault();
            completar();
          }
        }}
      >
        {trabajando && ayuda && pista && <span className="cf3-ayuda cf3-ayuda--gesto" data-para={objetivo} style={{ left: `${pista.x}px`, top: `${pista.y}px` }} aria-hidden="true" />}
        {trabajando && pista && sinEmpezar && (
          <span className="cf3-gesto__pista" style={{ left: `${pista.x}px`, top: `${pista.y}px`, transform: `translate(-50%, -50%) rotate(${pista.ang}rad)` }}>
            <Pista trazo={pistaDe(paso.tipo, actual)} />
          </span>
        )}
        {trabajando && pista && sinEmpezar && !reduced() && (
          <span
            className="cf3-gesto__nota"
            data-lado={paso.tipo === 'dorado' ? 'arriba' : ladoNota(pista.x, zona.current?.clientWidth ?? 390)}
            style={{
              // encima del título, centrada en la letra pero sin salirse de la pantalla
              left: `${paso.tipo === 'dorado' ? Math.min(Math.max(pista.x, 84), (zona.current?.clientWidth ?? 390) - 84) : pista.x}px`,
              top: `${pista.y}px`,
            }}
            aria-hidden="true"
          >
            {que.ayuda}
          </span>
        )}
        {trabajando && sellado && (
          <span className="cf3-gesto__sellado" aria-hidden="true">
            <span className="cf3-gesto__sellado-ex">Ex libris</span>
            <span className="cf3-gesto__sellado-de">{nombre || 'El taller'}</span>
          </span>
        )}
        {fase === 'respiro' && comenta && (
          <span className="cf3-gesto__hecho" data-bien={comenta.bien ? 'true' : undefined} aria-hidden="true">
            {comenta.bien ? '¡Perfecto!' : '¡Hecho!'}
          </span>
        )}
        {fase === 'ficha' && resultado && (
          <figure className="cf3-cartulina" aria-label={`La ficha del taller: «${libro.titulo}», antes y después`}>
            <figcaption className="cf3-cartulina__titulo">{libro.titulo}</figcaption>
            <div className="cf3-cartulina__tapas">
              {[
                ['Antes', ficha?.antes],
                ['Después', ficha?.despues],
              ].map(([nombre, src]) => (
                <span key={nombre} className="cf3-cartulina__tapa">
                  {src ? <img src={src} alt={`${nombre}: la tapa ${nombre === 'Antes' ? 'como llegó' : 'restaurada'}`} /> : <span className="cf3-cartulina__vacia" />}
                  <span className="cf3-cartulina__pie">{nombre}</span>
                </span>
              ))}
            </div>
            <span className="cf3-cartulina__sello" aria-hidden="true">
              Ex libris
            </span>
          </figure>
        )}
      </div>
      {fase === 'entrando' ? (
        <p className="px-sr" role="status">
          Entrando en el taller de la trastienda.
        </p>
      ) : (
        <div
          className={`cf3-franja cf3-franja--atender cf3-franja--taller${trabajando ? ' cf3-franja--barra' : ''}`}
          role="region"
          aria-label="El taller de la trastienda"
          data-fase={fase}
          data-paso={trabajando ? paso.tipo : undefined}
          data-progreso={trabajando ? progreso : undefined}
          data-ayuda={trabajando && ayuda ? 'true' : undefined}
        >
          <span className="cf3-quien" aria-hidden="true">
            Don Celestino
          </span>
          <div className="cf3-caja">
            <span className="cf3-retrato">
              <PixelArt icono={DON_CELESTINO} />
            </span>
            <p className="cf3-dice" aria-live="polite">
              {trabajando ? (
                <>
                  {dice}
                  <span className="px-sr"> {que.ayuda}</span>
                </>
              ) : (
                <>
                  <span className="px-sr">Don Celestino: </span>
                  {dice}
                  {fase === 'primera' && <span className="cf3-sigue" aria-hidden="true" />}
                </>
              )}
            </p>
            {verCuaderno && (
              <div className="cf3-extra">{cuaderno === 'mandar' ? <Mandar datos={amigosT} enviando={enviando} onMandar={mandar} /> : <Cuaderno que={cuaderno} datos={libroT} />}</div>
            )}
            {!verCuaderno && fase === 'encargo' && (
              <div className="cf3-extra cf3-encargo">
                <p className="cf3-encargo__cita">
                  <span className="px-sr">{encargo.cliente.quien} dice: </span>«{encargo.cliente.dice}»
                </p>
                <p className="cf3-encargo__libro">
                  <cite>{libro.titulo}</cite> · {libro.autor}
                </p>
                <ul className="cf3-encargo__danos" aria-label="Lo que tiene">
                  {danosOrden.map((d) => (
                    <li key={d} data-hecho={mimoV[d] ? 'true' : undefined}>
                      {mimoV[d] ? '✓ ' : ''}
                      {DANO[d].nombre}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {!verCuaderno && hoy && (
              <div className="cf3-extra cf3-encargo">
                <p className="cf3-encargo__libro">
                  Hoy restauraste <cite>{LIBROS_TALLER[hoy.libro]?.titulo}</cite>.
                </p>
                <Estrellas n={hoy.estrellas} />
              </div>
            )}
            {trabajando && (
              <div className="cf3-extra">
                <ol className="cf3-etapas" aria-label="Lo que hay que arreglar">
                  {[...danosOrden, 'exlibris'].map((d, k) => {
                    const est = d === etapaAhora ? 'ahora' : d !== 'exlibris' && mimoV[d] ? 'hecha' : 'luego';
                    return (
                      <li key={d} data-estado={est} aria-current={est === 'ahora' ? 'step' : undefined}>
                        <span className="cf3-etapas__num" aria-hidden="true">
                          {est === 'hecha' ? '✓' : k + 1}
                        </span>
                        <span className="cf3-etapas__nombre">{d === 'exlibris' ? 'Ex libris' : DANO[d].nombre}</span>
                      </li>
                    );
                  })}
                </ol>
                <div className="cf3-medidor" role="progressbar" aria-label={que.orden} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progreso}>
                  <span className="cf3-medidor__lleno" style={{ width: `${progreso}%` }} />
                </div>
              </div>
            )}
            {!verCuaderno && fase === 'ficha' && resultado && (
              <div className="cf3-extra cf3-resultado">
                <Estrellas n={resultado.estrellas} />
                <ul className="cf3-repaso" aria-label="Cómo quedó cada cosa">
                  {encargo.danos.map((d) => (
                    <li key={d} data-ok={mimo.current[d] === 1 ? 'mejor' : 'true'}>
                      {mimo.current[d] === 1 ? `${DANO[d].nombre} · ${DANO[d].mejor}` : `✓ ${DANO[d].nombre}`}
                    </li>
                  ))}
                </ul>
                <p className="cf3-dado" aria-label={`Has ganado ${resultado.granos} granos y ${resultado.reputacion} de reputación`}>
                  <span className="cf3-dado__ficha">+{resultado.granos} granos</span>
                  <span className="cf3-dado__ficha cf3-dado__ficha--rep">+{resultado.reputacion} reputación</span>
                </p>
                {encargo.amigo && (
                  <p className="cf3-vuelve" role="status">
                    Vuelve a la balda de <b>{encargo.amigo.alias}</b>, con tu nombre en el lomo.
                  </p>
                )}
                {resultado.hallazgo && (
                  <div className="cf3-hallazgo" role="status">
                    <span className="cf3-hallazgo__icono">
                      <PixelArt icono={iconoHallazgo(resultado.hallazgo.id)} />
                    </span>
                    <p className="cf3-hallazgo__texto">
                      <b>Entre sus páginas había {minus(resultado.hallazgo.nombre)}.</b> {resultado.hallazgo.dice} <span className="cf3-hallazgo__caja">Va a la caja de los hallazgos.</span>
                    </p>
                  </div>
                )}
              </div>
            )}
            {error && (
              <p className="cf3-error" role="alert">
                {error}
              </p>
            )}
            <div className="cf3-botones">
              {verCuaderno ? (
                <button type="button" className="cf3-btn" onClick={() => setCuaderno(null)}>
                  Cerrar
                </button>
              ) : fase === 'primera' ? (
                <button
                  type="button"
                  className="cf3-btn"
                  onClick={() => {
                    if (habla + 1 < CELESTINO_PRIMERA.length) setHabla((k) => k + 1);
                    else setFase('encargo');
                  }}
                >
                  Seguir
                </button>
              ) : fase === 'encargo' ? (
                <>
                  <button type="button" className="cf3-btn cf3-btn--suave" onClick={salir}>
                    Luego
                  </button>
                  <button type="button" className="cf3-btn cf3-btn--verde" onClick={empezar}>
                    {medias ? 'Seguir' : 'Empezar'}
                  </button>
                </>
              ) : trabajando ? (
                <>
                  <button type="button" className="cf3-btn cf3-btn--suave" onClick={salir}>
                    Luego
                  </button>
                  {(reduced() || !escena) && (
                    <button type="button" className="cf3-btn cf3-btn--verde" onClick={completar} disabled={!listo}>
                      {paso.tipo === 'exlibris' ? EXLIBRIS.atajo : DANO[paso.dano].atajo}
                    </button>
                  )}
                </>
              ) : fase === 'respiro' ? (
                <>
                  <button type="button" className="cf3-btn cf3-btn--suave" onClick={salir}>
                    Luego
                  </button>
                  <button type="button" className="cf3-btn cf3-btn--verde" onClick={() => irAPaso(pi + 1)}>
                    Seguir
                  </button>
                </>
              ) : fase === 'error' ? (
                <>
                  <button type="button" className="cf3-btn cf3-btn--suave" onClick={salir}>
                    Luego
                  </button>
                  <button type="button" className="cf3-btn cf3-btn--verde" onClick={enviar}>
                    Otra vez
                  </button>
                </>
              ) : fase === 'guardando' ? null : (
                <button type="button" className="cf3-btn" onClick={onCerrar} data-atras>
                  Volver al café
                </button>
              )}
            </div>
            {(conCuadernos || conMandar) && !verCuaderno && (
              <nav className="cf3-cuadernos" aria-label="Lo que guarda el taller">
                {conCuadernos && (
                  <>
                    <button type="button" className="cf3-cuadernos__btn" data-que="caja" onClick={() => abrirCuaderno('caja')}>
                      Hallazgos <span className="cf3-cuadernos__n">{nHallazgos}/{HALLAZGOS.length}</span>
                    </button>
                    <button type="button" className="cf3-cuadernos__btn" data-que="libro" onClick={() => abrirCuaderno('libro')}>
                      Libro del taller
                    </button>
                  </>
                )}
                {conMandar && (
                  <button type="button" className="cf3-cuadernos__btn" data-que="mandar" onClick={() => abrirCuaderno('mandar')}>
                    Mandar un libro a…
                  </button>
                )}
              </nav>
            )}
          </div>
        </div>
      )}
    </>
  );
}
