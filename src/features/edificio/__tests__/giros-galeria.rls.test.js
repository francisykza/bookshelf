// 1.226 · Las miniaturas, giradas en su peana de la galería (20270203120000_giros_galeria.sql), en un Postgres real (PGlite) con
// todas las migraciones: el piso guarda `giros` (cuartos de vuelta por sitio), con las mismas reglas que la app (galeriaMuseo.js).
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../demo';
import { SITIOS_GALERIA, girosPosibles, limpiarGiros } from '../galeriaMuseo';

let db;
let A;
const guardar = (cambios) => as(db, A, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify({ ...starterRoom(), ...cambios }), A]));
const guardado = () => db.query('select layout from pisos where user_id = $1', [A]).then((r) => r.rows[0].layout);
// La comprobación, directamente (guardar tantas veces seguidas toparía con el límite de escrituras)
const valido = (cambios) => db.query('select piso_valido($1::jsonb) as ok', [JSON.stringify({ ...starterRoom(), ...cambios })]).then((r) => r.rows[0].ok);

beforeAll(async () => {
  db = await createDatabase();
  [A] = await createUsers(db, 1);
  await as(db, A, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ('Lectora', 'gato-lector', true)"));
  await as(db, A, (q) => q('select asignar_edificio()'));
  await as(db, A, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(starterRoom())]));
}, 60000);

describe('los giros de la galería', () => {
  it('el piso guarda cada giro que cabe, los mismos que la app', async () => {
    for (const s of SITIOS_GALERIA) for (const n of [1, 2, 3]) expect(await valido({ giros: { [s.serie]: n } }), `${s.serie} ${n}`).toBe(girosPosibles(s.serie).includes(n));
    await guardar({ giros: { banos: 1, bar: 3, dragon: 2, bosque: 2 } });
    expect((await guardado()).giros).toEqual({ banos: 1, bar: 3, dragon: 2, bosque: 2 });
    // Sin giros, como siempre
    await guardar({});
    expect((await guardado()).giros).toBeUndefined();
  });

  it('lo que no es un giro, no', async () => {
    const malos = [{ giros: [] }, { giros: 'banos' }, { giros: { banos: 0 } }, { giros: { banos: 4 } }, { giros: { banos: '1' } }, { giros: { banos: 1.5 } }, { giros: { pilar: 1 } }, { giros: { dragon: 1 } }];
    for (const malo of malos) {
      expect(await valido(malo), JSON.stringify(malo)).toBe(false);
      // Lo mismo que limpia la app al leer
      expect(limpiarGiros(malo.giros)).toBeNull();
    }
    // Y al guardar, el piso no se acepta
    expect(await rejects(guardar({ giros: { dragon: 1 } }))).toMatch(/no es válido/);
  });
});
