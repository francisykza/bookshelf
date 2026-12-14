// Catálogo de muebles de «El edificio del puerto» (1.63, SPEC §63). Solo datos: medidas en celdas de la
// cuadrícula del piso, capa, superficie y tonos. La forma de cada mueble está en furniture.js y el dibujo en render.js.
//
// Capas: 'alfombra' (en el suelo, debajo de todo), 'suelo' (muebles: no se pisan entre sí), 'encima' (cosas pequeñas
// que van sobre un mueble con superficie) y 'pared' (en la pared del fondo o en la de la izquierda). Todo es gratis en
// el prototipo: no hay monedas, piezas ni cajas (decisión de Francisco: no se tocan esas reglas).
//
// Rareza (1.67, §67): 'comun' si no se dice; 'poco-comun' y 'raro' salen en los sobres de la tienda (economy.js).
// Místicos (docs/qa/misticos.md): rareza 'mistico' (se colocan sobre su peana y se mueven solos) o 'legendario' (no se
// colocan: te acompañan, `compania: true`). Su dibujo animado está en misticos.js; la peana, en furniture.js.
// Mascotas (1.78): `mascota: true`, un mueble de los de siempre (su cojín) con un animal animado encima (misticos.js).
// Especiales (1.79): rareza 'especial', premios que no se compran, no salen en sobres y no se regalan ni se reciclan (la
// «Placa de la suite», por llevar muebles cuatro semanas a la suite del Gran Hotel).

import { FICHAS_LECTURA } from './variantesLectura.js';

export const CATEGORIES = [
  { id: 'asientos', nombre: 'Para sentarse' },
  { id: 'mesas', nombre: 'Mesas y muebles' },
  { id: 'luz', nombre: 'Luz' },
  { id: 'plantas', nombre: 'Plantas' },
  { id: 'detalles', nombre: 'Detalles' },
  { id: 'pared', nombre: 'Pared' },
  { id: 'alfombras', nombre: 'Alfombras' },
  // Sin pestaña «Sagas» desde la reestructuración de muebles (9-11-2026): sus piezas siguen en CATALOG, retiradas
  { id: 'misticos', nombre: 'Místicos' },
];

/**
 * Zonas de la casa (reestructuración de muebles, decisión de Francisco del 9-11-2026: «por zona de la casa», no por tipo).
 * Es como se agrupan los muebles en la balda y en la mudanza; `cat` sigue siendo el tipo, que usan los sobres y el
 * servidor. La quinta zona, «Paredes y suelo», es la pestaña de la casa: lo de pared, las alfombras, los colores y el suelo.
 */
export const ZONAS = [
  { id: 'lectura', nombre: 'Rincón de lectura', corto: 'Lectura', icono: 'sillon' },
  { id: 'salon', nombre: 'Salón', corto: 'Salón', icono: 'mesa-baja' },
  { id: 'dormitorio', nombre: 'Dormitorio', corto: 'Dormitorio', icono: 'cama' },
  { id: 'estudio', nombre: 'Estudio', corto: 'Estudio', icono: 'escritorio' },
];
export const ZONA_PAREDES = 'paredes';
const ZONA_DE = {
  lectura: ['sillon', 'sillon-capa', 'estanteria-comics', 'lampara-pie', 'estanteria', 'mecedora', 'puf', 'libros', 'cesto-mantas', 'tetera', 'taza', 'velas', 'orejero', 'nido-lectura', 'biblioteca-escalera', 'candelabro-pie', ...FICHAS_LECTURA.map((v) => v.id)],
  dormitorio: ['cama', 'mesilla', 'comoda', 'baul', 'perchero', 'lampara-mesa', 'escalera-mantas', 'lampara-seta'],
  estudio: ['escritorio', 'silla', 'globo', 'telescopio', 'ordenador', 'globo-celeste'],
};
/** La zona de un mueble: la suya si la tiene; lo de pared y las alfombras, «Paredes y suelo»; lo demás, el salón. */
export function zonaOf(cat) {
  if (!cat) return null;
  if (cat.cat === 'misticos') return 'misticos';
  for (const [zona, ids] of Object.entries(ZONA_DE)) if (ids.includes(cat.id)) return zona;
  return cat.cat === 'pared' || cat.cat === 'alfombras' ? ZONA_PAREDES : 'salon';
}

// Sets de sagas (1.64, SPEC §64, encargo de Francisco): cada uno con nombre propio y un guiño a la saga que evoca.
// Los muebles son originales: evocan la saga con objetos corrientes (un brasero, un laúd, unas esferas de luz), nunca
// con portadas, logos, escudos ni diseños oficiales.
export const SETS = [
  { id: 'jinetes', nombre: 'Nido de jinetes', guino: 'Para quien leyó «Alas de sangre»' },
  { id: 'bruma', nombre: 'Bruma y ceniza', guino: 'Para quien leyó «Mistborn»' },
  { id: 'posada', nombre: 'La posada del camino', guino: 'Para quien leyó «El nombre del viento»' },
  { id: 'rosas', nombre: 'Corte de rosas y estrellas', guino: 'Para quien leyó «Una corte de rosas y espinas»' },
  { id: 'tormenta', nombre: 'Luz de tormenta', guino: 'Para quien leyó «El archivo de las tormentas»' },
];

const SALVIA = [128, 150, 112];
const TERRACOTA = [184, 98, 70];
const MOSTAZA = [204, 158, 70];
const AZUL = [86, 112, 142];
const ROSA = [206, 144, 140];
const CREMA = [232, 218, 190];
const MADERA = [150, 98, 60];
const MADERA_CLARA = [190, 142, 96];
const NOGAL = [110, 70, 46];
const HIERRO = [64, 60, 66];
const BRONCE = [150, 104, 70];
const CUERO = [120, 70, 44];
const NEGRO = [58, 50, 56];
const GRANATE = [130, 50, 46];
const OBSIDIANA = [62, 54, 68];
const MUSGO = [74, 98, 80];
const PIZARRA = [72, 78, 92];
const ORO = [204, 170, 90];
const PLATA = [180, 184, 190];
const COBRE = [184, 120, 80];
const CRISTAL = [200, 214, 222];
// 1.195 · Las lacas del pabellón de la casa de baños
const LACA_ROJA = [150, 40, 36];
const LACA_NEGRA = [40, 34, 38];
const LACA_MADERA = [104, 64, 42];
// 1.196 · Los metales de la urna del duelo y de la cúpula de la arena
const URNA_HIERRO = [52, 50, 56];
const URNA_BRONCE = [112, 78, 50];
const URNA_PELTRE = [124, 126, 132];
const CUPULA_ACERO = [150, 160, 170];
const CUPULA_LATON = [196, 160, 80];
const CUPULA_PIZARRA = [70, 84, 96];
// 1.199 · La peana de «Libo en la bruma»: piedra negra, filo de latón y anillos de luz
const PEANA_PIEDRA = [40, 38, 48];
const PEANA_LATON = [214, 170, 72];
const PEANA_BRUMA = [120, 196, 255];
const PEANA_MUSGO = [58, 74, 50];
// 1.244 · El bronce del expositor de «El puente de los jinetes»
const PUENTE_BRONCE = [168, 112, 56];
const PUENTE_OSCURO = [118, 82, 52];

export const CATALOG = [
  { id: 'sillon', nombre: 'Sillón', cat: 'asientos', capa: 'suelo', w: 2, d: 2, tonos: [SALVIA, TERRACOTA, MOSTAZA, AZUL, ROSA] },
  { id: 'sofa', rareza: 'poco-comun', nombre: 'Sofá', cat: 'asientos', capa: 'suelo', w: 3, d: 2, tonos: [AZUL, SALVIA, TERRACOTA, MOSTAZA] },
  { id: 'silla', nombre: 'Silla', cat: 'asientos', capa: 'suelo', w: 1, d: 1, tonos: [MADERA, MADERA_CLARA, NOGAL] },
  { id: 'banco', nombre: 'Banco', cat: 'asientos', capa: 'suelo', w: 2, d: 1, sup: 0.7, tonos: [MADERA_CLARA, MADERA, NOGAL] },
  { id: 'mesa-baja', nombre: 'Mesa baja', cat: 'mesas', capa: 'suelo', w: 2, d: 1, sup: 0.7, tonos: [MADERA, MADERA_CLARA, NOGAL] },
  { id: 'mesa', nombre: 'Mesa', cat: 'mesas', capa: 'suelo', w: 2, d: 2, sup: 1.25, tonos: [MADERA_CLARA, MADERA, NOGAL] },
  { id: 'mesilla', nombre: 'Mesilla', cat: 'mesas', capa: 'suelo', w: 1, d: 1, sup: 0.9, tonos: [MADERA, MADERA_CLARA, NOGAL] },
  // La estantería es la puerta a «La librería del puerto»: en tu piso, al tocarla, se puede jugar
  { id: 'estanteria', nombre: 'Estantería', cat: 'mesas', capa: 'suelo', w: 2, d: 1, sup: 3.4, accion: 'libreria', tonos: [MADERA, NOGAL, MADERA_CLARA] },
  { id: 'cama', rareza: 'poco-comun', nombre: 'Cama', cat: 'mesas', capa: 'suelo', w: 3, d: 4, tonos: [CREMA, SALVIA, ROSA, AZUL] },
  { id: 'lampara-pie', nombre: 'Lámpara de pie', cat: 'luz', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.5, 2.5], tonos: [CREMA, MOSTAZA, SALVIA] },
  { id: 'estufa', rareza: 'poco-comun', nombre: 'Estufa de leña', cat: 'luz', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.86, 0.55], tonos: [[64, 60, 66], [96, 64, 52], [70, 90, 84]] },
  { id: 'lampara-mesa', nombre: 'Lámpara de mesa', cat: 'luz', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.5, 0.85], tonos: [CREMA, TERRACOTA, SALVIA] },
  { id: 'planta-grande', nombre: 'Planta grande', cat: 'plantas', capa: 'suelo', w: 1, d: 1, tonos: [TERRACOTA, CREMA, AZUL] },
  { id: 'planta-pequena', nombre: 'Planta pequeña', cat: 'plantas', capa: 'encima', w: 1, d: 1, tonos: [TERRACOTA, CREMA, AZUL] },
  { id: 'libros', nombre: 'Pila de libros', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [TERRACOTA, AZUL, SALVIA] },
  { id: 'radio', coleccion: 'abuela', rareza: 'poco-comun', nombre: 'Radio de válvulas', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [[150, 104, 70], CREMA, SALVIA] },
  { id: 'tetera', nombre: 'Tetera', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [CREMA, AZUL, TERRACOTA] },
  { id: 'gato', rareza: 'raro', nombre: 'Gato dormido', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [[206, 142, 86], [128, 124, 128], [70, 64, 70]] },
  { id: 'ventana', nombre: 'Ventana al mar', cat: 'pared', capa: 'pared', w: 2, tonos: [MADERA, CREMA, SALVIA] },
  { id: 'cuadro', nombre: 'Cuadro del barco', cat: 'pared', capa: 'pared', w: 2, tonos: [NOGAL, MOSTAZA, MADERA] },
  { id: 'reloj', rareza: 'poco-comun', nombre: 'Reloj', cat: 'pared', capa: 'pared', w: 1, tonos: [NOGAL, MADERA_CLARA, CREMA] },
  { id: 'guirnalda', rareza: 'poco-comun', nombre: 'Guirnalda de luces', cat: 'pared', capa: 'pared', w: 3, luz: [1.5, 0.3, 3.55], tonos: [MOSTAZA, ROSA, CREMA] },
  { id: 'alfombra', nombre: 'Alfombra de lana', cat: 'alfombras', capa: 'alfombra', w: 3, d: 2, tonos: [TERRACOTA, SALVIA, AZUL] },
  { id: 'alfombra-redonda', nombre: 'Alfombra trenzada', cat: 'alfombras', capa: 'alfombra', w: 3, d: 3, tonos: [MOSTAZA, ROSA, SALVIA] },

  // ── Tanda 2 (1.69, SPEC §69: «más muebles», encargo de Francisco del 1-11-2026) ──
  { id: 'puf', nombre: 'Puf', cat: 'asientos', capa: 'suelo', w: 1, d: 1, tonos: [MOSTAZA, ROSA, SALVIA, TERRACOTA] },
  { id: 'mecedora', coleccion: 'abuela', rareza: 'poco-comun', nombre: 'Mecedora de rejilla', cat: 'asientos', capa: 'suelo', w: 1, d: 1, tonos: [MADERA, NOGAL, MADERA_CLARA] },
  { id: 'escritorio', nombre: 'Escritorio', cat: 'mesas', capa: 'suelo', w: 2, d: 1, sup: 1.22, tonos: [MADERA_CLARA, MADERA, NOGAL] },
  { id: 'comoda', nombre: 'Cómoda', cat: 'mesas', capa: 'suelo', w: 2, d: 1, sup: 1.3, tonos: [MADERA, CREMA, SALVIA] },
  { id: 'baul', nombre: 'Baúl', cat: 'mesas', capa: 'suelo', w: 2, d: 1, sup: 0.86, tonos: [MADERA, NOGAL, GRANATE] },
  { id: 'velas', nombre: 'Velas', cat: 'luz', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.5, 0.55], tonos: [CREMA, ROSA, MOSTAZA] },
  { id: 'farol', rareza: 'poco-comun', nombre: 'Farol', cat: 'luz', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.5, 0.7], tonos: [HIERRO, BRONCE, MUSGO] },
  { id: 'cactus', nombre: 'Cactus', cat: 'plantas', capa: 'encima', w: 1, d: 1, tonos: [TERRACOTA, CREMA, AZUL] },
  { id: 'monstera', nombre: 'Costilla de Adán', cat: 'plantas', capa: 'suelo', w: 1, d: 1, tonos: [[196, 164, 112], CREMA, TERRACOTA] },
  { id: 'pecera', rareza: 'raro', nombre: 'Pecera', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.5, 0.3], tonos: [NEGRO, ORO, MADERA] },
  { id: 'globo', rareza: 'poco-comun', nombre: 'Bola del mundo', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [NOGAL, MADERA_CLARA, ORO] },
  { id: 'tocadiscos', rareza: 'poco-comun', nombre: 'Tocadiscos', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [MADERA, CREMA, AZUL] },
  { id: 'taza', nombre: 'Taza de té', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [CREMA, AZUL, TERRACOTA, MOSTAZA] },
  { id: 'estante-pared', nombre: 'Balda de pared', cat: 'pared', capa: 'pared', w: 2, tonos: [MADERA, NOGAL, MADERA_CLARA] },
  { id: 'espejo', nombre: 'Espejo', cat: 'pared', capa: 'pared', w: 1, tonos: [ORO, MADERA, NOGAL] },
  { id: 'tablon', rareza: 'especial', nombre: 'Tablón', cat: 'pared', capa: 'pared', w: 2, tonos: [[128, 80, 51]] },
  { id: 'mapa', rareza: 'poco-comun', nombre: 'Mapa del puerto', cat: 'pared', capa: 'pared', w: 2, tonos: [SALVIA, TERRACOTA, MOSTAZA] },
  { id: 'alfombra-rayas', nombre: 'Alfombra de rayas', cat: 'alfombras', capa: 'alfombra', w: 2, d: 3, tonos: [AZUL, TERRACOTA, SALVIA] },

  // ── Tanda 3 (1.78, encargo de Francisco del 3-11-2026: «otra tanda de muebles de todas las rarezas, incluida una
  // mascota»). La mascota (`mascota: true`) es un mueble raro, su cojín, y encima vive un perrito animado (misticos.js) ──
  { id: 'perchero', nombre: 'Perchero', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [MADERA, NOGAL, MADERA_CLARA] },
  { id: 'cesto-mantas', nombre: 'Cesto de mantas', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [TERRACOTA, SALVIA, AZUL] },
  { id: 'jarron', nombre: 'Jarrón de flores', cat: 'plantas', capa: 'encima', w: 1, d: 1, tonos: [AZUL, CREMA, TERRACOTA] },
  { id: 'chimenea', rareza: 'poco-comun', nombre: 'Chimenea', cat: 'luz', capa: 'suelo', w: 2, d: 1, sup: 1.3, luz: [1, 0.85, 0.5], tonos: [CREMA, TERRACOTA, PIZARRA] },
  { id: 'piano', rareza: 'poco-comun', nombre: 'Piano de pared', cat: 'mesas', capa: 'suelo', w: 2, d: 1, sup: 1.4, tonos: [NOGAL, NEGRO, MADERA] },
  { id: 'tapiz', rareza: 'poco-comun', nombre: 'Tapiz de olas', cat: 'pared', capa: 'pared', w: 2, tonos: [AZUL, SALVIA, TERRACOTA] },
  { id: 'telescopio', rareza: 'raro', nombre: 'Telescopio de latón', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [ORO, COBRE, PLATA] },
  { id: 'perrito', rareza: 'raro', mascota: true, nombre: 'Perrito en su cojín', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [[196, 140, 92], [236, 226, 206], [70, 62, 60]] },

  // ── Sagas ──
  // Nido de jinetes
  { id: 'brasero', nombre: 'Brasero', cat: 'sagas', set: 'jinetes', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.5, 1.15], tonos: [HIERRO, BRONCE] },
  { id: 'silla-montar', nombre: 'Silla de montar', cat: 'sagas', set: 'jinetes', capa: 'suelo', w: 1, d: 1, tonos: [CUERO, NEGRO, GRANATE] },
  { id: 'huevo-dragon', nombre: 'Huevo de dragón', cat: 'sagas', set: 'jinetes', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.7, 0.4], tonos: [OBSIDIANA, BRONCE, MUSGO] },
  { id: 'dagas-pared', nombre: 'Dagas en la pared', cat: 'sagas', set: 'jinetes', capa: 'pared', w: 1, tonos: [NOGAL, MADERA, OBSIDIANA] },
  // Bruma y ceniza
  { id: 'farol-bruma', nombre: 'Farol de la bruma', cat: 'sagas', set: 'bruma', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.5, 2.8], tonos: [HIERRO, PIZARRA, BRONCE] },
  { id: 'viales', nombre: 'Viales de metal', cat: 'sagas', set: 'bruma', capa: 'encima', w: 1, d: 1, tonos: [MADERA, NOGAL] },
  { id: 'monedas', nombre: 'Montones de monedas', cat: 'sagas', set: 'bruma', capa: 'encima', w: 1, d: 1, tonos: [ORO, PLATA, COBRE] },
  { id: 'ventana-ceniza', nombre: 'Ventana de ceniza', cat: 'sagas', set: 'bruma', capa: 'pared', w: 2, tonos: [NOGAL, HIERRO, CREMA] },
  // La posada del camino
  { id: 'barra-posada', nombre: 'Barra de posada', cat: 'sagas', set: 'posada', capa: 'suelo', w: 3, d: 1, sup: 1.3, tonos: [MADERA, NOGAL, MADERA_CLARA] },
  { id: 'barril', nombre: 'Barril', cat: 'sagas', set: 'posada', capa: 'suelo', w: 1, d: 1, sup: 1, tonos: [MADERA, NOGAL, MADERA_CLARA] },
  { id: 'laud', nombre: 'Laúd', cat: 'sagas', set: 'posada', capa: 'pared', w: 1, tonos: [MADERA_CLARA, MADERA, NOGAL] },
  { id: 'espada-pared', nombre: 'Espada sobre la barra', cat: 'sagas', set: 'posada', capa: 'pared', w: 2, tonos: [NOGAL, MADERA, PIZARRA] },
  // Corte de rosas y estrellas
  { id: 'rosal', nombre: 'Rosal', cat: 'sagas', set: 'rosas', capa: 'suelo', w: 1, d: 1, tonos: [TERRACOTA, CREMA, PIZARRA] },
  { id: 'arco-rosas', nombre: 'Arco de rosas', cat: 'sagas', set: 'rosas', capa: 'suelo', w: 2, d: 1, tonos: [CREMA, MADERA, HIERRO] },
  { id: 'mascara', nombre: 'Máscara de baile', cat: 'sagas', set: 'rosas', capa: 'pared', w: 1, tonos: [ORO, NEGRO, PLATA] },
  { id: 'ventana-estrellas', nombre: 'Ventana de estrellas', cat: 'sagas', set: 'rosas', capa: 'pared', w: 2, luz: [1, 0.3, 2.6], tonos: [NOGAL, CREMA, PIZARRA] },
  // Luz de tormenta
  { id: 'esferas', nombre: 'Cuenco de esferas', cat: 'sagas', set: 'tormenta', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.5, 0.3], tonos: [CRISTAL, ORO, HIERRO] },
  { id: 'lampara-gemas', nombre: 'Lámpara de gemas', cat: 'sagas', set: 'tormenta', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.5, 1.9], tonos: [HIERRO, BRONCE, MUSGO] },
  { id: 'atril', nombre: 'Atril de estudio', cat: 'sagas', set: 'tormenta', capa: 'suelo', w: 1, d: 1, tonos: [MADERA, NOGAL, MADERA_CLARA] },
  { id: 'cuadro-tormenta', nombre: 'Cuadro de la tormenta', cat: 'sagas', set: 'tormenta', capa: 'pared', w: 2, tonos: [NOGAL, MOSTAZA, MADERA] },

  // ── Místicos (primera tanda, decisión de Francisco del 2-11-2026) ──
  { id: 'farol-azul', rareza: 'mistico', nombre: 'Farol de llama azul', cat: 'misticos', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.5, 0.75], tonos: [OBSIDIANA], guino: 'Para quien leyó «El nombre del viento»' },
  { id: 'rosa-estrellas', rareza: 'mistico', nombre: 'Rosa bajo la lluvia de estrellas', cat: 'misticos', capa: 'suelo', w: 1, d: 1, tonos: [OBSIDIANA], guino: 'Para quien leyó «Una corte de rosas y espinas»' },
  { id: 'dragoncillo', rareza: 'legendario', compania: true, nombre: 'Dragoncillo de escamas rojas', cat: 'misticos', capa: 'suelo', w: 1, d: 1, tonos: [OBSIDIANA], guino: 'Para quien leyó «Alas de sangre»' },
  { id: 'zorro-bruma', rareza: 'legendario', compania: true, nombre: 'Zorro de bruma y ceniza', cat: 'misticos', capa: 'suelo', w: 1, d: 1, tonos: [OBSIDIANA], guino: 'Para quien leyó «Mistborn»' },
  // 1.78: el búho no lleva guiño a ninguna saga: es de quien lee hasta tarde
  { id: 'buho-estrellas', rareza: 'mistico', nombre: 'Búho de las constelaciones', cat: 'misticos', capa: 'suelo', w: 1, d: 1, tonos: [OBSIDIANA], guino: 'Para quien lee hasta tarde' },
  { id: 'cinta-tormenta', rareza: 'legendario', compania: true, nombre: 'Cinta de luz de tormenta', cat: 'misticos', capa: 'suelo', w: 1, d: 1, tonos: [OBSIDIANA], guino: 'Para quien leyó «El archivo de las tormentas»' },

  // ── Premios (1.79): la placa de quien ha decorado la suite de la semana del Gran Hotel ──
  { id: 'placa-suite', rareza: 'especial', nombre: 'Placa de la suite', cat: 'pared', capa: 'pared', w: 1, tonos: [ORO], guino: 'Por decorar cuatro semanas la suite del Gran Hotel' },

  // ── La librería en miniatura (1.171, docs/qa/miniatura-libreria.md): se monta con las Plumas de las misiones del día, 90 por
  // pieza. Una fila por fase (`serie` y `miniatura`: las piezas montadas); el servidor cambia tu copia por la siguiente ──
  { id: 'libreria-miniatura-uno', rareza: 'especial', serie: 'libreria', miniatura: 1, nombre: 'Librería en miniatura, 1 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [MUSGO, AZUL, GRANATE], guino: 'Se monta con las Plumas de las misiones del día: 90 por pieza' },
  { id: 'libreria-miniatura-dos', rareza: 'especial', serie: 'libreria', miniatura: 2, nombre: 'Librería en miniatura, 2 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [MUSGO, AZUL, GRANATE], guino: 'Se monta con las Plumas de las misiones del día: 90 por pieza' },
  { id: 'libreria-miniatura-tres', rareza: 'especial', serie: 'libreria', miniatura: 3, nombre: 'Librería en miniatura, 3 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.66, 0.45], tonos: [MUSGO, AZUL, GRANATE], guino: 'Se monta con las Plumas de las misiones del día: 90 por pieza' },
  { id: 'libreria-miniatura-cuatro', rareza: 'especial', serie: 'libreria', miniatura: 4, nombre: 'Librería en miniatura, 4 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.66, 0.45], tonos: [MUSGO, AZUL, GRANATE], guino: 'Se monta con las Plumas de las misiones del día: 90 por pieza' },
  { id: 'libreria-miniatura-cinco', rareza: 'especial', serie: 'libreria', miniatura: 5, nombre: 'Librería en miniatura, 5 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.66, 0.45], tonos: [MUSGO, AZUL, GRANATE], guino: 'Se monta con las Plumas de las misiones del día: 90 por pieza' },
  { id: 'libreria-miniatura', rareza: 'especial', serie: 'libreria', miniatura: 6, nombre: 'Librería en miniatura', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.66, 0.45], tonos: [MUSGO, AZUL, GRANATE], guino: 'Se monta con las Plumas de las misiones del día: 90 por pieza' },
  // ── 1.172 · Las miniaturas que vienen después, en cola (docs/qa/miniaturas-cola.md): la casa victoriana y el barco en botella ──
  { id: 'casa-victoriana-miniatura-uno', rareza: 'especial', serie: 'victoriana', miniatura: 1, nombre: 'Casa victoriana en miniatura, 1 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la librería' },
  { id: 'casa-victoriana-miniatura-dos', rareza: 'especial', serie: 'victoriana', miniatura: 2, nombre: 'Casa victoriana en miniatura, 2 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.62, 0.4], tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la librería' },
  { id: 'casa-victoriana-miniatura-tres', rareza: 'especial', serie: 'victoriana', miniatura: 3, nombre: 'Casa victoriana en miniatura, 3 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.62, 0.4], tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la librería' },
  { id: 'casa-victoriana-miniatura-cuatro', rareza: 'especial', serie: 'victoriana', miniatura: 4, nombre: 'Casa victoriana en miniatura, 4 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.62, 0.4], tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la librería' },
  { id: 'casa-victoriana-miniatura-cinco', rareza: 'especial', serie: 'victoriana', miniatura: 5, nombre: 'Casa victoriana en miniatura, 5 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.62, 0.4], tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la librería' },
  { id: 'casa-victoriana-miniatura', rareza: 'especial', serie: 'victoriana', miniatura: 6, nombre: 'Casa victoriana en miniatura', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.62, 0.4], tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la librería' },
  { id: 'barco-botella-miniatura-uno', rareza: 'especial', serie: 'barco', miniatura: 1, nombre: 'Barco en botella, 1 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [MOSTAZA, AZUL, TERRACOTA], guino: 'Se monta con las Plumas de las misiones del día, después de la casa victoriana' },
  { id: 'barco-botella-miniatura-dos', rareza: 'especial', serie: 'barco', miniatura: 2, nombre: 'Barco en botella, 2 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [MOSTAZA, AZUL, TERRACOTA], guino: 'Se monta con las Plumas de las misiones del día, después de la casa victoriana' },
  { id: 'barco-botella-miniatura-tres', rareza: 'especial', serie: 'barco', miniatura: 3, nombre: 'Barco en botella, 3 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [MOSTAZA, AZUL, TERRACOTA], guino: 'Se monta con las Plumas de las misiones del día, después de la casa victoriana' },
  { id: 'barco-botella-miniatura-cuatro', rareza: 'especial', serie: 'barco', miniatura: 4, nombre: 'Barco en botella, 4 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [MOSTAZA, AZUL, TERRACOTA], guino: 'Se monta con las Plumas de las misiones del día, después de la casa victoriana' },
  { id: 'barco-botella-miniatura-cinco', rareza: 'especial', serie: 'barco', miniatura: 5, nombre: 'Barco en botella, 5 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.65, 0.8, 0.12], tonos: [MOSTAZA, AZUL, TERRACOTA], guino: 'Se monta con las Plumas de las misiones del día, después de la casa victoriana' },
  { id: 'barco-botella-miniatura', rareza: 'especial', serie: 'barco', miniatura: 6, nombre: 'Barco en botella', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.65, 0.8, 0.12], tonos: [MOSTAZA, AZUL, TERRACOTA], guino: 'Se monta con las Plumas de las misiones del día, después de la casa victoriana' },
  // ── 1.177 · Dos miniaturas más en la cola (Francisco, 29-11-2026): la torre del dragón y el bar del sótano ──
  { id: 'torre-dragon-miniatura-uno', rareza: 'especial', serie: 'dragon', miniatura: 1, nombre: 'Torre del dragón, 1 de 6', cat: 'detalles', capa: 'encima', w: 2, d: 1, tonos: [GRANATE, OBSIDIANA, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después del barco' },
  { id: 'torre-dragon-miniatura-dos', rareza: 'especial', serie: 'dragon', miniatura: 2, nombre: 'Torre del dragón, 2 de 6', cat: 'detalles', capa: 'encima', w: 2, d: 1, luz: [0.6, 0.68, 0.82], tonos: [GRANATE, OBSIDIANA, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después del barco' },
  { id: 'torre-dragon-miniatura-tres', rareza: 'especial', serie: 'dragon', miniatura: 3, nombre: 'Torre del dragón, 3 de 6', cat: 'detalles', capa: 'encima', w: 2, d: 1, luz: [0.6, 0.68, 0.82], tonos: [GRANATE, OBSIDIANA, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después del barco' },
  { id: 'torre-dragon-miniatura-cuatro', rareza: 'especial', serie: 'dragon', miniatura: 4, nombre: 'Torre del dragón, 4 de 6', cat: 'detalles', capa: 'encima', w: 2, d: 1, luz: [0.6, 0.68, 0.82], tonos: [GRANATE, OBSIDIANA, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después del barco' },
  { id: 'torre-dragon-miniatura-cinco', rareza: 'especial', serie: 'dragon', miniatura: 5, nombre: 'Torre del dragón, 5 de 6', cat: 'detalles', capa: 'encima', w: 2, d: 1, luz: [0.6, 0.68, 0.82], tonos: [GRANATE, OBSIDIANA, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después del barco' },
  { id: 'torre-dragon-miniatura', rareza: 'especial', serie: 'dragon', miniatura: 6, nombre: 'Torre del dragón', cat: 'detalles', capa: 'encima', w: 2, d: 1, luz: [0.6, 0.68, 0.82], tonos: [GRANATE, OBSIDIANA, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después del barco' },
  { id: 'bar-sotano-miniatura-uno', rareza: 'especial', serie: 'bar', miniatura: 1, nombre: 'Bar del sótano, 1 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la torre del dragón' },
  { id: 'bar-sotano-miniatura-dos', rareza: 'especial', serie: 'bar', miniatura: 2, nombre: 'Bar del sótano, 2 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.5, 0.45], tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la torre del dragón' },
  { id: 'bar-sotano-miniatura-tres', rareza: 'especial', serie: 'bar', miniatura: 3, nombre: 'Bar del sótano, 3 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.5, 0.45], tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la torre del dragón' },
  { id: 'bar-sotano-miniatura-cuatro', rareza: 'especial', serie: 'bar', miniatura: 4, nombre: 'Bar del sótano, 4 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.5, 0.45], tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la torre del dragón' },
  { id: 'bar-sotano-miniatura-cinco', rareza: 'especial', serie: 'bar', miniatura: 5, nombre: 'Bar del sótano, 5 de 6', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.5, 0.45], tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la torre del dragón' },
  { id: 'bar-sotano-miniatura', rareza: 'especial', serie: 'bar', miniatura: 6, nombre: 'Bar del sótano', cat: 'detalles', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.5, 0.45], tonos: [GRANATE, AZUL, MUSGO], guino: 'Se monta con las Plumas de las misiones del día, después de la torre del dragón' },
  // 1.195 · La casa de baños de los farolillos, dentro de su pabellón (miniaturaBanos.js y pabellonBanos.js): la colección especial.
  // Cada fase es el pabellón con la casa en esa fase, de suelo y 2 × 2; se elige en el selector y cada pieza cuesta 150 Plumas.
  { id: 'casa-banos-miniatura-uno', rareza: 'especial', serie: 'banos', miniatura: 1, nombre: 'Casa de baños en su pabellón, 1 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.7], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su pabellón con luces' },
  { id: 'casa-banos-miniatura-dos', rareza: 'especial', serie: 'banos', miniatura: 2, nombre: 'Casa de baños en su pabellón, 2 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.7], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su pabellón con luces' },
  { id: 'casa-banos-miniatura-tres', rareza: 'especial', serie: 'banos', miniatura: 3, nombre: 'Casa de baños en su pabellón, 3 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.7], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su pabellón con luces' },
  { id: 'casa-banos-miniatura-cuatro', rareza: 'especial', serie: 'banos', miniatura: 4, nombre: 'Casa de baños en su pabellón, 4 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.7], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su pabellón con luces' },
  { id: 'casa-banos-miniatura-cinco', rareza: 'especial', serie: 'banos', miniatura: 5, nombre: 'Casa de baños en su pabellón, 5 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.7], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su pabellón con luces' },
  { id: 'casa-banos-miniatura', rareza: 'especial', serie: 'banos', miniatura: 6, nombre: 'Casa de baños en su pabellón', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.7], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su pabellón con luces' },
  // 1.196 · Dos especiales más, como la casa de baños (Francisco, 3-12-2026, las cuatro recomendadas y «Sí, adelante»): el duelo en la
  // bruma en su urna de hierro (miniaturaBruma.js) y la arena de la laguna en su cúpula de paneles (miniaturaArena.js). 150 Plumas
  // por pieza; cada fase es el expositor con la miniatura en esa fase, de suelo y 2 × 2
  { id: 'duelo-bruma-miniatura-uno', rareza: 'especial', serie: 'bruma', miniatura: 1, nombre: 'Duelo en la bruma en su urna, 1 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.9], tonos: [URNA_HIERRO, URNA_BRONCE, URNA_PELTRE], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su urna de hierro' },
  { id: 'duelo-bruma-miniatura-dos', rareza: 'especial', serie: 'bruma', miniatura: 2, nombre: 'Duelo en la bruma en su urna, 2 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.9], tonos: [URNA_HIERRO, URNA_BRONCE, URNA_PELTRE], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su urna de hierro' },
  { id: 'duelo-bruma-miniatura-tres', rareza: 'especial', serie: 'bruma', miniatura: 3, nombre: 'Duelo en la bruma en su urna, 3 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.9], tonos: [URNA_HIERRO, URNA_BRONCE, URNA_PELTRE], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su urna de hierro' },
  { id: 'duelo-bruma-miniatura-cuatro', rareza: 'especial', serie: 'bruma', miniatura: 4, nombre: 'Duelo en la bruma en su urna, 4 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.9], tonos: [URNA_HIERRO, URNA_BRONCE, URNA_PELTRE], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su urna de hierro' },
  { id: 'duelo-bruma-miniatura-cinco', rareza: 'especial', serie: 'bruma', miniatura: 5, nombre: 'Duelo en la bruma en su urna, 5 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.9], tonos: [URNA_HIERRO, URNA_BRONCE, URNA_PELTRE], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su urna de hierro' },
  { id: 'duelo-bruma-miniatura', rareza: 'especial', serie: 'bruma', miniatura: 6, nombre: 'Duelo en la bruma en su urna', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.9], tonos: [URNA_HIERRO, URNA_BRONCE, URNA_PELTRE], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su urna de hierro' },
  { id: 'arena-laguna-miniatura-uno', rareza: 'especial', serie: 'arena', miniatura: 1, nombre: 'Arena de la laguna en su cúpula, 1 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.3], tonos: [CUPULA_ACERO, CUPULA_LATON, CUPULA_PIZARRA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su cúpula de paneles' },
  { id: 'arena-laguna-miniatura-dos', rareza: 'especial', serie: 'arena', miniatura: 2, nombre: 'Arena de la laguna en su cúpula, 2 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.3], tonos: [CUPULA_ACERO, CUPULA_LATON, CUPULA_PIZARRA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su cúpula de paneles' },
  { id: 'arena-laguna-miniatura-tres', rareza: 'especial', serie: 'arena', miniatura: 3, nombre: 'Arena de la laguna en su cúpula, 3 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.3], tonos: [CUPULA_ACERO, CUPULA_LATON, CUPULA_PIZARRA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su cúpula de paneles' },
  { id: 'arena-laguna-miniatura-cuatro', rareza: 'especial', serie: 'arena', miniatura: 4, nombre: 'Arena de la laguna en su cúpula, 4 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.3], tonos: [CUPULA_ACERO, CUPULA_LATON, CUPULA_PIZARRA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su cúpula de paneles' },
  { id: 'arena-laguna-miniatura-cinco', rareza: 'especial', serie: 'arena', miniatura: 5, nombre: 'Arena de la laguna en su cúpula, 5 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.3], tonos: [CUPULA_ACERO, CUPULA_LATON, CUPULA_PIZARRA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su cúpula de paneles' },
  { id: 'arena-laguna-miniatura', rareza: 'especial', serie: 'arena', miniatura: 6, nombre: 'Arena de la laguna en su cúpula', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.3], tonos: [CUPULA_ACERO, CUPULA_LATON, CUPULA_PIZARRA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su cúpula de paneles' },
  // 1.199 · «Libo en la bruma», la estatua de coleccionista (miniaturaLibo.js; Francisco, 4-12-2026, al ver el libro nuevo: «Sí me
  // convence»). Como las otras especiales: 150 Plumas por pieza; cada fase es la peana con la estatua en esa fase, de suelo y 2 × 2
  { id: 'libo-bruma-miniatura-uno', rareza: 'especial', serie: 'libo', miniatura: 1, nombre: 'Libo en la bruma sobre su peana, 1 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.5], tonos: [PEANA_PIEDRA, PEANA_LATON, PEANA_BRUMA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene sobre su peana de luz' },
  { id: 'libo-bruma-miniatura-dos', rareza: 'especial', serie: 'libo', miniatura: 2, nombre: 'Libo en la bruma sobre su peana, 2 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.5], tonos: [PEANA_PIEDRA, PEANA_LATON, PEANA_BRUMA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene sobre su peana de luz' },
  { id: 'libo-bruma-miniatura-tres', rareza: 'especial', serie: 'libo', miniatura: 3, nombre: 'Libo en la bruma sobre su peana, 3 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.5], tonos: [PEANA_PIEDRA, PEANA_LATON, PEANA_BRUMA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene sobre su peana de luz' },
  { id: 'libo-bruma-miniatura-cuatro', rareza: 'especial', serie: 'libo', miniatura: 4, nombre: 'Libo en la bruma sobre su peana, 4 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.5], tonos: [PEANA_PIEDRA, PEANA_LATON, PEANA_BRUMA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene sobre su peana de luz' },
  { id: 'libo-bruma-miniatura-cinco', rareza: 'especial', serie: 'libo', miniatura: 5, nombre: 'Libo en la bruma sobre su peana, 5 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.5], tonos: [PEANA_PIEDRA, PEANA_LATON, PEANA_BRUMA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene sobre su peana de luz' },
  { id: 'libo-bruma-miniatura', rareza: 'especial', serie: 'libo', miniatura: 6, nombre: 'Libo en la bruma sobre su peana', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.5], tonos: [PEANA_PIEDRA, PEANA_LATON, PEANA_BRUMA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene sobre su peana de luz' },
  // 1.216 · La botica del palacio, en su vitrina (miniaturaBotica.js; Francisco, 6-12-2026: «inspirada en lo más icónico del anime de
  // Los diarios de la boticaria»; solo el género y el ambiente). Especial, como la casa de baños: 150 Plumas por pieza
  { id: 'botica-palacio-miniatura-uno', rareza: 'especial', serie: 'botica', miniatura: 1, nombre: 'Botica del palacio en su vitrina, 1 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.4], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su vitrina de palacio' },
  { id: 'botica-palacio-miniatura-dos', rareza: 'especial', serie: 'botica', miniatura: 2, nombre: 'Botica del palacio en su vitrina, 2 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.4], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su vitrina de palacio' },
  { id: 'botica-palacio-miniatura-tres', rareza: 'especial', serie: 'botica', miniatura: 3, nombre: 'Botica del palacio en su vitrina, 3 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.4], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su vitrina de palacio' },
  { id: 'botica-palacio-miniatura-cuatro', rareza: 'especial', serie: 'botica', miniatura: 4, nombre: 'Botica del palacio en su vitrina, 4 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.4], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su vitrina de palacio' },
  { id: 'botica-palacio-miniatura-cinco', rareza: 'especial', serie: 'botica', miniatura: 5, nombre: 'Botica del palacio en su vitrina, 5 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.4], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su vitrina de palacio' },
  { id: 'botica-palacio-miniatura', rareza: 'especial', serie: 'botica', miniatura: 6, nombre: 'Botica del palacio en su vitrina', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.4], tonos: [LACA_ROJA, LACA_NEGRA, LACA_MADERA], guino: 'Se elige en los encargos de Celestino y se monta con Plumas: 150 por pieza. Viene en su vitrina de palacio' },
  // 1.244 · «El puente de los jinetes», la serie de socio de LiboPremium+ (miniaturaPuente.js; docs/qa/libopremium.md §2.6): no se
  // monta con Plumas ni se elige; sus piezas llegan con LiboPremium+ (socio_cobrar en 20270212120000_socio_serie.sql)
  { id: 'puente-jinetes-miniatura-uno', rareza: 'especial', serie: 'puente', miniatura: 1, nombre: 'El puente de los jinetes en su expositor, 1 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.6], tonos: [PUENTE_BRONCE, PUENTE_OSCURO, COBRE], guino: 'Serie de socio de LiboPremium+: la primera pieza al unirte y otra cada mes. Viene en su expositor de roca y bronce' },
  { id: 'puente-jinetes-miniatura-dos', rareza: 'especial', serie: 'puente', miniatura: 2, nombre: 'El puente de los jinetes en su expositor, 2 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.6], tonos: [PUENTE_BRONCE, PUENTE_OSCURO, COBRE], guino: 'Serie de socio de LiboPremium+: la primera pieza al unirte y otra cada mes. Viene en su expositor de roca y bronce' },
  { id: 'puente-jinetes-miniatura-tres', rareza: 'especial', serie: 'puente', miniatura: 3, nombre: 'El puente de los jinetes en su expositor, 3 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.6], tonos: [PUENTE_BRONCE, PUENTE_OSCURO, COBRE], guino: 'Serie de socio de LiboPremium+: la primera pieza al unirte y otra cada mes. Viene en su expositor de roca y bronce' },
  { id: 'puente-jinetes-miniatura-cuatro', rareza: 'especial', serie: 'puente', miniatura: 4, nombre: 'El puente de los jinetes en su expositor, 4 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.6], tonos: [PUENTE_BRONCE, PUENTE_OSCURO, COBRE], guino: 'Serie de socio de LiboPremium+: la primera pieza al unirte y otra cada mes. Viene en su expositor de roca y bronce' },
  { id: 'puente-jinetes-miniatura-cinco', rareza: 'especial', serie: 'puente', miniatura: 5, nombre: 'El puente de los jinetes en su expositor, 5 de 6', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.6], tonos: [PUENTE_BRONCE, PUENTE_OSCURO, COBRE], guino: 'Serie de socio de LiboPremium+: la primera pieza al unirte y otra cada mes. Viene en su expositor de roca y bronce' },
  { id: 'puente-jinetes-miniatura', rareza: 'especial', serie: 'puente', miniatura: 6, nombre: 'El puente de los jinetes en su expositor', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.6], tonos: [PUENTE_BRONCE, PUENTE_OSCURO, COBRE], guino: 'Serie de socio de LiboPremium+: la primera pieza al unirte y otra cada mes. Viene en su expositor de roca y bronce' },
  // ── 1.201 · La primera miniatura única (miniaturaMaestro.js; Francisco, 4-12-2026): no se monta con Plumas ni se elige, se gana
  // con la segunda obra de tu piso (OBRAS en room.js; piso_obra en 20270116120000_maestro_y_alumno.sql). Entera, sobre su peana
  { id: 'maestro-miniatura', rareza: 'especial', nombre: 'El maestro y el alumno', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.5], tonos: [PEANA_PIEDRA], guino: 'Miniatura única: no se monta con Plumas, se gana con la segunda obra de tu piso. Don Celestino y Libo, sacando bíceps sobre su peana de piedra' },
  // ── 1.209 · La miniatura del calendario de visitas (miniaturaBosque.js; Francisco, 5-12-2026: «Que la recompensa final del login sea
  // una miniatura de una pelicula iconica»; eligió «Bosque bajo la lluvia»): única, se gana con la visita 28 (calendario.js)
  { id: 'bosque-miniatura', rareza: 'especial', nombre: 'Bosque bajo la lluvia', cat: 'detalles', capa: 'suelo', w: 2, d: 2, luz: [1, 1, 1.5], tonos: [PEANA_MUSGO], guino: 'Miniatura única: no se monta con Plumas, se gana con la visita 28 de tu calendario. Una parada de autobús en el bosque, de noche y con lluvia, y un gran espíritu peludo esperando bajo un paraguas' },
  // ── 1.212 · La planta perfecta de tu huerto (huerto.js; Francisco, 6-12-2026: «la puedas traspasar a tu hogar»): sale 1 de cada 5
  // con tres estrellas, y al llevarla de la terracita a tu piso llega aquí. Especial: no se compra, ni se regala ni se recicla
  { id: 'planta-perfecta-albahaca', rareza: 'especial', nombre: 'Albahaca perfecta', cat: 'plantas', capa: 'suelo', w: 1, d: 1, tonos: [TERRACOTA], guino: 'De tu huerto: salió perfecta y la trajiste de la terracita. El día que la trajiste, leer te dio el doble' },
  { id: 'planta-perfecta-fresas', rareza: 'especial', nombre: 'Fresas perfectas', cat: 'plantas', capa: 'suelo', w: 1, d: 1, tonos: [TERRACOTA], guino: 'De tu huerto: salieron perfectas y las trajiste de la terracita. El día que las trajiste, leer te dio el doble' },
  { id: 'planta-perfecta-girasol', rareza: 'especial', nombre: 'Girasol perfecto', cat: 'plantas', capa: 'suelo', w: 1, d: 1, tonos: [TERRACOTA], guino: 'De tu huerto: salió perfecto y lo trajiste de la terracita. El día que lo trajiste, leer te dio el doble' },
  // 1.213 · Las de los sobres de don Celestino (20270124120000_huerto_cosecha_herbario.sql)
  { id: 'planta-perfecta-menta', rareza: 'especial', nombre: 'Menta perfecta', cat: 'plantas', capa: 'suelo', w: 1, d: 1, tonos: [TERRACOTA], guino: 'De tu huerto: salió perfecta y la trajiste de la terracita. El día que la trajiste, leer te dio el doble' },
  { id: 'planta-perfecta-tomatitos', rareza: 'especial', nombre: 'Tomatitos perfectos', cat: 'plantas', capa: 'suelo', w: 1, d: 1, tonos: [TERRACOTA], guino: 'De tu huerto: salieron perfectos y los trajiste de la terracita. El día que los trajiste, leer te dio el doble' },
  // ── 1.214 · El ramito del huerto (huerto.js, ramitoForma.js; 20270125120000_huerto_sobres_ramitos.sql): cosechar entera guarda
  // uno, y se regala uno al día a un amigo o a un vecino; a quien lo recibe le llega envuelto. Especial: no se compra ni se recicla
  { id: 'ramito-albahaca', rareza: 'especial', nombre: 'Ramito de albahaca', cat: 'plantas', capa: 'encima', w: 1, d: 1, tonos: [CREMA], guino: 'De un huerto amigo: llegó envuelto, en su jarrito de loza con el cordel. Salió de una planta cosechada entera' },
  { id: 'ramito-fresas', rareza: 'especial', nombre: 'Ramito de fresas', cat: 'plantas', capa: 'encima', w: 1, d: 1, tonos: [CREMA], guino: 'De un huerto amigo: llegó envuelto, en su jarrito de loza con el cordel. Salió de una planta cosechada entera' },
  { id: 'ramito-girasol', rareza: 'especial', nombre: 'Ramito de girasoles', cat: 'plantas', capa: 'encima', w: 1, d: 1, tonos: [CREMA], guino: 'De un huerto amigo: llegó envuelto, en su jarrito de loza con el cordel. Salió de una planta cosechada entera' },
  { id: 'ramito-menta', rareza: 'especial', nombre: 'Ramito de menta', cat: 'plantas', capa: 'encima', w: 1, d: 1, tonos: [CREMA], guino: 'De un huerto amigo: llegó envuelto, en su jarrito de loza con el cordel. Salió de una planta cosechada entera' },
  { id: 'ramito-tomatitos', rareza: 'especial', nombre: 'Ramito de tomatitos', cat: 'plantas', capa: 'encima', w: 1, d: 1, tonos: [CREMA], guino: 'De un huerto amigo: llegó envuelto, en su jarrito de loza con el cordel. Salió de una planta cosechada entera' },
  { id: 'ramito-lavanda', rareza: 'especial', nombre: 'Ramito de lavanda', cat: 'plantas', capa: 'encima', w: 1, d: 1, tonos: [CREMA], guino: 'De un huerto amigo: llegó envuelto, en su jarrito de loza con el cordel. Salió de una planta cosechada entera' },
  { id: 'planta-perfecta-lavanda', rareza: 'especial', nombre: 'Lavanda perfecta', cat: 'plantas', capa: 'suelo', w: 1, d: 1, tonos: [TERRACOTA], guino: 'De tu huerto: salió perfecta y la trajiste de la terracita. El día que la trajiste, leer te dio el doble' },
  // ── 1.172 · Las vitrinas de las miniaturas (vitrinaMiniaturas.js): enseñan solas todas tus miniaturas. La de cristal llega gratis con tu
  //    primera pieza (especial); el aparador y la torre se compran en el almacén ──
  { id: 'vitrina-miniaturas', rareza: 'especial', nombre: 'Vitrina de miniaturas', cat: 'mesas', capa: 'suelo', w: 2, d: 1, tonos: [NOGAL, MADERA, CREMA], guino: 'Llega con tu primera miniatura y las enseña todas' },
  { id: 'aparador-miniaturas', expositor: true, rareza: 'poco-comun', nombre: 'Aparador de miniaturas', cat: 'mesas', capa: 'suelo', w: 3, d: 1, tonos: [NOGAL, MADERA, SALVIA], guino: 'Tus miniaturas en fila, bajo cristal' },
  { id: 'torre-miniaturas', expositor: true, rareza: 'poco-comun', nombre: 'Torre de miniaturas', cat: 'mesas', capa: 'suelo', w: 1, d: 1, tonos: [NOGAL, MADERA_CLARA, CREMA], guino: 'Tus miniaturas, una sobre otra' },

  // ── La caja del casino (1.80, `casino: true`): se cambian por fichas, se tienen una vez y no salen en sobres. Los
  // muebles son premios (rareza 'especial') con efectos; los `vivo` llevan encima algo animado (misticos.js). El conejo
  // es un legendario que te acompaña ──
  { id: 'neon-veintiuna', rareza: 'especial', casino: true, nombre: 'Rótulo de neón «21»', cat: 'pared', capa: 'pared', w: 2, luz: [1, 0.3, 2.95], tonos: [[255, 112, 170]], guino: 'De la caja del casino del Gran Hotel' },
  { id: 'mesa-tapete', rareza: 'especial', casino: true, vivo: true, nombre: 'Mesa de tapete verde', cat: 'mesas', capa: 'suelo', w: 2, d: 1, sup: 0.95, tonos: [[44, 122, 78]], guino: 'De la caja del casino del Gran Hotel' },
  { id: 'gramola', rareza: 'especial', casino: true, vivo: true, nombre: 'Gramola', cat: 'detalles', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.6, 1.2], tonos: [[110, 58, 40]], guino: 'De la caja del casino del Gran Hotel' },
  { id: 'conejo-chistera', rareza: 'legendario', compania: true, casino: true, nombre: 'Conejo de la chistera', cat: 'misticos', capa: 'suelo', w: 1, d: 1, tonos: [OBSIDIANA], guino: 'De la caja del casino del Gran Hotel' },
  // 1.112 (docs/qa/casino-3d.md §4): la alfombra de la caja y el baúl de las chisteras (este, con sellos de partidas perfectas)
  { id: 'alfombra-rombos', rareza: 'especial', casino: true, nombre: 'Alfombra de rombos dorados', cat: 'alfombras', capa: 'alfombra', w: 3, d: 2, tonos: [[104, 24, 42]], guino: 'De la caja del casino del Gran Hotel' },
  { id: 'baul-mago', rareza: 'especial', casino: true, nombre: 'Baúl de mago', cat: 'mesas', capa: 'suelo', w: 2, d: 1, sup: 0.88, tonos: [[50, 42, 100]], guino: 'De las tres chisteras del casino' },

  // ── La pared de la Lonja (1.86): la gaviota, que como el conejo no sale en sobres (por eso `casino`) ──
  { id: 'gaviota-puerto', rareza: 'legendario', compania: true, casino: true, nombre: 'Gaviota del puerto', cat: 'misticos', capa: 'suelo', w: 1, d: 1, tonos: [OBSIDIANA], guino: 'De la pared de premios de la Lonja' },

  // ── Las placas de los talleres (1.86, talleres.js): premios, como la de la suite ──
  { id: 'placa-ebanisteria', rareza: 'especial', nombre: 'Placa de Ebanistería Marín', cat: 'pared', capa: 'pared', w: 1, tonos: [[132, 84, 48]], guino: 'Por completar Ebanistería Marín' },
  { id: 'placa-tapiceria', rareza: 'especial', nombre: 'Placa de Tapicerías La Bahía', cat: 'pared', capa: 'pared', w: 1, tonos: [[176, 92, 84]], guino: 'Por completar Tapicerías La Bahía' },
  { id: 'placa-faro', rareza: 'especial', nombre: 'Placa de Lámparas del Faro', cat: 'pared', capa: 'pared', w: 1, tonos: [[214, 164, 72]], guino: 'Por completar Lámparas del Faro' },
  { id: 'placa-vivero', rareza: 'especial', nombre: 'Placa de Vivero del Muelle', cat: 'pared', capa: 'pared', w: 1, tonos: [[86, 128, 88]], guino: 'Por completar Vivero del Muelle' },
  { id: 'placa-almoneda', rareza: 'especial', nombre: 'Placa de Almoneda del Capitán', cat: 'pared', capa: 'pared', w: 1, tonos: [[70, 96, 132]], guino: 'Por completar Almoneda del Capitán' },
  { id: 'placa-menaje', rareza: 'especial', nombre: 'Placa de Menaje Las Dos Anclas', cat: 'pared', capa: 'pared', w: 1, tonos: [[122, 92, 140]], guino: 'Por completar Menaje Las Dos Anclas' },
  { id: 'placa-heroes', rareza: 'especial', nombre: 'Placa de Capa y Antifaz', cat: 'pared', capa: 'pared', w: 1, tonos: [[168, 44, 52]], guino: 'Por completar Capa y Antifaz' },
  { id: 'placa-lumbre', rareza: 'especial', nombre: 'Placa de Lumbre y Lana', cat: 'pared', capa: 'pared', w: 1, tonos: [[150, 56, 46]], guino: 'Por completar Lumbre y Lana' },
  { id: 'placa-invernadero', rareza: 'especial', nombre: 'Placa de Cristal y Helecho', cat: 'pared', capa: 'pared', w: 1, tonos: [[92, 134, 104]], guino: 'Por completar Cristal y Helecho' },
  { id: 'placa-octubre', rareza: 'especial', nombre: 'Placa de la Buhardilla de Octubre', cat: 'pared', capa: 'pared', w: 1, tonos: [[206, 128, 52]], guino: 'Por completar la Buhardilla de Octubre' },
  { id: 'placa-medianoche', rareza: 'especial', nombre: 'Placa de Medianoche', cat: 'pared', capa: 'pared', w: 1, tonos: [[96, 58, 120]], guino: 'Por completar la colección Medianoche' },
  { id: 'placa-abuela', rareza: 'especial', nombre: 'Placa del rincón de la abuela', cat: 'pared', capa: 'pared', w: 1, tonos: [[168, 104, 112]], guino: 'Por completar El rincón de la abuela' },
  { id: 'placa-escritor', rareza: 'especial', nombre: 'Placa del estudio del escritor', cat: 'pared', capa: 'pared', w: 1, tonos: [[52, 96, 74]], guino: 'Por completar el Estudio del escritor' },

  // ── La colección de superhéroes (1.101, encargo de Francisco del 9-11-2026): la primera habitación temática del Almacén
  // del Puerto. Muebles originales del género (capas, antifaces, viñetas, focos y rayos), nunca personajes, emblemas ni logos.
  // Son del taller «Capa y Antifaz» (talleres.js) ──
  { id: 'sillon-capa', coleccion: 'heroes', rareza: 'poco-comun', nombre: 'Sillón de la capa', cat: 'asientos', capa: 'suelo', w: 2, d: 2, tonos: [AZUL, GRANATE, PIZARRA] },
  { id: 'estanteria-comics', coleccion: 'heroes', nombre: 'Expositor de cómics', cat: 'mesas', capa: 'suelo', w: 2, d: 1, tonos: [MADERA, NEGRO, AZUL] },
  { id: 'foco-heroe', coleccion: 'heroes', rareza: 'poco-comun', nombre: 'Foco de la señal', cat: 'luz', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.85, 1.4], tonos: [HIERRO, GRANATE, ORO] },
  { id: 'maniqui-capa', coleccion: 'heroes', rareza: 'poco-comun', nombre: 'Maniquí con capa', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [AZUL, GRANATE, MUSGO] },
  { id: 'cartel-vinetas', coleccion: 'heroes', nombre: 'Lámina de viñetas', cat: 'pared', capa: 'pared', w: 2, tonos: [NEGRO, GRANATE, AZUL] },
  { id: 'neon-rayo', coleccion: 'heroes', rareza: 'poco-comun', nombre: 'Neón del rayo', cat: 'pared', capa: 'pared', w: 1, luz: [0.5, 0.3, 2.7], tonos: [[250, 206, 80], [110, 210, 240], [240, 110, 150]] },

  // ── Las colecciones del ala nueva del almacén (1.149, encargo de Francisco del 26-11-2026: «sets de muebles nuevos, lo más
  // acogedores y atractivos que puedas, y una colección extra premium»). Una habitación montada por colección, con su paleta y
  // su luz; formas en furnitureColecciones.js. Como Capa y Antifaz, son habitaciones especiales: al doble y sin rebajas ──
  // «Lumbre y Lana»: junto al fuego
  { id: 'hogar-ladrillo', coleccion: 'lumbre', rareza: 'poco-comun', nombre: 'Chimenea de ladrillo', cat: 'luz', capa: 'suelo', w: 2, d: 1, luz: [1, 0.75, 0.5], tonos: [[156, 72, 54], [196, 180, 156], [92, 92, 100]] },
  { id: 'orejero', coleccion: 'lumbre', rareza: 'poco-comun', nombre: 'Butacón orejero', cat: 'asientos', capa: 'suelo', w: 2, d: 2, tonos: [GRANATE, MUSGO, MOSTAZA] },
  { id: 'lenero', coleccion: 'lumbre', nombre: 'Leñero de forja', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [HIERRO, BRONCE, NOGAL] },
  { id: 'alfombra-escocesa', coleccion: 'lumbre', nombre: 'Alfombra de cuadros', cat: 'alfombras', capa: 'alfombra', w: 3, d: 2, tonos: [GRANATE, MUSGO, AZUL] },
  { id: 'lamina-nevada', coleccion: 'lumbre', nombre: 'Lámina de la cabaña nevada', cat: 'pared', capa: 'pared', w: 2, tonos: [NOGAL, MADERA, CREMA] },
  // «Cristal y Helecho»: el invernadero
  { id: 'banco-forja', coleccion: 'invernadero', rareza: 'poco-comun', nombre: 'Banco de forja', cat: 'asientos', capa: 'suelo', w: 2, d: 1, tonos: [SALVIA, ROSA, MOSTAZA] },
  { id: 'escalera-macetas', coleccion: 'invernadero', rareza: 'poco-comun', nombre: 'Escalera de macetas', cat: 'plantas', capa: 'suelo', w: 2, d: 1, tonos: [MADERA_CLARA, [228, 224, 212], SALVIA] },
  { id: 'limonero', coleccion: 'invernadero', nombre: 'Limonero en maceta', cat: 'plantas', capa: 'suelo', w: 1, d: 1, tonos: [TERRACOTA, CREMA, AZUL] },
  { id: 'lampara-jaula', coleccion: 'invernadero', nombre: 'Farol de jaula', cat: 'luz', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.5, 1.4], tonos: [[228, 224, 212], ORO, HIERRO] },
  { id: 'ventanal-invernadero', coleccion: 'invernadero', rareza: 'poco-comun', nombre: 'Ventanal del invernadero', cat: 'pared', capa: 'pared', w: 2, luz: [1, 0.3, 2.2], tonos: [[236, 232, 220], SALVIA, HIERRO] },
  // «Buhardilla de Octubre»: el otoño bajo el tejado
  { id: 'nido-lectura', coleccion: 'octubre', rareza: 'poco-comun', nombre: 'Nido de lectura', cat: 'asientos', capa: 'suelo', w: 2, d: 2, luz: [1, 0.3, 1.9], tonos: [MOSTAZA, TERRACOTA, SALVIA] },
  { id: 'escalera-mantas', coleccion: 'octubre', nombre: 'Escalera de mantas', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [MADERA_CLARA, MADERA, NOGAL] },
  { id: 'calabazas', coleccion: 'octubre', nombre: 'Caja de calabazas', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [[222, 128, 52], [204, 158, 70], [178, 70, 46]] },
  { id: 'lampara-seta', coleccion: 'octubre', rareza: 'poco-comun', nombre: 'Lámpara de seta', cat: 'luz', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.5, 1.0], tonos: [[190, 70, 52], CREMA, MOSTAZA] },
  { id: 'guirnalda-hojas', coleccion: 'octubre', nombre: 'Guirnalda de hojas', cat: 'pared', capa: 'pared', w: 3, luz: [1.5, 0.3, 2.85], tonos: [[204, 158, 70], [178, 70, 46], [150, 104, 70]] },
  // «Medianoche», la colección premium (`premium`): la ve todo el mundo; su precio, muy alto, está en economy.js (PREMIUM)
  { id: 'chester-terciopelo', coleccion: 'medianoche', premium: true, rareza: 'raro', nombre: 'Chéster de terciopelo', cat: 'asientos', capa: 'suelo', w: 3, d: 2, tonos: [[96, 40, 70], [118, 30, 44], [34, 72, 58]] },
  { id: 'biblioteca-escalera', coleccion: 'medianoche', premium: true, rareza: 'raro', nombre: 'Biblioteca con escalera', cat: 'mesas', capa: 'suelo', w: 2, d: 1, luz: [1, 0.95, 3.2], tonos: [[74, 46, 32], [42, 36, 44], [34, 72, 58]] },
  { id: 'candelabro-pie', coleccion: 'medianoche', premium: true, rareza: 'raro', nombre: 'Candelabro de pie', cat: 'luz', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.5, 2.2], tonos: [[196, 156, 76], PLATA, [70, 64, 70]] },
  { id: 'globo-celeste', coleccion: 'medianoche', premium: true, rareza: 'raro', nombre: 'Globo celeste', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [[40, 48, 92], [96, 40, 70], [34, 72, 58]] },
  { id: 'vidriera-luna', coleccion: 'medianoche', premium: true, rareza: 'raro', nombre: 'Vidriera de la luna', cat: 'pared', capa: 'pared', w: 2, luz: [1, 0.3, 2.3], tonos: [[176, 166, 150], NOGAL, PIZARRA] },

  // ── 1.222 · Las colecciones nuevas del ala (Francisco, 7-12-2026): «El rincón de la abuela» (con la mecedora y la radio de arriba, rehechas)
  // y «El estudio del escritor». Formas en furnitureColecciones2.js. Habitaciones especiales: al doble y sin rebajas ──
  { id: 'costurero', coleccion: 'abuela', nombre: 'Costurero', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [NOGAL, MADERA, [150, 170, 150]] },
  { id: 'aparador-puntillas', coleccion: 'abuela', rareza: 'poco-comun', nombre: 'Aparador con puntilla', cat: 'mesas', capa: 'suelo', w: 2, d: 1, sup: 1.4, tonos: [NOGAL, MADERA, [176, 190, 170]] },
  { id: 'reloj-cuco', coleccion: 'abuela', nombre: 'Reloj de cuco', cat: 'pared', capa: 'pared', w: 1, tonos: [NOGAL, MADERA, [80, 60, 46]] },
  { id: 'secreter-persiana', coleccion: 'escritor', rareza: 'poco-comun', nombre: 'Secreter de persiana', cat: 'mesas', capa: 'suelo', w: 2, d: 1, sup: 1.22, tonos: [NOGAL, MADERA, [104, 52, 40]] },
  { id: 'maquina-escribir', coleccion: 'escritor', rareza: 'poco-comun', nombre: 'Máquina de escribir', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [NEGRO, [104, 150, 136], GRANATE] },
  { id: 'lampara-banquero', coleccion: 'escritor', nombre: 'Lámpara de banquero', cat: 'luz', capa: 'encima', w: 1, d: 1, luz: [0.5, 0.68, 0.58], tonos: [[40, 110, 70], [196, 140, 52], [50, 80, 130]] },
  { id: 'corcho-ideas', coleccion: 'escritor', nombre: 'Corcho de ideas', cat: 'pared', capa: 'pared', w: 2, tonos: [MADERA, NOGAL, NEGRO] },
  { id: 'papelera-mimbre', coleccion: 'escritor', nombre: 'Papelera de mimbre', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [[206, 170, 110], MADERA_CLARA, [150, 104, 70]] },

  // ── 1.219 · Otras mesitas y otras estanterías para tu rincón de lectura (variantesLectura.js): ocho en el almacén, a su precio, y
  // cuatro que regalan las obras. `rol`: de qué hacen (esenciales.js) ──
  ...FICHAS_LECTURA,

  // ── La lata de los garbanzos (1.82): premios humildes, con las mismas reglas que los de la caja ──
  { id: 'tarro-garbanzos', rareza: 'especial', casino: true, nombre: 'Tarro de garbanzos', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [[222, 186, 118]], guino: 'De la lata de los garbanzos del casino' },
  { id: 'baraja-naipes', rareza: 'especial', casino: true, nombre: 'Baraja de naipes', cat: 'detalles', capa: 'encima', w: 1, d: 1, tonos: [[122, 30, 44]], guino: 'De la lata de los garbanzos del casino' },
  { id: 'taburete-barra', rareza: 'especial', casino: true, nombre: 'Taburete de barra', cat: 'asientos', capa: 'suelo', w: 1, d: 1, tonos: [[122, 30, 44]], guino: 'De la lata de los garbanzos del casino' },

  // ── La ruleta de premios del casino (1.109, hotel/ruleta.js): premios con las mismas reglas que los de la caja (`ruleta`:
  // salen en la ruleta de la semana). El reloj es la casilla rara ──
  { id: 'lampara-flecos', rareza: 'especial', casino: true, ruleta: true, nombre: 'Lámpara de flecos', cat: 'luz', capa: 'suelo', w: 1, d: 1, luz: [0.5, 0.5, 2.5], tonos: [[150, 40, 62]], guino: 'De la ruleta del casino del Gran Hotel' },
  { id: 'ruleta-sobremesa', rareza: 'especial', casino: true, ruleta: true, nombre: 'Ruleta de sobremesa', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [[118, 70, 46]], guino: 'De la ruleta del casino del Gran Hotel' },
  { id: 'reloj-deco', rareza: 'especial', casino: true, ruleta: true, nombre: 'Reloj de pie art déco', cat: 'detalles', capa: 'suelo', w: 1, d: 1, tonos: [[84, 50, 40]], guino: 'De la ruleta del casino del Gran Hotel' },
  // La casilla más rara: un compañero legendario que te acompaña a todas partes, como el conejo y la gaviota
  { id: 'mapache-crupier', rareza: 'legendario', compania: true, casino: true, ruleta: true, nombre: 'Mapache crupier', cat: 'misticos', capa: 'suelo', w: 1, d: 1, tonos: [OBSIDIANA], guino: 'La casilla más rara de la ruleta del casino' },
];

/** Los premios (rareza 'especial'): no se compran, no salen en sobres y no se regalan ni se reciclan. */
export const isEspecial = (c) => c?.rareza === 'especial';

/** Si un mueble es místico (de los que se colocan o de los que acompañan). */
export const isMistico = (c) => c?.rareza === 'mistico' || c?.rareza === 'legendario';
/** Los legendarios: te acompañan, no se colocan. */
export const COMPANEROS = CATALOG.filter((c) => c.compania);
/**
 * 1.250 · Los compañeros de antes, dibujados planos, que ya no salen en tu piso (Francisco, 13-12-2026: «salen todavía los
 * compañeros mascotas que ya no estan en la app»): tampoco en tu perfil, la calle ni la sala de lectura. Solo se ocultan: quien los
 * tiene los conserva. Los del casino y el puerto (premios que se ganan hoy) se quedan.
 */
export const COMPANEROS_OCULTOS = new Set(['dragoncillo', 'zorro-bruma', 'cinta-tormenta']);
export const companeroVisible = (id) => (id && !COMPANEROS_OCULTOS.has(id) ? id : null);

// Piezas de un laboratorio: se encuentran por su id, pero no están en el catálogo que se vende ni en el del servidor
const EXTRA = new Map();
export const registerCatalogItem = (item) => EXTRA.set(item.id, item);
export const catalogItem = (id) => CATALOG.find((c) => c.id === id) ?? EXTRA.get(id) ?? null;
export const setOf = (id) => SETS.find((s) => s.id === id) ?? null;

/** Colores de pared y suelo que se pueden elegir. */
export const PAREDES = [
  { id: 'yeso', nombre: 'Yeso cálido', color: [226, 204, 178] },
  { id: 'salvia', nombre: 'Salvia', color: [170, 184, 154] },
  { id: 'rosa', nombre: 'Rosa palo', color: [222, 186, 176] },
  { id: 'noche', nombre: 'Azul noche', color: [96, 108, 132] },
  // 1.218 · Dos colores más, que se compran en el almacén (30 Libocoins cada uno)
  { id: 'terracota', nombre: 'Terracota', color: [196, 132, 104], precio: 30 },
  { id: 'botella', nombre: 'Verde botella', color: [72, 104, 84], precio: 30 },
];

/**
 * 1.218 · Los revestimientos de pared, que tiñe el color elegido (el dibujo, en pisoLab/revestimientos.js). `precio` en
 * Libocoins, los del almacén; `hito`, los que regala la hucha a mitad de cada paso de la escalera (no se venden).
 */
export const REVESTIMIENTOS = Object.freeze([
  { id: 'liso', nombre: 'Liso', precio: 0 },
  { id: 'rayas', nombre: 'Papel de rayas', precio: 60 },
  { id: 'ramitos', nombre: 'Papel de ramitos', precio: 90 },
  { id: 'friso', nombre: 'Friso de madera', precio: 120 },
  { id: 'ladrillo', nombre: 'Ladrillo visto', precio: 150 },
  { id: 'azulejo', nombre: 'Zócalo de azulejo hidráulico', precio: 150 },
  { id: 'mapas', nombre: 'Papel de mapas antiguos', hito: 1 },
  { id: 'biblioteca', nombre: 'Paneles de biblioteca', hito: 2 },
  { id: 'estrellas', nombre: 'Papel de estrellas', hito: 3 },
  { id: 'terciopelo', nombre: 'Terciopelo con cenefa dorada', hito: 4 },
  { id: 'mural', nombre: 'Mural del puerto al atardecer', hito: 5 },
]);

export const SUELOS = [
  { id: 'tablas', nombre: 'Tablas de madera' },
  { id: 'damero', nombre: 'Baldosa en damero' },
  { id: 'barro', nombre: 'Barro cocido' },
  // Suelos nuevos, a juego con las paredes: se compran una vez en el muestrario del almacén, con todos sus tonos (suelos.js)
  { id: 'encalada', nombre: 'Tablas encaladas', precio: 60 },
  { id: 'nogal', nombre: 'Tarima de nogal', precio: 90 },
  { id: 'hexagonal', nombre: 'Barro hexagonal', precio: 100 },
  { id: 'espiga', nombre: 'Parquet en espiga', precio: 120 },
  { id: 'terrazo', nombre: 'Terrazo', precio: 120 },
  { id: 'hidraulico', nombre: 'Mosaico hidráulico', precio: 150 },
];

/** Sellos que se pueden dejar en el buzón de un vecino: frases cerradas, sin texto libre (no hace falta moderar). */
export const SELLOS = [
  { id: 'acogedor', texto: 'Qué acogedor' },
  { id: 'estanteria', texto: 'Menuda estantería' },
  { id: 'plantas', texto: 'Me encantan tus plantas' },
  { id: 'luz', texto: 'Qué buena luz' },
];

// Las frases del libro de visitas (1.71, §71): sin texto libre; las mismas que piso_firmas() en el servidor
export const FIRMAS = [
  { id: 'saludo', texto: 'Pasé a saludar' },
  { id: 'leer', texto: 'Me quedaría aquí a leer' },
  { id: 'luz', texto: 'Qué luz tan bonita' },
  { id: 'cafe', texto: 'Otro día traigo café' },
  { id: 'pronto', texto: 'Vuelvo pronto' },
  { id: 'gracias', texto: 'Gracias por abrirme' },
];
