// 1.198 · La Lonja, cerrada por ahora (20270113120000_lonja_cerrada.sql), en un Postgres real (PGlite): los puestos abiertos
// vuelven a sus dueños (con su acabado), nada se borra, se puede aplicar dos veces sin devolver nada de más y lo demás de la
// Lonja deja de poder llamarse. Las pruebas de la Lonja de siempre cargan todo menos esta migración (para cuando se rescate).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { LONJA_CERRADA, REFORMA_MUEBLES, as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../demo';

const SQL = readFileSync(join(process.cwd(), 'supabase', 'migrations', LONJA_CERRADA), 'utf8');
let db;
let A;
let B;
let MUEBLE;
const copias = (u) => db.query('select copias from piso_inventario where user_id = $1 and mueble = $2', [u, MUEBLE]).then((r) => r.rows[0]?.copias ?? 0);
const lacados = (u) => db.query("select copias from piso_acabados where user_id = $1 and mueble = $2 and acabado = 'lacado'", [u, MUEBLE]).then((r) => r.rows[0]?.copias ?? 0);

beforeAll(async () => {
  db = await createDatabase(Infinity, { sin: [REFORMA_MUEBLES, LONJA_CERRADA] });
  [A, B] = await createUsers(db, 2);
  for (const [i, u] of [A, B].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lector ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await as(db, u, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify({ ...starterRoom(), items: [] })]));
    await as(db, u, (q) => q('select piso_lonja()'));
  }
  MUEBLE = (await db.query("select id from piso_catalogo where rareza = 'comun' and saga is null order by id limit 1")).rows[0].id;
}, 60000);

describe('cerrar la Lonja', () => {
  it('cada puesto abierto vuelve a su dueño, con su acabado; lo cerrado no se toca y nada se borra', async () => {
    // A tiene dos puestos abiertos (uno lacado) y uno ya vendido; B, uno retirado. Lo puesto ya no está en su inventario
    await db.query('insert into piso_inventario (user_id, mueble, copias) values ($1, $2, 1), ($3, $2, 0) on conflict (user_id, mueble) do update set copias = excluded.copias', [A, MUEBLE, B]);
    await db.query(
      `insert into piso_lonja_ofertas (user_id, da, busca_tickets, estado, da_acabado) values
        ($1, $2, 10, 'abierta', null), ($1, $2, 12, 'abierta', 'lacado'), ($1, $2, 8, 'hecha', null), ($3, $2, 9, 'retirada', null)`,
      [A, MUEBLE, B],
    );
    await db.exec(SQL);
    expect(await copias(A)).toBe(3);
    expect(await lacados(A)).toBe(1);
    expect(await copias(B)).toBe(0);
    const { rows } = await db.query('select estado, count(*)::int as n from piso_lonja_ofertas group by estado order by estado');
    expect(rows).toEqual([
      { estado: 'hecha', n: 1 },
      { estado: 'retirada', n: 3 },
    ]);
    // Otra vez: no devuelve nada de más
    await db.exec(SQL);
    expect(await copias(A)).toBe(3);
    expect(await lacados(A)).toBe(1);
  });

  it('cerrada: ni mirar, ni poner, ni comprar, ni la estiba, ni canjear, ni las placas', async () => {
    for (const sql of [
      'select piso_lonja()',
      "select piso_lonja_poner('x', null, 10, null, null)",
      "select piso_lonja_aceptar(gen_random_uuid(), null)",
      "select piso_lonja_canjear('x')",
      "select piso_estiba_zarpar('[]'::jsonb)",
      "select piso_taller_recoger('x')",
    ]) {
      expect(await rejects(as(db, A, (q) => q(sql))), sql).toMatch(/permission denied/);
    }
    // Retirar sigue permitido (no queda nada que retirar)
    await expect(as(db, A, (q) => q('select piso_lonja_retirar(gen_random_uuid())'))).resolves.toBeDefined();
  });
});
