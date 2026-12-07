// 1.223 · La foto de una portada: se lee y se gira en el propio móvil, se recorta a 600 × 900 y se comprime (WebP, o JPEG donde
// el navegador no sabe hacer WebP) antes de subirla, así que al servidor solo llegan unos 70 KB. Se guarda en el almacén
// público `portadas` de Supabase, en la carpeta de cada cuenta (20270131120000_portadas_fotos.sql): cada cual sube y borra solo
// las suyas, hasta 500. Sin cuenta no hay fotos (en este dispositivo no hay sitio para guardarlas).
import { getClient } from '../../services/cloud';
import { SALIDA } from './recorte';

export const CUBO = 'portadas';
/** Lado más largo con el que se trabaja: una foto de 12 Mpx no hace falta para encuadrar y pesa demasiado en memoria. */
const LADO = 1600;

/** ¿Es una foto subida por alguien (en el almacén `portadas`)? */
export const esFotoDePortada = (url) => typeof url === 'string' && /\/storage\/v1\/object\/public\/portadas\//.test(url);

function lienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

async function decodificar(archivo) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(archivo, { imageOrientation: 'from-image' });
    } catch {
      // Algunos navegadores no aceptan las opciones: se prueba con <img>
    }
  }
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** La foto elegida, ya derecha y con su lado largo a 1600 px como mucho, en un lienzo. */
export async function leerFoto(archivo) {
  if (!archivo || !String(archivo.type).startsWith('image/')) throw new Error('Eso no parece una foto.');
  const img = await decodificar(archivo);
  const w = img.width || img.naturalWidth;
  const h = img.height || img.naturalHeight;
  const k = Math.min(1, LADO / Math.max(w, h));
  const c = lienzo(w * k, h * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  img.close?.();
  return c;
}

/** La foto girada 90° a la derecha. */
export function girarFoto(fuente) {
  const c = lienzo(fuente.height, fuente.width);
  const g = c.getContext('2d');
  g.translate(c.width, 0);
  g.rotate(Math.PI / 2);
  g.drawImage(fuente, 0, 0);
  return c;
}

const aBlob = (c, tipo, calidad) => new Promise((ok) => c.toBlob(ok, tipo, calidad));

/** El trozo del marco, a 600 × 900 y comprimido: WebP si el navegador lo sabe hacer; si no, JPEG. */
export async function recortarFoto(fuente, marco) {
  const c = lienzo(SALIDA.ancho, SALIDA.alto);
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(fuente, marco.x, marco.y, marco.w, marco.h, 0, 0, c.width, c.height);
  const webp = await aBlob(c, 'image/webp', 0.8);
  if (webp?.type === 'image/webp') return webp;
  const jpeg = await aBlob(c, 'image/jpeg', 0.82);
  if (!jpeg) throw new Error('No se ha podido preparar la foto.');
  return jpeg;
}

/** Sube la foto a la carpeta de la cuenta. Devuelve su dirección pública y su ruta (para poder borrarla al cambiarla). */
export async function subirFoto({ userId, bookId, blob }) {
  const sb = await getClient();
  if (!sb || !userId) throw new Error('Para guardar fotos de portada tienes que entrar con tu cuenta.');
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const limpio = String(bookId).replace(/[^\w-]/g, '').slice(0, 60) || 'libro';
  const ruta = `${userId}/${limpio}-${Date.now().toString(36)}.${ext}`;
  const { error } = await sb.storage.from(CUBO).upload(ruta, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
  if (error) {
    const lleno = /row-level security|policy|403|Unauthorized/i.test(`${error.statusCode ?? ''} ${error.message ?? ''}`);
    throw new Error(lleno ? 'No se ha podido guardar la foto: quizá ya tienes 500 fotos de portada.' : 'No se ha podido guardar la foto. Revisa la conexión y vuelve a probar.', { cause: error });
  }
  return { url: sb.storage.from(CUBO).getPublicUrl(ruta).data.publicUrl, ruta };
}

/** Borra una foto que ya no se usa. Si falla no pasa nada: solo ocupa sitio. */
export async function borrarFoto(ruta) {
  if (!ruta) return;
  try {
    const sb = await getClient();
    await sb?.storage.from(CUBO).remove([ruta]);
  } catch {
    // Se queda; no estorba
  }
}
