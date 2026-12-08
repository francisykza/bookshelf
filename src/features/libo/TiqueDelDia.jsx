// 1.217 · El tique del día (docs/qa/economia-reconfortante.md, A1; Francisco, 7-12-2026): en «Lo de hoy», lo que llevas ganado
// hoy en cada sitio, como el tique de una tienda: una línea por sitio, el total y, al pie, cuánto le falta a tu hucha para la
// siguiente obra. Lo cuenta el servidor (`piso_hoy`); sin la migración o sin red no sale. Plegado de entrada, para no llenar la
// tarjeta: la primera línea ya dice el total.
import { useState } from 'react';
import { nombreDePaso, pasoDeMeta } from '../edificio/obras';
import './tique.css';

const NOMBRES = {
  calendario: 'Calendario de visitas',
  leer: 'Leer hoy',
  libros: 'Libros terminados',
  encargos: 'Los tres encargos',
  semana: 'Encargos de la semana',
  cafe: 'Tu café',
  huerto: 'Tu huerto',
  hucha: 'Libo, en tu hucha',
  // 1.233 · Los Libocoins de LiboPremium (el nombre del plan no hace falta: con uno u otro, «tu LiboPremium»)
  socio_mes: 'Tu LiboPremium, el mes',
  socio: 'Tu LiboPremium, hoy',
};

/** `tique`: lo que da `cargarHoy` (o null, y entonces no sale nada). */
export function TiqueDelDia({ tique }) {
  const [abierto, setAbierto] = useState(false);
  if (!tique) return null;
  const lineas = Object.entries(NOMBRES)
    .map(([k, nombre]) => ({ k, nombre, n: tique.lineas?.[k] ?? 0 }))
    .filter((l) => l.n > 0);
  const total = lineas.reduce((s, l) => s + l.n, 0);
  const paso = pasoDeMeta(tique.meta);
  const falta = paso && tique.meta?.precio ? Math.max(0, tique.meta.precio - tique.hucha) : null;
  return (
    <section className="tique-dia" data-abierto={abierto || undefined} aria-label="Tu tique de hoy">
      <button type="button" className="tique-dia__cab" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)}>
        <span className="tique-dia__textos">
          <span className="tique-dia__titulo">Tu tique de hoy</span>
          <span className="tique-dia__total">
            {total > 0 ? `+${total} Libocoins` : 'Aún nada'}
            {tique.plumas > 0 ? ` · +${tique.plumas} Plumas` : ''}
          </span>
        </span>
        <svg className="tique-dia__pico" viewBox="0 0 5 3" aria-hidden="true" shapeRendering="crispEdges">
          <path d="M0 0h5v1H4v1H3v1H2V2H1V1H0z" />
        </svg>
      </button>
      {abierto && (
        <div className="tique-dia__papel">
          {lineas.length ? (
            <ul className="tique-dia__lineas">
              {lineas.map((l) => (
                <li key={l.k} data-linea={l.k}>
                  <span>{l.nombre}</span>
                  <i aria-hidden="true" />
                  <b>+{l.n}</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="tique-dia__vacio">Hoy aún no has ganado nada. Con apuntar lectura, +10 Libocoins.</p>
          )}
          {tique.plumas > 0 && (
            <p className="tique-dia__plumas">
              De los encargos, <b>+{tique.plumas} Plumas</b> para tu miniatura.
            </p>
          )}
          {paso && falta !== null && (
            <p className="tique-dia__meta">
              {falta > 0 ? (
                <>
                  A tu hucha le faltan <b>{falta}</b> para {nombreDePaso(paso).toLowerCase()}.
                </>
              ) : (
                <>Tu hucha ya tiene para {nombreDePaso(paso).toLowerCase()}.</>
              )}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
