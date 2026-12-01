// El marco único del ordenador del piso: carcasa fina de monitor y, dentro, una barra de título y una sola pantalla. En el escritorio,
// «Mi escritorio» y cerrar; dentro de una función, flecha al escritorio, su nombre y cerrar. Sin ventanitas. Desde la Fase 3 del
// Design System, la barra de título es la cabecera verde del sistema (ModalCabecera): la flecha, un botón cuadrado como la «×».
import { FlechaVolver, ModalCabecera } from '../ui';

export function ComputerShell({ title, onBack, backLabel = 'Volver al escritorio', onClose, children }) {
  return (
    <div className="port-computer">
      <div className="pp-glass">
        <ModalCabecera
          className="port-computer__cabecera"
          titulo={title}
          onCerrar={onClose}
          etiquetaCerrar="Salir del ordenador"
          antes={
            onBack ? (
              <button type="button" className="lt-modal__accion" onClick={onBack} aria-label={backLabel}>
                <FlechaVolver />
              </button>
            ) : null
          }
        />
        {children}
      </div>
    </div>
  );
}
