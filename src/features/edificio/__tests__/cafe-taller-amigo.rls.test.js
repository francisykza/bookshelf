// 1.229 · El taller de la trastienda, entrega 3b: el encargo de un amigo (Francisco, 8-12-2026, «Sí, así»; cafe-libreria.md §16.4
// y §16.8), en un Postgres real (PGlite) con todas las migraciones: solo entre amigos (os seguís los dos) con el taller; uno de
// tus leídos; uno al día enviado y uno recibido, y nada mientras haya uno esperando en el banco; quien lo restaura gana la mitad
// (las cifras de la app) y quien lo manda, nada; vuelve a su dueño (lo restaurado, quién y con cuántas estrellas) y entra en el
// libro del taller de quien lo restauró. El anónimo no puede nada.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { DANOS, PREMIO_AMIGO, cuantosDanos } from '../cafe/cafeTaller';

let db;
let A, B, C, D;
let hoy, ayer;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const amigos = (u, d) => call(u, 'select cafe_taller_amigos($1::date)', [d]);
const mandar = (u, d, para, clave) => call(u, 'select cafe_mandar_libro($1::date, $2::uuid, $3)', [d, para, clave]);
const taller = (u, d) => call(u, 'select cafe_taller($1::date)', [d]);
const restaurar = (u, d, id, mimo) => call(u, 'select cafe_restaurar_amigo($1::date, $2::bigint, $3::smallint[])', [d, id, mimo]);
const restaurados = (u) => call(u, 'select cafe_restaurados()');
const local = (u) => db.query('select granos, reputacion from cafe_locales where user_id = $1', [u]).then((r) => r.rows[0]);
const alNivel = async (u, nivel, reputacion) => {
  await db.query('update cafe_locales set nivel = $2, reputacion = $3 where user_id = $1', [u, nivel, reputacion]);
  for (let n = 1; n <= nivel; n += 1) {
    await db.query('insert into cafe_niveles_cobrados (user_id, nivel, tickets) values ($1, $2, 0) on conflict do nothing', [u, n]);
    for (const k of [1, 2, 3]) await db.query('insert into cafe_hitos (user_id, nivel, hito) values ($1, $2, $3) on conflict do nothing', [u, n, k]);
  }
  for (let n = 2; n <= Math.min(8, nivel + 1); n += 1)
    await db.query('insert into cafe_influencers (user_id, nivel, empezado, despedido, dia) values ($1, $2, now(), now(), cafe_hoy() - 3) on conflict do nothing', [u, n]);
};
const amistad = (a, b) => db.query('insert into follows (follower, followed) values ($1, $2), ($2, $1) on conflict do nothing', [a, b]);
const LEIDOS = [
  { clave: 'b1', titulo: 'El nombre del viento', genero: 'fantasia' },
  { clave: 'b2', titulo: 'La sombra del viento', genero: 'novela' },
  { clave: 'b3', titulo: 'Rebeca', genero: 'misterio' },
];

beforeAll(async () => {
  db = await createDatabase();
  [A, B, C, D] = await createUsers(db, 4);
  for (const [i, u] of [A, B, C, D].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [['Ana', 'Bea', 'Ciro', 'Dani'][i]]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await call(u, 'select cafe_mio()');
    await call(u, 'select cafe_inaugurar($1)', ['Taza y Lomo']);
    await call(u, 'select cafe_mis_titulos($1::jsonb)', [JSON.stringify(LEIDOS)]);
  }
  hoy = (await db.query('select cafe_hoy()::text as h')).rows[0].h;
  ayer = (await db.query('select (cafe_hoy() - 1)::text as a')).rows[0].a;
  // A, B y D con el taller; C sin él (nivel 2). A es amiga de B, C y D; B y D no se siguen
  await alNivel(A, 3, 1200);
  await alNivel(B, 7, 15000);
  await alNivel(D, 3, 1200);
  await amistad(A, B);
  await amistad(A, C);
  await amistad(A, D);
}, 60000);

describe('el encargo de un amigo (1.229)', () => {
  it('lo que paga es la mitad, como en la app', async () => {
    for (const e of [1, 2, 3]) expect((await db.query('select cafe_premio_amigo($1) p', [e])).rows[0].p).toEqual(PREMIO_AMIGO[e]);
  });

  it('a quién se le puede mandar: amigos con el taller, y tus leídos', async () => {
    const r = await amigos(A, ayer);
    expect(r.amigos.map((x) => x.alias)).toEqual(['Bea', 'Dani']);
    expect(r.amigos.every((x) => x.motivo === null)).toBe(true);
    expect(r.mandado).toBe(false);
    expect(r.libros.map((x) => x.clave)).toEqual(['b1', 'b2', 'b3']);
    expect(r.fuera).toEqual([]);
    // Sin el taller, ni mirar
    expect(await rejects(amigos(C, ayer))).toMatch(/cafe:taller/);
  });

  it('solo a amigos con taller y solo tus leídos', async () => {
    expect(await rejects(mandar(A, ayer, C, 'b1'))).toMatch(/cafe:envio_amigo/);
    expect(await rejects(mandar(B, ayer, D, 'b1'))).toMatch(/cafe:envio_amigo/);
    expect(await rejects(mandar(A, ayer, B, 'cat:el-hobbit'))).toMatch(/cafe:envio_libro/);
    expect(await rejects(mandar(A, ayer, B, 'nada'))).toMatch(/cafe:envio_libro/);
  });

  it('mandarlo: llega al banco de tu amigo con daños para su nivel, y uno al día', async () => {
    const r = await mandar(A, ayer, B, 'b1');
    expect(r.mandado).toBe(true);
    expect(r.fuera).toEqual([expect.objectContaining({ titulo: 'El nombre del viento', alias: 'Bea', dia: ayer })]);
    // El que está fuera ya no se ofrece
    expect(r.libros.map((x) => x.clave)).toEqual(['b2', 'b3']);
    expect(r.amigos.find((x) => x.alias === 'Bea').motivo).toBe('espera');
    // Hoy ya mandaste uno (aunque sea a otro amigo)
    expect(await rejects(mandar(A, ayer, D, 'b2'))).toMatch(/cafe:envio_mandado/);
    // En el banco de Bea, con el encargo de su cliente
    const t = await taller(B, ayer);
    expect(t.encargo).toBeTruthy();
    // El aviso de Bea (su ordenador y su buzón): qué le espera y de quién; a Ana, nada
    expect(await call(B, 'select cafe_por_restaurar()')).toMatchObject({ titulo: 'El nombre del viento', alias: 'Ana', de: A, llega: ayer });
    expect(await call(A, 'select cafe_por_restaurar()')).toBeNull();
    expect(t.amigo).toMatchObject({ titulo: 'El nombre del viento', genero: 'fantasia', de: A, alias: 'Ana', llega: ayer });
    const semilla = (await db.query("select cafe_semilla($1, $2::date, 'ak') s", [A, ayer])).rows[0].s;
    expect(t.amigo.danos).toHaveLength(cuantosDanos(7, semilla));
    expect(t.amigo.danos).toEqual(DANOS.filter((d) => t.amigo.danos.includes(d)));
  });

  it('nadie le manda otro mientras haya uno esperando, ni dos el mismo día', async () => {
    await amistad(B, D);
    expect(await rejects(mandar(D, hoy, B, 'b1'))).toMatch(/cafe:envio_ocupado/);
    expect((await amigos(D, hoy)).amigos.find((x) => x.alias === 'Bea').motivo).toBe('espera');
  });

  it('restaurarlo: la mitad del premio para quien restaura, nada para quien lo manda; vuelve a su dueño', async () => {
    const t = await taller(B, hoy);
    const antesB = await local(B);
    const antesA = await local(A);
    // Lo que se manda tiene que coincidir con sus daños
    expect(await rejects(restaurar(B, hoy, t.amigo.id, [2]))).toMatch(/cafe:mimo/);
    expect(await rejects(restaurar(A, hoy, t.amigo.id, t.amigo.danos.map(() => 2)))).toMatch(/cafe:encargo/);
    const mimo = t.amigo.danos.map((_, k) => (k === 0 && t.amigo.danos.length > 1 ? 1 : 2));
    const r = await restaurar(B, hoy, t.amigo.id, mimo);
    const estrellas = t.amigo.danos.length > 1 ? 2 : 3;
    expect(r.dado).toMatchObject({ estrellas, granos: PREMIO_AMIGO[estrellas][0], reputacion: PREMIO_AMIGO[estrellas][1], amigo: true });
    expect(r.dado).not.toHaveProperty('hallazgo');
    expect(r.taller.amigo).toBeNull();
    expect(await call(B, 'select cafe_por_restaurar()')).toBeNull();
    // El encargo del cliente sigue en el banco
    expect(r.taller.encargo).toBeTruthy();
    const despuesB = await local(B);
    expect(despuesB.granos - antesB.granos).toBe(PREMIO_AMIGO[estrellas][0]);
    expect(despuesB.reputacion - antesB.reputacion).toBeGreaterThanOrEqual(PREMIO_AMIGO[estrellas][1]);
    expect(await local(A)).toEqual(antesA);
    // Ya no se puede restaurar otra vez
    expect(await rejects(restaurar(B, hoy, t.amigo.id, mimo))).toMatch(/cafe:encargo/);
    // Vuelve a Ana: qué, quién y cuántas estrellas, sin ver todavía
    const v = await restaurados(A);
    expect(v).toEqual([expect.objectContaining({ id: t.amigo.id, clave: 'b1', titulo: 'El nombre del viento', estrellas, alias: 'Bea', por: B, dia: hoy, visto: false })]);
    expect(await restaurados(B)).toEqual([]);
    // Verlo quita el aviso; nadie más puede marcarlo
    await call(B, 'select cafe_restaurado_visto($1::bigint)', [t.amigo.id]);
    expect((await restaurados(A))[0].visto).toBe(false);
    expect((await call(A, 'select cafe_restaurado_visto($1::bigint)', [t.amigo.id]))[0].visto).toBe(true);
    // Y entra en el libro del taller de Bea, con su nombre
    const libro = await call(B, 'select cafe_libro_taller()');
    expect(libro.registro[0]).toEqual({ amigo: true, id: t.amigo.id, titulo: 'El nombre del viento', alias: 'Ana', dia: hoy, estrellas });
    // El libro vuelve a estar en casa para mandarlo otra vez
    expect((await amigos(A, hoy)).libros.map((x) => x.clave)).toContain('b1');
  });

  it('hoy Bea ya recibió uno: hasta mañana no le llega otro', async () => {
    // A lo mandó ayer; D quiere mandárselo hoy, pero Bea lo terminó hoy y no recibió hoy: sí puede
    expect((await amigos(D, hoy)).amigos.find((x) => x.alias === 'Bea').motivo).toBeNull();
    await mandar(D, hoy, B, 'b2');
    expect((await amigos(A, hoy)).amigos.find((x) => x.alias === 'Bea').motivo).toBe('espera');
  });

  it('el anónimo no puede nada y la tabla no se toca desde fuera', async () => {
    for (const sql of ['select cafe_taller_amigos(cafe_hoy())', 'select cafe_restaurados()', 'select cafe_por_restaurar()', "select cafe_mandar_libro(cafe_hoy(), gen_random_uuid(), 'b1')"])
      expect(await rejects(as(db, null, (q) => q(sql)))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('select * from cafe_envios')))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('select cafe_amigo_de($1::uuid)', [B])))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('select cafe_premio_amigo(3)')))).toMatch(/permission denied/);
  });
});
