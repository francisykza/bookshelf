// El diálogo del mapa (1.188, docs/qa/mapa/): el plano del barrio con los seis sitios encima, colocados por porcentaje. Tocar un
// cartel lo elige (no viaja); abajo, su nombre, una línea que lo describe e «Ir ahora». Donde estás va en verde bosque y no se
// puede ir; lo pendiente lleva su punto terracota (con su texto para el lector de pantalla).
import { useEffect, useState } from 'react';
import { Button, Chispas, EsquinasLaton, ModalShell } from '../../components/ui';
import { IconoPixel } from '../libo/IconoPixel';
import { LUGARES, eleccionInicial, encuadreFoto, lugar, nombreDe } from './lugares';
import { PlanoBarrio } from './PlanoBarrio';

// 1.221 · El icono de cada sitio en su cartel, cuando es el elegido
const ICONO_LUGAR = { piso: 'casa', vecinos: 'puerta', cafe: 'cafe', hotel: 'hotel', almacen: 'caja', casino: 'ficha' };

export function MapaLibotown({ abierto, donde = null, conAviso = new Set(), nombreCafe = null, onCerrar, onIr }) {
  const [elegido, setElegido] = useState(null);
  useEffect(() => {
    if (abierto) setElegido(eleccionInicial(donde, conAviso));
    // Solo al abrir: los avisos que lleguen después no cambian lo que has elegido
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, donde]);
  const actual = lugar(elegido) ?? lugar(eleccionInicial(donde, conAviso));
  const aqui = actual.id === donde;
  const foto = encuadreFoto(actual);
  const pie = (
    <div className="mapa-pie">
      <span className="mapa-pie__mini" aria-hidden="true" style={{ '--x': `${foto.x}%`, '--y': `${foto.y}%` }} />
      <div className="mapa-pie__texto" aria-live="polite">
        <p className="mapa-pie__nombre">{nombreDe(actual, nombreCafe)}</p>
        <p className="mapa-pie__linea">{aqui ? 'Estás aquí ahora mismo' : actual.descripcion}</p>
      </div>
      <Button variant="primary" disabled={aqui} onClick={() => onIr(actual)}>
        Ir ahora
      </Button>
    </div>
  );
  return (
    <ModalShell abierto={abierto} titulo="Mapa de Libotown" onCerrar={onCerrar} pie={pie} className="mapa-modal" etiquetaCerrar="Cerrar el mapa" adorno={<EsquinasLaton />} cabeceraAntes={<><Chispas /><IconoPixel nombre="brujula" className="mapa-brujula" /></>}>
      <div className="mapa-lienzo">
        <PlanoBarrio />
        <ul className="mapa-pines" aria-label="Sitios de Libotown">
          {LUGARES.map((l) => {
            const esAqui = l.id === donde;
            const aviso = conAviso.has(l.id) && !esAqui;
            const elegidoAqui = l.id === actual.id;
            return (
              <li key={l.id} className="mapa-pin__sitio" style={{ '--x': `${l.x}%`, '--y': `${l.y}%` }}>
                <button type="button" className="mapa-pin" data-lugar={l.id} aria-pressed={elegidoAqui} aria-current={esAqui ? 'location' : undefined} data-aqui={esAqui || undefined} onClick={() => setElegido(l.id)}>
                  {elegidoAqui ? <IconoPixel nombre={ICONO_LUGAR[l.id]} className="mapa-pin__icono" /> : null}
                  <span className="mapa-pin__nombre">{nombreDe(l, nombreCafe)}</span>
                  {esAqui ? <span className="sr-only-focus"> (estás aquí)</span> : null}
                  {l.id === 'piso' && !elegidoAqui ? <IconoPixel nombre="casa" className="mapa-pin__casa" /> : null}
                  {aviso ? (
                    <>
                      <span className="mapa-pin__punto" aria-hidden="true" />
                      <span className="sr-only-focus"> (hay algo pendiente)</span>
                    </>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </ModalShell>
  );
}
