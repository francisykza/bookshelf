import { test, expect, vi } from 'vitest';
import { crearGuardado, motivoGuardado } from '../guardadoLocal';

function entorno(original = 'anterior') {
  let disco = original;
  let error = null;
  const escribir = vi.fn((t) => {
    if (error) throw error;
    disco = t;
  });
  const guardar = crearGuardado(original, () => disco, escribir);
  return { escribir, guardar, leer: () => disco, externo: (t) => (disco = t), fallo: (name) => (error = name ? Object.assign(Error(), { name }) : null) };
}

test('reintenta la última versión sin borrar la confirmada ni duplicar escrituras', () => {
  const e = entorno();
  e.guardar('anterior');
  expect(e.escribir).not.toHaveBeenCalled();
  e.fallo('QuotaExceededError');
  expect(() => e.guardar('primera')).toThrow();
  expect(e.leer()).toBe('anterior');
  e.fallo(null);
  e.guardar('segunda');
  e.guardar('segunda');
  expect(e.leer()).toBe('segunda');
  expect(e.escribir).toHaveBeenCalledTimes(2);
});
test.each(['otra biblioteca', null])('conserva un cambio externo durante el fallo (%s)', (valor) => {
  const e = entorno();
  e.guardar('confirmada');
  e.fallo('SecurityError');
  expect(() => e.guardar('pendiente')).toThrow();
  e.fallo(null);
  e.externo(valor);
  for (const cambio of ['pendiente', 'nuevo']) {
    expect(() => e.guardar(cambio)).toThrow(/ha cambiado/);
    expect(e.leer()).toBe(valor);
  }
  e.externo('nuevo');
  e.guardar('nuevo');
  expect(e.escribir).toHaveBeenCalledTimes(2);
});
test.each([
  ['QuotaExceededError', 'espacio'],
  ['NS_ERROR_DOM_QUOTA_REACHED', 'espacio'],
  ['SecurityError', 'permiso'],
  ['NotAllowedError', 'permiso'],
  ['ConflictoLocal', 'conflicto'],
  ['Error', 'otro'],
])('identifica %s', (name, motivo) => expect(motivoGuardado({ name })).toBe(motivo));
