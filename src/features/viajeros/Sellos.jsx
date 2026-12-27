import { useState } from 'react';
import { sellos } from '../../domain/viajeros';
export function Sello({ id, mini = false }) {
  const name = sellos.find((s) => s[0] === id)?.[1];
  return (
    <span className={'seal ' + id + (mini ? ' mini' : '')} aria-label={name} role="img">
      {id === 'lua' || id === 'libo' ? (
        <img src={id === 'lua' ? '/assets/correo/lua.webp' : '/assets/libo/poses/lee.webp'} alt="" />
      ) : (
        <i aria-hidden="true">{id === 'hotel' ? '♜' : id === 'puerto' ? '✦' : '✒'}</i>
      )}
      {!mini && <span>{id === 'hotel' ? 'HOTEL' : id === 'puerto' ? 'PUERTO' : id === 'clasico' ? 'LIBROS' : id.toUpperCase()}</span>}
    </span>
  );
}
export function Tienda({ store, selected, select, back }) {
  const { wallet, busy, error, request } = store;
  const [id, name, price] = sellos[selected];
  const own = !price || wallet?.propios.includes(id),
    equipped = (wallet?.equipado ?? 'clasico') === id;
  const enough = own || wallet?.tickets >= price;
  const [confirm, ask] = useState(false);
  const [notice, say] = useState('');
  return (
    <article className="hero">
      <div className="post">
        <div>
          <small>LIBOTOWN · 0{selected + 1}</small>
          <br />
          <b>{name}</b>
        </div>
        <Sello key={id} id={id} />
      </div>
      <div className="choices">
        {sellos.map(([key, label], i) => (
          <button
            disabled={busy}
            key={key}
            aria-label={label}
            aria-pressed={i === selected}
            onClick={() => {
              select(i);
              ask(false);
              say('');
            }}
          >
            <Sello id={key} mini />
          </button>
        ))}
      </div>
      <h2>{name}</h2>
      <p>Un sello para todas tus fichas de préstamo. Puedes cambiarlo cuando quieras.</p>
      <div className="reward">
        <i className="coin" />
        <div>
          {equipped ? 'Equipado' : own ? 'Ya es tuyo' : price + ' Libocoins'}
          <small>{wallet ? 'Saldo · ' + wallet.tickets + (!own && enough ? ' → ' + (wallet.tickets - price) : '') : 'Saldo no disponible'}</small>
        </div>
      </div>
      {error ? (
        <p role="alert">
          {error}{' '}
          {store.uid && (
            <button
              disabled={busy}
              onClick={() => {
                ask(false);
                request();
              }}
            >
              Actualizar saldo
            </button>
          )}
        </p>
      ) : (
        !equipped && (
          <button
            className="go"
            disabled={!wallet || busy || !enough}
            onClick={async () => {
              if (!own && !confirm) {
                ask(true);
                return;
              }
              if (await request(id, own ? 0 : price)) {
                say(name + ' · Sello equipado');
                ask(false);
              }
            }}
          >
            {busy
              ? 'Consultando…'
              : own
                ? 'Equipar sello'
                : !enough && wallet
                  ? 'Faltan ' + (price - wallet.tickets) + ' Libocoins'
                  : (confirm ? 'Confirmar compra · ' : 'Comprar por ') + price + ' Libocoins'}
          </button>
        )
      )}
      {notice && <output>{notice}</output>}
      <button className="back" disabled={busy} onClick={() => (confirm ? ask(false) : back())}>
        {confirm ? 'Cancelar compra' : 'Volver a mis préstamos'}
      </button>
      <div className="lock">Los avisos de Lúa son siempre gratuitos.</div>
    </article>
  );
}
