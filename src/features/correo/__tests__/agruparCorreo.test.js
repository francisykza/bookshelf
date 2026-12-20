import { it, expect } from 'vitest';
import { agruparCorreo } from '../agruparCorreo';
const correo = { mes: '2026-12', hoy: '2027-01-02', mensual: true };
const archivo = [
  { month: '2026-12', finishedCount: 1 },
  { month: '2026-11', finishedCount: 0 },
];
const carta = { id: 'a', fecha: '2026-07-02', entrega: '2027-01-02', libro: 'Circe', texto: 'Mi carta' };
it('separa cartas futuras sin incluir el cuerpo del mensaje', () => {
  const r = agruparCorreo(archivo, [{ ...carta, entrega: '2027-01-03' }], correo);
  expect(r.camino).toHaveLength(1);
  expect(r.camino[0]).not.toHaveProperty('texto');
  expect(r.recibidas).toEqual([]);
  expect(r.pendientes.map((c) => c.entrega)).toEqual(['2027-01-01']);
});
it('combina dos acuses independientes', () => {
  expect(agruparCorreo(archivo, [carta], correo).pendientes.map((c) => c.id)).toEqual(['yo-a', 'libo-2026-12']);
  expect(agruparCorreo(archivo, [{ ...carta, leida: true }], correo).pendientes[0].mes).toBe(correo.mes);
  expect(agruparCorreo(archivo, [carta], { ...correo, mensual: false }).pendientes[0].personal).toBe('a');
});
it('ordena las recibidas por fecha y acepta bibliotecas antiguas', () => {
  expect(agruparCorreo(archivo, undefined, correo).camino).toEqual([]);
  expect(agruparCorreo(archivo, [{ ...carta, leida: true }], correo).leidas.map((c) => c.id)).toEqual(['yo-a', 'libo-2026-11']);
});
