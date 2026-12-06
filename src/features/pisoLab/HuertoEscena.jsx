// 1.210 · Tu huertecito (docs/qa/huertecito.md). Francisco, 4-12-2026: «pensemos en un minijuego en 3D de cultivar tus semillas muy
// cozy y artesanal en macetas para tener tu propio huertecito»; el 5-12-2026: «quiero que el huertecito tenga otra función, que si la
// persona cuida sus plantas y hace los minijuegos bien cuando las coseche recoja monedas extra diarias como recompensa». Eligió «La
// terracita», «Riego y sol», «Cosecha diaria» y «Hasta 20 al día».
//
// Como la hucha y el calendario, vive en la escena de tu casa (huertoTerraza.js): la jardinera sobre la barandilla de la terracita,
// con un cartel colgado encima que dice lo que toca. Al tocarla, la cámara se pone delante de una maceta y todo pasa ahí: se elige
// la semilla y el sobre siembra; se riega manteniendo el dedo (el minijuego: suelta en la franja verde) y la planta crece una fase
// cada día que la riegas; hecha, cada día que la riegas da fruto, y al recogerlo saltan los Libocoins: 2, 3 o 4 según sus estrellas
// (la media de sus riegos) y uno más con sol (si ese día has leído). Entre todas, como mucho 20 al día. Nada se muere ni se seca.
// Lo cuenta el servidor (20270122120000_huerto.sql): aquí solo se enseña.
//
// 1.213 · Bloque 2 (Francisco, 6-12-2026; eligió «Solo la perfecta» y «Según estrellas»): madura, una planta se puede cosechar entera
// (se arranca, la maceta queda libre y vuelven semillas según sus estrellas: una, o dos con tres estrellas) y se apunta en tu
// herbario, el cuaderno con una lámina por planta cultivada hasta el final (Herbario.jsx). Tres plantas más: menta, tomatitos y lavanda.
// Con más vida («dale más vida a los menús»: movimiento, ilustración y color, y personajes): las macetas brotan, los sobres caen
// con su planta dibujada, la indicación salta al cambiar, el sobre que recibe semillas dice «+2», y Libo asoma en los momentos
// buenos (liboDelHuerto.js). Todo quieto con «reducir movimiento».
import { useEffect, useRef, useState } from 'react';
import { useAtras } from '../../hooks/useAtras';
import { cosecharHuerto, llevarPerfecta, plantarEnHuerto, recogerHuerto, regarHuerto } from '../edificio/service';
import { DE_BIENVENIDA, ORDEN_PLANTAS, PERFECTA, PLANTAS, RIEGO, TOPE_RAMITOS, monedasDe, pendientesDe, perfectaDe, puntoDeRiego, queToca, semillasDeCosecha } from '../edificio/huerto';
import { Herbario, IconoHerbario, Prensada } from './Herbario';
import { LiboHuerto } from './LiboHuerto';
import { liboDelHuerto } from './liboDelHuerto';
import { useLibrary } from '../../state/useLibrary';
import { estaVisible } from '../libo/libo';
import { todayKey } from '../edificio/dailyMissions';
import './hucha.css';
import './calendario.css';
import './huerto.css';

const MONEDA = '/assets/libo/libocoin-48.webp';
const Moneda = ({ lado = 18 }) => <img className="hcp-moneda" src={MONEDA} alt="" width={lado} height={lado} />;
const ARRIBA = 70;
const ABAJO = 170;
/** Lo que tarda el agua en llenar del todo (de 0 a 1), manteniendo el dedo. */
const RIEGO_MS = 1900;
/** Lo que hay que mantener, como poco, para que cuente como riego (un toque suelto no riega). */
const MINIMO = 0.08;

// Dibujitos de píxel para las macetas de la fila y el cartel
const Brote = () => (
  <svg viewBox="0 0 10 10" width="20" height="20" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="var(--accent-forest)" d="M4 3h1v5H4zM1 2h3v1H1zM0 1h2v1H0zM5 3h3v1H5zM7 2h3v1H7zM2 3h2v1H2z" />
    <path fill="var(--accent-terracotta)" d="M2 7h6v1H2zM3 8h4v2H3z" />
  </svg>
);
const Gota = () => (
  <svg viewBox="0 0 8 10" width="12" height="15" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="currentColor" d="M3 0h2v2H3zM2 2h4v2H2zM1 4h6v4H1zM2 8h4v2H2z" />
  </svg>
);
const Fruto = () => (
  <svg viewBox="0 0 8 9" width="13" height="15" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="var(--accent-forest)" d="M2 0h4v2H2z" />
    <path fill="currentColor" d="M1 2h6v4H1zM2 6h4v2H2zM3 8h2v1H3z" />
  </svg>
);
const Visto = () => (
  <svg viewBox="0 0 9 8" width="13" height="12" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="currentColor" d="M7 0h2v2H7zM6 2h2v2H6zM5 4h2v2H5zM4 6h2v2H4zM2 5h2v2H2zM0 3h2v2H0z" />
  </svg>
);
const Hueco = () => (
  <svg viewBox="0 0 10 8" width="15" height="12" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="currentColor" d="M0 0h10v2H0zM1 2h8v4H1zM2 6h6v2H2z" opacity="0.55" />
  </svg>
);
const Estrellas = ({ n }) => (
  <span className="hue-estrellas" aria-label={`${n} de 3 estrellas`}>
    {[1, 2, 3].map((k) => (
      <i key={k} data-on={k <= n || undefined} aria-hidden="true">
        ★
      </i>
    ))}
  </span>
);

// 1.212 · La perfecta, con su concordancia (la albahaca, las fresas, el girasol, los tomatitos)
const nombreDe = (m) => (m?.planta ? `${PLANTAS[m.planta].nombre}${m.perfecta ? ` ${perfectaDe(m.planta)}` : ''}` : 'Maceta vacía');
const semillasTexto = (n, planta) => `${n} ${n === 1 ? 'semilla' : 'semillas'} de ${PLANTAS[planta].nombre.toLowerCase()}`;
/** La que conviene mirar primero al abrirlo: algo por recoger, por regar o por plantar (con semillas); si no, la primera. */
function primeraQueToca(h) {
  const ms = h?.macetas ?? [];
  const hay = Object.values(h?.semillas ?? {}).some((n) => n > 0);
  for (const q of ['recoger', 'regar']) {
    const m = ms.find((x) => queToca(x) === q);
    if (m) return m.maceta;
  }
  const vacia = hay ? ms.find((x) => !x.planta) : null;
  return vacia?.maceta ?? 1;
}
/** Lo que pone el cartel: { texto, lista }. */
function cartelDe(h) {
  const p = pendientesDe(h);
  const semillas = Object.values(h?.semillas ?? {}).reduce((a, b) => a + b, 0);
  const vacias = (h?.macetas ?? []).filter((m) => !m.planta).length;
  if (p.recoger) return { texto: `¡A recoger! ${p.recoger}`, lista: true };
  if (p.regar) return { texto: p.regar === 1 ? '1 por regar' : `${p.regar} por regar`, lista: true };
  if (vacias && semillas) return { texto: 'A sembrar', lista: true };
  return { texto: 'Al día', lista: false };
}

/**
 * `apiRef`: la escena de tu casa (su `huerto`, `pintarHuerto`, onFrame, canvas); `listo`: dibujada; `escena`: cuántas veces se ha
 * dibujado; `oculto`: con algo abierto encima. `huerto`: tu huerto (`huertoDe`); `onHuerto(h)`: cambia. `abrir`: un número que, al
 * cambiar, lo abre (al tocar la jardinera en la escena).
 */
export function HuertoEscena({ apiRef, listo, escena = 0, oculto = false, huerto, onHuerto, onInventario = null, abrir = 0 }) {
  const [abierto, setAbierto] = useState(false);
  const [sel, setSel] = useState(1);
  const [ocupado, setOcupado] = useState(false);
  // El minijuego del riego: null, o { planta } (al plantar, la semilla elegida; al regar, null)
  const [riego, setRiego] = useState(null);
  const [agua, setAgua] = useState(0);
  const [vertiendo, setVertiendo] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [aviso, setAviso] = useState(null);
  // 1.213 · Cosechar entera pide confirmarlo (se arranca la planta); el herbario, abierto encima
  const [confirmar, setConfirmar] = useState(false);
  const [herbario, setHerbario] = useState(false);
  const { state: biblioteca } = useLibrary();
  const conLibo = estaVisible(biblioteca.settings);
  const cartelRef = useRef(null);
  const bajada = useRef(null);
  const chorro = useRef(null);

  const h = huerto;
  const m = h?.macetas?.[sel - 1] ?? null;
  const toca = queToca(m);
  // Regando: al plantar (con la semilla elegida) o siempre que la maceta pida agua (mantener el botón ya riega)
  const enRiego = Boolean(riego) || (toca === 'regar' && !resultado);
  const conCartel = Boolean(listo && h?.terraza && !oculto && !abierto);
  const cartel = h ? cartelDe(h) : null;

  // El cartel, encima de la jardinera (solo si se ve)
  useEffect(() => {
    const api = apiRef.current;
    if (!api?.huerto || !conCartel) return undefined;
    const poner = () => {
      const el = cartelRef.current;
      const p = apiRef.current?.huerto?.ancla();
      if (!el) return;
      el.hidden = !p?.dentro;
      if (!p?.dentro) return;
      const mitad = Math.ceil(el.offsetWidth / 2) + 6;
      const x = Math.round(Math.max(mitad, Math.min(p.width - mitad, p.x)));
      const y = Math.round(Math.max(ARRIBA, Math.min(p.height - ABAJO, p.y)));
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    };
    poner();
    api.onFrame(poner, 'huerto-cartel');
    return () => api.onFrame(null, 'huerto-cartel');
  }, [conCartel, escena, apiRef, listo]);

  const abrirlo = () => {
    if (abierto || !h?.terraza) return;
    const k = primeraQueToca(h);
    setSel(k);
    setAbierto(true);
    setAviso(null);
    setResultado(null);
    setRiego(null);
    setConfirmar(false);
    setHerbario(false);
    apiRef.current?.huerto?.acercar(k);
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

  const pararChorro = () => {
    cancelAnimationFrame(chorro.current?.raf ?? 0);
    chorro.current = null;
  };
  const cancelarRiego = () => {
    pararChorro();
    setVertiendo(false);
    apiRef.current?.huerto?.verter(sel, false);
    apiRef.current?.huerto?.secar(sel);
    setRiego(null);
    setAgua(0);
  };
  const cerrar = async () => {
    if (ocupado) return;
    // Primero se cierra lo último abierto: el herbario, la confirmación
    if (herbario) {
      setHerbario(false);
      return;
    }
    if (confirmar) {
      setConfirmar(false);
      return;
    }
    if (riego) {
      // A mitad del riego, Atrás solo lo deja (sin regar)
      cancelarRiego();
      return;
    }
    setAbierto(false);
    setResultado(null);
    await apiRef.current?.huerto?.alejar();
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
  useEffect(() => () => pararChorro(), []);

  const elegir = (k) => {
    if (ocupado || riego || k === sel) return;
    setSel(k);
    setResultado(null);
    setAviso(null);
    setConfirmar(false);
    apiRef.current?.huerto?.acercar(k, 520);
  };

  // ── El riego: mantener el dedo vierte; al soltar, cuenta lo echado ──
  const empezarRiego = (planta = null) => {
    setRiego({ planta });
    setAgua(0);
    setResultado(null);
    setAviso(null);
  };
  const verter = () => {
    if (!enRiego || ocupado || chorro.current) return;
    setVertiendo(true);
    setAviso(null);
    const api = apiRef.current?.huerto;
    api?.verter(sel, true);
    const t0 = performance.now();
    const paso = (t) => {
      if (!chorro.current) return;
      const f = Math.min(1, (t - t0) / RIEGO_MS);
      chorro.current.f = f;
      setAgua(f);
      api?.agua(sel, f);
      chorro.current.raf = requestAnimationFrame(paso);
    };
    chorro.current = { f: 0, raf: requestAnimationFrame(paso) };
  };
  const soltar = async () => {
    const c = chorro.current;
    if (!c) return;
    pararChorro();
    setVertiendo(false);
    const api = apiRef.current?.huerto;
    api?.verter(sel, false);
    if (c.f < MINIMO) {
      api?.secar(sel);
      setAgua(0);
      setAviso('Mantén el dedo para que salga el agua y suelta en la franja verde');
      return;
    }
    const punto = puntoDeRiego(c.f);
    const k = sel;
    const planta = riego?.planta ?? null;
    setOcupado(true);
    try {
      const nuevo = planta ? await plantarEnHuerto(k, planta, todayKey(), punto) : await regarHuerto(k, todayKey(), punto);
      const antes = m?.fase ?? 0;
      const ahora = nuevo?.macetas?.[k - 1]?.fase ?? antes;
      apiRef.current?.pintarHuerto?.(nuevo, planta || ahora !== antes ? k : null);
      api?.secar(k);
      onHuerto(nuevo);
      // 1.212 · Con tres estrellas, al madurar puede salir perfecta (1 de cada 5)
      const perfecta = !planta && !m?.perfecta && Boolean(nuevo?.macetas?.[k - 1]?.perfecta);
      setResultado({ tipo: 'riego', punto, agua: c.f, crece: !planta && ahora !== antes, planta, perfecta });
    } catch (e) {
      api?.secar(k);
      setAviso(e?.message || 'No se ha podido regar. Prueba otra vez.');
    } finally {
      setRiego(null);
      setAgua(0);
      setOcupado(false);
    }
  };

  const sembrar = async (planta) => {
    if (ocupado || riego || !(h?.semillas?.[planta] > 0)) return;
    setOcupado(true);
    setResultado(null);
    setAviso(null);
    await apiRef.current?.huerto?.sembrar(sel, planta);
    setOcupado(false);
    empezarRiego(planta);
  };

  const valen = m?.planta ? monedasDe(m.estrellas, h?.sol, m.perfecta) : 0;
  const quedan = Math.max(0, (h?.tope ?? 20) - (h?.ganado ?? 0));
  const recoger = async () => {
    if (ocupado || toca !== 'recoger') return;
    setOcupado(true);
    setAviso(null);
    try {
      const r = await recogerHuerto(sel, todayKey());
      await apiRef.current?.huerto?.recoger(sel, r.ganados, m.planta);
      apiRef.current?.pintarHuerto?.(r);
      onHuerto(r);
      setResultado({ tipo: 'cosecha', ganados: r.ganados, conSol: r.conSol, planta: m.planta });
    } catch (e) {
      setAviso(e?.message || 'No se ha podido recoger. Prueba otra vez.');
    } finally {
      setOcupado(false);
    }
  };

  // 1.212 · Llevar la perfecta a tu piso: deja la maceta libre, llega a Decorar y hoy leer da 20
  const llevar = async () => {
    if (ocupado || riego || !m?.perfecta || !m.madura) return;
    setOcupado(true);
    setAviso(null);
    try {
      const planta = m.planta;
      const r = await llevarPerfecta(sel, todayKey());
      apiRef.current?.pintarHuerto?.(r);
      onHuerto(r);
      onInventario?.(r.inventario);
      setResultado({ tipo: 'llevada', planta, extra: r.extra, nueva: r.laminaNueva });
    } catch (e) {
      setAviso(e?.message || 'No se ha podido llevar. Prueba otra vez.');
    } finally {
      setOcupado(false);
    }
  };

  // 1.213 · Cosechar entera: se arranca, la maceta queda libre, vuelven semillas y se apunta en el herbario
  const cosechar = async () => {
    if (ocupado || riego || !m?.madura) return;
    if (!confirmar) {
      setConfirmar(true);
      setResultado(null);
      setAviso(null);
      return;
    }
    setOcupado(true);
    setAviso(null);
    try {
      const planta = m.planta;
      const r = await cosecharHuerto(sel, todayKey());
      await apiRef.current?.huerto?.arrancar(sel, r.semillasVuelven, planta);
      apiRef.current?.pintarHuerto?.(r);
      onHuerto(r);
      setResultado({ tipo: 'cosechada', planta, semillas: r.semillasVuelven, nueva: r.laminaNueva, ramito: r.ramito });
    } catch (e) {
      setAviso(e?.message || 'No se ha podido cosechar. Prueba otra vez.');
    } finally {
      setConfirmar(false);
      setOcupado(false);
    }
  };

  // Tocar la escena de cerca: otra maceta, se elige; la elegida, hace lo que toca (recoger)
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
    const t = apiRef.current?.huerto?.tocar(...enLienzo(e));
    if (!t?.maceta) return;
    if (t.maceta !== sel) elegir(t.maceta);
    else if (toca === 'recoger') recoger();
  };

  // ── El cartel, en tu casa ──
  const elCartel = conCartel ? (
    <button ref={cartelRef} type="button" className="hcp-cartel hue-cartel" data-lista={cartel.lista || undefined} hidden onClick={abrirlo} aria-label={`Tu huerto: ${cartel.texto}`}>
      <span className="hue-cartel__ficha" aria-hidden="true">
        <Brote />
        <span>{cartel.texto}</span>
      </span>
    </button>
  ) : null;

  if (!abierto) return elCartel;

  // ── De cerca ──
  const p = m?.planta ? PLANTAS[m.planta] : null;
  // 1.214 · Cosechar entera también guarda un ramito (hasta 9 de cada), que se regala al visitar a un amigo o a un vecino
  const conRamito = Boolean(m?.planta && h?.ramitos) && (h.ramitos[m.planta] ?? 0) < TOPE_RAMITOS;
  const ramitos = Object.values(h?.ramitos ?? {}).reduce((a, b) => a + b, 0);
  const hayLista = toca === 'recoger' || toca === 'regar' || (toca === 'plantar' && Object.values(h?.semillas ?? {}).some((n) => n > 0));
  const indicacion = (() => {
    if (aviso) return aviso;
    if (riego) return vertiendo ? 'Suelta en la franja verde…' : riego.planta ? 'El primer riego: mantén el dedo y suelta en la franja verde' : 'Mantén el dedo para regar y suelta en la franja verde';
    if (resultado?.tipo === 'riego') {
      const dicho = resultado.punto === 3 ? '¡En su punto!' : resultado.punto === 2 ? 'Casi en su punto' : resultado.agua < RIEGO.desde ? 'Le ha faltado agua' : 'Demasiada agua';
      if (resultado.perfecta) return `${dicho} · ¡Planta perfecta! Da el doble y puedes llevarla a tu piso`;
      return resultado.planta ? `${dicho} · Sembrada. Riégala cada día y crecerá` : resultado.crece ? `${dicho} · ¡Ha crecido!` : `${dicho} · Regada`;
    }
    if (confirmar) return `¿Cosecharla entera? Se arranca y la maceta queda libre · ${semillasTexto(semillasDeCosecha(m.estrellas), m.planta)}${conRamito ? ' y un ramito' : ''}`;
    if (resultado?.tipo === 'cosechada') return `¡Cosechada! +${semillasTexto(resultado.semillas, resultado.planta)}${resultado.ramito ? ' y un ramito para regalar' : ''}${resultado.nueva ? ' · Lámina nueva en tu herbario' : ''}`;
    if (resultado?.tipo === 'llevada') return `¡Ya está en tu piso! Colócala en Decorar · Hoy, leer da +${PERFECTA.leer}${resultado.extra > 0 ? ` (+${resultado.extra} ya)` : ''}`;
    if (resultado?.tipo === 'cosecha') return resultado.ganados > 0 ? `¡+${resultado.ganados} Libocoins${resultado.conSol ? ', con su sol' : ''}!` : 'Recogida. Hoy el huerto ya ha dado sus 20';
    if (toca === 'plantar') return Object.values(h?.semillas ?? {}).some((n) => n > 0) ? 'Elige una semilla para esta maceta' : 'No te quedan semillas: cosecha entera una planta o haz los tres encargos de don Celestino';
    if (toca === 'regar') return m.madura ? 'Riégala y hoy dará fruto' : 'Hoy aún no la has regado';
    if (toca === 'recoger') return 'Toca la planta o «¡Recoger!»';
    return m.madura ? 'Mañana vuelve a dar fruto si la riegas, o cosecharla entera' : 'Regada. Mañana crece otra fase';
  })();
  // Libo, solo en los momentos buenos (una perfecta, una lámina nueva…)
  const dicho = conLibo && !riego ? liboDelHuerto(resultado, h.herbario) : null;

  return (
    <section className="hcp-capa hue-capa" role="dialog" aria-modal="true" aria-label="Tu huerto" data-lista={(hayLista && !resultado && !riego) || undefined} data-escape-local="open">
      <header className="hcp-banda">
        <Moneda lado={26} />
        <div>
          <p className="hcp-banda__de">
            Tu huerto · Hoy: {h.ganado} de {h.tope}
          </p>
          <p className="hcp-banda__para">
            {sel}. {nombreDe(m)}
          </p>
        </div>
        <button type="button" className="hue-abre-herbario" onClick={() => setHerbario(true)} disabled={ocupado || Boolean(riego)} aria-label={`Tu herbario: ${Object.keys(h.herbario ?? {}).length} de ${ORDEN_PLANTAS.length} plantas`}>
          <IconoHerbario />
          <span aria-hidden="true">{Object.keys(h.herbario ?? {}).length}/{ORDEN_PLANTAS.length}</span>
        </button>
        <button type="button" className="hcp-x" onClick={cerrar} disabled={ocupado} aria-label={riego ? 'Dejar el riego' : 'Cerrar (volver)'}>
          ×
        </button>
      </header>
      <div className="hcp-toque" tabIndex={-1} aria-hidden="true" onPointerDown={alBajar} onPointerUp={alSoltar} onPointerCancel={() => (bajada.current = null)} />
      <p className="hcp-indica" role="status">
        <span key={indicacion} className="hue-indica__t">
          {indicacion}
        </span>
      </p>

      <div className="hcp-pie hue-pie">
        {dicho ? <LiboHuerto key={dicho.texto} pose={dicho.pose} texto={dicho.texto} /> : null}
        <ol className="hue-macetas" aria-label="Tus macetas">
          {h.macetas.map((x, k) => {
            const q = queToca(x);
            return (
              <li key={x.maceta} style={{ '--i': k }}>
                <button type="button" className="hue-maceta" data-toca={q} aria-current={x.maceta === sel || undefined} disabled={Boolean(riego) || ocupado} onClick={() => elegir(x.maceta)} aria-label={`Maceta ${x.maceta}: ${nombreDe(x)}${q === 'recoger' ? ', para recoger' : q === 'regar' ? ', por regar' : q === 'plantar' ? ', vacía' : ', al día'}`}>
                  {q === 'plantar' ? <Hueco /> : q === 'regar' ? <Gota /> : q === 'recoger' ? <Fruto /> : <Visto />}
                </button>
              </li>
            );
          })}
        </ol>

        {p && !riego ? (
          <div key={`${sel}-${m.planta}-${m.madura}`} className="hue-ficha" data-perfecta={m.perfecta || undefined}>
            <div>
              <p className="hue-ficha__nombre">{p.nombre}</p>
              <p className="hue-ficha__fase">
                {m.perfecta ? '✦ Perfecta: el doble cada día que la riegas' : m.madura ? 'Hecha: da fruto cada día que la riegas' : `Fase ${m.fase} de ${p.fases} · ${p.fases - m.fase === 1 ? 'falta 1 riego' : `faltan ${p.fases - m.fase} riegos`}`}
              </p>
              <ol className="hue-fases" aria-hidden="true">
                {Array.from({ length: p.fases }, (_, k) => (
                  <li key={k} data-hecha={k < m.fase || undefined} />
                ))}
              </ol>
            </div>
            <div className="hue-ficha__valen">
              <Estrellas n={m.estrellas} />
              <span>
                <Moneda lado={14} /> {valen} al recoger
              </span>
            </div>
          </div>
        ) : null}

        {toca === 'plantar' && !riego ? (
          <ul className="hue-semillas" aria-label="Tus semillas">
            {ORDEN_PLANTAS.filter((id) => DE_BIENVENIDA.includes(id) || (h.semillas[id] ?? 0) > 0).map((id, k) => {
              const n = h.semillas[id] ?? 0;
              const sube = resultado?.tipo === 'cosechada' && resultado.planta === id && resultado.semillas > 0 ? resultado.semillas : 0;
              return (
                <li key={id} style={{ '--i': k }}>
                  <button type="button" className="hue-sobre" data-planta={id} data-sube={sube > 0 || undefined} disabled={n < 1 || ocupado} onClick={() => sembrar(id)} aria-label={`Sembrar ${PLANTAS[id].nombre} (te quedan ${n}; da fruto con ${PLANTAS[id].fases} riegos)`}>
                    <i aria-hidden="true">
                      <Prensada planta={id} ancho={20} className="hue-sobre__dibujo" />
                    </i>
                    {sube > 0 ? (
                      <em className="hue-sobre__mas" aria-hidden="true">
                        +{sube}
                      </em>
                    ) : null}
                    <b>{PLANTAS[id].nombre}</b>
                    <span>
                      ×{n} · {PLANTAS[id].fases} riegos
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {enRiego ? (
          <div className="hue-riego">
            <div className="hue-jarra" style={{ '--agua': agua, '--desde': RIEGO.desde, '--hasta': RIEGO.hasta, '--casi': RIEGO.casi }} role="meter" aria-label="El agua" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(agua * 100)}>
              <span className="hue-jarra__casi" aria-hidden="true" />
              <span className="hue-jarra__punto" aria-hidden="true" />
              <b aria-hidden="true" />
            </div>
            <button
              type="button"
              className="hue-regar"
              data-vertiendo={vertiendo || undefined}
              disabled={ocupado}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                verter();
              }}
              onPointerUp={soltar}
              onPointerCancel={soltar}
              onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                  e.preventDefault();
                  verter();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') soltar();
              }}
              onContextMenu={(e) => e.preventDefault()}
            >
              <Gota />
              <b>{ocupado ? 'Regando…' : vertiendo ? '¡Suelta en la franja verde!' : 'Mantén para regar'}</b>
            </button>
          </div>
        ) : null}

        {m?.perfecta && m.madura && !enRiego && toca !== 'recoger' && !confirmar ? (
          <button type="button" className="cal-recoger hue-llevar" disabled={ocupado} onClick={llevar}>
            <b>{ocupado ? 'Llevando…' : 'Llevar a tu piso'}</b>
            <span>De adorno · hoy, leer da +{PERFECTA.leer}</span>
          </button>
        ) : null}

        {m?.madura && !enRiego && toca !== 'recoger' ? (
          <div className="hue-cosechar" data-confirmar={confirmar || undefined}>
            <button type="button" className="hue-cosechar__si" disabled={ocupado} onClick={cosechar}>
              <b>{ocupado ? 'Cosechando…' : confirmar ? 'Sí, cosecharla entera' : 'Cosechar entera'}</b>
              <span>
                +{semillasTexto(semillasDeCosecha(m.estrellas), m.planta)}
                {conRamito ? ' · un ramito' : ''}
                {h.herbario?.[m.planta] ? '' : ' · lámina nueva'}
              </span>
            </button>
            {confirmar ? (
              <button type="button" className="hue-cosechar__no" disabled={ocupado} onClick={() => setConfirmar(false)}>
                Ahora no
              </button>
            ) : null}
          </div>
        ) : null}

        {(resultado?.tipo === 'cosechada' || resultado?.tipo === 'llevada') && resultado.nueva ? (
          <button type="button" className="hue-ver-herbario" onClick={() => setHerbario(true)}>
            <IconoHerbario /> Ver tu herbario
          </button>
        ) : null}

        {toca === 'recoger' && !riego ? (
          <button type="button" className="cal-recoger hue-recoger" disabled={ocupado} onClick={recoger}>
            <b>{ocupado ? 'Recogiendo…' : '¡Recoger!'}</b>
            <span>
              {PLANTAS[m.planta].fruto} · <img src={MONEDA} alt="" width={16} height={16} /> +{Math.min(valen, quedan)}
            </span>
          </button>
        ) : null}

        <p className="hcp-cifras hue-cifras">
          <span>
            Hoy: {h.ganado} de {h.tope} Libocoins del huerto
          </span>
          <span className="hue-sol" data-sol={h.sol || undefined}>
            {h.sol ? '☀ Hoy has leído: +1 por cosecha' : '☀ Lee hoy y cada cosecha da +1'}
          </span>
          {h.efecto ? <span className="hue-efecto">✦ Lectura con premio: hoy, leer da +{PERFECTA.leer}</span> : null}
          {ramitos > 0 ? (
            <span className="hue-ramitos" data-sube={resultado?.tipo === 'cosechada' && resultado.ramito ? true : undefined}>
              ✿ {ramitos === 1 ? 'Un ramito' : `${ramitos} ramitos`} para regalar · {h.ramitoHoy ? 'hoy ya has regalado uno' : 'uno al día, al visitar a un amigo o a un vecino'}
            </span>
          ) : null}
        </p>
        {aviso && !riego ? (
          <p className="hcp-aviso" role="alert">
            {aviso}
          </p>
        ) : null}
      </div>
      {herbario ? <Herbario herbario={h.herbario} semillas={h.semillas} nueva={resultado?.nueva ? resultado.planta : null} libo={conLibo} onCerrar={() => setHerbario(false)} /> : null}
    </section>
  );
}
