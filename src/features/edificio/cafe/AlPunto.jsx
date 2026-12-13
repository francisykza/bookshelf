// 1.247 · La Zona Dorada a la vista (Francisco, 13-12-2026; SPEC §247): el medidor del gesto, una pieza grande de madera y latón
// sobre el mostrador (§247.6), con su tramo de oro, y el destello al soltar dentro («¡Al punto! +2»). Los usan la barra
// (Atender.jsx) y el libro (Libreria.jsx). Ninguno recoge toques.
import { PixelArt } from './PixelArt';
import { GRANO } from './cafeIconos';
import { GESTOS, zonaDe } from './cafeGestos';

/** El medidor del gesto: lo que llevas y, si el gesto la tiene, la zona donde conviene soltar (brilla mientras estás dentro). */
export function MedidorGesto({ gesto, progreso = 0, pilar = false, equipo = null }) {
  const zona = pilar ? null : zonaDe(gesto, equipo);
  const dentro = zona && progreso >= zona[0] && progreso <= zona[1];
  const pct = Math.round(progreso * 100);
  return (
    <div className="cf3-marco" data-dentro={dentro ? 'true' : undefined}>
      {zona && (
        <span className="cf3-marco__suelta" style={{ left: `${((zona[0] + zona[1]) / 2) * 100}%` }} aria-hidden="true">
          {dentro ? '¡Suelta!' : 'Zona dorada'}
        </span>
      )}
      <div
        className="cf3-medidor"
        data-zona={zona ? (dentro ? 'dentro' : 'si') : undefined}
        role="progressbar"
        aria-label={GESTOS[gesto].orden}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        {zona && <span className="cf3-medidor__zona" style={{ left: `${zona[0] * 100}%`, width: `${(zona[1] - zona[0]) * 100}%` }} aria-hidden="true" />}
        <span className="cf3-medidor__lleno" style={{ width: `${pct}%` }} />
        <span className="cf3-medidor__aguja" style={{ left: `${pct}%` }} aria-hidden="true" />
      </div>
    </div>
  );
}

// Las chispas del destello: hacia dónde va cada una (grados) y cuánto (px)
const CHISPAS = Array.from({ length: 14 }, (_, k) => ({ a: k * (360 / 14) + (k % 2 ? 9 : -5), d: k % 3 === 0 ? 150 : k % 3 === 1 ? 112 : 84, t: k % 4 }));

/** El destello: `golpe`, { id, granos } (granos: lo que suma, 0 si ya no suma) o null. Cada `id` nuevo lo repite. */
export function AlPunto({ golpe }) {
  if (!golpe) return null;
  return (
    <span key={golpe.id} className="cf3-punto" role="status">
      <span className="cf3-punto__luz" aria-hidden="true" />
      <span className="cf3-punto__rayos" aria-hidden="true" />
      <span className="cf3-punto__chispas" aria-hidden="true">
        {CHISPAS.map((c) => (
          <i key={c.a} data-t={c.t} style={{ '--x': `${Math.round(Math.cos((c.a * Math.PI) / 180) * c.d)}px`, '--y': `${Math.round(Math.sin((c.a * Math.PI) / 180) * c.d * 0.8)}px` }} />
        ))}
      </span>
      <span className="cf3-punto__texto">
        {golpe.id % 2 ? '¡Al punto!' : '¡Perfecto!'}
        {golpe.granos > 0 && (
          <span className="cf3-punto__mas">
            {' '}
            +{golpe.granos}
            <PixelArt icono={GRANO} />
          </span>
        )}
      </span>
    </span>
  );
}

/** Los granos que vuelan del cobro al monedero, arriba a la derecha (`retraso`: cuándo empieza la cuenta, en ms). */
export function LluviaGranos({ granos, retraso }) {
  return (
    <span className="cf3-lluvia" aria-hidden="true">
      {Array.from({ length: Math.min(10, Math.max(3, Math.ceil(granos / 2))) }, (_, k) => (
        <i key={k} style={{ '--k': k, left: `${22 + ((k * 37) % 46)}%`, animationDelay: `${retraso + k * 70}ms` }}>
          <PixelArt icono={GRANO} />
        </i>
      ))}
    </span>
  );
}
