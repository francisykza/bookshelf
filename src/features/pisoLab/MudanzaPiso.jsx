// 1.240 (punto 9 del encargo del 9-12-2026): «Tu mudanza», la elección de los muebles de inicio de una cuenta nueva (1.66), que
// vivía en la vista isométrica de tu piso desde la fachada. Ahora va en Decorar de tu piso 3D: mientras no la has hecho, encima de
// la balda sale «Elige tus 6 muebles de inicio», que abre la misma caja en una hoja; al llevártelos, aparecen en la balda para
// colocarlos. Una sola vez: lo decide el servidor (`piso_elegir_inicio`).
import { useState } from 'react';
import { Button, ModalShell } from '../../components/ui';
import { playUiSound } from '../../audio/uiSounds';
import { StarterPicker } from '../edificio/StarterPicker';
import { START_PICKS } from '../edificio/inventory';
import { elegirInicio } from '../edificio/service';
import './mudanza-piso.css';

export function MudanzaPiso({ inventario, onHecha, elegir = elegirInicio }) {
  const [abierta, setAbierta] = useState(false);
  const [hecha, setHecha] = useState(false);
  if (hecha)
    return (
      <p className="plab-mudanza plab-mudanza--hecha" role="status">
        Ya están en tu balda: arrástralos a tu cuarto.
      </p>
    );
  if (!inventario || inventario.inicioElegido) return null;
  const abrir = () => {
    playUiSound('panel-open');
    setAbierta(true);
  };
  const cerrar = () => {
    playUiSound('panel-close');
    setAbierta(false);
  };
  const llevar = async (ids) => {
    const inv = await elegir(ids);
    playUiSound('save-success');
    onHecha?.(inv);
    setAbierta(false);
    setHecha(true);
  };
  return (
    <>
      <div className="plab-mudanza">
        <Button variant="primary" onClick={abrir}>
          Elige tus {START_PICKS} muebles de inicio
        </Button>
      </div>
      <ModalShell abierto={abierta} titulo="Tu mudanza" onCerrar={cerrar} className="plab-mudanza-hoja">
        <StarterPicker titulo={false} onPick={llevar} onLater={cerrar} />
      </ModalShell>
    </>
  );
}
