// 1.242 (Francisco, 10-12-2026, «A»: comprar paredes y suelos desde Decorar). En «Pintura» de Paredes y de Suelos salen también
// los que están a la venta y aún no tienes, con su precio; al tocar uno se abre esta hoja: su muestra, lo que cuesta, lo que tienes
// y «Comprar por N Libocoins». La compra es la misma del muestrario del almacén (`piso_comprar_pared`: una vez, con tu saldo, lo
// decide el servidor) y, comprada, se pone en tu cuarto. Los regalos de la hucha no se venden.
import { useEffect, useState } from 'react';
import { Button, ModalShell } from '../../components/ui';
import { playUiSound } from '../../audio/uiSounds';
import { libocoinsText } from '../../domain/libocoins';
import { comprarPared } from '../edificio/service';
import { useSaldoLibo } from '../libo/useSaldoLibo';
import './compra-pared.css';

const QUE = { pared: 'Color de las paredes', revest: 'Revestimiento de las paredes', suelo: 'Suelo' };

export function CompraPared({ compra, onCerrar, onComprada, comprar = comprarPared }) {
  const { tickets } = useSaldoLibo(Boolean(compra));
  const [estado, setEstado] = useState({ fase: 'lista', error: '' });
  // Cada compra monta la hoja de nuevo (el panel le da `key`): su estado empieza limpio
  useEffect(() => {
    if (compra) playUiSound('panel-open');
  }, [compra]);
  const cerrar = () => {
    if (estado.fase === 'pagando') return;
    playUiSound('panel-close');
    onCerrar();
  };
  const saldo = Number.isInteger(tickets) ? tickets : null;
  const falta = compra && saldo !== null ? Math.max(0, compra.precio - saldo) : 0;
  async function pagar() {
    if (!compra || estado.fase === 'pagando' || falta > 0) return;
    setEstado({ fase: 'pagando', error: '' });
    try {
      const r = await comprar(compra.id);
      playUiSound('save-success');
      onComprada(r, compra);
      onCerrar();
    } catch (e) {
      setEstado({ fase: 'lista', error: e?.message || 'No se ha podido comprar. Prueba otra vez.' });
    }
  }
  return (
    <ModalShell
      abierto={Boolean(compra)}
      titulo={compra ? `Comprar ${compra.nombre.toLowerCase()}` : ''}
      onCerrar={cerrar}
      className="plab-compra-hoja"
      pie={
        compra && (
          <div className="plab-compra__pie">
            <Button variant="secondary" onClick={cerrar} disabled={estado.fase === 'pagando'}>
              Ahora no
            </Button>
            <Button variant="accent" onClick={pagar} disabled={falta > 0 || estado.fase === 'pagando'}>
              {estado.fase === 'pagando' ? 'Pagando…' : `Comprar por ${libocoinsText(compra.precio)}`}
            </Button>
          </div>
        )
      }
    >
      {compra && (
        <div className="plab-compra">
          <div className="plab-compra__muestra">{compra.muestra ? <img src={compra.muestra} alt="" width={96} height={96} /> : null}</div>
          <div className="plab-compra__texto">
            <p className="plab-compra__que">{QUE[compra.tipo]}</p>
            <p className="plab-compra__nombre">{compra.nombre}</p>
            <p className="plab-compra__nota">
              {compra.tipo === 'suelo' ? 'Se compra una vez y es tuyo para siempre, con todos sus tonos.' : 'Se compra una vez y es tuya para siempre.'} Al comprar, se pone en tu cuarto
              (Deshacer la quita y la puedes volver a elegir cuando quieras).
            </p>
            {saldo !== null && (
              <p className={falta > 0 ? 'plab-compra__saldo plab-compra__saldo--falta' : 'plab-compra__saldo'} role="status">
                {falta > 0 ? `Tienes ${libocoinsText(saldo)}: te faltan ${falta}.` : `Tienes ${libocoinsText(saldo)}.`}
              </p>
            )}
            {estado.error && (
              <p className="plab-compra__error" role="alert">
                {estado.error}
              </p>
            )}
          </div>
        </div>
      )}
    </ModalShell>
  );
}
