// 1.192 · Cada miniatura, en un solo expositor (expositores.js; migración 20270109120000_expositores.sql). En un Postgres real
// (PGlite) con todas las migraciones: `piso_valido` admite el reparto solo con miniaturas de la cola y expositores del piso, y la
// app lo lee y lo guarda igual (leerPiso y empaquetar).
import { beforeAll, describe, expect, it } from 'vitest';
import { createDatabase } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../demo';
import { elegido, expositorDe, limpiarReparto, ponerEn, repartoResuelto } from '../expositores';
import { empaquetar, leerPiso } from '../retirados';

let db;
const valido = (layout) => db.query('select public.piso_valido($1::jsonb) as ok', [JSON.stringify(layout)]).then((r) => r.rows[0].ok);
const TORRE = { uid: 82, id: 'torre-miniaturas', x: 8, y: 8, rot: 2, tono: 0 };
const VITRINA = { uid: 91, id: 'vitrina-miniaturas', x: 1, y: 8, rot: 2, tono: 0 };
function piso(...extra) {
  const room = starterRoom();
  room.items = [...room.items.filter((i) => i.id !== 'libros' && i.id !== 'tetera' && i.id !== 'alfombra' && i.id !== 'planta-grande'), ...extra];
  return room;
}

beforeAll(async () => {
  db = await createDatabase();
}, 60000);

describe('el reparto, en la app', () => {
  it('sin elegir, todo va al primer expositor que llegó; lo elegido manda mientras siga en el piso', () => {
    const room = piso(VITRINA, TORRE);
    expect(expositorDe(room, 'libreria').uid).toBe(82);
    expect(elegido(room, 'libreria')).toBe(false);
    const con = ponerEn(room, 'libreria', 91);
    expect(expositorDe(con, 'libreria').uid).toBe(91);
    expect(expositorDe(con, 'barco').uid).toBe(82);
    expect(elegido(con, 'libreria')).toBe(true);
    expect(Object.fromEntries(repartoResuelto(con))).toEqual({ libreria: 91, victoriana: 82, barco: 82, dragon: 82, bar: 82 });
    // Sin la vitrina, vuelve al primero
    const sin = { ...con, items: con.items.filter((i) => i.uid !== 91) };
    expect(expositorDe(sin, 'libreria').uid).toBe(82);
    expect(expositorDe(piso(), 'libreria')).toBeNull();
  });

  it('se limpia lo que no vale: otra serie, un uid que no es un expositor o que no está', () => {
    const room = piso(VITRINA, TORRE);
    expect(limpiarReparto({ libreria: 91, barco: 5, nada: 82, dragon: '82', bar: 999 }, room)).toEqual({ libreria: 91 });
    expect(limpiarReparto([91], room)).toBeNull();
    expect(limpiarReparto({}, room)).toBeNull();
  });

  it('leerPiso y empaquetar lo conservan', () => {
    const room = ponerEn(piso(VITRINA, TORRE), 'victoriana', 91);
    const layout = empaquetar(room);
    expect(layout.expositores).toEqual({ victoriana: 91 });
    expect(leerPiso(layout).expositores).toEqual({ victoriana: 91 });
    expect(empaquetar(piso(VITRINA)).expositores).toBeUndefined();
  });
});

describe('el reparto, en el servidor', () => {
  it('piso_valido lo admite con miniaturas de la cola y expositores del piso', async () => {
    const room = piso(VITRINA, TORRE);
    expect(await valido(room)).toBe(true);
    expect(await valido({ ...room, expositores: { libreria: 91, barco: 82 } })).toBe(true);
    expect(await valido({ ...room, expositores: {} })).toBe(true);
  });

  it('y lo rechaza con otra serie, un uid que no es un expositor, uno que no está o algo que no es un objeto', async () => {
    const room = piso(VITRINA, TORRE);
    const sillon = room.items.find((i) => i.id === 'sillon').uid;
    expect(await valido({ ...room, expositores: { nada: 91 } })).toBe(false);
    expect(await valido({ ...room, expositores: { libreria: sillon } })).toBe(false);
    expect(await valido({ ...room, expositores: { libreria: 999 } })).toBe(false);
    expect(await valido({ ...room, expositores: { libreria: '91' } })).toBe(false);
    expect(await valido({ ...room, expositores: [91] })).toBe(false);
    // Lo de siempre sigue igual: otra clave arriba no vale
    expect(await valido({ ...room, otra: 1 })).toBe(false);
  });

  it('lo que la app guarda, el servidor lo admite', async () => {
    const layout = empaquetar(ponerEn(ponerEn(piso(VITRINA, TORRE), 'libreria', 82), 'bar', 91));
    expect(await valido(layout)).toBe(true);
  });
});
