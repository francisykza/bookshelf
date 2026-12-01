// El plano del barrio, debajo de los carteles del mapa (1.188, docs/qa/mapa/). Dibujo provisional pintado píxel a píxel por
// scripts/mapa-plano.mjs (160 × 168, la misma proporción de 120 × 126 de antes) hasta que Francisco mande el suyo: el atardecer
// sobre el puerto y los dos edificios en corte (tu piso, los vecinos y el café; el almacén, el vestíbulo y el casino del sótano).
const BASE_PLANO = '/assets/mapa/plano-barrio';

export function PlanoBarrio() {
  return (
    <img
      className="mapa-plano"
      src={`${BASE_PLANO}-480.webp`}
      srcSet={`${BASE_PLANO}-480.webp 480w, ${BASE_PLANO}-960.webp 960w`}
      sizes="(max-width: 600px) 100vw, 560px"
      width={480}
      height={504}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
    />
  );
}
