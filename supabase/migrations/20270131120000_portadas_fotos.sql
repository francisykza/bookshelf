-- Las fotos de portada (1.223, SPEC §223). Francisco, 7-12-2026: muchos libros se quedan sin portada (muy nuevos, un fallo, o que
-- no están en Open Library); eligió «La 1 y 2» (buscar otra vez y hacerle una foto) y aprobó la maqueta con «Si».
--  · Un almacén público `portadas`: cada foto es una portada ya recortada en el móvil (600 × 900, WebP o JPEG, unos 70 KB), que se
--    ve en tu estantería y en la de quien te visite. Como mucho 256 KB por foto y solo WebP o JPEG.
--  · Cada cuenta sube y borra solo en su carpeta (`<su id>/…`) y como mucho 500 fotos. Nadie puede cambiar ni borrar las de otro.
--    Leerlas por su dirección pública no pasa por aquí (es un almacén público); listar, solo las tuyas.
--  · Al borrar la cuenta, la app borra antes sus fotos (Supabase no deja borrar archivos del almacén desde SQL).
-- No se toca ningún dato guardado: un almacén nuevo, una función y tres reglas. Re-ejecutable. La aplica Francisco en el SQL
-- Editor. Probada con PGlite (src/features/portadas/__tests__/portadasFotos.rls.test.js).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portadas', 'portadas', true, 262144, array['image/webp', 'image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Cuántas fotos de portada tiene quien pregunta (para el tope de 500). Solo cuenta las suyas.
create or replace function public.portadas_mias()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from storage.objects
  where bucket_id = 'portadas' and (storage.foldername(name))[1] = (select auth.uid())::text;
$$;

revoke all on function public.portadas_mias() from public, anon;
grant execute on function public.portadas_mias() to authenticated;

drop policy if exists "portadas: subir las tuyas" on storage.objects;
create policy "portadas: subir las tuyas" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'portadas'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.portadas_mias() < 500
  );

drop policy if exists "portadas: ver las tuyas" on storage.objects;
create policy "portadas: ver las tuyas" on storage.objects
  for select to authenticated
  using (bucket_id = 'portadas' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "portadas: borrar las tuyas" on storage.objects;
create policy "portadas: borrar las tuyas" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portadas' and (storage.foldername(name))[1] = (select auth.uid())::text);
