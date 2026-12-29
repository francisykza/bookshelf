import { parseDay } from '../../domain/dates';
import { sesionesTexto } from '../../domain/calendario';
import './diasRecientes.css';

export function DiasRecientes({ dias, dia, elegir }) {
  const max = Math.max(1, ...dias.map((d) => d.minutos));
  const total = dias.reduce((sum, d) => sum + d.minutos, 0);
  const activos = dias.filter((d) => d.sesiones).length;
  const incompleto = dias.some((d) => d.sinTiempo);
  return (
    <div className="dr-week">
      <div className="dr-head">
        <strong>Últimos 7 días</strong>
        <span>
          {total > 0 && total + ' min · '}
          {activos === 1 ? '1 día' : activos + ' días'}
        </span>
      </div>
      <div role="group" aria-label="Últimos siete días" className="dr-days">
        {dias.map(({ date, minutos, sesiones, sinTiempo }, i) => {
          const d = parseDay(date);
          const nombre = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
          return (
            <button
              type="button"
              key={date}
              aria-pressed={dia === date}
              aria-current={i === 6 ? 'date' : undefined}
              aria-label={[
                nombre,
                i === 6 ? 'hoy' : '',
                sesionesTexto(sesiones),
                minutos ? minutos + ' min' : '',
                sinTiempo ? sesionesTexto(sinTiempo) + ' sin tiempo' : '',
              ]
                .filter(Boolean)
                .join(', ')}
              onClick={() => elegir(date)}
            >
              {i === 6 ? 'Hoy' : 'DLMXJVS'[d.getDay()]}
              <b>{d.getDate()}</b>
              <em aria-hidden="true">{minutos > 0 && <i style={{ height: Math.max(3, (30 * minutos) / max) + 'px' }} />}</em>
              <span>{minutos || (sesiones ? '◆' : '–')}</span>
            </button>
          );
        })}
      </div>
      <div className="dr-caption">
        Minutos de lectura por día
        {incompleto && (
          <>
            <br />
            Solo se suman los minutos registrados.{dias.some((d) => d.sesiones && !d.minutos) && ' ◆ Sin tiempo'}
          </>
        )}
      </div>
    </div>
  );
}
