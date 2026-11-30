-- 1.177 · Dos miniaturas más en la cola (docs/qa/miniaturas-cola.md). Francisco, 29-11-2026: «una inspirada en alas de sangre que
-- sea espectacular pero sin perder ese toque cozy y otra que sea el bar iconico de como conoci a vuestra madre» (plan aprobado,
-- «Sí, así»; tras verlas en dibujo, el dragón más grande y espectacular y el bar con más volumen; montaje aprobado, «Sí, móntalas»).
-- Solo el género y el ambiente: ni nombres, ni logotipos, ni escudos, ni decorados reconocibles.
--
-- · Detrás del barco en botella: la torre del dragón (ocupa dos celdas, 2 × 1) y el bar del sótano. Al acabar una empieza la
--   siguiente, con las mismas Plumas (90 por pieza) y la acabada se queda, como en la 1.172.
-- · `piso_cuentas.miniatura` pasa a contar hasta 30: de la 19 a la 24, la torre del dragón; de la 25 a la 30, el bar. Nadie pierde
--   nada: quien tenga 18 tiene el barco acabado y su próxima pieza es la primera de la torre.
--
-- Necesita la de la 1.172 (20270106120000_miniaturas_cola.sql). Re-ejecutable: doce filas del catálogo, el límite de la columna y
-- dos funciones redefinidas con las mismas firmas (`piso_miniatura_id` y `piso_miniatura_avanzar`). No borra datos ni cambia
-- políticas. La aplica Francisco en el SQL Editor. Probada con PGlite (src/features/edificio/__tests__/miniaturas-cola.rls.test.js).

-- ── Las seis fases de cada miniatura nueva, en el catálogo (las mismas que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('torre-dragon-miniatura-uno', 'encima', 2, 1, null, 3, 'especial'),
  ('torre-dragon-miniatura-dos', 'encima', 2, 1, null, 3, 'especial'),
  ('torre-dragon-miniatura-tres', 'encima', 2, 1, null, 3, 'especial'),
  ('torre-dragon-miniatura-cuatro', 'encima', 2, 1, null, 3, 'especial'),
  ('torre-dragon-miniatura-cinco', 'encima', 2, 1, null, 3, 'especial'),
  ('torre-dragon-miniatura', 'encima', 2, 1, null, 3, 'especial'),
  ('bar-sotano-miniatura-uno', 'encima', 1, 1, null, 3, 'especial'),
  ('bar-sotano-miniatura-dos', 'encima', 1, 1, null, 3, 'especial'),
  ('bar-sotano-miniatura-tres', 'encima', 1, 1, null, 3, 'especial'),
  ('bar-sotano-miniatura-cuatro', 'encima', 1, 1, null, 3, 'especial'),
  ('bar-sotano-miniatura-cinco', 'encima', 1, 1, null, 3, 'especial'),
  ('bar-sotano-miniatura', 'encima', 1, 1, null, 3, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── Las piezas de la cola: de 0 a 30 ──
alter table public.piso_cuentas drop constraint if exists piso_cuentas_miniatura_check;
alter table public.piso_cuentas add constraint piso_cuentas_miniatura_check check (miniatura between 0 and 30);

-- El id del catálogo de cada pieza de la cola (1 a 30): la serie y, dentro de ella, la fase (la sexta, sin sufijo)
create or replace function public.piso_miniatura_id(fase integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when fase is null or fase < 1 or fase > 30 then null
    else (array['libreria-miniatura', 'casa-victoriana-miniatura', 'barco-botella-miniatura', 'torre-dragon-miniatura', 'bar-sotano-miniatura'])[(fase - 1) / 6 + 1]
      || case when (fase - 1) % 6 = 5 then '' else '-' || (array['uno', 'dos', 'tres', 'cuatro', 'cinco'])[(fase - 1) % 6 + 1] end
  end;
$$;
revoke all on function public.piso_miniatura_id(integer) from public, anon, authenticated;

-- Gasta 90 Plumas en una pieza mientras las haya y queden por montar. Solo desde piso_mision_diaria. Devuelve la pieza nueva
-- (su id) o null. La primera de cada miniatura llega sola; las demás sustituyen a la fase anterior de la misma miniatura.
-- (La misma de la 1.172, con el tope en 30.)
create or replace function public.piso_miniatura_avanzar(me uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c record;
  viejo text;
  nuevo text := null;
  cambia jsonb;
begin
  select plumas, miniatura into c from public.piso_cuentas where user_id = me for update;
  if not found or c.miniatura >= 30 or c.plumas < 90 then
    return null;
  end if;
  -- Con una miniatura acabada (6, 12, 18, 24), la pieza siguiente empieza otra: la acabada se queda
  viejo := case when c.miniatura % 6 = 0 then null else public.piso_miniatura_id(c.miniatura) end;
  update public.piso_cuentas set plumas = plumas - 90, miniatura = miniatura + 1 where user_id = me;
  nuevo := public.piso_miniatura_id(c.miniatura + 1);
  if viejo is not null then
    update public.piso_inventario v set copias = 0 where v.user_id = me and v.mueble = viejo;
  end if;
  perform public.piso_sumar(me, nuevo, 1);
  -- Con la primera pieza de todas, la vitrina de cristal para enseñarlas (una sola)
  if c.miniatura = 0 and not exists (select 1 from public.piso_inventario v where v.user_id = me and v.mueble = 'vitrina-miniaturas' and v.copias > 0) then
    perform public.piso_sumar(me, 'vitrina-miniaturas', 1);
  end if;
  -- En tu piso: la fase vieja pasa a la nueva, donde esté (colocada o aparcada)
  if viejo is not null then
    cambia := jsonb_build_object('de', viejo, 'a', nuevo);
    update public.pisos p
       set layout = p.layout
         || case when jsonb_typeof(p.layout -> 'items') = 'array' then jsonb_build_object('items', (
              select coalesce(jsonb_agg(case when e ->> 'id' = cambia ->> 'de' then jsonb_set(e, '{id}', cambia -> 'a') else e end order by o), '[]'::jsonb)
                from jsonb_array_elements(p.layout -> 'items') with ordinality as t(e, o))) else '{}'::jsonb end
         || case when jsonb_typeof(p.layout -> 'ocultos') = 'array' then jsonb_build_object('ocultos', (
              select coalesce(jsonb_agg(case when e ->> 'id' = cambia ->> 'de' then jsonb_set(e, '{id}', cambia -> 'a') else e end order by o), '[]'::jsonb)
                from jsonb_array_elements(p.layout -> 'ocultos') with ordinality as t(e, o))) else '{}'::jsonb end,
           updated_at = now()
     where p.user_id = me
       and (exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p.layout -> 'items') = 'array' then p.layout -> 'items' else '[]'::jsonb end) e where e ->> 'id' = viejo)
         or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p.layout -> 'ocultos') = 'array' then p.layout -> 'ocultos' else '[]'::jsonb end) e where e ->> 'id' = viejo));
  end if;
  return nuevo;
end;
$$;
revoke all on function public.piso_miniatura_avanzar(uuid) from public, anon, authenticated;
