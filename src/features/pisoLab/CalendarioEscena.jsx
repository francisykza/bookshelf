// 1.209 · El calendario de visitas (Francisco, 5-12-2026: «introducir un login y metodos para conseguir monedas»; eligió «28 visitas,
// sin racha» y, de premio final, la miniatura «Bosque bajo la lluvia»). Como la hucha, vive en la escena de tu cuarto: colgado por
// dentro de tu puerta (calendarioPuerta.js), con su indicador colgado encima: el sello de lacre con la huella de Libo y una cinta
// («¡Hoy! +20» cuando toca marcar; si no, las visitas). Al tocarlo, la cámara se acerca y
// todo pasa ahí: tocas la casilla de hoy, el sello estampa la huella de Libo y saltan las monedas. Abajo, desde el mismo día, como
// el login diario de un juego (Francisco: «podría parecerse más al de un login diario de un gacha para que sea más adictivo»): la
// fila de premios de esta semana (las cobradas, selladas; la de hoy, brillando; la séptima, un cofre), el gran premio de la 28 con
// sus cuatro semanas, el botón de oro para recoger y las otras formas de ganar Libocoins leyendo. Lo cuenta el servidor (piso_calendario_marcar;
// 20270121120000_calendario_visitas.sql): aquí solo se enseña.
import { useEffect, useRef, useState } from 'react';
import { useAtras } from '../../hooks/useAtras';
import { marcarVisita } from '../edificio/service';
import { CASILLAS, HITOS, LEYENDO, casillaDeHoy, premioDe, siguienteHito, vistaDe } from '../edificio/calendario';
import { todayKey } from '../edificio/dailyMissions';
import './hucha.css';
import './calendario.css';

const MONEDA = '/assets/libo/libocoin-48.webp';
const Moneda = ({ lado = 18 }) => <img className="hcp-moneda" src={MONEDA} alt="" width={lado} height={lado} />;
// La huella de la pata de Libo, de píxel, para el sello de lacre del indicador
const Huella = () => (
  <svg viewBox="0 0 9 8" width="18" height="16" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="currentColor" d="M0 2h2v2H0zM2 0h2v2H2zM5 0h2v2H5zM7 2h2v2H7zM3 4h3v1H3zM2 5h5v2H2zM3 7h3v1H3z" />
  </svg>
);
const ARRIBA = 70;
const ABAJO = 170;
const MINIATURA = 'Bosque bajo la lluvia';

/** Lo que da una casilla, dicho: «20 Libocoins» o «la miniatura Bosque bajo la lluvia y 150 Libocoins». */
const dichoDe = (p) => (p.mueble ? `la miniatura «${MINIATURA}» y ${p.tickets} Libocoins` : `${p.tickets} Libocoins`);

/** Lo que trae una casilla, dibujado: monedas que se apilan con los días, un cofre la séptima y el paraguas la 28. */
function Premio({ n, vuelta }) {
  const p = premioDe(n, vuelta);
  if (p.mueble) return <span className="cal-paraguas" aria-hidden="true" />;
  if (n % 7 === 0) return <span className="cal-cofre" data-gordo={n === CASILLAS || undefined} aria-hidden="true" />;
  return (
    <span className="cal-pila" style={{ '--pila': Math.ceil((((n - 1) % 7) + 1) / 2) }} aria-hidden="true">
      <img src={MONEDA} alt="" width={18} height={18} />
    </span>
  );
}

/**
 * La fila de premios de la semana que toca, como el login diario de un juego: las cobradas, atenuadas con la huella sellada encima
 * (la recién cobrada, sellándose); la de hoy, de oro y botando; las que vienen, esperando (sin nada que cobrar hoy, la siguiente
 * dice «Próxima»), y la séptima, un cofre.
 */
function Semana({ foco, marcadas, vuelta, hoyN, recien }) {
  const desde = Math.floor((foco - 1) / 7) * 7;
  const dias = Array.from({ length: 7 }, (_, k) => desde + k + 1);
  return (
    <ol className="cal-dias" aria-label={`Los premios de la semana ${desde / 7 + 1}`}>
      {dias.map((n) => {
        const p = premioDe(n, vuelta);
        const estado = n <= marcadas ? 'cobrada' : n === hoyN ? 'hoy' : 'luego';
        const proxima = !hoyN && n === marcadas + 1;
        return (
          <li key={n} className="cal-dia" data-estado={estado} data-gordo={n % 7 === 0 || undefined} data-recien={n === recien || undefined} data-proxima={proxima || undefined} aria-current={estado === 'hoy' ? 'date' : undefined}>
            <span className="cal-dia__n" aria-hidden="true">
              {estado === 'hoy' ? '¡Hoy!' : proxima ? 'Próxima' : n}
            </span>
            <Premio n={n} vuelta={vuelta} />
            <span className="cal-dia__cuanto" aria-hidden="true">
              {p.mueble ? '+★' : `+${p.tickets}`}
            </span>
            {estado === 'cobrada' ? (
              <span className="cal-dia__sello" aria-hidden="true">
                <Huella />
              </span>
            ) : null}
            <span className="hcp-sr">{`La visita ${n}: ${dichoDe(p)}${estado === 'cobrada' ? ', cobrada' : estado === 'hoy' ? ', la de hoy' : proxima ? ', la próxima' : ''}`}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** El gran premio de la vuelta (la 28), con las cuatro semanas en una barra de cuatro tramos y lo que llevas. */
function GranPremio({ marcadas, vuelta }) {
  const p = premioDe(CASILLAS, vuelta);
  return (
    <div className="cal-gran">
      <span className="cal-gran__premio" aria-hidden="true">
        <Premio n={CASILLAS} vuelta={vuelta} />
      </span>
      <div className="cal-gran__texto">
        <p className="cal-gran__de">
          <span>Gran premio · visita {CASILLAS}</span>
          <b>
            {marcadas}/{CASILLAS}
          </b>
        </p>
        <p className="cal-gran__que">{p.mueble ? MINIATURA : `${p.tickets} Libocoins`}</p>
        <ol className="cal-semanas" aria-label="Tus semanas de visitas">
          {HITOS.map((h) => {
            const desde = h - 7;
            const llevas = Math.max(0, Math.min(7, marcadas - desde));
            const estado = llevas === 7 ? 'hecho' : llevas > 0 || h === siguienteHito(marcadas).n ? 'ahora' : 'luego';
            const ph = premioDe(h, vuelta);
            return (
              <li key={h} className="cal-tramo" data-estado={estado} style={{ '--pct': `${Math.round((llevas / 7) * 100)}%` }}>
                <span className="hcp-sr">{`La semana ${h / 7}, hasta la visita ${h}: ${dichoDe(ph)}${estado === 'hecho' ? ', ya es tuyo' : `, llevas ${llevas} de 7`}`}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/**
 * `apiRef`: la escena de tu cuarto (su `calendario`, onFrame, canvas); `listo`: dibujada; `escena`: cuántas veces se ha dibujado;
 * `oculto`: con algo abierto encima. `cal`: tu calendario ({ visitas, marcadas, vuelta, puede }); `onCal(c)`: cambia. `leyendo`:
 * lo ya cobrado leyendo ({ leerHoy, librosSemana }, o null). `abrir`: un número que, al cambiar, lo abre (al tocarlo en la escena).
 * `onPremio(mueble)`: la casilla trajo la miniatura (llega envuelta junto a la puerta; se avisa al volver al sillón).
 */
export function CalendarioEscena({ apiRef, listo, escena = 0, oculto = false, cal, onCal, leyendo = null, leerVale = LEYENDO.dia, abrir = 0, onPremio }) {
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [hecho, setHecho] = useState(null);
  const [mirada, setMirada] = useState(null);
  const cartelRef = useRef(null);
  const bajada = useRef(null);
  // La miniatura de la visita 28 se entrega al volver al sillón (con el calendario abierto encima, Libo no podría anunciarla)
  const premioPendiente = useRef(null);

  const hoy = casillaDeHoy(cal);
  const vista = cal ? vistaDe(cal) : null;
  const marcadas = vista?.marcadas ?? 0;
  const vuelta = vista?.vuelta ?? 1;
  const conCartel = Boolean(listo && cal && !oculto && !abierto);

  // El cartelito, encima del calendario (solo si se ve)
  useEffect(() => {
    const api = apiRef.current;
    if (!api?.calendario || !conCartel) return undefined;
    const poner = () => {
      const el = cartelRef.current;
      const p = apiRef.current?.calendario?.ancla();
      if (!el) return;
      el.hidden = !p?.dentro;
      if (!p?.dentro) return;
      const mitad = Math.ceil(el.offsetWidth / 2) + 6;
      const x = Math.round(Math.max(mitad, Math.min(p.width - mitad, p.x)));
      const y = Math.round(Math.max(ARRIBA, Math.min(p.height - ABAJO, p.y)));
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    };
    poner();
    api.onFrame(poner, 'calendario-cartel');
    return () => api.onFrame(null, 'calendario-cartel');
  }, [conCartel, escena, apiRef, listo]);

  const abrirlo = () => {
    if (abierto || !cal) return;
    setAbierto(true);
    setAviso(null);
    setMirada(null);
    apiRef.current?.calendario?.acercar();
  };
  const abrirloRef = useRef(abrirlo);
  useEffect(() => {
    abrirloRef.current = abrirlo;
  });
  const atendida = useRef(abrir);
  useEffect(() => {
    if (abrir === atendida.current) return;
    atendida.current = abrir;
    abrirloRef.current();
  }, [abrir]);

  const cerrar = async () => {
    if (ocupado) return;
    setAbierto(false);
    setHecho(null);
    setMirada(null);
    await apiRef.current?.calendario?.alejar();
    const m = premioPendiente.current;
    premioPendiente.current = null;
    if (m) onPremio?.(m);
  };
  const cerrarRef = useRef(cerrar);
  useEffect(() => {
    cerrarRef.current = cerrar;
  });
  useAtras(abierto, () => cerrarRef.current());
  useEffect(() => {
    if (!abierto) return undefined;
    const tecla = (e) => e.key === 'Escape' && cerrarRef.current();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [abierto]);

  const marcar = async () => {
    if (ocupado || !hoy) return;
    setOcupado(true);
    setAviso(null);
    setMirada(null);
    try {
      const r = await marcarVisita(todayKey());
      await apiRef.current?.calendario?.marcar(r.casilla, r.premio, vistaDe(r));
      onCal(r);
      setHecho(r);
      if (r.premio.mueble) premioPendiente.current = r.premio.mueble;
    } catch (e) {
      setAviso(e?.message || 'No se ha podido marcar. Prueba otra vez.');
    } finally {
      setOcupado(false);
    }
  };

  /** Tocar el calendario de cerca: la casilla de hoy se marca; otra, dice lo que trae. */
  const tocarCasilla = (n) => {
    if (ocupado) return;
    if (hoy && (n == null || n === hoy.n)) {
      marcar();
      return;
    }
    if (n != null) setMirada(n);
  };

  const enLienzo = (e) => {
    const r = apiRef.current?.canvas?.getBoundingClientRect?.() ?? { left: 0, top: 0 };
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const alBajar = (e) => {
    bajada.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  };
  const alSoltar = (e) => {
    const b = bajada.current;
    bajada.current = null;
    if (!b || Math.hypot(e.clientX - b.x, e.clientY - b.y) > 12 || e.timeStamp - b.t > 600) return;
    const t = apiRef.current?.calendario?.tocar(...enLienzo(e));
    if (t) tocarCasilla(t.casilla);
  };
  const alTeclado = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    tocarCasilla(null);
  };

  // ── El cartelito, en tu cuarto ──
  const cartel = conCartel ? (
    <button ref={cartelRef} type="button" className="hcp-cartel cal-cartel" data-lista={hoy ? true : undefined} hidden onClick={abrirlo} aria-label={hoy ? `Tu calendario: hoy toca la visita ${hoy.n} de ${CASILLAS}` : `Tu calendario: ${marcadas} de ${CASILLAS} visitas`}>
      <span className={hoy ? 'cal-cartel__todo' : 'cal-cartel__todo cal-cartel__todo--hecho'} aria-hidden="true">
        <span className="cal-cartel__sello">
          <Huella />
        </span>
        <span className="cal-cartel__cinta">
          {hoy ? (
            <>
              ¡Hoy!
              <img className="cal-cartel__moneda" src={MONEDA} alt="" width={14} height={14} />+{premioDe(hoy.n, hoy.vuelta).tickets}
            </>
          ) : (
            `${marcadas}/${CASILLAS}`
          )}
        </span>
      </span>
    </button>
  ) : null;

  if (!abierto) return cartel;

  // ── De cerca ──
  const sig = siguienteHito(marcadas);
  const premioHoy = hoy ? premioDe(hoy.n, hoy.vuelta) : null;
  const titulo = hecho ? `¡Visita ${hecho.casilla} marcada!` : hoy ? `Hoy, la visita ${hoy.n}` : 'Hoy ya has venido';
  const miradaP = mirada ? premioDe(mirada, vuelta) : null;
  const indicacion = hecho
    ? hecho.premio.mueble
      ? `¡+${hecho.premio.tickets} Libocoins y la miniatura! Te espera envuelta junto a la puerta`
      : `¡+${hecho.premio.tickets} Libocoins!`
    : miradaP
      ? `La visita ${mirada}: ${dichoDe(miradaP)}${mirada <= marcadas ? ' (ya es tuya)' : ''}`
      : hoy
        ? 'Toca la casilla de hoy para marcarla'
        : 'Vuelve otro día para la siguiente casilla';

  return (
    <section className="hcp-capa cal-capa" role="dialog" aria-modal="true" aria-label="Tu calendario de visitas" data-lista={(hoy && !hecho) || undefined} data-escape-local="open">
      <header className="hcp-banda">
        <Moneda lado={26} />
        <div>
          <p className="hcp-banda__de">
            Tus visitas · {marcadas} de {CASILLAS}
            {vuelta > 1 ? ` · vuelta ${vuelta}` : ''}
          </p>
          <p className="hcp-banda__para">{titulo}</p>
        </div>
        <button type="button" className="hcp-x" onClick={cerrar} disabled={ocupado} aria-label="Cerrar (volver al sillón)">
          ×
        </button>
      </header>
      <div
        className="hcp-toque"
        tabIndex={0}
        role="application"
        aria-label={`El calendario. ${indicacion} (o pulsa Intro)`}
        onPointerDown={alBajar}
        onPointerUp={alSoltar}
        onPointerCancel={() => (bajada.current = null)}
        onKeyDown={alTeclado}
      />
      <p className="hcp-indica" role="status">
        {indicacion}
      </p>

      <div className="hcp-pie cal-pie">
        <Semana foco={hecho ? hecho.casilla : (vista?.hoy ?? Math.max(1, Math.min(CASILLAS, marcadas + 1)))} marcadas={marcadas} vuelta={vuelta} hoyN={hecho ? null : vista?.hoy} recien={hecho?.casilla} />
        <p className="hcp-cifras cal-cifras">
          <span>{hoy && !hecho ? `Hoy: ${dichoDe(premioHoy)}` : sig.faltan > 0 ? `${sig.faltan === 1 ? 'Falta 1 visita' : `Faltan ${sig.faltan} visitas`} para la ${sig.n}` : 'Vuelta completa'}</span>
          <span>Sin racha: saltarte un día no quita nada</span>
        </p>
        {aviso ? (
          <p className="hcp-aviso" role="alert">
            {aviso}
          </p>
        ) : null}
        {hoy && !hecho ? (
          <button type="button" className="cal-recoger" disabled={ocupado} onClick={marcar}>
            <b>{ocupado ? 'Marcando…' : '¡Recoger!'}</b>
            <span>
              Marcar la visita {hoy.n} · <img src={MONEDA} alt="" width={16} height={16} /> +{premioHoy.tickets}
              {premioHoy.mueble ? ' y la miniatura' : ''}
            </span>
          </button>
        ) : null}
        <GranPremio marcadas={marcadas} vuelta={vuelta} />
        <div className="cal-ganar">
          <p className="cal-ganar__titulo">Más Libocoins, leyendo</p>
          <ul aria-label="Más formas de ganar Libocoins">
            <li data-ok={leyendo?.leerHoy || undefined}>
              <i aria-hidden="true">{leyendo?.leerHoy ? '✓' : `+${leerVale}`}</i>
              <span>{leyendo?.leerHoy ? `Hoy ya has leído: +${leerVale}` : `Apunta tu lectura de hoy: +${leerVale}`}</span>
            </li>
            <li data-ok={(leyendo?.librosSemana ?? 0) >= LEYENDO.librosSemana || undefined}>
              <i aria-hidden="true">{`${leyendo?.librosSemana ?? 0}/${LEYENDO.librosSemana}`}</i>
              <span>{`Termina un libro: +${LEYENDO.libro} (hasta ${LEYENDO.librosSemana} a la semana)`}</span>
            </li>
            <li>
              <i aria-hidden="true">+12</i>
              <span>Las misiones de la semana, en tu ordenador</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
