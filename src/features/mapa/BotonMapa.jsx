// El botón del mapa (1.188, docs/qa/mapa/): Libo en pequeño con el mapa abierto y la brújula, sin fondo de botón. Desde la 1.189,
// su dibujo del 2-12-2026 («el mapa me gusta ya así»; public/assets/libo/libo-mapa-busto-*.webp, recortado por
// scripts/iconos-herramientas.mjs); antes, el de Libo sentado en su tabla (libo-mapa-*.webp, scripts/libo-mapa.mjs). Al lado de volver, y
// solo donde volver se ve (la escena lo pone en su barra). Se llama «Mapa» para el lector de pantalla. Un punto terracota si hay
// algo pendiente en otro sitio del mapa, con lo que ya sabe la app (lugares.js `lugaresConAviso`).
import { useEffect } from 'react';
import { Pixeles } from '../../components/ui';
import { useViaje } from './viajeEstado';

const LIBO_MAPA = { base: 'libo-mapa-busto', tamanos: [48, 96, 144] };

/** `donde`: el id del sitio del mapa en el que estás (lugares.js), o null si este sitio no está en el mapa. */
export function BotonMapa({ donde = null, className = '' }) {
  const viaje = useViaje();
  const registrar = viaje?.registrar;
  useEffect(() => (registrar ? registrar() : undefined), [registrar]);
  if (!viaje?.disponible) return null;
  const pendiente = [...viaje.conAviso].some((id) => id !== donde);
  return (
    <button type="button" className={`mapa-boton ${className}`.trim()} onClick={() => viaje.abrir(donde)} aria-haspopup="dialog" title="Mapa de Libotown" data-aviso={pendiente || undefined}>
      <Pixeles icono={LIBO_MAPA} size={48} className="mapa-boton__libo" />
      {pendiente ? <span className="mapa-boton__punto" aria-hidden="true" /> : null}
      <span className="sr-only-focus">{pendiente ? 'Mapa (hay algo pendiente)' : 'Mapa'}</span>
    </button>
  );
}
