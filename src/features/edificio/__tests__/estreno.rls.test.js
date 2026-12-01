// 1.184 · El escritorio de estreno (docs/qa/app-intuitiva.md §6) en un Postgres real (PGlite), con todas las migraciones: una
// cuenta nueva guarda su piso de estreno con el escritorio sin migración nueva, porque desde la 1.89 un escritorio liso se puede
// poner siempre (es esencial). Su inventario no cambia: el escritorio no es una copia que se pueda regalar ni vender.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { pisoDeEstreno, starterRoom } from '../demo';

const DIR = join(import.meta.dirname, '..', '..', '..', '..', 'supabase', 'migrations');
const FILES = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort();

let db;
let NUEVA;
const inventario = (u) => as(db, u, (q) => q('select piso_mi_inventario() as i')).then((r) => r[0].i);
const crear = (u, room) => as(db, u, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(room)]));
const guardar = (u, room) => as(db, u, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify(room), u]));

beforeAll(async () => {
  db = await createDatabase(FILES.length);
  [NUEVA] = await createUsers(db, 1);
  await as(db, NUEVA, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ('Nueva', 'gato-lector', true)"));
  await as(db, NUEVA, (q) => q('select asignar_edificio()'));
}, 60000);

describe('el escritorio de estreno', () => {
  it('el piso de estreno es el inicial más un escritorio en la pared de enfrente del sillón', () => {
    const extra = pisoDeEstreno().items.filter((i) => !starterRoom().items.some((s) => s.id === i.id && s.x === i.x && s.y === i.y));
    expect(extra).toMatchObject([{ id: 'escritorio', x: 4, y: 8, rot: 2 }]);
  });

  it('una cuenta nueva lo guarda tal cual, sin copia del escritorio en su inventario', async () => {
    await crear(NUEVA, pisoDeEstreno());
    const { rows } = await db.query('select layout from pisos where user_id = $1', [NUEVA]);
    expect(rows[0].layout.items.filter((i) => i.id === 'escritorio')).toHaveLength(1);
    expect((await inventario(NUEVA)).copias.escritorio).toBeUndefined();
  });

  it('un segundo escritorio sí necesita su copia', async () => {
    const dos = pisoDeEstreno();
    dos.items.push({ uid: 99, id: 'escritorio', x: 7, y: 6, rot: 0, tono: 0 });
    expect(await rejects(guardar(NUEVA, dos))).toMatch(/copias suficientes de «escritorio»/);
  });
});
