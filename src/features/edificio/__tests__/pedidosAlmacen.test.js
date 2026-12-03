// 1.193 · Los pedidos del almacén que esperan su caja junto a tu puerta (pedidosAlmacen.js).
import { beforeEach, describe, expect, it } from 'vitest';
import { abrirPedido, llegaPedido, pedidosPorAbrir, unoPorCopia } from '../pedidosAlmacen';

const UID = 'u-prueba';

beforeEach(() => {
  const datos = new Map();
  globalThis.localStorage = {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
    removeItem: (k) => datos.delete(k),
  };
});

describe('pedidos del almacén', () => {
  it('un mueble por copia, en el orden del carrito', () => {
    expect(unoPorCopia([{ id: 'puf', n: 2 }, { id: 'sillon', n: 1 }])).toEqual(['puf', 'puf', 'sillon']);
  });

  it('al pagar espera su caja; la misma clave (un reintento) no da dos cajas', () => {
    llegaPedido(UID, 'k1', [{ id: 'puf', n: 1 }]);
    llegaPedido(UID, 'k1', [{ id: 'puf', n: 1 }]);
    llegaPedido(UID, 'k2', [{ id: 'sillon', n: 2 }]);
    const p = pedidosPorAbrir(UID);
    expect(p.map((x) => x.id)).toEqual(['pedido:k1', 'pedido:k2']);
    expect(p[1]).toMatchObject({ tipo: 'pedido', clave: 'k2', muebles: ['sillon', 'sillon'] });
  });

  it('abierta la caja, ya no espera; sin cuenta o sin muebles, nada', () => {
    llegaPedido(UID, 'k1', [{ id: 'puf', n: 1 }]);
    abrirPedido(UID, 'k1');
    expect(pedidosPorAbrir(UID)).toEqual([]);
    llegaPedido(null, 'k3', [{ id: 'puf', n: 1 }]);
    llegaPedido(UID, 'k4', []);
    expect(pedidosPorAbrir(UID)).toEqual([]);
    expect(pedidosPorAbrir(null)).toEqual([]);
  });

  it('lo guardado roto no rompe nada', () => {
    localStorage.setItem(`bookshelf:pedidos-almacen:${UID}`, '{roto');
    expect(pedidosPorAbrir(UID)).toEqual([]);
  });
});
