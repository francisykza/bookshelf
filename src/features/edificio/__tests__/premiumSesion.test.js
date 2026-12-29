import { test, expect, vi } from 'vitest';
import { estadoSocio, olvidarSocio } from '../../premium/premiumService';
import { leerSaldo, olvidarSaldo } from '../../edificio/saldo';
import { planSocio } from '../../../domain/suscripcion';
const cola = vi.hoisted(() => []);
vi.mock('../../social/services/community', () => ({
  client: async () => ({ rpc: () => new Promise((res) => cola.push(res)) }),
  fail: (e) => {
    if (e) throw e;
  },
}));
for (const modo of ['orden', 'tarde', 'salir']) {
  test(modo, async () => {
    cola.length = 0;
    olvidarSocio();
    olvidarSaldo();
    const a = estadoSocio('2026-12-29', 'A');
    await Promise.resolve();
    const entregarA = async () => {
      cola[0]({ data: { plan: 'premium', tickets: 90 }, error: null });
      await a;
    };
    if (modo === 'orden') await entregarA();
    olvidarSocio();
    olvidarSaldo();
    if (modo !== 'salir') {
      const b = estadoSocio('2026-12-29', 'B');
      await Promise.resolve();
      cola[1]({ data: { plan: null, tickets: 20 }, error: null });
      await b;
    }
    if (modo !== 'orden') await entregarA();

    expect([planSocio(), leerSaldo().tickets]).toEqual([null, modo === 'salir' ? null : 20]);
  });
}

test('A, B y vuelta a A sin cerrar sesión entre cuentas', async () => {
  cola.length = 0;
  olvidarSocio();
  olvidarSaldo();
  const antigua = estadoSocio('2026-12-29', 'A');
  await Promise.resolve();
  const otra = estadoSocio('2026-12-29', 'B');
  await Promise.resolve();
  const actual = estadoSocio('2026-12-29', 'A');
  await Promise.resolve();
  cola[2]({ data: { plan: null, tickets: 20 } });
  await actual;
  for (const i of [1, 0]) cola[i]({ data: { plan: 'plus', tickets: 90 } });
  await Promise.all([otra, antigua]);
  expect([planSocio(), leerSaldo().tickets]).toEqual([null, 20]);
});
