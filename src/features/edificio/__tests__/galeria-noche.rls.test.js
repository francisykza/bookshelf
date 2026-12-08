// 1.225 · La galería, un museo de noche (20270202120000_galeria_noche.sql), en un Postgres real (PGlite) con todas las migraciones:
// de 12 × 10 y 40 muebles; el servidor no deja poner nada de suelo en los sitios de las miniaturas (también el del bosque), en
// los bancos ni en las plantas, casilla a casilla igual que la app (galeriaMuseo.js); y el repaso de la galería manda a la balda
// lo que quedaba encima, y a su peana lo que tiene la suya.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../demo';
import { tapaSitio } from '../galeriaMuseo';
import { SALAS, pasoDeSala } from '../salas';

let db;
let A;
const MIGRACION = readFileSync(join(process.cwd(), 'supabase', 'migrations', '20270202120000_galeria_noche.sql'), 'utf8');
const suelo = (uid, id, x, y) => ({ uid, id, x, y, rot: 0, tono: 0 });

beforeAll(async () => {
  db = await createDatabase();
  [A] = await createUsers(db, 1);
  await as(db, A, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ('Lectora', 'gato-lector', true)"));
  await as(db, A, (q) => q('select asignar_edificio()'));
  await as(db, A, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(starterRoom())]));
}, 60000);

describe('la galería de 12 × 10', () => {
  it('sus medidas, las de la app', async () => {
    const { rows } = await db.query("select piso_sala_ancho('galeria') as w, piso_sala_fondo('galeria') as d, piso_sala_muebles('galeria') as m");
    expect(rows[0]).toEqual({ w: SALAS.galeria.w, d: SALAS.galeria.d, m: SALAS.galeria.muebles });
    expect(rows[0]).toEqual({ w: 12, d: 10, m: 40 });
  });

  it('lo que no se pisa, casilla a casilla igual que en la app', async () => {
    const paso = pasoDeSala('galeria');
    const { rows } = await db.query(`
      select x, y, w, d, piso_sala_paso_tapado('galeria', x, y, w, d) as t
        from generate_series(0, 11) x, generate_series(0, 9) y, (values (1, 1), (2, 1), (1, 2), (2, 2)) m(w, d)
       where x + w <= 12 and y + d <= 10`);
    expect(rows.length).toBeGreaterThan(400);
    for (const { x, y, w, d, t } of rows) {
      const r = { x0: x, y0: y, x1: x + w, y1: y + d };
      const enPaso = r.x0 < paso.x1 && paso.x0 < r.x1 && r.y0 < paso.y1 && paso.y0 < r.y1;
      expect(t, `${x},${y} ${w}×${d}`).toBe(enPaso || tapaSitio(r));
    }
  });

  it('el repaso: lo que pisa un sitio, un banco o una planta, a la balda; el bosque, a su peana; lo demás, igual', async () => {
    const galeria = [
      suelo(50, 'planta-grande', 5, 5),
      suelo(51, 'mesa-baja', 3, 6),
      suelo(52, 'planta-grande', 0, 9),
      suelo(53, 'bosque-miniatura', 4, 2),
      suelo(54, 'mesa-baja', 10, 5),
      suelo(55, 'planta-grande', 10, 0),
    ];
    // Como estaba antes de la migración; el repaso, sin las reglas del guardado (esta cuenta de prueba no ha hecho reformas)
    await db.query('alter table pisos disable trigger user');
    try {
      await db.query("update pisos set layout = jsonb_set(layout, '{salas}', jsonb_build_object('galeria', $2::jsonb)) where user_id = $1", [A, JSON.stringify(galeria)]);
      await db.exec(MIGRACION);
      const { rows } = await db.query('select layout from pisos where user_id = $1', [A]);
      expect(rows[0].layout.salas.galeria.map((i) => i.uid)).toEqual([50, 54]);
      // Re-ejecutable: otra vez, nada cambia
      await db.exec(MIGRACION);
      const otra = await db.query('select layout from pisos where user_id = $1', [A]);
      expect(otra.rows[0].layout).toEqual(rows[0].layout);
    } finally {
      await db.query('alter table pisos enable trigger user');
    }
  });
});
