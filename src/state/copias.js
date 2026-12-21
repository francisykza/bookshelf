import { validarCopia } from './validarCopia';
import { normalizeRating, positionOf, trackUnit } from '../domain/books';

const posicion = libro => trackUnit(libro) === 'percent' ? positionOf(libro) + ' %' : 'pág. ' + positionOf(libro);
const citas = libro => libro.quotes?.length ?? 0;
export function cantidades({libros, sesiones, citas}) {
  const contar = (n, nombre) => n + ' ' + nombre + (n === 1 ? '' : 's');
  return [contar(libros, 'libro'), sesiones === 1 ? '1 sesión' : sesiones + ' sesiones', contar(citas, 'cita')].join(' · ');
}
const estados = { want: 'pendiente', reading: 'leyendo', read: 'leído', abandoned: 'abandonado' };

// La cuenta puede devolver las mismas claves en otro orden.
function iguales(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const claves = Object.keys(a);
  return claves.length === Object.keys(b).length && claves.every(k => Object.hasOwn(b,k) && iguales(a[k],b[k]));
}

function sesiones(datos) {
  const grupos = new Map();
  for (const e of datos.progress?.readingLog ?? []) {
    if (!grupos.has(e.bookId)) grupos.set(e.bookId, []);
    grupos.get(e.bookId).push(e);
  }
  return grupos;
}

export function comparar(cuenta, local, restauracion = false) {
  const izquierda = sesiones(cuenta), derecha = sesiones(local);
  const diferencias = [];
  const pendientes = new Map(local.books.map(b => [b.id, b]));
  for (const libro of cuenta.books) {
    const otro = pendientes.get(libro.id);
    pendientes.delete(libro.id);
    if (!otro) {
      diferencias.push({ titulo: libro.title, detalle: restauracion ? 'Se quitará de la biblioteca' : 'Solo en tu cuenta' });
      continue;
    }
    const cambios = [];
    if (posicion(libro) !== posicion(otro)) cambios.push(posicion(libro) + ' / ' + posicion(otro));
    if ((libro.status ?? 'want') !== (otro.status ?? 'want')) cambios.push((estados[libro.status] ?? 'sin estado') + ' / ' + (estados[otro.status] ?? 'sin estado'));
    if ((libro.review ?? '') !== (otro.review ?? '')) cambios.push('reseña distinta');
    if (!iguales(libro.quotes ?? [], otro.quotes ?? [])) cambios.push('citas distintas');
    if (normalizeRating(libro.rating) !== normalizeRating(otro.rating)) cambios.push('valoración distinta');
    if (libro.title !== otro.title) cambios.push('título distinto');
    const a = izquierda.get(libro.id) ?? [], b = derecha.get(libro.id) ?? [];
    if (!iguales(a,b)) cambios.push(a.length === b.length ? 'sesiones distintas' : 'sesiones ' + a.length + ' / ' + b.length);
    if (!iguales(libro.pastReads ?? [], otro.pastReads ?? [])) cambios.push('relecturas distintas');
    if (['startedAt','finishedAt','abandonedAt'].some(k => (libro[k] || null) !== (otro[k] || null))) cambios.push('fechas de lectura distintas');
    if (['author','isbn','pageCount','editionType','cover','series','seriesIndex'].some(k => !iguales(libro[k] || null, otro[k] || null))) cambios.push('ficha distinta');
    if (!!libro.favorite !== !!otro.favorite) cambios.push('favorito distinto');
    if (cambios.length) diferencias.push({ titulo: libro.title, detalle: cambios.join(' · ') });
  }
  for (const libro of pendientes.values()) diferencias.push({ titulo: libro.title, detalle: restauracion ? 'Se añadirá a la biblioteca' : 'Solo en este dispositivo' });
  for (const libro of [...cuenta.books, ...local.books]) {
    izquierda.delete(libro.id);
    derecha.delete(libro.id);
  }
  if (izquierda.size !== derecha.size || [...izquierda].some(([id,lista]) => !iguales(lista,derecha.get(id)))) {
    diferencias.push({ titulo:'Historial', detalle:'Sesiones distintas de libros que ya no están en la biblioteca' });
  }
  for (const [clave,titulo,vacio] of [['monthNotes','Notas del mes',{}], ['futureLetters','Cartas al futuro',[]], ['pomodoros','Tiempo de lectura',[]]]) {
    const a = cuenta.progress?.[clave] ?? vacio, b = local.progress?.[clave] ?? vacio;
    if (iguales(a,b)) continue;
    const n = Object.keys(a).length, m = Object.keys(b).length;
    diferencias.push({ titulo, detalle: n === m ? 'Contenido distinto' : 'Registros ' + n + ' / ' + m });
  }
  return diferencias;
}

export function resumen(datos) {
  return {
    libros: datos.books.length,
    citas: datos.books.reduce((n, libro) => n + citas(libro), 0),
    sesiones: datos.progress?.readingLog?.length ?? 0,
  };
}

// Las copias completas se leen solo al descargar o restaurar. El índice contiene únicamente el resumen.
async function operar(modo, tarea) {
  const base = await new Promise((ok, fallo) => {
    const solicitud = indexedDB.open('libotown-copias', 1);
    solicitud.onupgradeneeded = () => {
      const db = solicitud.result;
      db.createObjectStore('datos', { autoIncrement: true });
      db.createObjectStore('fichas').createIndex('cuenta', 'cuenta');
    };
    solicitud.onsuccess = () => ok(solicitud.result);
    solicitud.onerror = () => fallo(solicitud.error);
  });
  try {
    return await new Promise((ok, fallo) => {
      const tx = base.transaction(['datos', 'fichas'], modo);
      let resultado;
      tx.oncomplete = () => ok(resultado);
      tx.onabort = () => fallo(tx.error);
      tarea(tx.objectStore('datos'), tx.objectStore('fichas'), valor => { resultado = valor; });
    });
  } finally {
    base.close();
  }
}

export function listarCopias(cuenta) {
  return operar('readonly', (_, fichas, fin) => {
    const peticion = fichas.index('cuenta').getAll(cuenta);
    peticion.onsuccess = () => fin(peticion.result.reverse());
  });
}

export function textoCopia(cuenta, id) {
  return operar('readonly', (datos, fichas, fin) => {
    const ficha = fichas.get(id);
    ficha.onsuccess = () => {
      if (ficha.result?.cuenta !== cuenta) return;
      const peticion = datos.get(id);
      peticion.onsuccess = () => fin(peticion.result);
    };
  });
}

export async function proteger(cuenta, origen, biblioteca) {
  try {
    const texto = JSON.stringify(biblioteca);
    validarCopia(JSON.parse(texto));
    const ficha = { cuenta, origen, fecha: new Date().toISOString(), ...resumen(biblioteca) };
    const id = await operar('readwrite', (datos, fichas, fin) => {
      const alta = datos.add(texto);
      alta.onsuccess = () => {
        fichas.add({ ...ficha, id: alta.result }, alta.result);
        fin(alta.result);
      };
    });
    if (await textoCopia(cuenta, id) !== texto) throw new Error();
  } catch {
    throw new Error('No pudimos verificar la copia de seguridad. No se ha sustituido tu biblioteca. Revisa el espacio y los permisos del navegador.');
  }
}
