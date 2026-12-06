// 1.182 · El regalo de la visita, en su hoja (Francisco, 30-11-2026, «Sí, así» a la maqueta de `qa-report/visita-propuesta/`):
// lo que tienes repetido en tarjetas de papel de estraza, con cuántas te sobran; lo que tienes una sola vez, apagado; y el que
// eliges, ya envuelto antes de dejárselo. Las reglas son las de siempre (VecinoMesa.jsx y el servidor): uno al día, hasta «raro»,
// sin sagas y solo si te queda otro guardado.
import { useMemo, useState } from 'react';
import { CATALOG } from '../edificio/catalog';
import { ownedCopies } from '../edificio/inventory';
import { renderThumb } from '../edificio/render';
import { DAY_MS, lastGift, markGift } from '../edificio/regaloDiario';
import { giftable, REGALABLES, TODAY_GIFT } from '../edificio/VecinoMesa';
import { PortIcon } from '../../ui/PortIcon';
import { Button } from '../../components/ui';
import { CajaRegalo } from './CajaRegalo';
import { RamitoRegalo } from './RamitoRegalo';

const LADO = 48;
// Tarjetas apagadas que se enseñan como mucho (lo que tienes una sola vez): para entender qué no se regala, sin llenar la hoja
const APAGADAS = 3;

// 1.214 · Debajo, el ramito de tu huerto (RamitoRegalo.jsx), aparte del mueble del día: `paraId`, a quién se le deja
export function RegaloVisita({ alias, inventory, myRoom, myId, paraId = null, onRegalar, onHecho }) {
  const [gift, setGift] = useState(null);
  const [error, setError] = useState('');
  const [hecho, setHecho] = useState('');
  const [busy, setBusy] = useState(false);
  const [givenAt, setGivenAt] = useState(() => lastGift(myId));
  const [now] = useState(() => Date.now());
  const libres = useMemo(() => giftable(inventory, myRoom), [inventory, myRoom]);
  const apagadas = useMemo(() => CATALOG.filter((c) => !c.set && REGALABLES.has(c.rareza ?? 'comun') && ownedCopies(inventory, c.id) === 1).slice(0, APAGADAS), [inventory]);
  const thumbs = useMemo(() => {
    const t = {};
    for (const x of libres) t[x.key] = renderThumb(x.c.id, 0, LADO, x.acabado).toDataURL();
    for (const c of apagadas) t[`no:${c.id}`] = renderThumb(c.id, 0, LADO).toDataURL();
    return t;
  }, [libres, apagadas]);
  const hoyYa = Math.max(now, givenAt) - givenAt < DAY_MS;

  const dejar = async () => {
    const x = gift;
    if (!x || busy) return;
    setBusy(true);
    setError('');
    try {
      await onRegalar(x.c.id, x.acabado);
      markGift(myId);
      setGivenAt(Date.now());
      setHecho(`Le has regalado: ${x.nombre.toLowerCase()}. Le llegará envuelto a su piso. Mañana podrás regalar otro.`);
      onHecho?.();
    } catch (e) {
      // El servidor dice que ya regalaste hoy (quizá desde otro aparato): se recuerda aquí también
      if (/regalo de hoy/.test(e.message)) {
        markGift(myId);
        setGivenAt(Date.now());
      }
      setError(`No se ha podido regalar: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  // Hecho (ahora o antes, hoy): la caja cerrada con su etiqueta y lo que pasa después
  if (hecho || hoyYa) {
    return (
      <div className="vh-regalo vh-regalo--hecho">
        <span className="vh-caja vh-caja--grande">
          <CajaRegalo cerrada />
        </span>
        <p role="status" aria-live="polite">
          {hecho || error || TODAY_GIFT}
        </p>
        <RamitoRegalo paraId={paraId} alias={alias} />
      </div>
    );
  }

  const quedan = gift ? ownedCopies(inventory, gift.c.id) - 1 : 0;
  return (
    <div className="vh-regalo">
      <p className="vh-ayuda">De lo que tienes repetido. Lo encontrará envuelto en su piso y lo abrirá {alias}. Uno al día.</p>
      {libres.length ? (
        <div className="vh-muebles" role="group" aria-label="Elige qué regalarle">
          {libres.map((x) => (
            <button
              key={x.key}
              type="button"
              className="vh-mueble"
              aria-pressed={gift?.key === x.key}
              aria-label={`${x.nombre} (tienes ${x.n} libre${x.n === 1 ? '' : 's'})`}
              onClick={() => {
                setGift(x);
                setError('');
              }}
            >
              <img src={thumbs[x.key]} alt="" width={LADO} height={LADO} />
              <span>{x.nombre}</span>
              <b aria-hidden="true">×{x.n}</b>
            </button>
          ))}
          {apagadas.map((c) => (
            <span key={c.id} className="vh-mueble is-no" role="img" aria-label={`${c.nombre}: solo tienes uno, no se regala`}>
              <img src={thumbs[`no:${c.id}`]} alt="" width={LADO} height={LADO} />
              <span>{c.nombre}</span>
              <b aria-hidden="true">×1</b>
            </span>
          ))}
        </div>
      ) : (
        <p className="vh-vacio">Aún no tienes nada repetido. Cuando tengas dos de un mueble (hasta «raro») y uno guardado en tu balda, podrás regalárselo.</p>
      )}
      {libres.length > 0 && (
        <div className={`vh-envuelto${gift ? ' is-listo' : ''}`} aria-live="polite">
          <span className="vh-caja" key={gift?.key ?? 'nada'}>
            <CajaRegalo />
          </span>
          {gift ? (
            <p>
              <strong>{gift.nombre}</strong>, ya envuelto. Te quedará{quedan === 1 ? ' uno' : `n ${quedan}`}.
            </p>
          ) : (
            <p>Elige qué regalarle y aquí lo verás envuelto.</p>
          )}
        </div>
      )}
      {error && (
        <p className="vh-error" role="alert">
          {error}
        </p>
      )}
      {libres.length > 0 && (
        <Button size="lg" ancho className="vh-accion" icono={<PortIcon name="regalo" size={24} />} disabled={!gift || busy} onClick={dejar}>
          {busy ? 'Envolviendo…' : 'Envolverlo y dejárselo'}
        </Button>
      )}
      <RamitoRegalo paraId={paraId} alias={alias} />
    </div>
  );
}
