-- 1.225 · La galería, un museo de noche. Francisco, 8-12-2026: «si es necesario ajusta el tamaño de la sala de miniaturas y añade
-- alguna decoración adicional que haga que se vea super cozy y impactante la sala»; eligió «Museo de noche».
--
-- · La galería pasa de 9 × 9 y 30 muebles a 12 × 10 y 40: crece hacia fuera desde el arco y hasta el fondo de un cuarto de
--   10 × 10 (la galería solo llega tras la primera obra), así que no se sale por delante ni choca con la terracita.
-- · Sus sitios fijos, repartidos de nuevo (los mismos que SITIOS_GALERIA en src/features/edificio/galeriaMuseo.js), con uno más:
--   el del bosque bajo la lluvia, la miniatura única del calendario. Y lo fijo del museo de noche (FIJOS_GALERIA): dos bancos de
--   terciopelo y dos plantas grandes. Ahí no se pone nada de suelo, como en los sitios.
-- · Lo que estuviera encima de esas casillas vuelve a la balda, como en la 1.206 y la 1.216: la copia sigue siendo de quien la
--   tenía. Las miniaturas con peana propia (ahora también el bosque) salen de la galería y se ven en la suya.
--
-- Necesita la de la 1.216 (20270126120000_botica_del_palacio.sql). Re-ejecutable: cuatro funciones redefinidas con las mismas
-- firmas y el repaso de la galería. No borra datos ni cambia políticas. La aplica Francisco en el SQL Editor. Probada con PGlite
-- (src/features/edificio/__tests__/galeria-noche.rls.test.js).

-- ── Las medidas de cada sala (las mismas que SALAS en src/features/edificio/salas.js) ──
create or replace function public.piso_sala_ancho(sala text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case sala when 'terraza' then 5 when 'galeria' then 12 end;
$$;
revoke all on function public.piso_sala_ancho(text) from public, anon, authenticated;

create or replace function public.piso_sala_fondo(sala text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case sala when 'terraza' then 3 when 'galeria' then 10 end;
$$;
revoke all on function public.piso_sala_fondo(text) from public, anon, authenticated;

create or replace function public.piso_sala_muebles(sala text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case sala when 'terraza' then 12 when 'galeria' then 40 end;
$$;
revoke all on function public.piso_sala_muebles(text) from public, anon, authenticated;

-- ── La galería: además del paso del arco, los doce sitios de las miniaturas, los dos bancos y las dos plantas ──
create or replace function public.piso_sala_paso_tapado(sala text, x integer, y integer, w integer, d integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case sala
    when 'galeria' then (x < 1 and 0 < x + w and y < h + 2 and h < y + d)
      or exists (
        select 1
        from (values
          -- banos, bruma, arena, libo, maestro, bosque, botica
          (1, 0, 2, 2), (6, 0, 2, 2), (1, 8, 2, 2), (6, 8, 2, 2), (10, 3, 2, 2), (10, 0, 2, 2), (10, 8, 2, 2),
          -- libreria, victoriana, barco, dragon, bar
          (4, 0, 1, 1), (9, 0, 1, 1), (4, 9, 1, 1), (8, 9, 2, 1), (11, 6, 1, 1),
          -- los bancos y las plantas
          (3, 6, 2, 1), (7, 6, 2, 1), (0, 0, 1, 1), (0, 9, 1, 1)
        ) s(sx, sy, sw, sd)
        where x < s.sx + s.sw and s.sx < x + w and y < s.sy + s.sd and s.sy < y + d
      )
    when 'terraza' then x < h + 2 and h < x + w and y < 1 and 0 < y + d
    else false
  end
  from (select public.piso_sala_hueco(sala) as h) t;
$$;
revoke all on function public.piso_sala_paso_tapado(text, integer, integer, integer, integer) from public, anon, authenticated;

-- Lo que pisa un sitio, un banco o una planta, de vuelta a la balda (piso a piso, solo los que cambian); las de peana propia,
-- también el bosque, a la suya
do $$
declare
  p record;
  queda jsonb;
  casa jsonb;
  repartos jsonb;
begin
  for p in select user_id, layout from public.pisos where jsonb_typeof(layout -> 'salas' -> 'galeria') = 'array' loop
    select coalesce(jsonb_agg(e order by o), '[]'::jsonb) into queda
      from jsonb_array_elements(p.layout -> 'salas' -> 'galeria') with ordinality as t(e, o)
      left join public.piso_catalogo k on k.id = e ->> 'id'
     where not ((e ->> 'id') ~ '^(casa-banos|duelo-bruma|arena-laguna|libo-bruma|botica-palacio|maestro|bosque)-miniatura')
       and not (
         coalesce(k.capa, '') = 'suelo'
         and jsonb_typeof(e -> 'x') = 'number' and jsonb_typeof(e -> 'y') = 'number'
         and public.piso_sala_paso_tapado('galeria', (e ->> 'x')::integer, (e ->> 'y')::integer,
               case when coalesce((e ->> 'rot')::integer, 0) % 2 = 1 then k.d else k.w end,
               case when coalesce((e ->> 'rot')::integer, 0) % 2 = 1 then k.w else k.d end)
       );
    if jsonb_array_length(queda) = jsonb_array_length(p.layout -> 'salas' -> 'galeria') then
      continue;
    end if;
    casa := jsonb_set(p.layout, '{salas,galeria}', queda);
    -- El reparto de las miniaturas, sin los expositores que han salido
    if jsonb_typeof(casa -> 'expositores') = 'object' then
      select coalesce(jsonb_object_agg(ex.key, ex.value), '{}'::jsonb) into repartos
        from jsonb_each(casa -> 'expositores') ex
       where exists (
         select 1
         from (select e from public.piso_colocados(casa) e union all select e from jsonb_array_elements(coalesce(casa -> 'ocultos', '[]'::jsonb)) e) t
         where t.e -> 'uid' = ex.value
       );
      casa := case when repartos = '{}'::jsonb then casa - 'expositores' else casa || jsonb_build_object('expositores', repartos) end;
    end if;
    update public.pisos set layout = casa where user_id = p.user_id;
  end loop;
end;
$$;
