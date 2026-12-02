// Volver de una escena (Design System, Fase 1): el mismo botón en todas, arriba a la izquierda, dentro de la zona segura
// («Al edificio», «Al Gran Hotel», «A tu piso»…). Es un `Button` crema con la flecha de píxel. Lleva `data-atras`: el Atrás del
// móvil lo pulsa como su propio botón (`pulsarAtras`, src/hooks/useAtras.js).
//   enEsquina: true (por defecto) lo coloca en la esquina de la escena que lo contiene (posición absoluta, capa del HUD)
import { Button } from './Button.jsx';
import { FlechaVolver } from './Pixeles.jsx';

export function SceneBackButton({ children = 'Al edificio', onClick, enEsquina = true, className = '', ...resto }) {
  return (
    <Button
      variant="secondary"
      size="md"
      icono={<FlechaVolver />}
      className={`lt-volver${enEsquina ? ' lt-volver--esquina' : ''} ${className}`.trim()}
      onClick={onClick}
      data-atras=""
      {...resto}
    >
      {children}
    </Button>
  );
}
