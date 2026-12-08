// 1.204 · La casa crece (docs/qa/casa-crece.md). Francisco, 4-12-2026: «Pensar en otro tipo de reforma más motivante como la
// cafetería, que añada habitaciones o escaleras a otros pisos»; con la maqueta de qa-report/casa-crece-propuesta/, «Me gustan las
// reformas» y «Vamos con la 2». Eligió «Toda la casa a la vista»: las salas nuevas están en la misma escena que tu cuarto, pegadas
// a él (la terracita delante, tras una puerta de cristal; la galería a la derecha, tras un arco), se va andando de una a otra y
// quien te visita ve la casa entera. El requisito de cada reforma, como el de las obras: miniaturas acabadas.
//
// Cómo se guarda: lo de tu cuarto sigue en `layout.items`, igual que siempre, y cada sala tiene su lista en `layout.salas`
// ({ terraza: [...], galeria: [...] }), con sus casillas contadas desde la esquina del fondo a la izquierda de esa sala. Que una
// sala esté en `salas` quiere decir que la tienes: la pone el servidor al hacer la reforma (`piso_reforma`), como `tam` con las
// obras. En las salas solo va lo de suelo (nada se cuelga) y los identificadores (`uid`) no se repiten en toda la casa.
// Funciones puras, sin dibujo: las usan las reglas del piso (room.js), la escena 3D, Decorar y la hoja de reformas.
import { libreDeSitios } from './galeriaMuseo';

/** El grueso de las paredes de tu cuarto (en celdas), como en la escena 3D: la sala empieza al otro lado. */
export const GRUESO = 0.14;

/**
 * Las salas. `w` × `d`: sus casillas; `muebles`: cuántos caben; `pared`: la pared de tu cuarto por la que se pasa y `hueco`, por
 * dónde (`a`, desde la esquina del fondo o de la izquierda, y su largo): ahí no se puede colgar nada. `suelo`: el suyo.
 * 1.205: la galería, de 9 × 9 y 30 muebles (antes 5 × 9 y 20), crece hacia fuera desde el arco: así no se sale por delante de
 * un cuarto de 10 × 10 ni choca con las vistas de la terracita, y lo que ya estaba colocado sigue cabiendo. 1.225: de 12 × 10 y 40
 * muebles, un museo de noche con sitio para todas las miniaturas (también el bosque bajo la lluvia), sus bancos y sus plantas.
 */
export const SALAS = Object.freeze({
  terraza: Object.freeze({ id: 'terraza', nombre: 'La terracita', corto: 'Terracita', w: 5, d: 3, muebles: 12, pared: 'frente', hueco: Object.freeze({ a: 1, largo: 2 }), suelo: 'barro' }),
  galeria: Object.freeze({ id: 'galeria', nombre: 'La galería de las miniaturas', corto: 'Galería', w: 12, d: 10, muebles: 40, pared: 'der', hueco: Object.freeze({ a: 3, largo: 2 }), suelo: 'tablas' }),
});
export const ORDEN_SALAS = Object.freeze(['terraza', 'galeria']);

/**
 * Las reformas, en orden (las mismas cifras que `piso_reforma` en el servidor). `obras`: las obras que tienen que estar hechas
 * antes. Entre ellas van las tres obras (OBRAS, en room.js): la primera obra, la terracita, la galería, la segunda obra…
 */
export const REFORMAS = Object.freeze([
  Object.freeze({ n: 1, sala: 'terraza', precio: 1000, acabadas: 1, obras: 1 }),
  Object.freeze({ n: 2, sala: 'galeria', precio: 1500, acabadas: 2, obras: 1 }),
]);
/** Las reformas que pide cada obra antes de hacerse (la segunda y la tercera, después de la galería). */
export const REFORMAS_DE_OBRA = Object.freeze({ 1: 0, 2: 2, 3: 2 });

/** Las salas que tiene un piso, en orden. */
export const salasDe = (room) => ORDEN_SALAS.filter((id) => Array.isArray(room?.salas?.[id]));
/** Cuántas reformas tiene hechas un piso (las salas van en orden). */
export const reformasDe = (room) => salasDe(room).length;
/**
 * Lo que hay en la sala `id` de un piso. 1.206: en la galería, sin lo que pisa el sitio de una miniatura ni las miniaturas con peana
 * propia (galeriaMuseo.js): esas se ven en la suya y su copia vuelve a la balda.
 */
export const itemsDeSala = (room, id) => (Array.isArray(room?.salas?.[id]) ? (id === 'galeria' ? libreDeSitios(room.salas[id]) : room.salas[id]) : []);
/** Todo lo colocado en la casa: tu cuarto y sus salas. */
export const todosLosMuebles = (room) => [...(room?.items ?? []), ...ORDEN_SALAS.flatMap((id) => itemsDeSala(room, id))];

/** La reforma que toca después, o null (con las dos hechas, o si antes va una obra). */
export function siguienteReforma(room, obras) {
  const r = REFORMAS[reformasDe(room)];
  return r && obras >= r.obras ? r : null;
}

/** El hueco de la pared `pared` de tu cuarto que lleva a una sala que tienes: { a0, a1 } o null. */
export function huecoEn(room, pared) {
  const id = ORDEN_SALAS.find((s) => SALAS[s].pared === pared && Array.isArray(room?.salas?.[s]));
  if (!id) return null;
  const { a, largo } = SALAS[id].hueco;
  return { sala: id, a0: a, a1: a + largo };
}

/**
 * Las casillas de la sala `id` justo detrás de su paso (la puerta de cristal, el arco), en las casillas de esa sala: ahí no va
 * nada de suelo, para poder entrar. { x0, y0, x1, y1 }. Las mismas en el servidor (`piso_sala_paso_tapado`).
 */
export function pasoDeSala(id) {
  const { pared, hueco } = SALAS[id];
  return pared === 'der' ? { x0: 0, y0: hueco.a, x1: 1, y1: hueco.a + hueco.largo } : { x0: hueco.a, y0: 0, x1: hueco.a + hueco.largo, y1: 1 };
}

/**
 * La sala `id` como si fuera un piso, para decorarla con el editor de siempre: sus muebles, sus medidas (`sala`) y lo que está en
 * el resto de la casa (`fuera`, para contar las copias; `uidTope`, para que lo nuevo no repita identificador). Nada de eso se
 * guarda: `conSala` devuelve solo sus muebles a la casa.
 */
export function salaComoPiso(room, id) {
  const fuera = todosLosMuebles({ ...room, salas: { ...(room.salas ?? {}), [id]: [] } });
  const uidTope = [...fuera, ...(room.ocultos ?? [])].reduce((n, i) => Math.max(n, i.uid), 0);
  return { v: room.v, pared: room.pared, suelo: SALAS[id].suelo, items: itemsDeSala(room, id), sala: id, fuera, uidTope, ...(room.expositores ? { expositores: room.expositores } : null), ...(room.giros ? { giros: room.giros } : null) };
}

/** La casa con la sala `id` como quedó al decorarla (`sala`, de `salaComoPiso`). */
export const conSala = (room, id, sala) => ({ ...room, salas: { ...(room.salas ?? {}), [id]: sala.items } });
