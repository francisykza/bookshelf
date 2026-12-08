// La suscripción de Libotown (1.149): todavía no existe. Este es el único sitio de la app que dice si quien usa la app es
// suscriptor; en el servidor, su gemelo es `public.piso_es_suscriptor()` (migración 20261229120000_almacen_colecciones.sql).
// Hoy los dos dicen siempre «no». Cuando la suscripción exista, se enchufa aquí (y en esa función del servidor) sin tocar el
// catálogo ni los precios: economy.js pregunta a `esSuscriptor()` cada vez que calcula un precio de la colección premium.
// Decisión de Francisco (26-11-2026): la colección premium la ve todo el mundo, se compra con tickets a precios muy altos y
// quien pague la suscripción la tiene mucho más barata.

// 1.232 · Enchufada: la cuenta pregunta al servidor al entrar (`socio_mi_estado()`, src/features/premium/premiumService.js) y lo
// apunta aquí; de momento solo las cuentas de prueba pueden tener un plan (LiboPremium o LiboPremium+), sin pagar.
let estado = { suscriptor: false, plan: null };
const oyentes = new Set();

/** ¿Es suscriptor quien usa la app? */
export const esSuscriptor = () => estado.suscriptor === true;

/** Su plan: 'premium', 'plus' o null. */
export const planSocio = () => estado.plan;

/** Avisa de cada cambio (la ficha y el aviso de LiboPremium se ponen al día). Devuelve cómo dejar de oír. */
export function oirSuscripcion(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

/**
 * Para enchufar la suscripción más adelante: quien sepa la verdad (la cuenta, al sincronizar con el servidor) la apunta aquí.
 * Desde la 1.232 lo llama premiumService.js al saber el estado de la cuenta. El servidor manda: si este valor y `piso_es_suscriptor()` no coinciden, la compra no cuadra y no se
 * cobra nada («almacen:precio»).
 */
export function fijarSuscripcion(suscriptor, plan = null) {
  const si = suscriptor === true;
  estado = { suscriptor: si, plan: si ? (plan === 'plus' ? 'plus' : 'premium') : null };
  for (const fn of oyentes) fn(estado);
}

// 1.150 · Olmo, el búho librero (decisión de Francisco, 26-11-2026): con la suscripción, Olmo atiende el café en lugar de Pilar.
// Mientras la suscripción no existe, las cuentas de `cafe_probadores` (Francisco y su pareja) lo ven en vista previa: el
// servidor ya dice quién es probador (`cafe_jornada()` devuelve su jornada de prueba), así que no hace falta otra migración.
// La vista previa solo cambia lo que se ve: los precios de suscriptor siguen dependiendo de `esSuscriptor()`.
let previa = false;

/** Apunta si quien usa la app ve a Olmo en vista previa (lo llama el café al saber si es una cuenta de pruebas). */
export function fijarVistaPrevia(si) {
  previa = si === true;
}

/** ¿Atiende Olmo el café? Con la suscripción o en vista previa; si no, Pilar. */
export const conOlmo = () => esSuscriptor() || previa;
