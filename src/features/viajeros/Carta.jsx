import { useState } from 'react';
import { parseDay } from '../../domain/dates';
import { progressLabel } from '../../domain/books';
import { abierta, avisoCarta, mismoLibro } from '../../domain/cartasPrestamo';
import { Sello } from './Sellos';
import './carta.css';

const fecha = (d) => (d ? parseDay(d).toLocaleDateString('es-ES', { dateStyle: 'medium' }) : 'Sin fecha acordada');
export function AvisosCartas({ service, open, available, archive }) {
  const pendiente = (c) => abierta(c) && !available.some(v => v.carta === c.id) && !archive.some(v => v.id === 'lua-' + c.id);
  const { rows, error, run } = service;
  return (
    <>
      {error && (
        <button className="back" onClick={() => run()}>
          {error} Actualizar
        </button>
      )}
      {rows
        .filter((c) => avisoCarta(c) || c.estado === 'pendiente' || pendiente(c))
        .map((c) => (
          <button key={c.id} className="banner lua" onClick={() => open(c)}>
            <span>
              <b>
                {pendiente(c) && !avisoCarta(c) ? 'Préstamo sin vincular' : c.prorroga
                  ? c.out
                    ? 'Lúa · Petición de prórroga'
                    : 'Lúa · Respuesta a tu petición'
                  : c.estado === 'devolucion'
                    ? '¿Ya ha vuelto?'
                    : c.out
                      ? 'Carta en camino'
                      : 'Lúa · Carta de préstamo'}
              </b>
              {c.titulo} · {c.alias || 'Lector'}
            </span>
          </button>
        ))}
    </>
  );
}
export function Resultado({ effect, back }) {
  const [title, body] = {
    pedir_plazo: ['Petición en camino', 'Lúa lleva tu carta. Se mantiene la fecha hasta que respondan.'],
    retirar_plazo: ['Petición retirada', 'No se ha cambiado la fecha de devolución.'],
    ampliar: ['Prórroga aceptada', 'La nueva fecha se ha guardado para ambos lectores.'],
    mantener: ['Fecha mantenida', 'Lúa llevará tu respuesta.'],
    enviar: ['Carta en camino', 'El préstamo empezará cuando acepte.'],
    aceptar: ['Un libro de visita', 'Ya está en Mi biblioteca. Tus lecturas y notas son privadas.'],
    confirmar: ['De vuelta en casa', 'El viaje se ha cerrado en ambas bibliotecas.'],
    devolver: ['Devolución solicitada', 'El libro seguirá contigo hasta que confirmen la entrega.'],
    esperar: ['El préstamo continúa', 'Podrán solicitar la devolución de nuevo.'],
    retirar: ['Invitación retirada', 'La carta ya no se puede aceptar.'],
    rechazar: ['Invitación rechazada', 'No se ha añadido el libro.'],
  }[effect.action];
  return (
    <article className={'hero postal305 ' + effect.action} aria-live="polite">
      {effect.action === 'confirmar' && effect.cover}
      {effect.action === 'confirmar' ? (
        <Sello mini id="clasico" />
      ) : effect.action === 'aceptar' ? (
        effect.cover
      ) : (
        <img src="/assets/correo/lua.webp" alt="" />
      )}
      <h2>{title}</h2>
      <strong>{effect.title}</strong>
      <p>{body}</p>
      <button className="go" onClick={back}>
        Volver a préstamos
      </button>
    </article>
  );
}
export function Carta({ loan, service, c, books, loans, cover, send, message, write, back, plan, extend, missing }) {
  if (!c && !service.ready && !service.error && service.uid) return <article role="status">Buscando la carta…</article>;
  if (!c || missing)
    return (
      <article>
        {loan && service.ready && !service.error ? (
          <>
            <h2>{books.find(b => b.id === loan.bookId)?.title || 'Préstamo sin carta'}</h2>
            <p>Lúa no encuentra esta carta. Volveremos a comprobarlo antes de quitar el bloqueo local. Conservarás el libro, las notas y el progreso. No se marcará como devuelto.</p>
            <button className="go" disabled={service.busy} onClick={async () => {
              if (await service.run('lista', null, {}, loan)) back();
            }}>Comprobar y desvincular</button>
          </>
        ) : service.error ? (
          <button className="back" disabled={service.busy} onClick={() => service.run()}>{service.error} Actualizar</button>
        ) : <p>Esta carta ya no está disponible.</p>}
        <button className="back" onClick={back}>
          Volver
        </button>
      </article>
    );
  const draft = c.estado === 'borrador',
    pending = c.estado === 'pendiente',
    requested = c.estado === 'devolucion',
    active = c.estado === 'activo',
    alias = c.alias || 'Lector';
  const own = !c.out && pending && books.find((b) => mismoLibro(b, c));
  const occupied = own && loans.some((l) => l.bookId === own.id);
  const button = (action, label, secondary = false) => (
    <button
      type="button"
      className={secondary ? 'back' : 'go'}
      disabled={service.busy || !!service.error || (action === 'aceptar' && !!occupied)}
      onClick={() => send(action, c)}
    >
      {label}
    </button>
  );
  return (
    <div className="ruta304">
      <article className={'hero carta305 ' + (pending && !c.out ? 'abrir305' : '')}>
        <section>
          {cover}
          <div>
            <small>
              {c.out ? 'Para ' : 'De '}
              {alias}
            </small>
            <h2>{c.titulo}</h2>
            <small>{c.autor}</small>
            <strong>{c.vence ? 'Devolución · ' + fecha(c.vence) : fecha(null)}</strong>
          </div>
        </section>
        {draft && (
          <>
            <label>
              Tu carta (opcional)
              <textarea value={message} maxLength={240} onChange={(e) => write(e.target.value)} />
            </label>
            <p>Solo se enviarán el título, autor, páginas, fecha de devolución y tu mensaje. El préstamo empezará cuando acepte.</p>
            {button('enviar', 'Enviar carta a ' + alias)}
          </>
        )}
        {pending && !c.out && (
          <>
            {c.mensaje && (
              <blockquote>
                {c.mensaje}
                <b>— {alias}</b>
              </blockquote>
            )}
            <p>
              {occupied
                ? 'Ya tienes un préstamo activo de este libro.'
                : own
                  ? 'Usaremos tu ficha existente sin cambiar tu progreso.'
                  : 'Se añadirá una ficha temporal a Mi biblioteca.'}{' '}
              No incluye el EPUB. Tus notas y tu progreso serán privados.
            </p>
            {button('aceptar', own ? 'Aceptar con mi ejemplar' : 'Aceptar y añadir a mi biblioteca')}
            {button('rechazar', 'Rechazar préstamo', true)}
          </>
        )}
        {pending && c.out && (
          <>
            <p>Esperando respuesta. Hasta entonces puedes retirar la carta.</p>
            {button('retirar', 'Retirar invitación')}
          </>
        )}
        {(active || requested) && !loans.some(v => v.carta === c.id) && (
          <p>Esta carta sigue activa sin vincularse a tu biblioteca. Puedes gestionar la devolución desde aquí sin cambiar otros préstamos.</p>
        )}
        {active && (
          <>
            <p>
              {c.out
                ? 'Cuando te lo devuelvan, recibirás una carta para confirmar la entrega.'
                : 'Solicita la devolución cuando hayas entregado el libro. Conservarás tus notas y tus lecturas.'}
            </p>
            {extend && (
              <button className="enviar305" onClick={extend}>
                {c.prorroga === 'pedida'
                  ? c.out
                    ? 'Responder a la petición'
                    : 'Ver petición de prórroga'
                  : c.prorroga
                    ? 'Ver respuesta de Lúa'
                    : 'Pedir más tiempo con Lúa'}
              </button>
            )}
            {!c.out && button('devolver', 'Solicitar devolución')}
            {plan && (
              <button className="back" onClick={plan}>
                Leer a tiempo con Libo ›
              </button>
            )}
          </>
        )}
        {requested &&
          (c.out ? (
            <>
              <p>Confirma solo si ya tienes el ejemplar. Se cerrará el préstamo para ambos.</p>
              {button('confirmar', 'Sí, lo he recibido')}
              {button('esperar', 'Todavía no ha vuelto', true)}
            </>
          ) : (
            <p>Esperando que {alias} confirme la entrega.</p>
          ))}
        {!active && !draft && !pending && !requested && <p>Esta invitación ha finalizado.</p>}
        {service.error && (
          <button className="back" onClick={() => service.run()}>
            {service.error} Actualizar
          </button>
        )}
      </article>
      <button className="back" disabled={service.busy} onClick={back}>
        {draft ? 'Volver a editar' : 'Volver a préstamos'}
      </button>
    </div>
  );
}
export function Devueltos({ rows, books, restore }) {
  const [expanded, set] = useState(false);
  if (!rows?.length) return null;
  return (
    <div className="archivo304">
      <button className="back" aria-expanded={expanded} onClick={() => set(!expanded)}>
        Libros devueltos · {rows.length}
      </button>
      {expanded &&
        rows.map((b) => (
          <article key={b.id}>
            <h2>{b.title}</h2>
            <small>
              {b.author} · {progressLabel(b)}
            </small>
            {b.review && <p>{b.review}</p>}
            {b.quotes?.map((q, i) => (
              <p key={q.id || i}>{q.text}</p>
            ))}
            {!books.some((x) => mismoLibro(x, { titulo: b.title, autor: b.author || '' })) && (
              <button onClick={() => restore(b.id)}>Recuperar como libro propio</button>
            )}
          </article>
        ))}
    </div>
  );
}
