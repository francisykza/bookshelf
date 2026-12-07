// La caja del Almacén del Puerto (1.99, §99): los artículos del carrito, el descuento del día («Sella el albarán», opcional)
// y el total antes de confirmar. Lo que se cobra lo calcula el servidor; aquí solo se enseña y se pide.
import { useEffect, useRef, useState } from 'react';
import { isPieza, sinRebajas, ticketsText } from '../economy';
import { DESCUENTOS, MARCAS, PASOS, TOLERANCIA, acierta, duracion, marcaDe, planoEn, posicion, pctDe } from './albaran';
import { sonar } from './albaranSfx';
import { Button } from '../../../components/ui';

/** «Mañana a las 0:00» (o la fecha, si fuera otra): cuándo vuelve el albarán, según el servidor. */
export function vuelveTexto(vuelve) {
  if (!vuelve) return '';
  const d = new Date(vuelve);
  const hoy = new Date();
  const manana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1);
  const hora = d.toLocaleTimeString('es-ES', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const mismoDia = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (mismoDia(d, manana)) return `mañana a las ${hora}`;
  if (mismoDia(d, hoy)) return `hoy a las ${hora}`;
  return `el ${d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} a las ${hora}`;
}

/**
 * El minijuego: tres planos pasan por la cinta del mostrador y se sellan cuando su casilla está bajo el sello. `sello`:
 * { modo, empezado, marcas } del servidor; `offset`: hora del servidor menos la de aquí. Con `soloMirar`, se ve la partida
 * de quien te acompaña sin poder tocarla. `piezas`: los muebles del carrito, que salen dibujados en los planos;
 * `dibujo(id)`: su miniatura. Se sella con el botón, tocando la cinta o con la barra espaciadora.
 * Lo que se enseña es lo que ha pasado: la tinta cae donde estaba el plano al bajar el sello (sin falsos «casi»).
 * Con `escena` (la API del almacén en 3D), la cinta, el sello y los planos están en el mostrador de verdad y aquí solo
 * quedan el botón y la marcha del albarán; `onFin` avisa un momento después de cerrarse, para volver a la caja.
 */
export function SellaAlbaran({ sello, offset = 0, onSellar = () => {}, soloMirar = false, quien = '', piezas = [], dibujo = null, soundOn = false, escena = null, onFin = null }) {
  const ahora = () => Date.now() + offset - sello.empezado;
  const [t, setT] = useState(ahora);
  const [locales, setLocales] = useState([null, null, null]);
  // Dónde cayó la tinta en cada plano: la posición del plano al bajar el sello (fracción del recorrido)
  const [golpes, setGolpes] = useState([null, null, null]);
  const [baja, setBaja] = useState(0);
  const [pop, setPop] = useState(null);
  const enviados = useRef(new Set());
  const boton = useRef(null);
  const raiz = useRef(null);
  const visto = useRef(-1);
  const fin = duracion(sello.modo);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const now = Date.now() + offset - sello.empezado;
      setT(now);
      if (now < fin + 300) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [sello.empezado, sello.modo, offset, fin]);
  useEffect(() => {
    if (soloMirar) return;
    raiz.current?.scrollIntoView({ block: 'nearest' });
    boton.current?.focus({ preventScroll: true });
  }, [soloMirar]);
  const marcas = [0, 1, 2].map((j) => (sello.marcas?.[j] === true || sello.marcas?.[j] === false ? sello.marcas[j] : locales[j]));
  const k = planoEn(sello.modo, t);
  const pos = k >= 0 && k < 3 ? posicion(sello.modo, k, t) : null;
  // Un plano que pasa sin sellar cuenta como fallado (se avisa al servidor una vez)
  useEffect(() => {
    if (soloMirar) return;
    for (let j = 0; j < Math.min(k, 3); j += 1) {
      if (marcas[j] == null && !enviados.current.has(j)) {
        enviados.current.add(j);
        setLocales((l) => l.map((v, i) => (i === j ? false : v)));
        setPop({ n: j, texto: 'Se fue sin sellar', tipo: 'fuera' });
        onSellar(j, false);
      }
    }
  });
  // Cada plano nuevo entra con un roce de papel
  useEffect(() => {
    if (k >= 0 && k < 3 && visto.current !== k) {
      visto.current = k;
      sonar('entra', soundOn && !soloMirar);
    }
  }, [k, soundOn, soloMirar]);
  const acabado = t >= fin || marcas.every((m) => m != null);
  const marca = k >= 0 && k < 3 ? marcaDe(sello.modo, k) : MARCAS[0];
  const lista = marcas.filter((m) => m === true).length;
  // Al cerrarse, el albarán suena según los sellos
  const cerrado = useRef(false);
  useEffect(() => {
    if (acabado && !cerrado.current) {
      cerrado.current = true;
      sonar('final', soundOn && !soloMirar, lista);
    }
  }, [acabado, soundOn, soloMirar, lista]);

  const sellar = () => {
    const tNow = ahora();
    const kNow = planoEn(sello.modo, tNow);
    if (soloMirar || kNow < 0 || kNow > 2 || marcas[kNow] != null || enviados.current.has(kNow)) return;
    const pNow = posicion(sello.modo, kNow, tNow);
    const hit = acierta(sello.modo, kNow, pNow);
    const clavado = hit && (sello.modo === 'sinprisa' || Math.abs(pNow - MARCAS[kNow]) <= TOLERANCIA / 3);
    enviados.current.add(kNow);
    setBaja((n) => n + 1);
    setGolpes((g) => g.map((v, i) => (i === kNow ? pNow : v)));
    setLocales((l) => l.map((v, i) => (i === kNow ? hit : v)));
    setPop({
      n: kNow,
      texto: clavado ? '¡Clavado!' : hit ? '¡Sellado!' : 'Fuera de la casilla',
      tipo: clavado ? 'clavado' : hit ? 'sellado' : 'fuera',
    });
    sonar('golpe', soundOn);
    sonar(clavado ? 'clavado' : hit ? 'sellado' : 'fuera', soundOn);
    onSellar(kNow, hit);
  };
  // En la escena: cada fotograma mueve los planos y el sello del mostrador; tocar la escena sella
  const sellarRef = useRef(sellar);
  useEffect(() => {
    sellarRef.current = sellar;
  });
  useEffect(() => {
    if (!escena || soloMirar) return undefined;
    escena.juego(() => sellarRef.current());
    return () => escena.juego(null);
  }, [escena, soloMirar]);
  useEffect(() => {
    if (!escena) return;
    escena.albaran({ k: acabado ? -1 : k, pos: acabado ? null : pos, marca, tinta: k >= 0 && k < 3 ? golpes[k] : null, sellado: k >= 0 && k < 3 ? marcas[k] : null, baja });
  });
  // Al cerrarse, un momento para ver el descuento estampado y se vuelve a la caja
  useEffect(() => {
    if (!acabado || !onFin) return undefined;
    const id = setTimeout(onFin, 2200);
    return () => clearTimeout(id);
  }, [acabado, onFin]);

  const pieza = (j) => (piezas.length ? piezas[j % piezas.length] : null);
  const dice = soloMirar
    ? acabado
      ? `${quien} ha sellado ${lista} de 3.`
      : `${quien} está sellando su albarán…`
    : acabado
      ? `Albarán cerrado: ${lista} de 3 sellados, ${pctDe(marcas)} % de descuento para una compra de hoy.`
      : k < 0
        ? 'Prepárate: llega el primer plano…'
        : sello.modo === 'sinprisa'
          ? 'El plano avanza a saltos. Sella cuando su casilla quede bajo el sello.'
          : lista === 2 && k === 2
            ? 'Dos de dos. El último, con calma.'
            : 'Sella cuando la casilla del plano pase bajo el sello.';
  // Dónde está la tinta: se mueve con el plano desde donde cayó
  const tinta = k >= 0 && k < 3 && pos != null && golpes[k] != null ? marca + (pos - golpes[k]) : null;
  const cinta = sello.modo === 'sinprisa' ? Math.floor(Math.max(0, t) / 1000) * 12 : Math.max(0, t) * 0.07;

  return (
    <div
      ref={raiz}
      className={escena ? 'alb alb--escena' : 'alb'}
      data-modo={sello.modo}
      data-acabado={acabado || undefined}
      data-mirando={soloMirar || undefined}
      data-k={k}
      data-pos={pos == null || acabado ? undefined : pos.toFixed(4)}
      data-marca={marca.toFixed(4)}
      data-sellado={k >= 0 && k < 3 && marcas[k] != null ? String(marcas[k]) : undefined}
    >
      <p className="alb__dice" aria-live="polite">
        {dice}
      </p>
      {escena && pop && pop.n === k && !acabado && (
        <p key={`${pop.n}:${pop.texto}`} className="alb__pop alb__pop--escena" data-tipo={pop.tipo}>
          {pop.texto}
        </p>
      )}
      {escena && acabado && (
        <p className="alb__cierre alb__cierre--escena" data-n={lista}>
          −{pctDe(marcas)} %
        </p>
      )}
      {!escena && (
        <div
          className="alb__mesa"
          aria-hidden="true"
          style={{ '--cinta': `${-cinta % 24}px` }}
          onPointerDown={(e) => {
            if (e.button === 0) sellar();
          }}
        >
          <div className="alb__cinta" />
          <div className="alb__pista">
            {sello.modo === 'sinprisa' && (
              <div className="alb__pasos">
                {Array.from({ length: PASOS }, (_, i) => (
                  <span key={i} style={{ left: `${(i / (PASOS - 1)) * 100}%` }} />
                ))}
              </div>
            )}
            <span className="alb__marca" style={{ left: `${marca * 100}%` }} />
            {pos != null && !acabado && (
              <span className="alb__plano" data-sellado={marcas[k] == null ? undefined : String(marcas[k])} style={{ left: `${pos * 100}%` }}>
                <span className="alb__plano-dibujo">{pieza(k) && dibujo ? <img src={dibujo(pieza(k))} alt="" width="30" height="30" /> : <i />}</span>
                <span className="alb__casilla" />
              </span>
            )}
            {tinta != null && !acabado && <span className="alb__tinta" data-ok={String(marcas[k] === true)} style={{ left: `${tinta * 100}%` }} />}
            {soloMirar && pos != null && !acabado && marcas[k] === true && <span className="alb__tinta" data-ok="true" style={{ left: `${pos * 100}%` }} />}
            <span className="alb__sello" style={{ left: `${marca * 100}%` }}>
              <span key={baja} className="alb__sello-cuerpo" data-baja={baja > 0 || undefined} />
            </span>
            {pop && pop.n === k && !acabado && (
              <span key={`${pop.n}:${pop.texto}`} className="alb__pop" data-tipo={pop.tipo} style={{ left: `${marca * 100}%` }}>
                {pop.texto}
              </span>
            )}
          </div>
          {acabado && (
            <span className="alb__cierre" data-n={lista}>
              −{pctDe(marcas)} %
            </span>
          )}
        </div>
      )}
      <ol className="alb__marcas" aria-label="Planos sellados">
        {marcas.map((m, j) => (
          <li key={j} data-m={m == null ? 'nada' : String(m)} data-ahora={j === k && !acabado ? '' : undefined}>
            <span className="alb__mini" aria-hidden="true">
              {pieza(j) && dibujo ? <img src={dibujo(pieza(j))} alt="" width="18" height="18" /> : null}
              {m === true && <b>OK</b>}
            </span>
            <span className="alb__mini-texto">{m == null ? `Plano ${j + 1}: por sellar` : m ? `Plano ${j + 1}: sellado` : `Plano ${j + 1}: fallado`}</span>
          </li>
        ))}
      </ol>
      {!soloMirar && !acabado && (
        <button type="button" ref={boton} className="alb__sellar" onClick={sellar} disabled={pos == null || marcas[k] != null}>
          ¡Sellar!
        </button>
      )}
    </div>
  );
}

/** El albarán ya sellado (en la caja, mientras dura el día): los tres planos con su sello y el descuento estampado. */
export function AlbaranSellado({ marcas = [], pct = 0, recien = false }) {
  return (
    <div className="alb-hoja" data-recien={recien || undefined} aria-hidden="true">
      {[0, 1, 2].map((j) => (
        <span key={j} className="alb-hoja__plano" data-m={String(marcas[j] === true)} style={{ '--i': j }}>
          {marcas[j] === true ? 'OK' : '—'}
        </span>
      ))}
      <b className="alb-hoja__pct" data-pct={pct}>
        {pct ? `−${pct} %` : '0 %'}
      </b>
    </div>
  );
}

// ── 1.194 · El carrito y la caja, más ligeros (Francisco, 3-12-2026, maqueta de qa-report/caja-almacen-propuesta/) ──
// Cada línea dice «n × precio = total»; el albarán va aparte y solo entra en la cuenta cuando lo has ganado; si algo ha cambiado
// desde que lo metiste (su oferta acabó, lo llevas de otro día), se dice antes de pagar. Las cuentas, las del servidor.

const muebles = (n) => (n === 1 ? '1 mueble' : `${n} muebles`);

/** Los sellos de una línea: su oferta, si ha subido, desde cuándo la llevas y si es de una habitación especial. */
function sellosDe(l, donde) {
  const c = l.cambios ?? {};
  const s = [];
  if (l.oferta) s.push(['oferta', `−${l.oferta.pct} % ${l.oferta.tipo === 'semana' ? 'esta semana' : 'hoy'}`]);
  if (c.acabo) s.push(['acabo', 'la oferta acabó']);
  else if (c.sube) s.push(['acabo', 'ha subido']);
  if (c.otroDia) s.push(['antes', donde !== 'carrito' ? c.otroDia : c.otroDia === 'de otra visita' ? 'De otra visita' : `En el carrito ${c.otroDia}`]);
  if (sinRebajas(l.id)) s.push(['especial', donde === 'carrito' ? `${isPieza(l.id) ? 'Pieza de autor' : 'Habitación especial'} · sin rebajas` : 'sin rebajas']);
  return s;
}

/** Una línea de la cuenta: el dibujo, el nombre, «n × precio = total» (tachado, el precio de antes) y sus sellos. */
function LineaCuenta({ l, dibujo = null, donde = 'caja', children = null }) {
  const c = l.cambios ?? {};
  const tachado = l.oferta ? l.base : c.sube ? c.antes : null;
  const sellos = donde === 'recibo' ? [] : sellosDe(l, donde);
  return (
    <li className="alm-hoja__linea" data-oferta={l.oferta?.tipo}>
      {dibujo ? <img className="alm-hoja__dibujo" src={dibujo(l.id)} alt="" width="44" height="44" /> : null}
      <span className="alm-hoja__nombre">{l.nombre}</span>
      <span className="alm-hoja__cuenta">
        {tachado != null && donde !== 'recibo' ? (
          <s>
            <span className="alm-hoja__oculto">antes </span>
            {tachado}
          </s>
        ) : null}
        {l.n} × {l.precio} = {l.n * l.precio}
      </span>
      {sellos.length > 0 && (
        <span className="alm-hoja__sellos">
          {sellos.map(([t, txt]) => (
            <span key={t} className={`alm-hoja__sello alm-hoja__sello--${t}`}>
              {txt}
            </span>
          ))}
        </span>
      )}
      {children ? <span className="alm-hoja__mando">{children}</span> : null}
    </li>
  );
}

/** Lo que conviene saber antes de pagar: lo que ha subido desde que lo metiste y lo que llevas de otro día. */
function avisosDe(lineas) {
  const a = [];
  for (const l of lineas) {
    const c = l.cambios ?? {};
    if (c.sube)
      a.push(
        <li key={`${l.id}:sube`}>
          <b>{l.nombre}</b>: {c.acabo ? 'la oferta acabó' : 'ha subido'}; ahora cuesta {l.precio} (lo metiste a {c.antes}).
        </li>,
      );
    if (c.otroDia)
      a.push(
        <li key={`${l.id}:dia`}>
          <b>{l.nombre}</b>: {c.otroDia === 'de otra visita' ? 'lo llevas en el carrito de otra visita' : `en el carrito ${c.otroDia}`}.
        </li>,
      );
  }
  return a;
}

/** El carrito: cada línea con su cuenta, sus cantidades y «Quitar»; abajo, lo que suma, «Vaciar» e «Ir a caja». */
export function CarritoHoja({ lineas, dibujo = null, max = 10, onCambiar, onVaciar, onCaja, vacio = null }) {
  if (!lineas.length) return <div className="lt-modal__cuerpo alm-hoja__cuerpo">{vacio}</div>;
  const unidades = lineas.reduce((s, l) => s + l.n, 0);
  const total = lineas.reduce((s, l) => s + l.precio * l.n, 0);
  return (
    <>
      <div className="lt-modal__cuerpo alm-hoja__cuerpo">
        <ul className="alm-hoja__lineas" aria-label="Lo que llevas">
          {lineas.map((l) => (
            <LineaCuenta key={l.id} l={l} dibujo={dibujo} donde="carrito">
              <span className="alm-hoja__n">
                <button type="button" aria-label={`Uno menos de ${l.nombre}`} onClick={() => onCambiar(l.id, l.n - 1)}>
                  −
                </button>
                <output aria-label={`Cantidad de ${l.nombre}`}>{l.n}</output>
                <button type="button" aria-label={`Uno más de ${l.nombre}`} onClick={() => onCambiar(l.id, l.n + 1)} disabled={l.n >= max}>
                  +
                </button>
              </span>
              <button type="button" className="alm-hoja__quitar" onClick={() => onCambiar(l.id, 0)}>
                Quitar
              </button>
            </LineaCuenta>
          ))}
        </ul>
        <p className="alm-hoja__total">
          <span>{muebles(unidades)}</span>
          <strong>{ticketsText(total)}</strong>
        </p>
      </div>
      <footer className="lt-modal__pie alm-hoja__pie" data-dos="">
        <Button variant="secondary" onClick={onVaciar}>
          Vaciar
        </Button>
        <Button onClick={onCaja}>Ir a caja</Button>
      </footer>
    </>
  );
}

/**
 * El papel de la caja. `lineas`: las del carrito ({ id, nombre, n, precio, base, oferta, cambios }); `estado`: lo del servidor (o
 * null mientras carga); `usar`/`onUsar`: gastar el descuento en esta compra. `fase`: 'lista' | 'pagando' | 'hecha'. `mirando`: la
 * partida del amigo que está en la caja, arriba.
 */
export function Caja({
  lineas,
  estado,
  offset,
  cerrada,
  usar,
  onUsar,
  onEmpezar,
  onSellar,
  onComprar,
  fase,
  error,
  recibo,
  onSeguir,
  onCarrito,
  empezando,
  dibujo = null,
  soundOn = false,
  enEscena = false,
  mirando = null,
}) {
  // Si el albarán se ha jugado con la caja abierta, su resultado se estampa con animación al cerrarse
  const [jugado, setJugado] = useState(false);
  const [sinPrisa, setSinPrisa] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const subtotal = lineas.reduce((s, l) => s + l.precio * l.n, 0);
  const d = estado?.descuento ?? null;
  const pct = d?.estado === 'hecho' ? (d.pct ?? pctDe(d.marcas)) : 0;
  // El albarán no toca los muebles de las habitaciones especiales (1.106) ni las piezas de autor (1.219): se rebaja solo el resto, como en el servidor. Si no hay
  // nada que rebajar, no se gasta: queda para otra compra de hoy.
  const rebajable = lineas.reduce((s, l) => s + (sinRebajas(l.id) ? 0 : l.precio * l.n), 0);
  const aplica = usar && d?.estado === 'hecho' && pct > 0 && rebajable > 0;
  const rebaja = aplica ? Math.floor((rebajable * pct) / 100) : 0;
  const total = subtotal - rebaja;
  const tickets = estado?.tickets ?? null;
  const falta = tickets != null && total > tickets ? total - tickets : 0;
  const jugando = d?.estado === 'jugando';
  if (jugando && !jugado) setJugado(true);
  const avisos = avisosDe(lineas);

  if (fase === 'hecha' && recibo) {
    const unidades = recibo.lineas.reduce((s, l) => s + l.n, 0);
    return (
      <>
        <div className="lt-modal__cuerpo alm-hoja__cuerpo alm-caja">
          <div className="alm-hoja__recibo">
            <span className="alm-hoja__pagado" aria-hidden="true">
              Pagado
            </span>
            <p>
              <strong>{ticketsText(recibo.total)}</strong> por {muebles(unidades)}.{recibo.tickets != null ? ` Te quedan ${ticketsText(recibo.tickets)}.` : ''}
            </p>
            <p className="alm-hoja__cajero">—¡Hecho! Ya es tuyo. Te lo llevamos a tu piso en una caja: te espera junto a la puerta.</p>
          </div>
          <ul className="alm-hoja__lineas" aria-label="Lo que has comprado">
            {recibo.lineas.map((l) => (
              <LineaCuenta key={l.id} l={l} dibujo={dibujo} donde="recibo" />
            ))}
          </ul>
          {recibo.descuento > 0 && (
            <p className="alm-hoja__rebaja">
              <span>Albarán sellado (−{recibo.pct} %)</span>
              <b>−{recibo.descuento}</b>
            </p>
          )}
          {recibo.ahorro > 0 && <p className="alm-hoja__nota">Con las ofertas ahorras {ticketsText(recibo.ahorro)}.</p>}
        </div>
        <footer className="lt-modal__pie alm-hoja__pie">
          <Button ancho onClick={onSeguir}>
            Seguir mirando
          </Button>
        </footer>
      </>
    );
  }

  const vuelve = d?.estado !== 'libre' && estado?.vuelve ? <p className="alm-hoja__nota">El albarán vuelve {vuelveTexto(estado.vuelve)}.</p> : null;
  const puedePagar = !cerrada && estado && !jugando && fase !== 'pagando' && falta === 0;
  const textoPagar = fase === 'pagando' ? 'Pagando…' : jugando ? 'Termina el albarán para pagar' : avisos.length ? `Pagar ${total}` : `Pagar ${ticketsText(total)}`;
  return (
    <>
      <div className="lt-modal__cuerpo alm-hoja__cuerpo alm-caja" data-jugando={jugando || undefined}>
        {mirando}
        <p className="alm-hoja__cajero">{lineas.length ? '—¿Lo llevas todo? Esta es la cuenta.' : '—Buenas. Cuando tengas algo en el carrito, te lo cobro aquí.'}</p>
        {cerrada && <p className="alm-hoja__alerta">La caja aún no está abierta en este servidor: falta preparar el almacén. El carrito se queda guardado.</p>}
        {avisos.length > 0 && (
          <div className="alm-hoja__aviso" role="note">
            <h3>Antes de pagar, mira esto</h3>
            <ul>{avisos}</ul>
          </div>
        )}
        {lineas.length > 0 && (
          <ul className="alm-hoja__lineas" aria-label="Lo que compras">
            {lineas.map((l) => (
              <LineaCuenta key={l.id} l={l} dibujo={dibujo} donde="caja" />
            ))}
          </ul>
        )}
        {aplica && (
          <p className="alm-hoja__rebaja">
            <span>
              Albarán sellado (−{pct} % de {rebajable})
            </span>
            <b>−{rebaja}</b>
          </p>
        )}

        {/* El albarán del día: opcional, un intento al día; solo entra en la cuenta cuando lo has ganado */}
        {!cerrada && estado && (
          <section className="alm-hoja__albaran" data-estado={d?.estado} aria-label="Sella el albarán">
            {d?.estado === 'libre' && (
              <>
                <p>
                  <strong>¿Un descuento?</strong> Sella el albarán: hasta −{DESCUENTOS[3]} % en esta compra.
                </p>
                <Button variant="secondary" size="sm" aria-label="Jugar el albarán" disabled={empezando} onClick={() => onEmpezar(sinPrisa ? 'sinprisa' : 'rapido')}>
                  {empezando ? '…' : 'Jugar'}
                </Button>
                <span className="alm-hoja__albaran-mas">
                  <label>
                    <input type="checkbox" checked={sinPrisa} onChange={(e) => setSinPrisa(e.target.checked)} />
                    <span>Sin prisa</span>
                  </label>
                  <details>
                    <summary>¿Cómo va?</summary>
                    <p>
                      Sella tres planos en su marca. 1 sello, {DESCUENTOS[1]} %; 2, {DESCUENTOS[2]} %; 3, {DESCUENTOS[3]} %. Fallar no encarece nada. «Sin prisa»: el plano avanza a
                      saltos de un segundo, sin reflejos rápidos.
                    </p>
                  </details>
                </span>
                <small>Es opcional y hay uno al día. Si no juegas, pagas lo de abajo.</small>
              </>
            )}
            {jugando && !enEscena && <SellaAlbaran sello={d} offset={offset} onSellar={onSellar} piezas={lineas.map((l) => l.id)} dibujo={dibujo} soundOn={soundOn} />}
            {jugando && enEscena && <p>Sellando en el mostrador…</p>}
            {d?.estado === 'hecho' && (
              <>
                {jugado && <AlbaranSellado marcas={d.marcas} pct={pct} recien />}
                <p>
                  Albarán de hoy: {d.aciertos ?? 0} de 3 sellados, <strong>{pct} %</strong>.{' '}
                  {pct === 0
                    ? 'Fallar no encarece nada.'
                    : !rebajable && lineas.length
                      ? 'Lo de las habitaciones especiales no se rebaja: lo guardas para otra compra de hoy.'
                      : aplica
                        ? 'Va en esta compra; solo hay uno al día.'
                        : 'Lo guardas para otra compra de hoy.'}
                </p>
                {pct > 0 && rebajable > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => onUsar(!usar)}>
                    {usar ? 'Guardarlo' : 'Usarlo aquí'}
                  </Button>
                )}
                {vuelve}
              </>
            )}
            {d?.estado === 'usado' && (
              <>
                <p>Ya usaste el descuento de hoy.</p>
                {vuelve}
              </>
            )}
          </section>
        )}

        {lineas.length > 0 && (
          <div className="alm-hoja__total" aria-label="La cuenta">
            <span>Pagas</span>
            <strong>{ticketsText(total)}</strong>
            {tickets != null && <small>{falta ? `Tienes ${ticketsText(tickets)}: te faltan ${ticketsText(falta)}.` : `Tienes ${ticketsText(tickets)} · te quedan ${ticketsText(tickets - total)}`}</small>}
          </div>
        )}
        {error && (
          <p className="alm-hoja__alerta" role="alert">
            {error}
          </p>
        )}
      </div>
      {lineas.length > 0 && (
        <footer className="lt-modal__pie alm-hoja__pie" data-dos={avisos.length ? '' : undefined}>
          {avisos.length > 0 && (
            <Button variant="secondary" onClick={onCarrito}>
              Revisar
            </Button>
          )}
          <Button ancho={!avisos.length} disabled={!puedePagar} aria-label={fase === 'pagando' || jugando ? undefined : `Pagar ${ticketsText(total)}`} onClick={() => onComprar({ total, usar: aplica })}>
            {textoPagar}
          </Button>
        </footer>
      )}
    </>
  );
}
