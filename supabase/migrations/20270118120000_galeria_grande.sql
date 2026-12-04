-- 1.205 · La galería de las miniaturas, más grande. Francisco, 4-12-2026: «la haría más grande para que quepan todas las
-- miniaturas y se pueda explorar tranquilamente»; eligió «7 × 12, 30 muebles». Se hace de 9 × 9 (81 casillas, casi las mismas):
-- crece hacia fuera desde el arco, así no se sale por delante de un cuarto de 10 × 10 u 11 × 11 (ni choca con las vistas de la
-- terracita) y todo lo que ya estaba colocado en la de 5 × 9 sigue cabiendo donde está. Caben 30 muebles.
--
-- Las mismas cifras que SALAS en src/features/edificio/salas.js. Necesita la de la 1.204 (20270117120000_casa_crece.sql).
-- Re-ejecutable: solo redefine dos funciones con las mismas firmas. No borra datos ni cambia políticas. La aplica Francisco en el
-- SQL Editor. Probada con PGlite (src/features/edificio/__tests__/casa-crece.rls.test.js).

create or replace function public.piso_sala_ancho(sala text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case sala when 'terraza' then 5 when 'galeria' then 9 end;
$$;
revoke all on function public.piso_sala_ancho(text) from public, anon, authenticated;

create or replace function public.piso_sala_muebles(sala text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case sala when 'terraza' then 12 when 'galeria' then 30 end;
$$;
revoke all on function public.piso_sala_muebles(text) from public, anon, authenticated;
