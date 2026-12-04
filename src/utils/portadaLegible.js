// 1.205 · Las portadas que se dibujan en un lienzo o en la escena 3D (la de tu lectura en la mesa, la de frente en la estantería,
// el color de los lomos, la tarjeta del mes). Google Books no deja leer sus imágenes desde otra web (no manda
// Access-Control-Allow-Origin): una <img> las enseña, pero no se pueden usar de textura y el libro se quedaba con la tela.
// Esas se piden a `/api/portada` (api/portada.js), que las sirve desde nuestro dominio. Open Library sí lo permite: directas.
const GOOGLE = /^https?:\/\/books\.google(?:usercontent)?\.com\//;

/** La dirección desde la que una portada se puede usar en un lienzo. */
export function portadaLegible(url) {
  if (typeof url !== 'string' || !GOOGLE.test(url)) return url;
  return `/api/portada?u=${encodeURIComponent(url.replace(/^http:/, 'https:'))}`;
}
