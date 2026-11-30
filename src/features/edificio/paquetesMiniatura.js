// 1.172 · La caja de cartón de cada pieza (docs/qa/miniaturas-cola.md §7). Francisco, 29-11-2026, tras ver las vitrinas: «la
// notificación de libo [...] se ve muy plana y sin alma. Me gustaría que todo el proceso de las miniaturas sea más artesanal, que
// puedas abrir una caja de cartón con la pieza dentro y se coloque en el expositor o donde la tengas». El servidor monta la pieza
// al llegar, como siempre (tu inventario y tu piso ya tienen la fase nueva); lo que se recuerda aquí, en este dispositivo, es
// hasta qué pieza has abierto la caja de cada miniatura. Hasta abrirla, tu piso y tus vitrinas enseñan la fase de antes y la
// nueva espera en su caja, junto a la puerta; al abrirla, se coloca. Lo que no llegó aquí (otro dispositivo, antes de la 1.172)
// se da por abierto: nunca aparecen cajas viejas.
import { COLA, esMiniatura, faseDe, idMiniatura, serieDe } from './miniatura';

/** Lo que trae cada pieza, para su hoja de instrucciones (docs/qa/miniatura-libreria.md y miniaturas-cola.md §2). */
export const PASOS = Object.freeze({
  libreria: ['El zócalo y la acera', 'Las paredes y el tejado', 'El frente, las columnas y la puerta', 'Los libros del escaparate', 'La hiedra y las flores', 'La silla y la pizarra'],
  victoriana: [
    'El zócalo y la acera',
    'La casa de ladrillo y el tejado',
    'El estuco, el pórtico y la puerta',
    'El mirador del estudio',
    'La verja, la farola y la hiedra',
    'El banco y el paquete del escalón',
  ],
  barco: ['La peana de latón', 'La botella y el corcho', 'El mar y el casco', 'Los mástiles y las velas', 'La bandera y los farolillos', 'El tesoro y el sombrero de paja'],
  // 1.177 · Las dos de después del barco
  dragon: ['El risco y la base', 'La torre de piedra', 'El estudio, el balcón y la chimenea', 'El dragón dormido', 'Las alas y los cuernos', 'Las brasas, los farolillos y el banco'],
  bar: ['La base y la tarima', 'Las paredes de ladrillo y la escalera', 'La barra y las botellas', 'El reservado y la mesa del grupo', 'El letrero y las lámparas', 'Las pintas, el paraguas y la diana'],
});
/** El paso de la pieza `id` («Los mástiles y las velas»), o null. */
export const pasoDe = (id) => PASOS[serieDe(id)]?.[faseDe(id) - 1] ?? null;

const clave = (uid) => `bookshelf:miniatura-cajas:${uid}`;
function leer(uid) {
  try {
    const v = JSON.parse(localStorage.getItem(clave(uid)) ?? 'null');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}
function escribir(uid, v) {
  try {
    localStorage.setItem(clave(uid), JSON.stringify(v));
  } catch {
    // Sin almacenamiento (ventana privada…), la caja se abre igual; solo que no se recuerda
  }
}

// Lo que se guarda, por cuenta: hasta qué fase has abierto cada miniatura (`libreria: 3`…) y las piezas que llegaron aquí y
// esperan en su caja (`cajas`). Solo esperan las que llegaron en este dispositivo: las de otro ya se abrieron allí.
const cajasDe = (v) => (Array.isArray(v.cajas) ? v.cajas.filter(esMiniatura) : []);

/** Ha llegado la pieza `id` a este dispositivo: espera en su caja (si de su miniatura no se sabía nada, lo de antes, abierto). */
export function llegaPieza(uid, id) {
  if (!uid || !esMiniatura(id)) return;
  const v = leer(uid);
  const s = serieDe(id);
  if (!Number.isInteger(v[s])) v[s] = faseDe(id) - 1;
  const cajas = cajasDe(v);
  if (faseDe(id) > v[s] && !cajas.includes(id)) v.cajas = [...cajas, id];
  escribir(uid, v);
}

/**
 * Las cajas por abrir, de la más antigua a la más nueva (en el orden de la cola): [{ id, serie, fase }]. `actuales`: las fases
 * que tienes (una por miniatura empezada). Lo que va más allá de lo abierto sin haber llegado aquí se da por abierto.
 */
export function cajasPorAbrir(uid, actuales) {
  if (!uid) return [];
  const v = leer(uid);
  const antes = JSON.stringify(v);
  const cajas = cajasDe(v);
  const out = [];
  for (const c of COLA) {
    const id = (actuales ?? []).find((x) => serieDe(x) === c.serie);
    if (!id) continue;
    const fase = faseDe(id);
    const abierta = Number.isInteger(v[c.serie]) ? v[c.serie] : fase;
    const esperan = cajas
      .filter((x) => serieDe(x) === c.serie && faseDe(x) > abierta && faseDe(x) <= fase)
      .sort((a, b) => faseDe(a) - faseDe(b))
      .map((x) => ({ id: x, serie: c.serie, fase: faseDe(x) }));
    v[c.serie] = esperan.length ? abierta : Math.max(abierta, fase);
    out.push(...esperan);
  }
  // Fuera las cajas ya abiertas (las de una fase que aún no ha llegado al inventario siguen esperando)
  v.cajas = cajas.filter((x) => !Number.isInteger(v[serieDe(x)]) || faseDe(x) > v[serieDe(x)]);
  if (JSON.stringify(v) !== antes) escribir(uid, v);
  return out;
}

/** Abierta la caja de la pieza `id`: esa pieza (y las de antes de su miniatura) ya se ven. */
export function abrirCaja(uid, id) {
  if (!uid || !esMiniatura(id)) return;
  const v = leer(uid);
  const s = serieDe(id);
  v[s] = Math.max(Number.isInteger(v[s]) ? v[s] : 0, faseDe(id));
  v.cajas = cajasDe(v).filter((x) => x !== id);
  escribir(uid, v);
}

/**
 * Lo que se ve de cada miniatura con cajas por abrir: la fase de antes de su primera caja, o nada si esa caja trae la primera
 * pieza. Las demás, tal como van.
 */
export function fasesALaVista(actuales, cajas) {
  return (actuales ?? []).flatMap((id) => {
    const primera = (cajas ?? []).find((c) => c.serie === serieDe(id));
    if (!primera) return [id];
    const antes = idMiniatura(primera.fase - 1, primera.serie);
    return antes ? [antes] : [];
  });
}
