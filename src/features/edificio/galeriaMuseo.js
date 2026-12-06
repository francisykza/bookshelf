// 1.206 · La galería, un museo de miniaturas (Francisco, 4-12-2026: «Que la sala de miniaturas sea más espectacular, que las
// miniaturas tengan sus expositores y que la habitación venga equipada con espacios preparados para guardar las miniaturas todas
// separadas por los tipicos cordones de museos»; eligió «Peanas fijas que se llenan solas»). La galería trae un sitio fijo por
// miniatura: las especiales y la única, en una peana grande; las de la cola, en una columna con su urna. Cada sitio, con sus
// cordones de museo y su placa con el nombre. Cada miniatura aparece sola en el suyo, tal como va (a medio montar, también);
// las que aún no tienes esperan tapadas con un paño. Una especial que has puesto en otra parte de la casa deja su peana vacía,
// con la placa diciendo dónde está. En el resto del suelo de la galería se ponen tus muebles, como siempre.
//
// Las casillas de los sitios, contadas desde la esquina del fondo a la izquierda de la galería (la del arco), como sus muebles.
// Las mismas en el servidor (`piso_sala_paso_tapado`, 20270119120000_galeria_museo.sql). Funciones puras, sin dibujo: las usan las
// reglas del piso (room.js), la escena 3D (salas3d.js, interior3d.js) y Decorar.
import { CATALOG } from './catalog';
import { MINIATURAS, PIEZAS_MINIATURA, esEspecialSerie, esMiniatura, faseDe, miniaturaActual, serieDe } from './miniatura';

/** Las miniaturas únicas (premios de las reformas): no tienen serie, son un solo mueble. */
export const UNICAS = Object.freeze({ maestro: 'maestro-miniatura' });

/**
 * Los sitios de la galería (9 × 9, el arco a la izquierda en las casillas 3 y 4). `w` × `d`: lo que ocupa en el suelo; `rot`: hacia
 * dónde mira la miniatura (0, hacia delante; 2, hacia el fondo; 1, hacia el arco). El pasillo del arco al fondo (las filas 3 y 4)
 * queda libre: la alfombra roja lleva hasta la única, al fondo.
 */
export const SITIOS_GALERIA = Object.freeze([
  Object.freeze({ serie: 'banos', x: 1, y: 0, w: 2, d: 2, rot: 0, grande: true }),
  Object.freeze({ serie: 'bruma', x: 4, y: 0, w: 2, d: 2, rot: 0, grande: true }),
  Object.freeze({ serie: 'arena', x: 1, y: 7, w: 2, d: 2, rot: 2, grande: true }),
  Object.freeze({ serie: 'libo', x: 4, y: 7, w: 2, d: 2, rot: 2, grande: true }),
  Object.freeze({ serie: 'maestro', x: 7, y: 3, w: 2, d: 2, rot: 1, grande: true }),
  // 1.216 · La botica del palacio, junto a la única, mirando al arco
  Object.freeze({ serie: 'botica', x: 7, y: 5, w: 2, d: 2, rot: 1, grande: true }),
  Object.freeze({ serie: 'libreria', x: 3, y: 0, w: 1, d: 1, rot: 0 }),
  Object.freeze({ serie: 'victoriana', x: 6, y: 0, w: 1, d: 1, rot: 0 }),
  Object.freeze({ serie: 'barco', x: 3, y: 8, w: 1, d: 1, rot: 2 }),
  Object.freeze({ serie: 'dragon', x: 6, y: 8, w: 2, d: 1, rot: 2 }),
  Object.freeze({ serie: 'bar', x: 8, y: 1, w: 1, d: 1, rot: 1 }),
]);

const overlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
/** Las casillas de un sitio: { x0, y0, x1, y1 }. */
export const rectSitio = (s) => ({ x0: s.x, y0: s.y, x1: s.x + s.w, y1: s.y + s.d });
/** ¿Pisa el rectángulo `r` (casillas de la galería) algún sitio de una miniatura? */
export const tapaSitio = (r) => SITIOS_GALERIA.some((s) => overlap(r, rectSitio(s)));

/** ¿Es una miniatura con peana propia (una especial, en cualquier fase, o una única)? Esas no se colocan sueltas en la galería. */
export const esDePeana = (id) => Object.values(UNICAS).includes(id) || (esMiniatura(id) && esEspecialSerie(serieDe(id)));
/** La serie de un sitio de una miniatura con peana ('banos'… o 'maestro'), o null. */
const serieDePeana = (id) => (Object.values(UNICAS).includes(id) ? Object.keys(UNICAS).find((k) => UNICAS[k] === id) : serieDe(id));

/** El nombre de la placa de un sitio: el de la miniatura acabada, sin «en su pabellón» y demás (eso ya se ve). */
export function nombreDeSitio(serie) {
  const id = UNICAS[serie] ?? CATALOG.find((c) => c.serie === serie && c.miniatura === PIEZAS_MINIATURA)?.id;
  const nombre = CATALOG.find((c) => c.id === id)?.nombre ?? '';
  return nombre.replace(/ (en su|sobre su) .*$/, '').replace(/ en miniatura$/, '');
}

/**
 * Lo que va en la galería: la lista de muebles de la sala sin lo que pisa un sitio ni una miniatura con peana propia (se ve en
 * la suya). Lo que se quita vuelve a la balda: la copia sigue siendo tuya.
 */
export function libreDeSitios(lista) {
  if (!Array.isArray(lista)) return lista;
  const queda = lista.filter((i) => {
    if (esDePeana(i.id)) return false;
    const cat = CATALOG.find((c) => c.id === i.id);
    if (cat?.capa !== 'suelo' || ![i.x, i.y].every(Number.isInteger)) return true;
    const giro = (i.rot ?? 0) % 2;
    const r = { x0: i.x, y0: i.y, x1: i.x + (giro ? cat.d : cat.w), y1: i.y + (giro ? cat.w : cat.d) };
    return !tapaSitio(r);
  });
  return queda.length === lista.length ? lista : queda;
}

// Lo que enseña la galería: null, lo tuyo; una lista de ids, lo de quien te recibe en su piso
let ajenas = null;
// Las únicas que tienes (las dice el inventario, service.js)
let unicas = [];
/** En una visita, las fases y las únicas de quien vive allí (una lista de ids); con null, vuelven a ser las tuyas. */
export function verGaleriaDe(ids) {
  ajenas = Array.isArray(ids) ? ids.filter((id) => esMiniatura(id) || Object.values(UNICAS).includes(id)) : null;
}
/** Las únicas que tiene tu cuenta ({ copias } del inventario). */
export function recordarUnicas(inventario) {
  unicas = Object.values(UNICAS).filter((id) => inventario?.copias?.[id] > 0);
}
/** Lo que tiene quien vive en el piso que se dibuja: una fase por serie empezada y sus únicas. */
export const enGaleria = () => ajenas ?? [...miniaturaActual(), ...unicas];

/** 1.206 · Las fases de una cuenta por lo que lleva de cada miniatura ({ libreria: 6, banos: 2… }, de piso_visita): todas. */
export function fasesDeSeries(series) {
  if (!series || typeof series !== 'object') return [];
  return MINIATURAS.flatMap((c) => {
    const fase = Math.min(PIEZAS_MINIATURA, Math.floor(Number(series[c.serie]) || 0));
    const id = fase >= 1 ? CATALOG.find((x) => x.serie === c.serie && x.miniatura === fase)?.id : null;
    return id ? [id] : [];
  });
}

/**
 * Cada sitio de la galería con lo que enseña: `estado` 'aqui' (con el `id` de la fase o la única que se dibuja), 'tapada' (aún no
 * la tiene) o 'fuera' (una con peana que está puesta en otra parte de la casa: `donde`, 'cuarto' o el id de la sala).
 * `tengo`: los ids de quien vive allí (enGaleria); `colocadas`: [{ id, donde }] de lo que está puesto en la casa.
 */
export function sitiosDeGaleria(tengo, colocadas = []) {
  const suyas = new Map();
  for (const id of tengo ?? []) {
    const s = serieDePeana(id) ?? serieDe(id);
    if (s && (!suyas.has(s) || faseDe(id) > faseDe(suyas.get(s)))) suyas.set(s, id);
  }
  const puestas = new Map();
  for (const { id, donde } of colocadas) if (esDePeana(id) && donde !== 'galeria') puestas.set(serieDePeana(id), { id, donde });
  return SITIOS_GALERIA.map((s) => {
    const fuera = s.grande ? puestas.get(s.serie) : null;
    if (fuera) return { ...s, estado: 'fuera', id: fuera.id, donde: fuera.donde, nombre: nombreDeSitio(s.serie) };
    const id = suyas.get(s.serie) ?? null;
    return { ...s, estado: id ? 'aqui' : 'tapada', id, nombre: nombreDeSitio(s.serie) };
  });
}
