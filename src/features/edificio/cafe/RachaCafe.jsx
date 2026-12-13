// 1.247 · «Buena mano» (Francisco, 13-12-2026; SPEC §247): tres clientes seguidos de 3 estrellas y la taza se paga a x1,5. Antes,
// un contador discreto de tres estrellitas. La racha la lleva el servidor (`racha` del día); si se corta, solo se apaga.
import { BUENA_MANO } from './cafeRitmo';
import { LLAMA } from './cafeIconosBarra';
import { PixelArt } from './PixelArt';

export function RachaCafe({ racha }) {
  if (racha >= BUENA_MANO.desde)
    return (
      <p key="mano" className="cf3-racha" data-buena="true" role="status">
        <PixelArt icono={LLAMA} />
        Buena mano <i aria-hidden="true">·</i> <b>x1.5</b>
        <span className="px-sr"> granos, mientras sigas con 3 estrellas</span>
      </p>
    );
  return (
    <p key="cuenta" className="cf3-racha" aria-label={`${racha} de ${BUENA_MANO.desde} clientes seguidos con 3 estrellas`}>
      {[1, 2, 3].map((k) => (
        <span key={k} className="cf3-racha__estrella" data-llena={k <= racha ? 'true' : undefined} aria-hidden="true" />
      ))}
    </p>
  );
}
