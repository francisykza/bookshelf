// 1.217 · Una economía que reconforte, bloque 1 (20270127120000_economia_diaria.sql), en un Postgres real (PGlite) con todas las
// migraciones: el encargo de leer da 20 Plumas y los otros 10; una vez al día se cambia un encargo de los que rotan (nunca el de
// leer ni uno hecho); la hucha engorda los lunes (5 %, tope 40, sin pasar de la meta, hasta 4 semanas); y el tique del día
// cuenta lo ganado hoy en cada sitio. Las cifras, las mismas que la app (dailyMissions.js, obras.js).
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { DAILY, PLUMAS_LEER, PLUMAS_MISION, missionsOf, otroEncargo } from '../dailyMissions';
import { starterRoom } from '../demo';
import { ENGORDE, engordeDe } from '../obras';

let db;
let A;
let B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const hoy = () => db.query("select to_char(current_date, 'YYYY-MM-DD') as d").then((r) => r.rows[0].d);
const poner = (u, campos) => {
  const claves = Object.keys(campos);
  return db.query(`update piso_cuentas set ${claves.map((k, i) => `${k} = $${i + 2}`).join(', ')} where user_id = $1`, [u, ...claves.map((k) => campos[k])]);
};
const cuenta = (u) => db.query('select tickets, hucha, plumas from piso_cuentas where user_id = $1', [u]).then((r) => r.rows[0]);
const armario = (u, d) => call(u, 'select piso_mi_armario($1::date) as r', [d]);
const contar = (u, m, d) => call(u, 'select piso_mision_diaria($1, $2::date) as r', [m, d]);
const otra = (u, m, d) => call(u, 'select piso_diaria_otra($1, $2::date) as r', [m, d]);
const hucha = (u) => call(u, 'select piso_hucha() as r');
const lunesAtras = (semanas) => db.query("select (date_trunc('week', current_date)::date - $1::integer * 7) as d", [semanas]).then((r) => r.rows[0].d);

beforeAll(async () => {
  db = await createDatabase();
  [A, B] = await createUsers(db, 2);
  for (const [i, u] of [A, B].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lectora ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await as(db, u, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(starterRoom())]));
    await as(db, u, (q) => q('select piso_mi_inventario()'));
  }
}, 60000);

describe('las Plumas de los encargos', () => {
  it('leer da 20 y los otros 10, como la app', async () => {
    expect([PLUMAS_LEER, PLUMAS_MISION]).toEqual([20, 10]);
    const d = await hoy();
    const [leer, otro] = missionsOf(d).map((m) => m.id);
    await poner(A, { plumas: 0 });
    await contar(A, leer, d);
    expect((await cuenta(A)).plumas).toBe(20);
    await contar(A, otro, d);
    expect((await cuenta(A)).plumas).toBe(30);
    // Contarla otra vez no da más
    await contar(A, leer, d);
    expect((await cuenta(A)).plumas).toBe(30);
  });
});

describe('otro encargo', () => {
  it('cambia uno de los que rotan por el siguiente que no tienes hoy, una vez al día, como la app', async () => {
    const d = await hoy();
    const base = missionsOf(d).map((m) => m.id);
    const a0 = await armario(B, d);
    expect(a0.diarias).toEqual(base);
    expect(a0.otra).toBe(true);
    const quita = base[2];
    const r = await otra(B, quita, d);
    const esperada = otroEncargo(base, quita);
    expect(DAILY.map((m) => m.id)).toContain(esperada);
    expect(r).toMatchObject({ cambiada: quita, nueva: esperada, otra: false });
    expect(r.diarias).toEqual([base[0], base[1], esperada]);
    // Una sola vez
    await rejects(as(db, B, (q) => q('select piso_diaria_otra($1, $2::date)', [base[1], d])), /ya has cambiado/);
    // El nuevo cuenta; el quitado ya no
    await contar(B, esperada, d);
    expect((await armario(B, d)).hechas).toContain(esperada);
    await rejects(as(db, B, (q) => q('select piso_mision_diaria($1, $2::date)', [quita, d])), /no es una misión/);
  });

  it('nunca el de leer ni uno ya hecho', async () => {
    const d = await hoy();
    const base = missionsOf(d).map((m) => m.id);
    await rejects(as(db, A, (q) => q('select piso_diaria_otra($1, $2::date)', ['leer', d])), /no se cambia/);
    // A ya hizo el segundo (la prueba de las Plumas)
    await rejects(as(db, A, (q) => q('select piso_diaria_otra($1, $2::date)', [base[1], d])), /ya está hecho/);
    await rejects(as(db, A, (q) => q('select piso_diaria_otra($1, $2::date)', ['casino-no', d])), /no es una misión/);
  });

  it('nadie toca la tabla de los cambios a mano', async () => {
    await rejects(as(db, A, (q) => q('select * from piso_diarias_otro')), /permission denied/);
  });
});

describe('la hucha engorda', () => {
  it('la primera vez solo empieza a contar', async () => {
    await poner(A, { hucha: 500, tickets: 0, obras: 0, reformas: 0, hucha_lunes: null });
    expect(await hucha(A)).toMatchObject({ hucha: 500, engorde: 0 });
    // Mirarla otra vez esta semana no da nada
    expect(await hucha(A)).toMatchObject({ hucha: 500, engorde: 0 });
  });

  it('cada lunes, 1 de cada 20 de lo que hay dentro, como mucho 40, como la app', async () => {
    expect(ENGORDE).toEqual({ cada: 20, tope: 40, semanas: 4 });
    await poner(A, { hucha: 500, hucha_lunes: await lunesAtras(1) });
    expect(await hucha(A)).toMatchObject({ hucha: 525, engorde: 25 });
    expect(engordeDe(500, 1200, 1)).toBe(25);
    await poner(A, { hucha: 1000, hucha_lunes: await lunesAtras(1) });
    expect(await hucha(A)).toMatchObject({ hucha: 1040, engorde: 40 });
  });

  it('sin pasar de la meta, y como mucho 4 semanas que falten', async () => {
    await poner(A, { hucha: 1190, hucha_lunes: await lunesAtras(1) });
    expect(await hucha(A)).toMatchObject({ hucha: 1200, engorde: 10 });
    await poner(A, { hucha: 200, hucha_lunes: await lunesAtras(9) });
    const esperado = engordeDe(200, 1200, 9);
    expect(esperado).toBe(10 + 10 + 11 + 11);
    expect(await hucha(A)).toMatchObject({ hucha: 200 + esperado, engorde: esperado });
  });

  it('con la casa entera no engorda', async () => {
    await poner(A, { hucha: 0, obras: 3, reformas: 2, hucha_lunes: await lunesAtras(2) });
    expect(await hucha(A)).toMatchObject({ meta: null, engorde: 0 });
    await poner(A, { obras: 0, reformas: 0 });
  });
});

describe('el tique del día', () => {
  it('cuenta lo ganado hoy en cada sitio', async () => {
    const d = await hoy();
    await poner(B, { tickets: 0, hucha: 0, visitas: 0, visita_dia: null, hucha_lunes: null });
    await call(B, 'select piso_calendario_marcar($1::date) as r', [d]);
    await call(B, 'select piso_cobrar_lectura($1::date) as r', [d]);
    const t = await call(B, 'select piso_hoy($1::date) as r', [d]);
    expect(t.lineas).toMatchObject({ calendario: 20, leer: 10, libros: 0, cafe: 0, huerto: 0, hucha: 0 });
    // B hizo el encargo nuevo (10 Plumas)
    expect(t.plumas).toBe(10);
    expect(t.encargos).toBe(1);
    expect(t.meta).toMatchObject({ tipo: 'obra', n: 1, precio: 1200 });
    expect(t.tickets).toBe((await cuenta(B)).tickets);
  });

  it('solo de hoy, ayer o mañana', async () => {
    await rejects(as(db, B, (q) => q("select piso_hoy(current_date - 5)")), /no se puede ver/);
  });
});

describe('sin sesión', () => {
  it('el anónimo no llega a nada nuevo', async () => {
    for (const sql of ["select piso_hoy(current_date)", "select piso_diaria_otra('cafe', current_date)"]) {
      await rejects(as(db, null, (q) => q(sql)), /permission denied/);
    }
  });
});
