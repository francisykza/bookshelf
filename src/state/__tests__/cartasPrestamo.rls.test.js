import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
test('Solo los participantes pueden abrir, aceptar y cerrar por turnos', async () => {
  const pg = new PGlite(),
    a = '11111111-1111-4111-8111-111111111111',
    b = '22222222-2222-4222-8222-222222222222',
    c = '33333333-3333-4333-8333-333333333333';
  try {
    await pg.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
insert into auth.users values ('${a}'),('${b}'),('${c}');
create table public.profiles(user_id uuid,alias text);insert into public.profiles values ('${a}','Clara'),('${b}','Vera');
create table public.follows(follower uuid,followed uuid);insert into public.follows values ('${a}','${b}');
create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
create function public.community_member(uuid) returns boolean language sql as $$select true$$;
create function public.is_blocked_pair(uuid) returns boolean language sql as $$select current_setting('app.blocked')::boolean$$;`);
    await pg.exec(readFileSync('supabase/migrations/20270220120000_cartas_prestamo.sql', 'utf8'));
    await pg.exec(readFileSync('supabase/migrations/20270221120000_prorrogas_lectura.sql', 'utf8'));
    const as = (id) => pg.exec("set app.uid='" + id + "'");
    const run = async (action = 'lista', id = null, para = b, extra = {}) =>
      (
        await pg.query('select public.viajeros_cartas($1,$2,$3) as data', [
          action,
          id,
          JSON.stringify({ para, ejemplar: 'b0', titulo: 'El faro', mensaje: 'Para ti', vence: '2099-01-18', ...extra }),
        ])
      ).rows[0].data.cartas;
    await pg.exec("set app.blocked='false'; set role anon");
    await as(a);
    await expect(run()).rejects.toMatchObject({ code: '42501' });
    await pg.exec('set role authenticated');
    await expect(pg.query('select * from public.cartas_prestamo')).rejects.toMatchObject({ code: '42501' });
    await expect(run('enviar', null, c)).rejects.toThrow();
    const [{ id }] = await run('enviar');
    await expect(run('enviar')).rejects.toThrow();
    await expect(run('aceptar', id)).rejects.toThrow();
    await as(c);
    expect(await run()).toEqual([]);
    await expect(run('retirar', id)).rejects.toThrow();
    await as(b);
    await pg.exec("set app.blocked='true'");
    expect(await run()).toEqual([]);
    await expect(run('aceptar', id)).rejects.toThrow();
    await pg.exec("set app.blocked='false'");
    expect((await run())[0]).toMatchObject({ ejemplar: null, mensaje: 'Para ti' });
    expect((await run('aceptar', id))[0].estado).toBe('activo');
    await expect(run('aceptar', id)).rejects.toThrow();
    const step = (name, row, dias = 7) => run(name, id, b, { revision: row.revision, turno: row.turno, dias });
    const [active] = await run();
    await expect(step('pedir_plazo', active, 5)).rejects.toThrow();
    await pg.exec("set app.blocked='true'");
    await expect(step('pedir_plazo', active)).rejects.toThrow();
    await pg.exec("set app.blocked='false'");
    const [first] = await step('pedir_plazo', active);
    expect(first.vence).toBe('2099-01-18');
    await expect(step('ampliar', first)).rejects.toThrow();
    await expect(step('pedir_plazo', first)).rejects.toThrow();
    const [withdrawn] = await step('retirar_plazo', first);
    const [secondRequest] = await step('pedir_plazo', withdrawn, 3);
    await as(c);
    await expect(step('ampliar', secondRequest)).rejects.toThrow();
    await as(a);
    await expect(step('ampliar', first)).rejects.toThrow();
    const [denied] = await step('mantener', secondRequest);
    expect(denied.vence).toBe('2099-01-18');
    await as(b);
    const [read] = await step('leer_plazo', denied);
    const [thirdRequest] = await step('pedir_plazo', read, 14);
    await as(a);
    const [approved] = await step('ampliar', thirdRequest);
    expect(approved.vence).toBe('2099-02-01');
    await expect(step('ampliar', thirdRequest)).rejects.toThrow();
    await as(b);
    expect((await run())[0].vence).toBe('2099-02-01');
    await step('leer_plazo', approved);
    await as(a);
    await expect(run('confirmar', id)).rejects.toThrow();
    await expect(run('devolver', id)).rejects.toThrow();
    await as(b);
    await run('devolver', id);
    await expect(run('confirmar', id)).rejects.toThrow();
    await as(a);
    await run('esperar', id);
    await as(b);
    await run('devolver', id);
    await as(a);
    expect((await run('confirmar', id))[0].estado).toBe('cerrado');
    const [second] = await run('enviar');
    await run('retirar', second.id);
    await as(b);
    await expect(run('aceptar', second.id)).rejects.toThrow();
    await as(a);
    const [third] = await run('enviar');
    await as(b);
    await run('rechazar', third.id);
  } finally {
    await pg.close();
  }
}, 40000);
