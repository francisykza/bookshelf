// 1.218 · El muestrario de paredes del almacén (Francisco, 7-12-2026: «En el almacén»). Un libro de muestras en un atril junto al
// muro de exposición: los revestimientos y los dos colores nuevos que se compran, una vez y para siempre, con tu saldo; y los
// cinco que solo regala la hucha a mitad de cada paso, para que se sepa que existen. Se elige una muestra y se paga abajo; luego
// se pone en Decorar, en «Paredes» o en «Suelos» (1.241).
// 1.224 · Y los suelos nuevos (Francisco, 8-12-2026: «suelos nuevos para acompañar las paredes nuevas»): se compran igual, una vez,
// con todos sus tonos; el tono se elige en Decorar.
import { useEffect, useMemo, useState } from 'react';
import { PAREDES, REVESTIMIENTOS, SUELOS } from '../catalog';
import { TONOS_SUELO, muestraSuelo } from '../suelos';
import { cargarParedes, comprarPared } from '../service';
import { muestraPared } from '../../pisoLab/revestimientos';
import './muestrario.css';

const color = (id) => PAREDES.find((p) => p.id === id)?.color ?? PAREDES[0].color;
/** El color en que se enseña cada revestimiento en el libro (el que mejor lo explica). */
const EN_MUESTRA = {
  rayas: 'salvia',
  ramitos: 'rosa',
  friso: 'yeso',
  ladrillo: 'terracota',
  azulejo: 'yeso',
  mapas: 'yeso',
  biblioteca: 'yeso',
  estrellas: 'noche',
  terciopelo: 'botella',
  mural: 'yeso',
};
const PASOS = ['la primera obra', 'la terracita', 'la galería', 'la segunda obra', 'la tercera obra'];

// Las muestras se pintan en un lienzo: al abrir el muestrario, no al cargar el archivo
const dePago = () => [
  ...REVESTIMIENTOS.filter((r) => r.precio > 0).map((r) => ({
    ...r,
    muestra: muestraPared(r.id, color(EN_MUESTRA[r.id])),
  })),
  ...PAREDES.filter((p) => p.precio).map((p) => ({
    ...p,
    nombre: `Color ${p.nombre.toLowerCase()}`,
    muestra: muestraPared(null, p.color),
  })),
];
const suelos = () =>
  SUELOS.filter((s) => s.precio).map((s) => ({
    ...s,
    suelo: true,
    tonos: TONOS_SUELO[s.id].map((t) => t.nombre.toLowerCase()).join(', '),
    muestra: muestraSuelo(s.id, 0),
  }));
const deRegalo = () =>
  REVESTIMIENTOS.filter((r) => r.hito).map((r) => ({
    ...r,
    muestra: muestraPared(r.id, color(EN_MUESTRA[r.id])),
  }));

export function ParedesMuestrario({ tickets = null, onComprada = () => {} }) {
  // undefined: preguntando; null: el servidor aún no las tiene
  const [mias, setMias] = useState(undefined);
  const [elegida, setElegida] = useState(null);
  const [estado, setEstado] = useState({
    fase: 'lista',
    error: '',
    hecha: null,
  });
  const DE_PAGO = useMemo(() => dePago(), []);
  const DE_REGALO = useMemo(() => deRegalo(), []);
  const SUELOS_PAGO = useMemo(() => suelos(), []);

  useEffect(() => {
    let vivo = true;
    cargarParedes().then(
      (p) => vivo && setMias(p),
      () => vivo && setMias(null),
    );
    return () => {
      vivo = false;
    };
  }, []);

  if (mias === undefined) return <p className="alm-nota">Abriendo el muestrario…</p>;
  if (mias === null) return <p className="alm-nota">Las paredes aún no están a la venta. Prueba más adelante.</p>;

  const tengo = (id) => mias.paredes.includes(id) || mias.envueltas.includes(id);
  const saldo = mias.tickets ?? tickets ?? 0;
  const sel = [...DE_PAGO, ...SUELOS_PAGO].find((p) => p.id === elegida) ?? null;
  const falta = sel ? Math.max(0, sel.precio - saldo) : 0;

  async function comprar() {
    if (!sel || estado.fase === 'pagando') return;
    setEstado({ fase: 'pagando', error: '', hecha: null });
    try {
      const r = await comprarPared(sel.id);
      setMias(r);
      setElegida(null);
      setEstado({ fase: 'lista', error: '', hecha: sel });
      onComprada(r);
    } catch (e) {
      setEstado({
        fase: 'lista',
        error: e?.message || 'No se ha podido comprar. Prueba otra vez.',
        hecha: null,
      });
    }
  }

  return (
    <div className="alm-muestrario">
      <p className="alm-nota">Se compran una vez y son para siempre. Se ponen en Decorar, en «Pintura» de Paredes y de Suelos: las paredes con el color que quieras y los suelos con todos sus tonos.</p>
      <section className="alm-dir__seccion" aria-label="Papeles, revestimientos y colores">
        <h5>Papeles y colores</h5>
        <ul className="alm-muestrario__lista">
          {DE_PAGO.map((p) => {
            const mia = tengo(p.id);
            return (
              <li key={p.id}>
                <button type="button" className="alm-dir__item alm-muestrario__item" aria-pressed={elegida === p.id} data-mia={mia || undefined} disabled={mia} onClick={() => setElegida((x) => (x === p.id ? null : p.id))}>
                  <img src={p.muestra ?? ''} alt="" width={40} height={40} />
                  <span>{p.nombre}</span>
                  <b>{mia ? 'Ya es tuya' : `${p.precio} Libocoins`}</b>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="alm-dir__seccion" aria-label="Suelos">
        <h5>Suelos</h5>
        <ul className="alm-muestrario__lista">
          {SUELOS_PAGO.map((p) => {
            const mio = tengo(p.id);
            return (
              <li key={p.id}>
                <button type="button" className="alm-dir__item alm-muestrario__item" aria-pressed={elegida === p.id} data-mia={mio || undefined} disabled={mio} onClick={() => setElegida((x) => (x === p.id ? null : p.id))}>
                  <img src={p.muestra ?? ''} alt="" width={40} height={40} />
                  <span>
                    {p.nombre}
                    <small className="alm-muestrario__tonos">{p.tonos}</small>
                  </span>
                  <b>{mio ? 'Ya es tuyo' : `${p.precio} Libocoins`}</b>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="alm-dir__seccion" aria-label="Las que regala la hucha">
        <h5>Solo con la hucha</h5>
        <p className="alm-nota">No se venden: tu hucha regala una a mitad de camino de cada obra o reforma.</p>
        <ul className="alm-muestrario__lista">
          {DE_REGALO.map((p) => {
            const mia = tengo(p.id);
            return (
              <li key={p.id} className="alm-muestrario__regalo" data-mia={mia || undefined}>
                <img src={p.muestra ?? ''} alt="" width={40} height={40} />
                <span>{p.nombre}</span>
                <small>{mia ? 'Ya es tuya' : `A mitad de ${PASOS[p.hito - 1]}`}</small>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="alm-acciones alm-acciones--pie alm-muestrario__pie">
        {estado.hecha && !sel && (
          <p className="alm-nota alm-muestrario__hecha" role="status">
            {estado.hecha.suelo ? `¡${estado.hecha.nombre}, ya es tuyo! Póntelo en Decorar, en Suelos, y elige su tono.` : `¡${estado.hecha.nombre}, ya es tuya! Póntela en Decorar, en Paredes.`}
          </p>
        )}
        {estado.error && (
          <p className="alm-nota alm-muestrario__error" role="alert">
            {estado.error}
          </p>
        )}
        {sel ? (
          <>
            <p className="alm-muestrario__saldo">
              {sel.nombre} · tienes {saldo} Libocoins
              {falta > 0 ? `, te faltan ${falta}` : ''}
            </p>
            <button type="button" className="alm-btn alm-btn--primario" onClick={comprar} disabled={falta > 0 || estado.fase === 'pagando'}>
              {estado.fase === 'pagando' ? 'Pagando…' : `Comprar por ${sel.precio} Libocoins`}
            </button>
          </>
        ) : (
          !estado.hecha && <p className="alm-muestrario__saldo">Elige una muestra · tienes {saldo} Libocoins</p>
        )}
      </div>
    </div>
  );
}
