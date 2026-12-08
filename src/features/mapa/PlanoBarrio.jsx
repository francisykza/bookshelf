// El plano del barrio, debajo de los carteles del mapa (1.188, docs/qa/mapa/). Desde la 1.227 es el arte de Francisco (8-12-2026):
// Libotown de noche, tu edificio mostaza con el café en el bajo y el Gran Hotel del Puerto, la calle con sus farolas y, en el
// subsuelo, el trastero y el casino. Lo recorta de su dibujo scripts/mapa-libotown.mjs, sin redibujarlo (790 × 829, la proporción
// del lienzo; a 480 para pantallas normales). El plano provisional de antes (scripts/mapa-plano.mjs) se queda sin usar.
const BASE_PLANO = '/assets/mapa/plano-libotown';

export function PlanoBarrio() {
  return (
    <img
      className="mapa-plano"
      src={`${BASE_PLANO}-480.webp`}
      srcSet={`${BASE_PLANO}-480.webp 480w, ${BASE_PLANO}-790.webp 790w`}
      sizes="(max-width: 600px) 100vw, 480px"
      width={480}
      height={504}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
    />
  );
}
