// 1.229 · El encargo de un amigo, la vuelta (Francisco, 8-12-2026, «Sí, así»; docs/qa/cafe-libreria.md §16.4 y §16.8): cuando
// un amigo termina en su taller el libro que le mandaste, al entrar en tu café te espera esta carta: la ficha «antes / después»
// (las dos tapas, pintadas como en el taller), sus estrellas y quién lo restauró. Al cerrarla queda vista (`cafe_restaurado_visto`)
// y el lomo de ese libro lleva ya su franja dorada en tu estantería. Sin texto libre.
import { useEffect, useMemo, useRef } from 'react';
import { encargoAmigoDe } from './cafeTaller';
import { pintarFicha } from './cafeTallerPintura';
import { crearSfxBarra } from './cafeSfx';

/** `vuelto`, uno de `cargarRestaurados` ({ id, titulo, genero, danos, estrellas, alias }); `onCerrar`, al ponerlo en la balda. */
export function VueltaLibro({ vuelto, soundOn = false, onCerrar }) {
  const boton = useRef(null);
  const ficha = useMemo(() => {
    const encargo = encargoAmigoDe({ id: vuelto.id, titulo: vuelto.titulo, genero: vuelto.genero, danos: vuelto.danos, alias: vuelto.alias });
    if (!encargo || typeof document === 'undefined') return null;
    try {
      const { antes, despues } = pintarFicha(encargo);
      return { antes: antes.toDataURL(), despues: despues.toDataURL() };
    } catch {
      return null;
    }
  }, [vuelto]);
  useEffect(() => {
    boton.current?.focus();
    const sfx = crearSfxBarra();
    sfx.setActivo(soundOn);
    sfx.play('entregaTaller');
  }, [soundOn]);
  return (
    <div className="cf3-logro cf3-vuelta" role="dialog" aria-modal="true" aria-labelledby="cf3-vuelta-t" data-envio={vuelto.id}>
      <div className="cf3-logro__carta">
        <p className="cf3-logro__ante">Ha vuelto un libro</p>
        <h3 className="cf3-vuelta__t" id="cf3-vuelta-t">
          «{vuelto.titulo}»
        </h3>
        <figure className="cf3-cartulina cf3-cartulina--vuelta" aria-label={`La ficha del taller: «${vuelto.titulo}», antes y después`}>
          <div className="cf3-cartulina__tapas">
            {[
              ['Antes', ficha?.antes],
              ['Después', ficha?.despues],
            ].map(([nombre, src]) => (
              <span key={nombre} className="cf3-cartulina__tapa">
                {src ? (
                  <img src={src} alt={`${nombre}: la tapa ${nombre === 'Antes' ? 'como se fue' : 'restaurada'}`} />
                ) : (
                  <span className="cf3-cartulina__vacia" />
                )}
                <span className="cf3-cartulina__pie">{nombre}</span>
              </span>
            ))}
          </div>
          <span className="cf3-cartulina__sello" aria-hidden="true">
            Ex libris
          </span>
        </figure>
        <span className="cf3-estrellas" role="img" aria-label={`${vuelto.estrellas} de 3 estrellas`}>
          {[1, 2, 3].map((k) => (
            <span key={k} className="cf3-estrella" data-llena={k <= vuelto.estrellas ? 'true' : undefined} aria-hidden="true" />
          ))}
        </span>
        <p className="cf3-vuelta__por">
          Restaurado por <b>{vuelto.alias}</b> en su taller. En tu estantería, su lomo lleva ya la franja dorada.
        </p>
        <button ref={boton} type="button" className="cf3-btn cf3-btn--verde" onClick={onCerrar}>
          Ponerlo en la balda
        </button>
      </div>
    </div>
  );
}
