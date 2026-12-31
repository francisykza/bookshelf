import { expect, it, vi, afterEach } from 'vitest';
import { primeraVuelta } from '../vuelta339';
afterEach(() => vi.unstubAllGlobals());
it('solo en la primera vuelta con todas las metas, por cuenta y fecha local', () => {
  const map = new Map();
  vi.stubGlobal('localStorage', { getItem: (k) => map.get(k), setItem: (k, v) => map.set(k, v) });
  const d = '2026-12-31';
  expect(primeraVuelta('', 'barco', d)).toBe(false);
  expect(primeraVuelta('uno', 'abierto', d)).toBe(false);
  expect(primeraVuelta('uno', 'barco', d)).toBe(true);
  expect(primeraVuelta('uno', 'barco', d)).toBe(false);
  expect(primeraVuelta('dos', 'barco', d)).toBe(true);
  expect(primeraVuelta('uno', 'barco', '2027-01-01')).toBe(true);
  expect(map.get('libotown:vuelta339:uno')).toBe('2027-01-01');
});
it('recuerda la llegada al recargar y funciona sin almacenamiento', () => {
  vi.stubGlobal('localStorage', { getItem: () => '2027-01-01' });
  expect(primeraVuelta('tres', 'barco', '2027-01-01')).toBe(false);
  vi.stubGlobal('localStorage', {
    getItem() {
      throw Error('privado');
    },
  });
  expect(primeraVuelta('cuatro', 'barco', '2027-01-01')).toBe(true);
  expect(primeraVuelta('cuatro', 'barco', '2027-01-01')).toBe(false);
});
