// 1.236 · LiboPremium, fase 1, bloque 5 (Francisco, 8-12-2026, «Sí, el bloque 5»): los retratos de gala y los marcos de
// LiboPremium+, solo de aspecto. Los retratos salen de sus dibujos (scripts/retratos-socio.mjs, nunca redibujados); los marcos son
// suyos también (sus 8 de fantasía y anime, que sustituyen a los 4 de colores de la primera versión). Se eligen con +; al dejarlo, los demás vuelven a ver tu busto y tu elección
// se guarda (migración 20270211120000_socio_aspecto.sql).
import { client, fail } from '../social/services/community';

const ARTE = '/assets/premium';
export const RETRATOS_SOCIO = Object.freeze([
  { id: 'libo-corona', nombre: 'Libo con corona', src: `${ARTE}/retrato-libo-corona.webp` },
  { id: 'libo-rey', nombre: 'Libo de rey', src: `${ARTE}/retrato-libo-rey.webp` },
  { id: 'olmo', nombre: 'Olmo, el librero', src: `${ARTE}/retrato-olmo.webp` },
  { id: 'celestino', nombre: 'Don Celestino de gala', src: `${ARTE}/retrato-celestino.webp` },
  // Sus 8 retratos de personaje (1.246, scripts/retratos-socio-nuevos.mjs), en los huecos de los de fantasía de la 1.236: el id es
  // el de siempre (el servidor solo acepta esos), el dibujo y el nombre, los nuevos; el archivo, con otro nombre (1.246.1: lo de
  // /assets/ se guarda un año en el móvil, y con el nombre de antes seguían saliendo los de fantasía)
  { id: 'bruja', nombre: 'La detective', src: `${ARTE}/retrato-socio-detective.webp` },
  { id: 'elfa', nombre: 'La amiga del dragoncito', src: `${ARTE}/retrato-socio-amiga-dragoncito.webp` },
  { id: 'dragoncito', nombre: 'El guerrero de la luz', src: `${ARTE}/retrato-socio-guerrero-luz.webp` },
  { id: 'zorro', nombre: 'La elfa de las trenzas', src: `${ARTE}/retrato-socio-elfa-trenzas.webp` },
  { id: 'caballera', nombre: 'La viajera del desierto', src: `${ARTE}/retrato-socio-viajera.webp` },
  { id: 'inventor', nombre: 'El samurái', src: `${ARTE}/retrato-socio-samurai.webp` },
  { id: 'hechicera', nombre: 'La elfa lectora', src: `${ARTE}/retrato-socio-elfa-lectora.webp` },
  { id: 'druida', nombre: 'El aviador', src: `${ARTE}/retrato-socio-aviador.webp` },
]);
// Sus 8 marcos de fantasía y anime (scripts/marcos-avatares-socio.mjs), con el nombre que les puso
export const MARCOS_SOCIO = Object.freeze([
  { id: 'bosque', nombre: 'Bosque élfico', src: `${ARTE}/marco-bosque.webp` },
  { id: 'grimorio', nombre: 'Grimorio arcano', src: `${ARTE}/marco-grimorio.webp` },
  { id: 'sakura', nombre: 'Sakura', src: `${ARTE}/marco-sakura.webp` },
  { id: 'dragon', nombre: 'Dragón dorado', src: `${ARTE}/marco-dragon.webp` },
  { id: 'kitsune', nombre: 'Santuario kitsune', src: `${ARTE}/marco-kitsune.webp` },
  { id: 'alquimia', nombre: 'Taller de alquimia', src: `${ARTE}/marco-alquimia.webp` },
  { id: 'noche', nombre: 'Noche estrellada', src: `${ARTE}/marco-noche.webp` },
  { id: 'caballero', nombre: 'Caballero de fantasía', src: `${ARTE}/marco-caballero.webp` },
]);
export const retratoSocio = (id) => RETRATOS_SOCIO.find((r) => r.id === id) ?? null;
export const marcoSocio = (id) => MARCOS_SOCIO.find((m) => m.id === id) ?? null;
const esMarco = (id) => MARCOS_SOCIO.some((m) => m.id === id);

/** Lo que llega del servidor, limpio: { retrato, marco } (cada uno, un id conocido o null). */
export const limpiarAspecto = (a) => ({ retrato: retratoSocio(a?.retrato) ? a.retrato : null, marco: esMarco(a?.marco) ? a.marco : null });

/** Tu elección guardada (con o sin plan). Sin la migración o sin red, nada elegido. */
export async function miAspecto() {
  try {
    const sb = await client();
    const { data, error } = await sb.rpc('socio_mi_aspecto');
    fail(error);
    return limpiarAspecto(data);
  } catch {
    return limpiarAspecto(null);
  }
}

/** Guarda el retrato y el marco (null: el busto de siempre / sin marco). Solo con LiboPremium+; si el servidor dice que no, lanza. */
export async function elegirAspecto({ retrato = null, marco = null }) {
  const sb = await client();
  const { data, error } = await sb.rpc('socio_elegir_aspecto', { retrato, marco });
  fail(error);
  return limpiarAspecto(data);
}
