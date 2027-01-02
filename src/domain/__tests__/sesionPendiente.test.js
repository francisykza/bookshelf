import { afterEach, beforeEach, it, expect, vi } from 'vitest';
import { claveSesion, recuperar, persistir, restaurar } from '../sesionPendiente';
const data = { owner: 'uno', sessionId: 's-1', cycle: null, id: 'a', started: 1234, time: 20, left: 480000, day: '2026-12-29', goal: 195, percent: false };
const book = { id: 'a', status: 'reading' };
const base = { phase: 'focus', running: false, left: 1500000, endAt: 0 };
beforeEach(() => {
  const store = new Map();
  vi.stubGlobal('localStorage', { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) });
  persistir(data);
});
afterEach(() => vi.unstubAllGlobals());
it('aísla cuentas, relecturas y sesiones ya registradas', () => {
  expect(recuperar('uno', [book], [])).toMatchObject(data);
  expect(recuperar('dos', [book], [])).toBeNull();
  expect(recuperar('uno', [{ ...book, startedAt: 555 }], [])).toBeNull();
  expect(recuperar('uno', [book], [{ id: 's-1' }])).toBeNull();
  expect(recuperar('uno', [{ ...book, pausedAt: 123 }], [])).toBeNull();
});
it('no borra otra sesión ni recupera datos dañados', () => {
  persistir({ ...data, sessionId: 's-2' }, true);
  expect(recuperar('uno', [book], [])).toMatchObject(data);
  persistir({ ...data, left: -1 });
  expect(recuperar('uno', [book], [])).toBeNull();
  localStorage.setItem(claveSesion('uno'), '{');
  expect(recuperar('uno', [book], [])).toBeNull();
  vi.stubGlobal('localStorage', null);
  expect(persistir(data)).toBe(false);
});
it('resta solo el tiempo leído y respeta otros temporizadores', () => {
  const at = 90000000;
  const active = restaurar(base, data, at, false);
  expect(active.endAt).toBe(at + 480000);
  expect(restaurar(active, data, at, false)).toBe(active);
  expect(restaurar(base, data, at, true).guide.minutes).toBe(12);
  expect(restaurar(base, { ...data, finished: true }, at, false).guide.minutes).toBe(12);
});

it('recupera un rato libre sin inventar una meta y exige la marca de lectura libre', () => {
  persistir({ ...data, goal: null });
  expect(recuperar('uno', [book], [])).toBeNull();
  persistir({ ...data, goal: null, libre: true });
  const libre = recuperar('uno', [book], []);
  expect(libre).toMatchObject({ goal: null, libre: true });
  expect(restaurar(base, libre, 100000, true).guide).toMatchObject({ libre: true, minutes: 12 });
  expect(recuperar('otra', [book], [])).toBeNull();
});

it('recupera las ampliaciones dentro de la misma sesión y rechaza duraciones incoherentes', () => {
  persistir({ ...data, time: 25, extra: 5, left: 348000 });
  const guardada = recuperar('uno', [book], []);
  const t = restaurar(base, guardada, 10000000, false);
  expect(t).toMatchObject({ custom: 1500000, left: 348000, guide: { sessionId: 's-1', extra: 5 } });
  expect(restaurar(base, guardada, 10000000, true).guide.minutes).toBe(19);
  for (const extra of [undefined, -5, 1, '5', 20]) {
    persistir({ ...data, time: 25, extra });
    expect(recuperar('uno', [book], [])).toBeNull();
  }
});
