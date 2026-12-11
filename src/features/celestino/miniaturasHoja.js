// 1.195 · Lo que enseñan de cada miniatura la hoja de los encargos y «¿Qué miniatura montas?» (SelectorMiniaturas.jsx): su
// nombre en la hoja y su dibujo.
import { PIEZAS_MINIATURA, idMiniatura } from '../edificio/miniatura';
import { renderThumb } from '../edificio/render';

/** Cómo se llama cada una en la hoja (con su artículo y la casa de baños con su nombre largo, como en la maqueta). */
const NOMBRE = {
  libreria: 'La librería en miniatura',
  victoriana: 'La casa victoriana',
  barco: 'El barco en botella',
  dragon: 'La torre del dragón',
  bar: 'El bar del sótano',
  banos: 'La casa de baños de los farolillos',
  bruma: 'El duelo en la bruma',
  arena: 'La arena de la laguna',
  libo: 'La estatua de Libo en la bruma',
  botica: 'La botica del palacio',
  puente: 'El puente de los jinetes',
};
export const nombreMiniatura = (serie) => NOMBRE[serie] ?? '';
/** 1.199 · El nombre en mitad de una frase: solo la primera letra en minúscula (Libo sigue con la suya). */
export const nombreEnFrase = (serie) => {
  const n = nombreMiniatura(serie);
  return n.charAt(0).toLowerCase() + n.slice(1);
};

// Los dibujos de las fichas se hacen una vez por fase y se recuerdan (la casa de baños tiene muchas cajas)
const DIBUJOS = new Map();
/** El dibujo de la fase `fase` de una miniatura (sin empezar, la acabada), como imagen. */
export function dibujoMiniatura(serie, fase) {
  const id = idMiniatura(Math.max(1, Math.min(PIEZAS_MINIATURA, fase || PIEZAS_MINIATURA)), serie);
  if (!id) return null;
  if (!DIBUJOS.has(id)) {
    try {
      DIBUJOS.set(id, renderThumb(id, 0, 128, null, 200).toDataURL());
    } catch {
      DIBUJOS.set(id, null);
    }
  }
  return DIBUJOS.get(id);
}
