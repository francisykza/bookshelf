import { it, expect } from 'vitest';
import { disponible, iniciarRato, terminarRato, restante } from '../ratoCronometrado';
const base = { phase: 'focus', running: false, left: 1500000, endAt: 0 };
const detail = { time: 20, id: 'a' };
it('no sustituye otro temporizador, una pausa ni un descanso', () => {
  for (const patch of [{ running: true }, { endAt: 100 }, { phase: 'break' }, { custom: 5000 }]) {
    const t = { ...base, ...patch };
    expect(disponible(t)).toBe(false);
    expect(iniciarRato(t, detail, 100)).toBe(t);
  }
});
it('mantiene libro y duración, descuenta pausas y trunca segundos incompletos', () => {
  const t = iniciarRato(base, detail, 1000);
  const p = { ...t, running: false, left: restante(t, 131000) };
  expect(restante(p, 999999)).toBe(1070000);
  const r = { ...p, running: true, endAt: 999999 + p.left };
  const fin = terminarRato(r, 1059999);
  expect(fin.guide).toMatchObject({ id: 'a', minutes: 3, finished: true });
  expect(terminarRato(fin, 10000000)).toBe(fin);
});
it('limita el tiempo al volver de segundo plano y no inventa un minuto', () => {
  const t = iniciarRato(base, detail, 1000);
  expect(terminarRato(t, 30000).guide.minutes).toBe(0);
  expect(terminarRato(t, 9900000).guide.minutes).toBe(20);
  expect(restante(t, 0)).toBe(t.custom);
});
