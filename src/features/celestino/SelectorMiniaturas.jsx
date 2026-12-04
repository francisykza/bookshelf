// 1.195 · «¿Qué miniatura montas?» (docs/qa/miniaturas-elegir.md). Francisco, 3-12-2026: «añade el selector de miniatura para
// elegir cual quieres conseguir» (maqueta aprobada, «Si», en qa-report/selector-miniaturas-propuesta/); en el mismo mensaje, el
// cambio de Libocoins por Plumas, con tope («2 por 1, 30 a la semana»), y «una opción de preview de como quedaría la miniatura en
// tu hogar». La hoja de los encargos de don Celestino pasa a esta: las seis miniaturas, cada una con sus piezas, lo que cuesta su
// pieza y «Montar»; la casa de baños, en su tarjeta de la colección especial. Abajo, tus Plumas y el cambio. «Ver en tu piso»
// cierra la hoja y la enseña acabada en tu piso, sin guardar nada (PisoLabPanel.jsx). Lo cuenta todo el servidor.
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui';
import { playUiSound } from '../../audio/uiSounds';
import { PixelControl } from '../../ui/PixelIcon';
import { CAMBIO, MINIATURAS, PIEZAS_MINIATURA, plumasDe } from '../edificio/miniatura';
import { dibujoMiniatura, nombreEnFrase, nombreMiniatura } from './miniaturasHoja';
import { poseCelestinoUrl } from './poses';

/** Las seis piezas de una miniatura, como seis rayitas. */
export function Pips({ n }) {
  return (
    <span className="cel-pips" aria-hidden="true">
      {Array.from({ length: PIEZAS_MINIATURA }, (_, i) => (
        <i key={i} data-llena={i < n || undefined} />
      ))}
    </span>
  );
}

/**
 * `armario`: el de `piso_mi_armario` (series, montando, plumas, cambiadas). `onElegir(serie)`, `onCambiar(cuantas)`: piden al
 * servidor (la hoja enseña «ocupado» mientras); `onVer(serie)`: «Ver en tu piso» (sin ella, no sale). `saldo`: tus Libocoins, o
 * null si no se sabe. `ocupado`: lo que se está pidiendo. `aviso`: lo que ha dicho el servidor si algo no ha salido.
 */
export function SelectorMiniaturas({ armario, saldo = null, ocupado = null, aviso = null, onElegir, onCambiar, onVer = null, onAtras, onCerrar }) {
  const [cambiando, setCambiando] = useState(false);
  const quedan = Math.max(0, CAMBIO.semana - (armario.cambiadas ?? 0));
  const pasos = useMemo(() => Array.from({ length: CAMBIO.semana / CAMBIO.paso }, (_, i) => (i + 1) * CAMBIO.paso), []);
  const alcanza = (n) => n <= quedan && (saldo == null || saldo >= n * CAMBIO.libocoins);
  const [cuantas, setCuantas] = useState(() => pasos.find(alcanza) ?? CAMBIO.paso);
  const elegida = alcanza(cuantas) ? cuantas : (pasos.find(alcanza) ?? null);
  const piezas = (serie) => armario.series?.[serie] ?? 0;
  const dice = aviso ?? 'Elige cuál. Las piezas que ya tienes no se pierden y puedes cambiar cuando quieras.';

  const accion = (c) => {
    const n = piezas(c.serie);
    if (n >= PIEZAS_MINIATURA) return <span className="cel-mini__sello">Acabada</span>;
    if (c.serie === armario.montando)
      return (
        <span className={`cel-mini__sello${c.especial ? ' cel-mini__sello--oro' : ''}`}>
          La que
          <br />
          montas
        </span>
      );
    return (
      <Button size="sm" disabled={Boolean(ocupado)} onClick={() => onElegir(c.serie)} aria-label={`Montar ${nombreEnFrase(c.serie)}`}>
        {ocupado === c.serie ? '…' : 'Montar'}
      </Button>
    );
  };
  const ver = (c) =>
    onVer && piezas(c.serie) < PIEZAS_MINIATURA ? (
      <button type="button" className="cel-mini__ver" onClick={() => onVer(c.serie)} aria-label={`Ver ${nombreEnFrase(c.serie)} ${c.acabada} en tu piso`}>
        Ver en tu piso
      </button>
    ) : null;

  return (
    <div className="cel-encargos cel-elegir">
      <header className="cel-encargos__cab">
        <button type="button" className="cel-encargos__atras" onClick={onAtras} aria-label="Volver a los encargos">
          <PixelControl name="back" />
        </button>
        <h2 className="cel-encargos__pestana">¿Qué miniatura montas?</h2>
        <button type="button" className="cel-encargos__cerrar" onClick={onCerrar} aria-label="Cerrar los encargos">
          <PixelControl name="close" />
        </button>
      </header>
      <div className="cel-encargos__el">
        <img className="cel-encargos__pose" src={poseCelestinoUrl(aviso ? 'duda' : 'estudia')} alt="" width={165} height={134} draggable={false} />
        <p className="cel-encargos__bocadillo" aria-live="polite">
          {dice}
        </p>
      </div>
      <ul className="cel-minis" aria-label="Las miniaturas">
        {MINIATURAS.map((c) => {
          const n = piezas(c.serie);
          const estado = n >= PIEZAS_MINIATURA ? 'Acabada' : n ? `${n} de ${PIEZAS_MINIATURA} piezas` : 'Sin empezar';
          const montas = c.serie === armario.montando;
          if (c.especial)
            return (
              <li key={c.serie} className="cel-mini cel-mini--especial" data-montas={montas || undefined}>
                <img src={dibujoMiniatura(c.serie, n || PIEZAS_MINIATURA)} alt="" width={84} height={84} />
                <span className="cel-mini__texto">
                  <span className="cel-mini__cinta">Colección especial</span>
                  <b>{nombreMiniatura(c.serie)}</b>
                  <small>
                    {n ? `${estado}. ` : ''}Llega en {c.expositor}. {plumasDe(c.serie)} Plumas por pieza.
                  </small>
                  <span className="cel-mini__fila">
                    <Pips n={n} />
                    {accion(c)}
                  </span>
                  {ver(c)}
                </span>
              </li>
            );
          return (
            <li key={c.serie} className="cel-mini" data-nada={!n || undefined} data-montas={montas || undefined}>
              <img src={dibujoMiniatura(c.serie, n)} alt="" width={64} height={64} />
              <span className="cel-mini__texto">
                <b>{nombreMiniatura(c.serie)}</b>
                <small>
                  {estado} · {plumasDe(c.serie)} Plumas por pieza
                </small>
                <span className="cel-mini__pie">
                  <Pips n={n} />
                  {ver(c)}
                </span>
              </span>
              {accion(c)}
            </li>
          );
        })}
      </ul>
      <footer className="cel-encargos__plumas cel-elegir__pie">
        <img src="/assets/libo/plumas-48.webp" alt="" width={32} height={32} />
        <span>
          <strong>{armario.plumas ?? 0} Plumas</strong>
          <small>{armario.montando ? 'van a la miniatura que montes' : 'guardadas: ya tienes todas acabadas'}</small>
        </span>
        {!cambiando && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              playUiSound('panel-open');
              setCambiando(true);
            }}
          >
            Conseguir más
          </Button>
        )}
      </footer>
      {cambiando && (
        <section className="cel-cambio" aria-label="Cambiar Libocoins por Plumas">
          <p className="cel-cambio__dice">
            <strong>Libocoins por Plumas</strong>
            <span>
              {CAMBIO.libocoins} Libocoins cada Pluma, de {CAMBIO.paso} en {CAMBIO.paso}. {quedan ? `Esta semana puedes cambiar ${quedan} más.` : 'Esta semana ya has cambiado las 30: el lunes, más.'}
              {saldo != null ? ` Tienes ${saldo} Libocoins.` : ''}
            </span>
          </p>
          {quedan > 0 && (
            <>
              <div className="cel-cambio__pasos" role="radiogroup" aria-label="Cuántas Plumas">
                {pasos.map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={elegida === n} className="cel-cambio__paso" data-elegida={elegida === n || undefined} disabled={!alcanza(n) || Boolean(ocupado)} onClick={() => setCuantas(n)}>
                    +{n}
                  </button>
                ))}
              </div>
              <Button ancho disabled={!elegida || Boolean(ocupado)} onClick={() => elegida && onCambiar(elegida)}>
                {ocupado === 'cambio' ? 'Cambiando…' : elegida ? `Cambiar ${elegida * CAMBIO.libocoins} Libocoins por ${elegida} Plumas` : 'No tienes Libocoins suficientes'}
              </Button>
            </>
          )}
          <button type="button" className="cel-cambio__luego" onClick={() => setCambiando(false)}>
            Ahora no
          </button>
        </section>
      )}
    </div>
  );
}
