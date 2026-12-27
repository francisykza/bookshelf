import { parseDay } from '../../domain/dates';
import { duracionViaje } from '../../domain/viajeros';
import { Sello } from './Sellos';
import './recorrido.css';
const dia = (d) => parseDay(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const dias = (n) => n + (n === 1 ? ' día' : ' días');
const intervalo = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const tramo = (v) => intervalo.formatRange(parseDay(v.from), parseDay(v.returned)) + ' · ' + dias(duracionViaje(v));
export function Recorrido({ book, loan, rows, receive, today, children, memory, keep, setMemory, setKeep, finish, back, action }) {
  const entries = rows.filter((v) => v.bookId === book.id).sort((a, b) => b.returned.localeCompare(a.returned));
  return (
    <div className="ruta304">
      <article className="hero">
        <section>
          {children}
          <div>
            <h2>{book.title}</h2>
            <small>{book.author}</small>
            {loan.id && (
              <strong>
                {loan.side === 'in' ? 'Me lo prestó ' : 'Lo tiene '}
                {loan.who} · desde el {dia(loan.from)}
              </strong>
            )}
          </div>
        </section>
        {receive ? (
          <>
            <p>{tramo({ ...loan, returned: today })}</p>
            <label>
              Un recuerdo (opcional)
              <textarea maxLength={240} value={memory} placeholder="¿Qué quieres recordar de este viaje?" onChange={(e) => setMemory(e.target.value)} />
            </label>
            <label className="keep">
              <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
              Conservar el nombre de {loan.who}
            </label>
            <small>Si lo dejas sin marcar, la ficha dirá «Préstamo privado». El texto que escribas se guardará tal cual.</small>
            <button className="go" onClick={() => finish(true)}>
              Devolver y guardar el viaje
            </button>
            <button className="back" onClick={() => finish(false)}>
              Devolver sin guardar historial
            </button>
          </>
        ) : (
          <div className="totales">
            <div>
              <b>{entries.length}</b>
              {entries.length === 1 ? 'viaje cerrado' : 'viajes cerrados'}
            </div>
            <div>
              <b>{dias(entries.reduce((n, v) => n + duracionViaje(v), 0))}</b>en préstamo
            </div>
          </div>
        )}
      </article>
      {!receive && (
        <>
          <h2>Recuerdos del camino</h2>
          <ol>
            {entries.map((v, i) => (
              <li key={v.id} style={{ '--delay': Math.min(i, 5) * 85 + 'ms' }}>
                <Sello mini id={v.seal} />
                <small>{tramo(v)}</small>
                <strong>{v.who ? (v.side === 'in' ? 'De ' : 'Con ') + v.who : 'Préstamo privado'}</strong>
                {v.memory && <em>{v.memory}</em>}
              </li>
            ))}
          </ol>
          <button className="go" onClick={action}>
            {loan.id ? 'Registrar devolución ›' : 'Nuevo préstamo ›'}
          </button>
          <div className="lock">Solo tú ves este historial</div>
        </>
      )}
      <button className="back" onClick={back}>
        {receive ? 'Cancelar' : 'Volver'}
      </button>
    </div>
  );
}
