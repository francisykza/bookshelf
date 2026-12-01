// Mapa de Libotown (1.188, docs/qa/mapa/): reparte el viaje (viajeEstado.js) y pinta, fuera de la escena, el mapa abierto y el
// telón del fundido a madera oscura.
import { createPortal } from 'react-dom';
import { ViajeContext } from './viajeEstado';
import { MapaLibotown } from './MapaLibotown';
import './mapa.css';

/** Reparte el viaje y pinta, fuera de la escena, el mapa abierto y el telón del fundido. */
export function ViajeProvider({ viaje, children }) {
  return (
    <ViajeContext.Provider value={viaje.valor}>
      {children}
      <MapaLibotown abierto={Boolean(viaje.mapa)} donde={viaje.mapa?.donde ?? null} conAviso={viaje.conAviso} nombreCafe={viaje.nombreCafe} onCerrar={viaje.cerrar} onIr={viaje.ir} />
      {viaje.telon && typeof document !== 'undefined' ? createPortal(<div className="mapa-telon" data-fase={viaje.telon} aria-hidden="true" />, document.body) : null}
    </ViajeContext.Provider>
  );
}
