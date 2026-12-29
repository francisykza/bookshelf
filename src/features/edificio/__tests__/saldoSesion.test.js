import { test, expect, vi } from 'vitest';
import { cargarHucha, loadInventario, savePiso } from '../service';
import { leerSaldo, olvidarSaldo } from '../saldo';
import { miniaturaAlDia, miniaturaActual, recordarMiniatura } from '../miniatura';
const guardar = vi.hoisted(() => vi.fn(async () => ({ error: null })));
const cola = vi.hoisted(() => []);
vi.mock('../../social/services/community', () => ({
  client: async () => ({ from: () => ({ upsert: guardar }), rpc: () => new Promise((res) => cola.push(res)) }),
  fail: (e) => {
    if (e) throw e;
  },
}));
const responder = (i, tickets) =>
  cola[i]({ data: { tickets, copias: tickets === 90 ? { 'libreria-miniatura-dos': 1 } : { 'libreria-miniatura-tres': 1 } }, error: null });
const foto = () => [leerSaldo().tickets, leerSaldo().ganado, miniaturaActual().join(',')];
for (const caso of ['normal', 'cambio', 'salida', 'inverso']) {
  test(caso, async () => {
    cola.length = 0;
    olvidarSaldo();
    recordarMiniatura([]);
    const a = loadInventario();
    await Promise.resolve();
    if (caso === 'normal') {
      responder(0, 90);
      await a;
    }
    if (caso !== 'inverso') olvidarSaldo();
    if (caso !== 'inverso') expect(foto()).toEqual([null, 0, '']);
    if (caso !== 'salida') {
      const b = loadInventario();
      await Promise.resolve();
      responder(1, 20);
      await b;
    }

    if (caso !== 'normal') {
      responder(0, 90);
      await a;
    }

    expect(miniaturaAlDia({ items: [{ id: 'libreria-miniatura-tres' }] }, miniaturaActual()).items[0].id).toBe('libreria-miniatura-tres');
    expect(foto()).toEqual(caso === 'salida' ? [null, 0, ''] : [20, 0, 'libreria-miniatura-tres']);
  });
}

test('A, B y vuelta a A no admite la primera respuesta de A', async () => {
  cola.length = 0;
  olvidarSaldo();
  const a = loadInventario();
  await Promise.resolve();
  olvidarSaldo();
  olvidarSaldo();
  const b = loadInventario();
  await Promise.resolve();
  responder(1, 20);
  await b;
  responder(0, 90);
  expect(await a).toBeNull();
  expect(foto()).toEqual([20, 0, 'libreria-miniatura-tres']);
});
test('dos inventarios que llegan en orden sí aplican ambos', async () => {
  cola.length = 0;
  olvidarSaldo();
  const a = loadInventario(),
    b = loadInventario();
  await Promise.resolve();
  responder(0, 90);
  await a;
  responder(1, 20);
  await b;
  expect(foto()).toEqual([20, 0, 'libreria-miniatura-tres']);
});

test('una consulta antigua de la hucha no sobrescribe el inventario nuevo', async () => {
  cola.length = 0;
  olvidarSaldo();
  const antigua = cargarHucha();
  const reciente = loadInventario();
  await Promise.resolve();
  responder(1, 20);
  await reciente;
  responder(0, 90);
  await antigua;
  expect(foto()).toEqual([20, 0, 'libreria-miniatura-tres']);
});

test('guardar el piso de B tras una respuesta de A conserva la fase de B', async () => {
  cola.length = 0;
  olvidarSaldo();
  const a = loadInventario();
  await Promise.resolve();
  olvidarSaldo();
  const b = loadInventario();
  await Promise.resolve();
  responder(1, 20);
  await b;
  responder(0, 90);
  await a;
  const items = [
    { uid: 1, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
    { uid: 2, id: 'libreria-miniatura-tres', x: 4, y: 4, rot: 2, tono: 1 },
  ];
  await savePiso('B', { v: 1, pared: 'yeso', suelo: 'tablas', items }, { mision: false });
  expect(guardar).toHaveBeenCalledOnce();
  const [fila] = guardar.mock.calls[0];
  expect(fila.user_id).toBe('B');
  expect(fila.layout.items.find((i) => i.uid === 2)?.id).toBe('libreria-miniatura-tres');
});
