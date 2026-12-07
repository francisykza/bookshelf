// 1.223 · Las fotos de portada (20270131120000_portadas_fotos.sql), en un Postgres real (PGlite) con todas las migraciones y lo
// mínimo del almacén de Supabase: el almacén público, que cada cuenta suba, vea y borre solo en su carpeta, el tope de 500 y que
// la migración se pueda volver a ejecutar.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers } from '../../social/__tests__/supabaseHarness';

const MIGRACION = join(import.meta.dirname, '..', '..', '..', '..', 'supabase', 'migrations', '20270131120000_portadas_fotos.sql');
let db;
let A;
let B;
const subir = (u, nombre) => as(db, u, (q) => q("insert into storage.objects (bucket_id, name) values ('portadas', $1) returning name", [nombre]));

beforeAll(async () => {
  db = await createDatabase();
  [A, B] = await createUsers(db, 2);
}, 60000);

describe('el almacén de las fotos de portada', () => {
  it('es público, de 256 KB como mucho y solo WebP o JPEG', async () => {
    const { rows } = await db.query("select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'portadas'");
    expect(rows).toEqual([{ public: true, file_size_limit: 262144, allowed_mime_types: ['image/webp', 'image/jpeg'] }]);
  });

  it('cada cuenta sube en su carpeta y no en la de otra; sin cuenta, nada', async () => {
    expect(await subir(A, `${A}/libro-1.webp`)).toEqual([{ name: `${A}/libro-1.webp` }]);
    await expect(subir(A, `${B}/libro-1.webp`)).rejects.toThrow(/row-level security/);
    await expect(subir(A, 'libro-suelto.webp')).rejects.toThrow(/row-level security/);
    await expect(subir(null, `${A}/libro-2.webp`)).rejects.toThrow(/row-level security|permission/);
    await expect(as(db, A, (q) => q("insert into storage.objects (bucket_id, name) values ('otro', $1)", [`${A}/x.webp`]))).rejects.toThrow();
  });

  it('cada cual ve y borra solo las suyas', async () => {
    await subir(B, `${B}/libro-9.jpg`);
    expect((await as(db, A, (q) => q("select name from storage.objects where bucket_id = 'portadas'"))).map((r) => r.name)).toEqual([`${A}/libro-1.webp`]);
    expect(await as(db, B, (q) => q("delete from storage.objects where name = $1 returning name", [`${A}/libro-1.webp`]))).toEqual([]);
    expect(await as(db, A, (q) => q('select public.portadas_mias() as n'))).toEqual([{ n: 1 }]);
    expect(await as(db, A, (q) => q("delete from storage.objects where name = $1 returning name", [`${A}/libro-1.webp`]))).toEqual([{ name: `${A}/libro-1.webp` }]);
    expect(await as(db, A, (q) => q('select public.portadas_mias() as n'))).toEqual([{ n: 0 }]);
  });

  it('nadie cambia una foto: se sube otra con otro nombre', async () => {
    await subir(A, `${A}/libro-3.webp`);
    expect(await as(db, A, (q) => q("update storage.objects set name = $1 where name = $2 returning name", [`${A}/otra.webp`, `${A}/libro-3.webp`]))).toEqual([]);
  });

  it('como mucho 500 por cuenta', async () => {
    await db.query("insert into storage.objects (bucket_id, name) select 'portadas', $1 || '/relleno-' || g || '.webp' from generate_series(1, 499) g", [A]);
    expect(await as(db, A, (q) => q('select public.portadas_mias() as n'))).toEqual([{ n: 500 }]);
    await expect(subir(A, `${A}/la-501.webp`)).rejects.toThrow(/row-level security/);
    // La otra cuenta sigue pudiendo
    expect(await subir(B, `${B}/libro-10.webp`)).toHaveLength(1);
  });

  it('la cuenta de fotos no la pregunta quien no ha entrado', async () => {
    await expect(as(db, null, (q) => q('select public.portadas_mias()'))).rejects.toThrow(/permission denied/);
  });
});

describe('la migración', () => {
  it('se puede volver a ejecutar sin cambiar nada', async () => {
    const antes = await db.query("select * from storage.buckets where id = 'portadas'");
    await db.exec(readFileSync(MIGRACION, 'utf8'));
    expect((await db.query("select * from storage.buckets where id = 'portadas'")).rows).toEqual(antes.rows);
    const { rows } = await db.query("select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects' order by 1");
    expect(rows.map((r) => r.policyname)).toEqual(['portadas: borrar las tuyas', 'portadas: subir las tuyas', 'portadas: ver las tuyas']);
  });
});
