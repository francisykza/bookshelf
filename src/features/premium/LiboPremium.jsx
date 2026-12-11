// 1.231 · LiboPremium y LiboPremium+, fase 1 (Francisco, 8-12-2026, «Sí, el bloque 1»; docs/qa/libopremium.md §3 y §4): la ficha
// de los dos planes, como su maqueta (la esmeralda de LiboPremium y la burdeos de LiboPremium+, con las pestañas arriba, Libo y
// don Celestino de esmoquin y de gala, el expositor del regalo con su carrusel y las cuatro ventajas en 2 × 2), y el aviso pequeño
// bajo la barra de arriba de tu piso. Solo la ven las cuentas de `socio_probadores`, **sin precios ni pagos**: activarlo para
// probar llega en el bloque 2. Los dibujos están recortados de su maqueta (scripts/libopremium-arte.mjs), nunca redibujados;
// Olmo es el nuestro.
// Retoques sobre la maqueta (§3): la × y las flechas, de 44 px; nada por debajo de 12 px; el Atrás del móvil la cierra; con
// movimiento reducido, sin brillos que laten; «Acceso al casino» pasa a «Mesa de socio en el casino» (el casino sigue gratis); y
// la cinta de + dice lo que es verdad: «Incluye todo lo de LiboPremium», también el regalo de bienvenida.
// 1.232 · Bloque 2 (Francisco, 8-12-2026, «Sí, el bloque 2»): abajo, «Probar LiboPremium» / «Probar LiboPremium+» activa ese plan
// en la cuenta (sin pagar) y «Dejar de probarlo» lo quita; mientras, la cuenta es socia de verdad (lo premium al 40 % y Olmo en
// el café). Y el aviso deja de ser un letrero (Francisco: «cambia el letrero […] por esa corona del propio letrero y unos brillos o
// monedas, algún efecto que dé pie a pulsarla»): la corona sola, con destellos y monedas que saltan; sale mientras no tengas plan.
// 1.233 · Bloque 3 («Sí, el bloque 3»): con un plan llegan sus Libocoins (200 o 500 al mes, +15 o +30 cada día que entras; los
// da el servidor) y la ficha dice lo de este mes y cuándo llega lo siguiente; la mesa del casino se viste de socio.
// 1.235 · Bloque 4 («Sí, el bloque 4»): con un plan, el regalo de bienvenida se recoge desde el expositor («Quedarme con este»: el
// mueble llega envuelto a tu puerta) y, con +, la miniatura («Elegir esta»: llega entera, pieza a pieza en sus cajas; la que ya
// tienes acabada dice «Ya la tienes»). Una vez por cuenta; «Volver a empezar la prueba» deja elegir otra vez (lo recibido se queda).
// 1.236 · Bloque 5 («Sí, el bloque 5»): con LiboPremium+, en su pestaña, «Tu avatar de socio» (retrato de gala y marco).
// 1.245 · El resto de su maqueta de la ficha de + (Francisco, 11-12-2026, «Sí, constrúyela»): quien ya tiene LiboPremium+ ve, en su
// pestaña, la vista de socio en lugar del escaparate de venta: «Ventajas exclusivas desbloqueadas» en tres (con los dibujos
// recortados de su maqueta, scripts/libopremium-sala-arte.mjs), «Tu identidad de socio» y «Sala de socios», una balda con lo que
// ser socio te ha dado de verdad (el mueble y la miniatura de bienvenida y el puente de los jinetes con sus piezas; no los adornos
// de la maqueta, que no son nada de la app). El pie, sin fechas de renovar ni «sin coste» (no hay pagos) y sin «Explorar mis
// ventajas». Si aún no has elegido la miniatura, su carrusel sigue arriba; el mueble se elige en la pestaña LiboPremium.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Button, EsquinasLaton, FilterBar, ModalShell } from '../../components/ui';
import { playUiSound } from '../../audio/uiSounds';
import { renderThumb } from '../edificio/render';
import { poseOlmoUrl } from '../edificio/cafe/olmoPoses';
import { dibujoMiniatura, nombreMiniatura } from '../celestino/miniaturasHoja';
import { oirSuscripcion, planSocio } from '../../domain/suscripcion';
import { PIEZAS_MINIATURA, faseDe, miniaturasDe, serieDe } from '../edificio/miniatura';
import { dejarDeProbar, estadoSocio, mesSocio, oirMesSocio, probarPlan, recogerRegalo, regaloSocio, volverAEmpezar } from './premiumService';
import { AspectoSocio } from './AspectoSocio';
import './premium.css';

const ARTE = '/assets/premium';

// El regalo de bienvenida (§1): una estantería o una mesita, a elegir entre 3 + 3 de las especiales, solo la primera vez
export const BIENVENIDA = Object.freeze({
  estanteria: [
    { id: 'libreria-nogal', nombre: 'Librería de nogal' },
    { id: 'estanteria-arco', nombre: 'Estantería de arco' },
    { id: 'estanteria-santuario', nombre: 'Estantería del santuario en flor' },
  ],
  mesita: [
    { id: 'mesita-costura', nombre: 'Mesita de costura' },
    { id: 'kotatsu', nombre: 'Kotatsu con su edredón' },
    { id: 'mesa-raices', nombre: 'Mesa de raíces y runas' },
  ],
});
// La miniatura de LiboPremium+ (1 entre 3, entera, la primera vez; Francisco, 8-12-2026: «Librería, victoriana, barco»)
export const MINIATURAS_PLUS = Object.freeze(['libreria', 'victoriana', 'barco']);

export const PLANES = Object.freeze({
  premium: {
    nombre: 'LiboPremium',
    lema: 'Club de lectura',
    gala: `${ARTE}/gala.webp`,
    corona: `${ARTE}/corona.webp`,
    ventajas: [
      { img: `${ARTE}/monedas.webp`, sello: '+200/mes', titulo: '200 Libocoins al mes', nota: 'y +15 cada día' },
      { img: poseOlmoUrl('cafe'), titulo: 'Olmo atiende tu café', nota: 'en lugar de Pilar', olmo: true },
      { img: `${ARTE}/casino.webp`, titulo: 'Mesa de socio en el casino', nota: 'el casino sigue gratis' },
      { img: `${ARTE}/sillon.webp`, sello: '−40 %', titulo: 'La colección premium', nota: 'al 40 % de su precio' },
    ],
  },
  plus: {
    nombre: 'LiboPremium+',
    lema: 'Edición coleccionista',
    gala: `${ARTE}/gala-plus.webp`,
    corona: `${ARTE}/corona-plus.webp`,
    ventajas: [
      { img: `${ARTE}/cofre.webp`, sello: '+500/mes', titulo: '500 Libocoins al mes', nota: 'en vez de 200' },
      { img: `${ARTE}/dia.webp`, titulo: '+30 Libocoins cada día', nota: 'el doble' },
      { img: `${ARTE}/pieza.webp`, titulo: 'La serie de socio', nota: 'El puente de los jinetes: una pieza al unirte y otra cada mes' },
      { img: `${ARTE}/marco.webp`, titulo: 'Avatares y marcos exclusivos', nota: 'solo de aspecto' },
    ],
  },
});

// Lo que dice el servidor cuando no se puede recoger, en palabras de la ficha
const MOTIVOS = Object.freeze({
  'socio:plan': 'Activa un plan para recoger el regalo.',
  'socio:plus': 'La miniatura es de LiboPremium+.',
  'socio:mueble-ya': 'Tu mueble de bienvenida ya lo elegiste.',
  'socio:miniatura-ya': 'Tu miniatura de bienvenida ya la elegiste.',
  'socio:miniatura-tienes': 'Esa miniatura ya la tienes acabada: elige otra.',
});
const motivo = (e) => Object.entries(MOTIVOS).find(([k]) => new RegExp(`${k}(?![-a-z])`).test(e?.message ?? ''))?.[1];
const nombreMueble = (id) => [...BIENVENIDA.estanteria, ...BIENVENIDA.mesita].find((m) => m.id === id)?.nombre ?? 'tu mueble';

const reducido = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Los dibujos de los muebles, una vez
const DIBUJOS = new Map();
function dibujoMueble(id) {
  if (!DIBUJOS.has(id)) {
    try {
      DIBUJOS.set(id, renderThumb(id, 0, 112).toDataURL());
    } catch {
      DIBUJOS.set(id, null);
    }
  }
  return DIBUJOS.get(id);
}

/** El plan de la cuenta ('premium', 'plus' o null), al día con cada cambio. */
export const usePlanSocio = () => useSyncExternalStore(oirSuscripcion, planSocio, planSocio);

/** ¿Prueba LiboPremium esta cuenta? undefined mientras pregunta; luego true o false. Solo pregunta con `activo`. */
export function useProbadorSocio(activo, preguntar = estadoSocio) {
  const [si, setSi] = useState(undefined);
  useEffect(() => {
    if (!activo) return undefined;
    let vivo = true;
    preguntar().then((r) => vivo && setSi(r?.probador === true));
    return () => {
      vivo = false;
    };
  }, [activo, preguntar]);
  return activo ? si : false;
}

// 1.245 · Las tres ventajas de quien ya es socio de +, como en su maqueta
const VENTAJAS_SOCIO = Object.freeze([
  { id: 'cofre', img: `${ARTE}/socio-cofre.webp`, titulo: 'Cofre de bienvenida' },
  { id: 'coleccion', img: `${ARTE}/socio-coleccion.webp`, titulo: 'Colección exclusiva', nota: 'Lo premium al 40 % y tus aspectos de socio' },
  { id: 'bono', img: `${ARTE}/socio-bono.webp`, titulo: 'Bono diario de socio', nota: '+30 Libocoins cada día que entras' },
]);

/** La fase del puente de los jinetes que tienes (0 si aún ninguna), según tu inventario. */
const fasePuente = (inventario) => Math.max(0, ...miniaturasDe(inventario).filter((id) => serieDe(id) === 'puente').map(faseDe));

/** 1.245 · «Ventajas exclusivas desbloqueadas»: las tres tarjetas de su maqueta. */
function VentajasSocio({ mes }) {
  const cofre = mes ? `${mes.pagado} Libocoins ya en tu monedero; +500 el ${fechaCorta(mes.siguiente)}` : '500 Libocoins cada mes';
  return (
    <section className="prem-socio" aria-labelledby="prem-socio-titulo">
      <h3 id="prem-socio-titulo" className="prem-aspecto__titulo prem-socio__titulo">
        Ventajas exclusivas desbloqueadas
      </h3>
      <ul className="prem-socio__ventajas">
        {VENTAJAS_SOCIO.map((v) => (
          <li key={v.id} className="prem-socio__ventaja" data-ventaja={v.id}>
            <img src={v.img} alt="" draggable={false} />
            <strong>{v.titulo}</strong>
            <small>{v.id === 'cofre' ? cofre : v.nota}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 1.245 · «Sala de socios»: la balda con lo que ser socio te ha dado de verdad. */
function SalaSocios({ regalo, inventario, onElegirMueble }) {
  const fase = fasePuente(inventario);
  const cosas = [
    regalo.mueble
      ? { id: 'mueble', dibujo: dibujoMueble(regalo.mueble), nombre: nombreMueble(regalo.mueble), nota: 'Tu regalo de bienvenida' }
      : { id: 'mueble', nombre: 'Tu mueble de bienvenida', nota: 'Aún por elegir', elegir: true },
    regalo.miniatura
      ? { id: 'miniatura', dibujo: dibujoMiniatura(regalo.miniatura), nombre: nombreMiniatura(regalo.miniatura), nota: 'Tu miniatura de bienvenida' }
      : { id: 'miniatura', nombre: 'Tu miniatura de bienvenida', nota: 'Elígela arriba' },
    fase > 0
      ? { id: 'puente', dibujo: dibujoMiniatura('puente', fase), nombre: nombreMiniatura('puente'), nota: `Llevas ${fase} de ${PIEZAS_MINIATURA}` }
      : { id: 'puente', nombre: nombreMiniatura('puente'), nota: 'La primera pieza, de camino' },
  ];
  return (
    <section className="prem-sala" aria-labelledby="prem-sala-titulo">
      <div className="prem-sala__rotulo">
        <h3 id="prem-sala-titulo">Sala de socios</h3>
        <p>
          <span aria-hidden="true">★</span> Lo que ya es tuyo, en tu piso
        </p>
      </div>
      <ul className="prem-sala__balda">
        {cosas.map((c) => (
          <li key={c.id} className="prem-sala__cosa" data-cosa={c.id} data-falta={c.dibujo ? undefined : true}>
            <span className="prem-sala__hueco">{c.dibujo ? <img src={c.dibujo} alt="" draggable={false} /> : <span className="prem-sala__vacio" aria-hidden="true">?</span>}</span>
            <strong>{c.nombre}</strong>
            <small>{c.nota}</small>
            {c.elegir && (
              <button type="button" className="prem-sala__elegir" onClick={onElegirMueble}>
                Elegirlo
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** El carrusel del expositor: tres a la vista, el elegido en el centro con su luz; las flechas y un toque en los lados cambian. */
function Carrusel({ items, elegido, onElegir, etiqueta, tipo }) {
  const n = items.length;
  const orden = [(elegido + n - 1) % n, elegido, (elegido + 1) % n];
  const actual = items[elegido];
  return (
    <div className="prem-carrusel" data-tipo={tipo}>
      <button type="button" className="prem-flecha" aria-label={`${etiqueta} anterior`} onClick={() => onElegir((elegido + n - 1) % n)}>
        <span aria-hidden="true">‹</span>
      </button>
      <ul className="prem-carrusel__fila" aria-label={etiqueta}>
        {orden.map((i, pos) => {
          const it = items[i];
          const centro = pos === 1;
          return (
            <li key={`${it.id}-${pos}`} className="prem-carrusel__hueco" data-centro={centro || undefined}>
              <button type="button" className="prem-carrusel__boton" aria-pressed={centro} aria-label={it.nombre} onClick={() => onElegir(i)}>
                {it.dibujo ? <img src={it.dibujo} alt="" draggable={false} /> : <span className="prem-carrusel__sin" />}
                {tipo === 'miniatura' && <i className="prem-peana" aria-hidden="true" />}
              </button>
              {centro && <span className="prem-elegida">Tu elección</span>}
            </li>
          );
        })}
      </ul>
      <button type="button" className="prem-flecha" aria-label={`${etiqueta} siguiente`} onClick={() => onElegir((elegido + 1) % n)}>
        <span aria-hidden="true">›</span>
      </button>
      <p className="prem-carrusel__nombre" aria-live="polite">
        {actual.nombre}
      </p>
    </div>
  );
}

// Lo de cada día (el servidor es quien lo da: 20270209120000_socio_monedas.sql)
const DIARIO = Object.freeze({ premium: 15, plus: 30 });
/** «2027-01-07» → «7 ene». */
export const fechaCorta = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('.', '');

/** La ficha de los dos planes. `plan`: con cuál se abre ('premium' o 'plus'). */
export function LiboPremium({ onClose, plan: planInicial = 'premium', onRegalo = null, userId = null, alias = '', inventario = null }) {
  const [plan, setPlan] = useState(planInicial === 'plus' ? 'plus' : 'premium');
  const [mueble, setMueble] = useState('estanteria');
  const [elegidoMueble, setElegidoMueble] = useState({ estanteria: 1, mesita: 1 });
  const [elegidaMini, setElegidaMini] = useState(1);
  const p = PLANES[plan];
  useEffect(() => {
    playUiSound('panel-open');
  }, []);
  const muebles = useMemo(() => BIENVENIDA[mueble].map((m) => ({ ...m, dibujo: dibujoMueble(m.id) })), [mueble]);
  const minis = useMemo(() => MINIATURAS_PLUS.map((s) => ({ id: s, nombre: nombreMiniatura(s), dibujo: dibujoMiniatura(s) })), []);
  const cambiarPlan = (id) => {
    if (id === plan) return;
    playUiSound('toque');
    setPlan(id);
  };
  const activo = usePlanSocio();
  const mes = useSyncExternalStore(oirMesSocio, mesSocio, mesSocio);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const regalo = useSyncExternalStore(oirMesSocio, regaloSocio, regaloSocio);
  const pedir = async (fn) => {
    setOcupado(true);
    setError('');
    try {
      await fn();
      playUiSound('save-success');
    } catch (e) {
      setError(motivo(e) ?? 'No se ha podido cambiar ahora. Prueba otra vez en un momento.');
    } finally {
      setOcupado(false);
    }
  };
  // Recoger el regalo: lo recibido va a tu piso (la caja junto a la puerta)
  const recoger = (que) =>
    pedir(async () => {
      const r = await recogerRegalo(que);
      onRegalo?.(r.recibido);
    });
  const muebleCentro = muebles[elegidoMueble[mueble]];
  const miniCentro = minis[elegidaMini];
  const miniAcabada = regalo.acabadas.includes(miniCentro.id);
  const recogerMueble = !activo ? null : regalo.mueble ? (
    <p className="prem-recogido" role="status">
      <span aria-hidden="true">✓</span> Ya elegiste: <b>{nombreMueble(regalo.mueble)}</b>
    </p>
  ) : (
    <Button variant="accent" ancho className="prem-recoger" disabled={ocupado} aria-label={`Quedarme con ${muebleCentro.nombre}`} onClick={() => recoger({ mueble: muebleCentro.id })}>
      Quedarme con este
    </Button>
  );
  const recogerMini =
    activo !== 'plus' ? null : regalo.miniatura ? (
      <p className="prem-recogido" role="status">
        <span aria-hidden="true">✓</span> Ya elegiste: <b>{nombreMiniatura(regalo.miniatura)}</b>
      </p>
    ) : (
      <Button variant={miniAcabada ? 'secondary' : 'accent'} ancho className="prem-recoger" disabled={ocupado || miniAcabada} aria-label={miniAcabada ? `${miniCentro.nombre}: ya la tienes` : `Elegir ${miniCentro.nombre}`} onClick={() => recoger({ miniatura: miniCentro.id })}>
        {miniAcabada ? 'Ya la tienes' : 'Elegir esta'}
      </Button>
    );
  const esEste = activo === plan;
  // 1.245 · Quien ya tiene LiboPremium+ ve, en su pestaña, la vista de socio
  const socio = plan === 'plus' && activo === 'plus';
  const pie = (
    <div className="prem-pie">
      {activo && (
        <p className="prem-pie__activo" role="status">
          <span aria-hidden="true">★</span> Estás probando {PLANES[activo].nombre}
          {socio && <span aria-hidden="true"> ★</span>}
        </p>
      )}
      {activo && mes && !socio && (
        <p className="prem-pie__mes">
          Este mes, <b>{mes.pagado} Libocoins</b> ya en tu monedero; los siguientes, el {fechaCorta(mes.siguiente)}. Cada día que entras, <b>+{DIARIO[activo]}</b>.
        </p>
      )}
      {esEste ? (
        <Button variant="secondary" size="lg" ancho className="prem-activar" disabled={ocupado} onClick={() => pedir(dejarDeProbar)}>
          Dejar de probarlo
        </Button>
      ) : (
        <Button variant="accent" size="lg" ancho className="prem-activar" disabled={ocupado} onClick={() => pedir(() => probarPlan(plan))}>
          {activo ? `Cambiar a ${p.nombre}` : `Probar ${p.nombre}`}
        </Button>
      )}
      {error ? (
        <p className="prem-pie__error" role="alert">
          {error}
        </p>
      ) : (
        <p className="prem-pie__nota">{socio ? 'Prueba sin precios ni pagos. Si lo dejas, lo que ya has recibido se queda.' : 'Prueba sin precios ni pagos. Ya van los Libocoins, Olmo, lo premium al 40 %, la mesa de socio, el regalo de bienvenida, los avatares de + y la serie de socio.'}</p>
      )}
      {(regalo.mueble || regalo.miniatura) && (
        <button type="button" className="prem-empezar" disabled={ocupado} onClick={() => pedir(volverAEmpezar)}>
          Volver a empezar la prueba
        </button>
      )}
    </div>
  );
  return (
    <ModalShell
      abierto
      onCerrar={onClose}
      etiquetaCerrar="Cerrar LiboPremium"
      className={`prem-modal prem-modal--${plan}${reducido() ? ' prem-modal--quieto' : ''}`}
      titulo={
        <span className="prem-titulo">
          <span className="prem-titulo__nombre">{p.nombre}</span>
          <span className="prem-titulo__lema">{p.lema}</span>
        </span>
      }
      cabeceraAntes={<img className="prem-gala" src={p.gala} alt="" draggable={false} />}
      adorno={
        <>
          <EsquinasLaton />
          <img className="prem-corona" src={p.corona} alt="" draggable={false} />
        </>
      }
      pie={pie}
    >
      <FilterBar
        rol="pestanas"
        reparto
        etiqueta="Planes"
        className="prem-planes"
        valor={plan}
        onCambiar={cambiarPlan}
        opciones={[
          { id: 'premium', etiqueta: 'LiboPremium' },
          { id: 'plus', etiqueta: 'LiboPremium+' },
        ]}
      />
      {(!socio || !regalo.miniatura) && (
      <section className="prem-escaparate" aria-labelledby="prem-escaparate-titulo">
        {plan === 'premium' ? (
          <>
            <h3 id="prem-escaparate-titulo" className="prem-escaparate__titulo">
              Regalo de bienvenida
            </h3>
            <p className="prem-escaparate__nota">A elegir la primera vez que te unes</p>
            <FilterBar
              rol="radio"
              reparto
              etiqueta="Tipo de mueble"
              className="prem-tipo"
              valor={mueble}
              onCambiar={setMueble}
              opciones={[
                { id: 'estanteria', etiqueta: 'Estantería' },
                { id: 'mesita', etiqueta: 'Mesita' },
              ]}
            />
            <Carrusel
              tipo="mueble"
              etiqueta={mueble === 'estanteria' ? 'Estanterías' : 'Mesitas'}
              items={muebles}
              elegido={elegidoMueble[mueble]}
              onElegir={(i) => setElegidoMueble((e) => ({ ...e, [mueble]: i }))}
            />
            {recogerMueble}
          </>
        ) : (
          <>
            <h3 id="prem-escaparate-titulo" className="prem-escaparate__titulo">
              Una miniatura a tu elección
            </h3>
            <p className="prem-escaparate__nota">Elige 1 entre 3, entera, la primera vez</p>
            <Carrusel tipo="miniatura" etiqueta="Miniaturas" items={minis} elegido={elegidaMini} onElegir={setElegidaMini} />
            {recogerMini}
            {activo === 'premium' && <p className="prem-escaparate__nota">La miniatura llega con LiboPremium+.</p>}
          </>
        )}
      </section>
      )}
      {plan === 'plus' && !socio && (
        <p className="prem-incluye">
          <span aria-hidden="true">✓</span> Incluye todo lo de LiboPremium, también el regalo de bienvenida
        </p>
      )}
      {socio && <VentajasSocio mes={mes} />}
      {!socio && (
      <ul className="prem-ventajas" aria-label={`Lo que trae ${p.nombre}`}>
        {p.ventajas.map((v) => (
          <li key={v.titulo} className="prem-ventaja">
            {v.sello && <span className="prem-ventaja__sello">{v.sello}</span>}
            <img className={`prem-ventaja__dibujo${v.olmo ? ' prem-ventaja__dibujo--olmo' : ''}`} src={v.img} alt="" draggable={false} />
            <strong>{v.titulo}</strong>
            <small>{v.nota}</small>
          </li>
        ))}
      </ul>
      )}
      {/* 1.236 · Con LiboPremium+, el retrato de gala y el marco, en la pestaña de + */}
      {socio && userId && <AspectoSocio userId={userId} alias={alias} />}
      {socio && <SalaSocios regalo={regalo} inventario={inventario} onElegirMueble={() => cambiarPlan('premium')} />}
    </ModalShell>
  );
}

// El aviso: la corona del letrero sola, bajo «Al edificio», con destellos y monedas que saltan para invitar a tocarla (con
// movimiento reducido, quieta). Abre la ficha; sale mientras la cuenta no tenga plan
const DESTELLOS = [0, 1, 2, 3];
const MONEDAS = [0, 1, 2];
export function AvisoPremium({ onVer }) {
  const plan = usePlanSocio();
  if (plan) return null;
  return (
    <button type="button" className="prem-aviso" aria-label="LiboPremium: tu cuenta puede probarlo, sin pagos" onClick={onVer}>
      <span className="prem-aviso__halo" aria-hidden="true" />
      {MONEDAS.map((i) => (
        <img key={`m${i}`} className="prem-aviso__moneda" data-i={i} src="/assets/libo/libocoin-48.webp" alt="" draggable={false} />
      ))}
      <img className="prem-aviso__corona" src={`${ARTE}/corona.webp`} alt="" draggable={false} />
      {DESTELLOS.map((i) => (
        <i key={`d${i}`} className="prem-aviso__destello" data-i={i} aria-hidden="true" />
      ))}
    </button>
  );
}
