// 1.242.1 · Tu piso nunca se queda en blanco en silencio (Francisco, 10-12-2026: «me he intentado meter a la app, y, me sale esto y
// mi piso no carga»; una pantalla vacía, sin carga ni aviso). Si a los 12 s tu piso no está a la vista, sale este aviso por encima
// de todo (también de la pantalla de carga): en qué paso se ha quedado y lo último que ha fallado, para poder arreglarlo, con
// «Reintentar» y tu biblioteca. Si el piso acaba de abrirse, el aviso se va solo.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../components/ui';
import { escucharFallos, etapaDelPiso, fallosApuntados } from '../../ui/registroFallos';
import './aviso-piso-tarda.css';

export const PISO_ESPERA_MS = 12000;

export function AvisoPisoTarda({ onBiblioteca = null, espera = PISO_ESPERA_MS }) {
  const [vencido, setVencido] = useState(false);
  const [cerrado, setCerrado] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVencido(true), espera);
    return () => clearTimeout(t);
  }, [espera]);
  const etapa = useSyncExternalStore(escucharFallos, etapaDelPiso);
  const fallo = useSyncExternalStore(escucharFallos, () => fallosApuntados()[0]?.t ?? '');
  // Lo que no es un fallo: tu piso a la vista, Decorar, o el aviso de siempre de un móvil sin 3D
  if (!vencido || cerrado || etapa === 'lista' || etapa.startsWith('sin 3D')) return null;
  return createPortal(
    <div className="aviso-piso-tarda" role="alertdialog" aria-labelledby="aviso-piso-tarda-titulo">
      <h2 id="aviso-piso-tarda-titulo">Tu piso no termina de abrirse</h2>
      <p>Prueba a abrirlo otra vez. Si sigue así, haz una captura de este aviso: dice dónde se ha quedado.</p>
      <dl>
        <dt>Se ha quedado en</dt>
        <dd>{etapa}</dd>
        {fallo && (
          <>
            <dt>Lo último que falló</dt>
            <dd>{fallo}</dd>
          </>
        )}
      </dl>
      <div className="aviso-piso-tarda__botones">
        <Button onClick={() => location.reload()}>Reintentar</Button>
        {onBiblioteca && (
          <Button variant="secondary" onClick={onBiblioteca}>
            Mi biblioteca
          </Button>
        )}
        <Button variant="ghost" onClick={() => setCerrado(true)}>
          Cerrar
        </Button>
      </div>
    </div>,
    document.body,
  );
}
