// 1.204 · La escalera de tu casa: las obras de tu cuarto y las reformas que le añaden salas, en el orden en que se hacen (la
// usaba solo ObrasPiso.jsx). 1.208 · También la hucha (HuchaEscena.jsx): ahorra para el siguiente paso de esta escalera, el mismo
// que elige el servidor (piso_hucha_meta, 20270120120000_hucha.sql).
import { OBRAS, ladoDe } from './room';
import { PIEZAS_MINIATURA, faseDe, miniaturasDe } from './miniatura';
import { REFORMAS, SALAS, reformasDe } from './salas';
import { HITOS_LECTURA } from './variantesLectura';

export const ESCALERA = [{ tipo: 'obra', ...OBRAS[0] }, ...REFORMAS.map((r) => ({ tipo: 'reforma', ...r })), ...OBRAS.slice(1).map((o) => ({ tipo: 'obra', ...o }))];

/** ¿Está hecho ese paso en tu casa? */
export const hecho = (room, paso) => (paso.tipo === 'obra' ? ladoDe(room) >= paso.lado : reformasDe(room) >= paso.n);

/** Lo siguiente que toca en tu casa (una obra o una reforma), o null con todo hecho. */
export const siguientePaso = (room) => ESCALERA.find((p) => !hecho(room, p)) ?? null;

/** Las miniaturas que tienes acabadas (la sexta fase de cada serie), contadas en tu inventario como en el servidor. */
export const acabadasDe = (inventario) => miniaturasDe(inventario).filter((id) => faseDe(id) >= PIEZAS_MINIATURA).length;

const CUANTAS = ['ninguna', 'una', 'dos', 'tres', 'cuatro', 'cinco'];
/** «dos miniaturas acabadas» */
export const logroDe = (n) => `${CUANTAS[n] ?? n} miniatura${n === 1 ? '' : 's'} acabada${n === 1 ? '' : 's'}`;

const NOMBRE_OBRA = ['', 'La primera obra', 'La segunda obra', 'La tercera obra'];
/** Cómo se llama un paso: «La primera obra» o «La terracita». */
export const nombreDePaso = (paso) => (paso.tipo === 'obra' ? NOMBRE_OBRA[paso.n] : SALAS[paso.sala].nombre);

/** Lo que trae un paso, en pocas palabras: «tu cuarto de 10 × 10» o «una sala nueva, 4 × 5». */
export const queTrae = (paso) => (paso.tipo === 'obra' ? `tu cuarto, de ${paso.lado} × ${paso.lado}` : `una sala nueva, de ${SALAS[paso.sala].w} × ${SALAS[paso.sala].d}`);

/** 1.219 · La estantería o la mesita que trae de regalo ese paso (`piso_regalos_obra`), o null: no se venden. */
export const regaloDePaso = (paso) => (paso ? (HITOS_LECTURA.find((h) => (paso.tipo === 'obra' ? h.obras : h.reformas) === paso.n)?.id ?? null) : null);

/** El paso de la escalera que dice el servidor ({ tipo, n }), o null. */
export const pasoDeMeta = (meta) => (meta ? (ESCALERA.find((p) => p.tipo === meta.tipo && p.n === meta.n) ?? null) : null);

/** Los montones que se pueden echar de una vez en la hucha (el último, lo que falte). */
export const MONTONES = [10, 50, 100];

/**
 * 1.217 · La hucha engorda (Francisco, 7-12-2026, «Sí, 5 % con tope 40»): cada lunes, 1 de cada 20 Libocoins que haya dentro, como
 * mucho 40 y nunca más de lo que falte para la meta; si no la miras en semanas, las que falten, hasta 4. Las mismas cifras que
 * `piso_hucha_engordar` (20270127120000_economia_diaria.sql).
 */
export const ENGORDE = Object.freeze({ cada: 20, tope: 40, semanas: 4 });
/** Lo que echa Libo en `semanas` lunes con `hucha` dentro y la meta a `precio`. */
export function engordeDe(hucha, precio, semanas = 1) {
  let h = hucha;
  for (let k = 0; k < Math.min(ENGORDE.semanas, semanas); k += 1) h += Math.max(0, Math.min(ENGORDE.tope, Math.floor(h / ENGORDE.cada), precio - h));
  return h - hucha;
}
