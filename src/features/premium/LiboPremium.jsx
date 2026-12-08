// 1.231 · LiboPremium y LiboPremium+, fase 1 (Francisco, 8-12-2026, «Sí, el bloque 1»; docs/qa/libopremium.md §3 y §4): la ficha
// de los dos planes, como su maqueta (la esmeralda de LiboPremium y la burdeos de LiboPremium+, con las pestañas arriba, Libo y
// don Celestino de esmoquin y de gala, el expositor del regalo con su carrusel y las cuatro ventajas en 2 × 2), y el aviso pequeño
// bajo la barra de arriba de tu piso. Solo la ven las cuentas de `socio_probadores`, **sin precios ni pagos**: activarlo para
// probar llega en el bloque 2. Los dibujos están recortados de su maqueta (scripts/libopremium-arte.mjs), nunca redibujados;
// Olmo es el nuestro.
// Retoques sobre la maqueta (§3): la × y las flechas, de 44 px; nada por debajo de 12 px; el Atrás del móvil la cierra; con
// movimiento reducido, sin brillos que laten; «Acceso al casino» pasa a «Mesa de socio en el casino» (el casino sigue gratis); y
// la cinta de + dice lo que es verdad: «Incluye todo lo de LiboPremium», también el regalo de bienvenida.
import { useEffect, useMemo, useState } from 'react';
import { Button, EsquinasLaton, FilterBar, ModalShell } from '../../components/ui';
import { playUiSound } from '../../audio/uiSounds';
import { renderThumb } from '../edificio/render';
import { poseOlmoUrl } from '../edificio/cafe/olmoPoses';
import { dibujoMiniatura, nombreMiniatura } from '../celestino/miniaturasHoja';
import { soyProbadorSocio } from './premiumService';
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
// La miniatura de LiboPremium+ (1 entre 3 que elijamos, entera, la primera vez): provisionales hasta que Francisco elija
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
      { img: `${ARTE}/pieza.webp`, titulo: 'La serie de socio', nota: 'una pieza al unirte y otra cada mes' },
      { img: `${ARTE}/marco.webp`, titulo: 'Avatares y marcos exclusivos', nota: 'solo de aspecto' },
    ],
  },
});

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

/** ¿Prueba LiboPremium esta cuenta? undefined mientras pregunta; luego true o false. Solo pregunta con `activo`. */
export function useProbadorSocio(activo, preguntar = soyProbadorSocio) {
  const [si, setSi] = useState(undefined);
  useEffect(() => {
    if (!activo) return undefined;
    let vivo = true;
    preguntar().then((r) => vivo && setSi(r === true));
    return () => {
      vivo = false;
    };
  }, [activo, preguntar]);
  return activo ? si : false;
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

/** La ficha de los dos planes. `plan`: con cuál se abre ('premium' o 'plus'). */
export function LiboPremium({ onClose, plan: planInicial = 'premium' }) {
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
  const pie = (
    <div className="prem-pie">
      <Button variant="accent" size="lg" ancho disabled className="prem-activar">
        Activar para probar
      </Button>
      <p className="prem-pie__nota">Ficha de prueba, sin precios ni pagos. Activarlo llega en el siguiente paso.</p>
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
          </>
        ) : (
          <>
            <h3 id="prem-escaparate-titulo" className="prem-escaparate__titulo">
              Una miniatura a tu elección
            </h3>
            <p className="prem-escaparate__nota">Elige 1 entre 3, entera, la primera vez</p>
            <Carrusel tipo="miniatura" etiqueta="Miniaturas" items={minis} elegido={elegidaMini} onElegir={setElegidaMini} />
          </>
        )}
      </section>
      {plan === 'plus' && (
        <p className="prem-incluye">
          <span aria-hidden="true">✓</span> Incluye todo lo de LiboPremium, también el regalo de bienvenida
        </p>
      )}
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
    </ModalShell>
  );
}

// El aviso pequeño bajo la barra de arriba de tu piso (§3): se cierra con la × y no vuelve en 7 días
const SIETE_DIAS = 7 * 24 * 60 * 60 * 1000;
const claveAviso = (uid) => `bookshelf:premium:aviso:${uid ?? 'anon'}`;
export function avisoPremiumCerrado(uid, ahora = Date.now()) {
  try {
    const t = Number(localStorage.getItem(claveAviso(uid)));
    return Number.isFinite(t) && t > 0 && ahora - t < SIETE_DIAS;
  } catch {
    return false;
  }
}

export function AvisoPremium({ uid, onVer }) {
  const [cerrado, setCerrado] = useState(() => avisoPremiumCerrado(uid));
  if (cerrado) return null;
  const cerrar = () => {
    try {
      localStorage.setItem(claveAviso(uid), String(Date.now()));
    } catch {
      // sin almacenamiento, vuelve la próxima vez
    }
    setCerrado(true);
  };
  return (
    <aside className="prem-aviso" aria-label="LiboPremium">
      <button type="button" className="prem-aviso__ver" onClick={onVer}>
        <img src={`${ARTE}/corona.webp`} alt="" draggable={false} />
        <span>
          <strong>LiboPremium</strong>
          <small>Tu cuenta puede probarlo · sin pagos</small>
        </span>
      </button>
      <button type="button" className="prem-aviso__cerrar" aria-label="Ocultar el aviso de LiboPremium" onClick={cerrar}>
        <span aria-hidden="true">×</span>
      </button>
    </aside>
  );
}
