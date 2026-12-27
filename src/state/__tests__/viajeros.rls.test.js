import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { sellos } from '../../domain/viajeros';
test('Solo el titular compra una vez al precio del servidor y no puede gastar de más', async () => {
  const pg = new PGlite();
  const a = '11111111-1111-4111-8111-111111111111',
    b = '22222222-2222-4222-8222-222222222222';
  try {
    await pg.exec(`create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);
 create table public.piso_cuentas(user_id uuid primary key,tickets integer not null);
 insert into auth.users values ('${a}'),('${b}');
 insert into public.piso_cuentas values ('${a}',350),('${b}',20);
 create function public.piso_yo() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
 create function public.piso_inventario_asegurar(uuid) returns void language sql as $$select 1$$;`);
    await pg.exec(readFileSync('supabase/migrations/20270219120000_viajeros_sellos.sql', 'utf8'));
    const run = async (id = null, price = 0) => (await pg.query('select public.viajeros_monedero($1,$2) as data', [id, price])).rows[0].data;
    await pg.exec(`set app.uid='${a}';set role anon`);
    await expect(run()).rejects.toMatchObject({ code: '42501' });
    await pg.exec('set role authenticated');
    await expect(pg.query('select * from public.viajeros_sellos')).rejects.toMatchObject({ code: '42501' });
    await expect(pg.query("update public.viajeros_sellos set equipado='lua'")).rejects.toMatchObject({ code: '42501' });
    await expect(run('puerto', 1)).rejects.toThrow();
    await expect(run('inventado', 0)).rejects.toThrow();
    let balance = 350;
    for (const [id, , price] of sellos) {
      balance -= price;
      expect((await run(id, price)).tickets).toBe(balance);
      expect((await run(id, price)).tickets).toBe(balance);
    }
    expect((await run('lua')).equipado).toBe('lua');
    await pg.exec(`set app.uid='${b}'`);
    await expect(run('lua', 40)).rejects.toThrow();
    expect(await run()).toEqual({ tickets: 20, propios: [], equipado: 'clasico' });
  } finally {
    await pg.close();
  }
}, 40000);
