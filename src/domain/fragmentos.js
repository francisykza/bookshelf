import { normalize } from './bookPicker';

// Conserva la escritura original y localiza también coincidencias al final de un texto largo.
export function campo(valor) {
  const texto = String(valor ?? '')
    .normalize('NFC')
    .replace(/\s+/gu, ' ')
    .trim();
  return { texto, clave: normalize(texto) };
}

export function fragmento({ texto, clave }, consulta, corto = false) {
  const pos = consulta ? clave.indexOf(consulta) : -1;
  if (pos < 0) return { antes: corto ? texto.slice(0, 240) : texto };
  // El índice de la clave puede variar al eliminar marcas diacríticas combinadas.
  let inicio = pos,
    fin = pos + consulta.length;
  if (texto.length !== clave.length) {
    let n = 0,
      i = 0;
    for (const c of texto) {
      if (n === pos) inicio = i;
      n += c === ' ' ? 1 : normalize(c).length;
      i += c.length;
      if (n >= pos + consulta.length) {
        fin = i;
        break;
      }
    }
  }
  const desde = corto && inicio > 32 ? inicio - 24 : 0;
  const prefijo = texto.slice(desde, inicio);
  return {
    antes: desde ? '…' + prefijo.replace(/^\S*\s/u, '') : prefijo,
    marca: texto.slice(inicio, fin),
    despues: corto ? texto.slice(fin, fin + 180) : texto.slice(fin),
  };
}
