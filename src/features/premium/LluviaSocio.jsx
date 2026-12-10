// 1.238 · La fiesta de los Libocoins de LiboPremium (Francisco, 9-12-2026: «Tener una animación divertida cuando recibes las monedas
// del premium»). Hasta ahora llegaban sin que se viera nada: eran la primera cifra de la sesión y Libo no las contaba como ganadas.
// Ahora, en tu piso, en cuanto Libo está callado:
// - **el mes** (200 o 500, al activar el plan y cada 30 días): cae el cofre de la ficha con un golpe, la corona de tu plan se posa
//   encima, el cofre suelta una fuente de Libocoins y se despliega la cinta «¡Tu mes de socio!» con la cifra (y lo del día, si llega
//   a la vez); toca para seguir;
// - **el día** (+15 o +30): la corona llega volando junto a la moneda de Libo, se inclina y vierte sus monedas, con su etiqueta.
// Al acabar, Libo suma las monedas a la suya con su fiesta de siempre (`retenerGanado`). Los dibujos son los de la ficha (recortados
// de la maqueta de Francisco), nunca redibujados. Con movimiento reducido, sin vuelos: la cinta o la etiqueta, quietas, y una
// campanilla. Los sonidos, sintetizados por el bus de sonidos táctiles (lluviaSfx.js).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAtras } from '../../hooks/useAtras';
import { Libocoin } from '../../ui/Libocoin';
import { liboHablando } from '../celestino/CelestinoRincon';
import { acabarCelebracion, celebracionSocio, oirCelebracionSocio, reclamarCelebracion, soltarCelebracion } from './premiumService';
import { sonarDia, sonarMes, sonarQuieto } from './lluviaSfx';
import './lluvia-socio.css';

const ARTE = '/assets/premium';
const MES_MS = 5200;
const DIA_MS = 3000;
const QUIETO_MS = 2600;
const SALE_MS = 420;
const reducido = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fecha = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  return m ? `${Number(m[3])} ${MESES[Number(m[2]) - 1]}` : null;
};
const cifra = (n) => n.toLocaleString('es-ES');

// La fuente del cofre: cada moneda con su salto (dx, alto) y su caída, repartidas a los dos lados
const FUENTE = Array.from({ length: 18 }, (_, i) => {
  const lado = i % 2 ? 1 : -1;
  const abre = 18 + ((i * 37) % 120);
  return { dx: lado * abre, alto: 150 + ((i * 53) % 110), cae: 230 + ((i * 29) % 90), gira: lado * (180 + ((i * 71) % 360)), d: i * 55 };
});
const VIERTE = Array.from({ length: 6 }, (_, i) => ({ dx: 4 + (i % 3) * 5, cae: 50 + (i % 2) * 8, d: i * 130 }));

/** La caja de la corona del día, con su esquina de abajo a la derecha sobre la moneda de Libo (si no se ve, abajo a la derecha). */
function sitioDeLaMoneda() {
  const el = document.querySelector('.libo-saldo img') ?? document.querySelector('.libo-saldo');
  const r = el?.getBoundingClientRect();
  const x = r?.width ? r.left + r.width / 2 : innerWidth - 60;
  const y = r?.width ? r.top : innerHeight - 150;
  return { left: Math.round(Math.min(innerWidth - 140, Math.max(8, x - 96))), top: Math.round(Math.max(8, y - 110)) };
}

/** `listo`: tu piso ya se ve (la escena cargada). */
export function LluviaSocio({ listo = true }) {
  const [pendiente, setPendiente] = useState(() => celebracionSocio());
  const [fiesta, setFiesta] = useState(null);
  const [sale, setSale] = useState(false);
  const relojes = useRef([]);
  const hecha = useRef(false);
  useEffect(() => oirCelebracionSocio(() => setPendiente(celebracionSocio())), []);

  // La reclama nada más saberse (Libo espera); si tu piso se va antes de hacerla, se suelta
  useEffect(() => {
    if (!pendiente) return undefined;
    reclamarCelebracion();
    hecha.current = false;
    return () => {
      if (!hecha.current) soltarCelebracion();
    };
  }, [pendiente]);

  const terminar = useCallback(() => {
    relojes.current.forEach(clearTimeout);
    setSale(true);
    relojes.current = [
      setTimeout(() => {
        hecha.current = true;
        setFiesta(null);
        setSale(false);
        acabarCelebracion();
      }, SALE_MS),
    ];
  }, []);
  useEffect(() => () => relojes.current.forEach(clearTimeout), []);

  // Empieza con tu piso a la vista y Libo callado (0,6 s seguidos)
  useEffect(() => {
    if (!pendiente || !listo || fiesta) return undefined;
    let callado = 0;
    const id = setInterval(() => {
      callado = liboHablando() || document.visibilityState !== 'visible' ? 0 : callado + 200;
      if (callado < 600) return;
      clearInterval(id);
      const quieto = reducido();
      const tipo = pendiente.mes > 0 ? 'mes' : 'dia';
      setFiesta({ ...pendiente, tipo, quieto, sitio: tipo === 'dia' ? sitioDeLaMoneda() : null });
      if (quieto) sonarQuieto();
      else if (tipo === 'mes') sonarMes();
      else sonarDia({ cuantas: VIERTE.length });
      relojes.current = [setTimeout(terminar, quieto ? QUIETO_MS : tipo === 'mes' ? MES_MS : DIA_MS)];
    }, 200);
    return () => clearInterval(id);
  }, [pendiente, listo, fiesta, terminar]);

  // Atrás (o Escape) la acaba antes, como tocarla
  useAtras(Boolean(fiesta) && fiesta.tipo === 'mes', terminar);
  useEffect(() => {
    if (fiesta?.tipo !== 'mes') return undefined;
    const tecla = (e) => {
      if (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== ' ') return;
      e.stopPropagation();
      terminar();
    };
    window.addEventListener('keydown', tecla, true);
    return () => window.removeEventListener('keydown', tecla, true);
  }, [fiesta, terminar]);

  if (!fiesta) return null;
  const plus = fiesta.plan === 'plus';
  const corona = `${ARTE}/${plus ? 'corona-plus' : 'corona'}.webp`;
  const nombre = plus ? 'LiboPremium+' : 'LiboPremium';
  const siguiente = fecha(fiesta.siguiente);
  const anuncio = fiesta.tipo === 'mes' ? `Tu mes de ${nombre}: +${cifra(fiesta.mes)} Libocoins${fiesta.dia ? ` y +${cifra(fiesta.dia)} de hoy` : ''}.` : `Tu día de ${nombre}: +${cifra(fiesta.dia)} Libocoins.`;

  if (fiesta.tipo === 'dia') {
    return (
      <div className="socio-lluvia socio-lluvia--dia" data-plan={fiesta.plan} data-quieto={fiesta.quieto || undefined} data-sale={sale || undefined} style={{ left: fiesta.sitio.left, top: fiesta.sitio.top }}>
        <p className="libo-sr" role="status">
          {anuncio}
        </p>
        {!fiesta.quieto && (
          <span className="socio-lluvia__vuela" aria-hidden="true">
            <img className="socio-lluvia__corona-dia" src={corona} alt="" draggable={false} />
            {VIERTE.map((m, i) => (
              <span key={i} className="socio-lluvia__gota" style={{ '--dx': `${m.dx}px`, '--cae': `${m.cae}px`, '--d': `${m.d}ms` }}>
                <Libocoin size={20} />
              </span>
            ))}
          </span>
        )}
        <span className="socio-lluvia__etiqueta" aria-hidden="true">
          <b>+{cifra(fiesta.dia)}</b>
          <span>tu día de socio</span>
        </span>
      </div>
    );
  }

  return (
    <div className="socio-lluvia socio-lluvia--mes" data-plan={fiesta.plan} data-quieto={fiesta.quieto || undefined} data-sale={sale || undefined} onClick={terminar} role="presentation">
      <p className="libo-sr" role="status">
        {anuncio}
      </p>
      <span className="socio-lluvia__velo" aria-hidden="true" />
      <div className="socio-lluvia__escena" aria-hidden="true">
        <span className="socio-lluvia__rayos" />
        {!fiesta.quieto && (
          <span className="socio-lluvia__fuente">
            {FUENTE.map((m, i) => (
              <span key={i} className="socio-lluvia__moneda" style={{ '--dx': `${m.dx}px`, '--alto': `${m.alto}px`, '--cae': `${m.cae}px`, '--gira': `${m.gira}deg`, '--d': `${m.d}ms` }}>
                <Libocoin size={32} />
              </span>
            ))}
          </span>
        )}
        <img className="socio-lluvia__cofre" src={`${ARTE}/cofre.webp`} alt="" draggable={false} />
        <img className="socio-lluvia__corona" src={corona} alt="" draggable={false} />
        <span className="socio-lluvia__chispas">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <i key={i} data-i={i} />
          ))}
        </span>
      </div>
      <div className="socio-lluvia__cinta" aria-hidden="true">
        <p className="socio-lluvia__titulo">¡Tu mes de socio!</p>
        <p className="socio-lluvia__cifra">
          <Libocoin size={34} />
          <b>+{cifra(fiesta.mes)}</b>
        </p>
        <p className="socio-lluvia__nota">
          Libocoins de {nombre}
          {fiesta.dia ? `, y +${cifra(fiesta.dia)} de hoy` : ''}
        </p>
        {siguiente && <p className="socio-lluvia__nota socio-lluvia__nota--suave">Los siguientes, el {siguiente}</p>}
      </div>
      <p className="socio-lluvia__toca" aria-hidden="true">
        Toca para seguir
      </p>
    </div>
  );
}
