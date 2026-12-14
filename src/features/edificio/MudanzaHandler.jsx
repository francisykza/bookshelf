// 1.250 · Quien pinta las hojas de la mudanza (HojaMudanza.jsx, que se carga aparte) y las que llegan solas: «Ya vives con Bruno»,
// cuando tu amigo te ha dicho que sí, y «Ana quiere vivir aquí», al bajar a tu calle. Se mira al entrar, al volver a la app y al
// bajar a la calle; nunca encima de un juego o de otra pantalla (`lugar`: 'casa', 'calle' o null). Sin la migración, calla.
import { Suspense, lazy, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useCommunity } from '../social/hooks/useCommunity';
import { abrirHoja, cerrarHoja, escucharHoja, escucharMudanza, hojaAbierta, misPeticiones, quitarPeticion, recordarPuerta } from './vivirCon';

const HojaMudanza = lazy(() => import('./HojaMudanza'));
const CADA_MS = 60000;

export function MudanzaHandler({ lugar, onCalle, onPiso }) {
  const { status, member, userId } = useCommunity();
  const hoja = useSyncExternalStore(escucharHoja, hojaAbierta);
  const [datos, setDatos] = useState(null); // { uid, d }
  const ultima = useRef(0);
  const ensenadas = useRef(new Set()); // las peticiones ya enseñadas solas en esta sesión
  const listo = status === 'ready' && member ? userId : null;

  useEffect(() => {
    if (!listo) return undefined;
    let vivo = true;
    const mirar = (forzar = false) => {
      if (document.hidden || (!forzar && Date.now() - ultima.current < CADA_MS)) return;
      ultima.current = Date.now();
      misPeticiones().then(
        (d) => vivo && setDatos({ uid: listo, d }),
        () => {},
      );
    };
    mirar(ultima.current === 0 || lugar === 'calle');
    const alVolver = () => mirar();
    document.addEventListener('visibilitychange', alVolver);
    const dejar = escucharMudanza(() => mirar(true));
    return () => {
      vivo = false;
      document.removeEventListener('visibilitychange', alVolver);
      dejar();
    };
  }, [listo, lugar]);

  // Al cambiar de cuenta, fuera lo de la anterior
  useEffect(
    () => () => {
      ultima.current = 0;
      cerrarHoja();
    },
    [listo],
  );

  useEffect(() => {
    const d = datos?.uid === listo ? datos?.d : null;
    if (!d || !lugar || hoja) return;
    if (d.hecha && !ensenadas.current.has(d.hecha.id)) {
      ensenadas.current.add(d.hecha.id);
      recordarPuerta(listo, d.hecha.puerta);
      quitarPeticion(d.hecha.id).catch(() => {});
      abrirHoja({ tipo: 'hecho', alias: d.hecha.alias, puerta: d.hecha.puerta });
      return;
    }
    const p = lugar === 'calle' ? d.recibidas.find((x) => !ensenadas.current.has(x.id)) : null;
    if (p) {
      ensenadas.current.add(p.id);
      abrirHoja({ tipo: 'responder', peticion: p });
    }
  }, [datos, lugar, hoja, listo]);

  if (!hoja || !listo) return null;
  return (
    <Suspense fallback={null}>
      <HojaMudanza key={hoja.tipo + (hoja.peticion?.id ?? hoja.amigo?.user_id ?? '')} hoja={hoja} userId={listo} onCerrar={cerrarHoja} onCalle={onCalle} onPiso={onPiso} />
    </Suspense>
  );
}
