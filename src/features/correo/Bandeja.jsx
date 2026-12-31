import { AccesoViajes } from '../../features/viajeros/AccesoViajes';
import { parseDay } from '../../domain/dates';
import { cartaDelMes } from './cartas';
import './bandeja.css';
const fecha = (d) => parseDay(d).toLocaleDateString('es-ES', { dateStyle: 'medium' });
export default function Bandeja({ correo, datos, tab, cambiar, abrir, ultimo, estrella, years, actual, setYear, solo, setSolo, favorita, cerrar, error }) {
  const { pendientes, leidas, camino, recibidas, libo } = datos;
  const recientes = ultimo?.pendiente ? [...leidas].sort((a, b) => Number(b.id === ultimo.id) - Number(a.id === ultimo.id)) : leidas;
  const n = Number(Boolean(correo?.hotel?.nueva)) + pendientes.length + (correo?.cartas?.length ?? 0),
    index = years.indexOf(actual);
  const deLibo = libo.filter((c) => c.mes.startsWith(actual) && (!solo || favorita(c.mes)));
  function ficha(c, i) {
    const mes = cartaDelMes(c.mes || c.fecha.slice(0, 7));
    const nueva = ultimo?.id === c.id && ultimo.pendiente && !c.pendiente;
    const titulo = c.mes ? (
      <>
        <span>{mes.titulo}</span> en libros
      </>
    ) : (
      'Tu carta de ' + mes.nombre
    );
    const detalle = c.mes ? c.libros + (c.libros === 1 ? ' libro' : ' libros') : c.libro;
    return (
      <article
        key={c.id}
        data-id={c.id}
        className={'row ' + (c.sellada ? 'sellada' : c.pendiente ? 'pendiente' : 'leida') + (nueva ? ' recien' : '')}
        style={{ '--turno': Math.min(i, 6) * 55 + 'ms' }}
      >
        <button className="abrir" disabled={c.sellada} onClick={() => abrir(c)}>
          {c.mes ? (
            <img src="/assets/libo/poses/lee.webp" alt="" />
          ) : (
            <div className="sello" aria-hidden="true" style={{ backgroundImage: 'url(' + mes.imagen + ')', backgroundPosition: mes.posicion }} />
          )}
          <div className="datos">
            <em>
              {c.mes ? 'De Libo' : 'Personal'} · {c.sellada ? 'Sellada' : c.pendiente ? 'Sin leer' : 'Leída'}
            </em>
            <strong>{titulo}</strong>
            <span>
              {c.sellada ? 'Entrega el ' : ''}
              {fecha(c.entrega)}
              {!c.sellada && detalle ? ' · ' + detalle : ''}
            </span>
          </div>
          {tab !== 1 && <i aria-hidden="true">{c.sellada ? '✧' : '›'}</i>}
        </button>
        {tab === 1 && estrella(c.mes)}
      </article>
    );
  }
  return (
    <div className="lua-bandeja">
      <header>
        <button aria-label="Volver al piso" onClick={cerrar}>
          ×
        </button>
        <small>✦ Libotown · Puerto</small>
        <h1>
          Correo
          <br />
          del barrio
        </h1>
        <b aria-live="polite">{n ? n + (n === 1 ? ' carta sin leer' : ' cartas sin leer') : 'Todo leído'}</b>
        <img alt="Lúa" src="/assets/correo/lua.webp" />
      </header>
      <nav aria-label="Secciones del correo">
        {['Bandeja', 'De Libo', 'Mis cartas'].map((t, i) => (
          <button key={t} aria-pressed={tab === i} onClick={() => cambiar(i)}>
            {t}
          </button>
        ))}
      </nav>
      {error}
      <div key={tab} className="lista">
        {tab === 0 && correo?.hotel?.total > 0 && <button className="escribir" onClick={correo.abrirHotel}>Gran Hotel · {correo.hotel.total} Libocoins por cobrar ›</button>}
        {tab===0 && correo && <AccesoViajes mail hidden={!correo.cartas?.length} onOpen={correo.verViajes} className="escribir">Lúa · Cartas de préstamo ({correo.cartas?.length}) ›</AccesoViajes>}
        {tab===0 && correo && (
          <AccesoViajes mail hidden={!correo.viajes?.length} onOpen={correo.verViajes} className="escribir">
            Lúa · Devoluciones ({correo.viajes.length}) ›
          </AccesoViajes>
        )}
        {tab === 0 ? (
          <>
            {pendientes.length > 0 && (
              <>
                <h2>{pendientes.length === 1 ? 'Te espera' : 'Te esperan'}</h2>
                {pendientes.map(ficha)}
              </>
            )}
            {leidas.length > 0 && (
              <>
                <h2>Cartas leídas</h2>
                {recientes.slice(0, n ? 1 : 2).map(ficha)}
              </>
            )}
          </>
        ) : tab === 1 ? (
          <>
            <div className="year">
              <button aria-label="Año anterior" disabled={index === years.length - 1} onClick={() => setYear(years[index + 1])}>
                ‹
              </button>
              <h2 aria-live="polite">Cartas de Libo · {actual}</h2>
              <button aria-label="Año siguiente" disabled={!index} onClick={() => setYear(years[index - 1])}>
                ›
              </button>
            </div>
            {deLibo.map(ficha)}
            {!deLibo.length && <p className="empty">Todavía no tienes favoritas de este año.</p>}
            <button className="file" aria-pressed={solo} onClick={() => setSolo(!solo)}>
              {solo ? 'Todas' : '★ Favoritas'}
            </button>
          </>
        ) : (
          <>
            <h2>En camino</h2>
            {camino.length ? camino.map(ficha) : <p>No hay cartas en camino.</p>}
            <h2>Recibidas</h2>
            {recibidas.length ? recibidas.map(ficha) : <p>Aquí encontrarás las cartas que te entregue Lúa.</p>}
          </>
        )}
      </div>
      <button className="escribir" onClick={() => abrir({ personal: '', id: 'nueva' })}>
        ✦　Escribir al futuro
      </button>
      <p>
        {
          [
            'Lúa te avisará en la ventana cuando llegue una carta.',
            'Tus resúmenes mensuales y tus postales.',
            'Las cartas se pueden abrir a partir de su fecha de entrega.',
          ][tab]
        }
      </p>
    </div>
  );
}
