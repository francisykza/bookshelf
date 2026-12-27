import { cycles, finishDay } from './monthSummary';
import { esEjemplo } from './ejemplos';

export const estrellas = ['El comienzo', 'Mi refugio', 'En compañía', 'Una sorpresa', 'Un regreso', 'Imborrable'];
export const preguntas = [
  '¿Qué libro te hizo querer leer más?',
  '¿A qué libro vuelves cuando necesitas calma?',
  '¿Qué libro te une a alguien?',
  '¿Qué lectura te sorprendió?',
  '¿Cuál te devolvió las ganas de leer?',
  '¿Qué historia sigue contigo?',
];

// Un libro, una estrella, aunque ya esté en una relectura. No asignar fechas ficticias.
export function librosDelCielo(books, today) {
  const eligible = new Map();
  for (const book of books) {
    if (esEjemplo(book)) continue;
    const dates = cycles(book)
      .map(finishDay)
      .filter((d) => !d || d <= today);
    if (dates.length) eligible.set(book.id, { book, date: dates.filter(Boolean).sort().at(-1) });
  }
  return eligible;
}

export function mapaPrivado(saved, eligible) {
  const used = new Set();
  return estrellas.map((_, k) => {
    const id = saved?.slots?.[k];
    if (!eligible.has(id) || used.has(id)) return null;
    used.add(id);
    return id;
  });
}
export function recuerdo(saved, id) {
  const value = saved?.notes?.[id];
  return typeof value === 'string' ? value.slice(0, 240) : '';
}
export function asignarEstrella(saved, slots, index, id, text) {
  const next = slots.slice();
  if (id != null && next.some((value, k) => k !== index && value === id)) return saved;
  next[index] = id;
  const notes = { ...saved?.notes };
  if (id != null) {
    const note = text.trim().slice(0, 240);
    if (note) notes[id] = note;
    else delete notes[id];
  }
  return { slots: next, notes };
}

export function sinEstrella(settings, id) {
  const saved = settings?.constellation;
  if (!saved) return settings;
  const notes = { ...saved.notes };
  delete notes[id];
  const slots = estrellas.map((_, k) => (saved.slots?.[k] === id ? null : (saved.slots?.[k] ?? null)));
  return { ...settings, constellation: { slots, notes } };
}
