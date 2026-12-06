-- 1.216 · «La botica del palacio», la quinta especial: una botica de palacio oriental (pabellón de columnas rojas y tejado verde,
-- la pared de cajoncitos de hierbas, el mostrador lacado, el ciruelo en flor y Libo de aprendiz moliendo en el mortero) en su
-- vitrina de palacio (src/features/edificio/miniaturaBotica.js). Francisco, 6-12-2026: «una miniatura inspirada en lo más iconico de
-- el anime de los diarios de la boticaria»; eligió la botica del palacio, especial con su expositor y Libo de aprendiz; al verla
-- en dibujo, «Sí, pártela». Del anime, solo el género y el ambiente.
--
-- · Como la estatua de Libo: cada fase es la vitrina con la botica en esa fase, 2 × 2 y en el suelo; la vitrina llega con la
--   primera pieza y no va en vitrinas ni expositores. Cada pieza, 150 Plumas.
-- · Se elige en el selector como las demás; sin elegir, va la última, detrás de la estatua de Libo.
-- · El contador de antes (`miniatura`, el total de piezas) llega ahora hasta 60.
-- · En la galería, su sitio fijo (7, 5), de 2 × 2, junto a la única (el mismo que SITIOS_GALERIA en galeriaMuseo.js). Lo que
--   estuviera encima de esas casillas vuelve a la balda, como en la 1.206: la copia sigue siendo de quien la tenía.
--
-- Necesita la de la 1.206 (20270119120000_galeria_museo.sql). Re-ejecutable: seis filas del catálogo, dos límites, seis funciones
-- redefinidas con las mismas firmas y el repaso de la galería. No borra datos ni cambia políticas. La aplica Francisco en el SQL
-- Editor. Probada con PGlite (src/features/edificio/__tests__/miniatura-botica.rls.test.js).

-- ── La botica del palacio, en el catálogo (los mismos que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('botica-palacio-miniatura-uno', 'suelo', 2, 2, null, 3, 'especial'),
  ('botica-palacio-miniatura-dos', 'suelo', 2, 2, null, 3, 'especial'),
  ('botica-palacio-miniatura-tres', 'suelo', 2, 2, null, 3, 'especial'),
  ('botica-palacio-miniatura-cuatro', 'suelo', 2, 2, null, 3, 'especial'),
  ('botica-palacio-miniatura-cinco', 'suelo', 2, 2, null, 3, 'especial'),
  ('botica-palacio-miniatura', 'suelo', 2, 2, null, 3, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── Se puede elegir y el total de piezas llega a 60 ──
alter table public.piso_cuentas drop constraint if exists piso_cuentas_elegida_check;
alter table public.piso_cuentas add constraint piso_cuentas_elegida_check check (elegida is null or elegida in ('libreria', 'victoriana', 'barco', 'dragon', 'bar', 'banos', 'bruma', 'arena', 'libo', 'botica'));
alter table public.piso_cuentas drop constraint if exists piso_cuentas_miniatura_check;
alter table public.piso_cuentas add constraint piso_cuentas_miniatura_check check (miniatura between 0 and 60);

-- ── Las miniaturas, en el orden de siempre, y las especiales (las que traen su expositor) ──
create or replace function public.piso_miniaturas_orden()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['libreria', 'victoriana', 'barco', 'dragon', 'bar', 'banos', 'bruma', 'arena', 'libo', 'botica'];
$$;
revoke all on function public.piso_miniaturas_orden() from public, anon, authenticated;

create or replace function public.piso_miniaturas_especiales()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['banos', 'bruma', 'arena', 'libo', 'botica'];
$$;
revoke all on function public.piso_miniaturas_especiales() from public, anon, authenticated;

-- El id del catálogo de la fase (1 a 6) de una miniatura (la sexta, sin sufijo), o null
create or replace function public.piso_miniatura_fase_id(serie text, fase integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when fase is null or fase < 1 or fase > 6 then null
    else (case serie
            when 'libreria' then 'libreria-miniatura'
            when 'victoriana' then 'casa-victoriana-miniatura'
            when 'barco' then 'barco-botella-miniatura'
            when 'dragon' then 'torre-dragon-miniatura'
            when 'bar' then 'bar-sotano-miniatura'
            when 'banos' then 'casa-banos-miniatura'
            when 'bruma' then 'duelo-bruma-miniatura'
            when 'arena' then 'arena-laguna-miniatura'
            when 'libo' then 'libo-bruma-miniatura'
            when 'botica' then 'botica-palacio-miniatura'
          end)
      || case when fase = 6 then '' else '-' || (array['uno', 'dos', 'tres', 'cuatro', 'cinco'])[fase] end
  end;
$$;
revoke all on function public.piso_miniatura_fase_id(text, integer) from public, anon, authenticated;

-- ── Una pieza de la que montas, si te llegan las Plumas (la de la 1.204, con el total hasta 60) ──
create or replace function public.piso_miniatura_una(me uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c record;
  serie text;
  precio integer;
  fase integer;
  viejo text;
  nuevo text;
  cambia jsonb;
begin
  select plumas, series, elegida into c from public.piso_cuentas where user_id = me for update;
  if not found then
    return null;
  end if;
  serie := public.piso_miniatura_montando(c.series, c.elegida);
  if serie is null then
    return null;
  end if;
  precio := public.piso_miniatura_precio(serie);
  if c.plumas < precio then
    return null;
  end if;
  fase := coalesce((c.series ->> serie)::integer, 0);
  viejo := public.piso_miniatura_fase_id(serie, fase);
  nuevo := public.piso_miniatura_fase_id(serie, fase + 1);
  update public.piso_cuentas k
     set plumas = k.plumas - precio,
         series = k.series || jsonb_build_object(serie, fase + 1),
         miniatura = least(60, (select coalesce(sum((v.value)::integer), 0) from jsonb_each_text(k.series || jsonb_build_object(serie, fase + 1)) v))
   where k.user_id = me;
  if viejo is not null then
    update public.piso_inventario v set copias = 0 where v.user_id = me and v.mueble = viejo;
  end if;
  perform public.piso_sumar(me, nuevo, 1);
  -- La vitrina de cristal llega con la primera pieza de todas las de vitrina (las especiales traen su expositor)
  if not (serie = any (public.piso_miniaturas_especiales())) and fase = 0
     and (select coalesce(sum((v.value)::integer), 0) from jsonb_each_text(c.series) v where not (v.key = any (public.piso_miniaturas_especiales()))) = 0
     and not exists (select 1 from public.piso_inventario v where v.user_id = me and v.mueble = 'vitrina-miniaturas' and v.copias > 0) then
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
                from jsonb_array_elements(p.layout -> 'ocultos') with ordinality as t(e, o))) else '{}'::jsonb end
         -- 1.204: y en las salas de la casa
         || case when jsonb_typeof(p.layout -> 'salas') = 'object' then jsonb_build_object('salas', (
              select coalesce(jsonb_object_agg(s.key, (
                select coalesce(jsonb_agg(case when e ->> 'id' = cambia ->> 'de' then jsonb_set(e, '{id}', cambia -> 'a') else e end order by o), '[]'::jsonb)
                  from jsonb_array_elements(case when jsonb_typeof(s.value) = 'array' then s.value else '[]'::jsonb end) with ordinality as t(e, o))), '{}'::jsonb)
                from jsonb_each(p.layout -> 'salas') s)) else '{}'::jsonb end,
           updated_at = now()
     where p.user_id = me
       and (exists (select 1 from public.piso_colocados(p.layout) e where e ->> 'id' = viejo)
         or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p.layout -> 'ocultos') = 'array' then p.layout -> 'ocultos' else '[]'::jsonb end) e where e ->> 'id' = viejo));
  end if;
  return nuevo;
end;
$$;
revoke all on function public.piso_miniatura_una(uuid) from public, anon, authenticated;

-- ── La galería: además del paso del arco, los once sitios fijos de las miniaturas (con el de la botica) ──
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
        from (values (1, 0, 2, 2), (4, 0, 2, 2), (1, 7, 2, 2), (4, 7, 2, 2), (7, 3, 2, 2), (7, 5, 2, 2), (3, 0, 1, 1), (6, 0, 1, 1), (3, 8, 1, 1), (6, 8, 2, 1), (8, 1, 1, 1)) s(sx, sy, sw, sd)
        where x < s.sx + s.sw and s.sx < x + w and y < s.sy + s.sd and s.sy < y + d
      )
    when 'terraza' then x < h + 2 and h < x + w and y < 1 and 0 < y + d
    else false
  end
  from (select public.piso_sala_hueco(sala) as h) t;
$$;
revoke all on function public.piso_sala_paso_tapado(text, integer, integer, integer, integer) from public, anon, authenticated;

-- Lo que pisaba un sitio (ahora también el de la botica), de vuelta a la balda (piso a piso, solo los que cambian)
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
     where not ((e ->> 'id') ~ '^(casa-banos|duelo-bruma|arena-laguna|libo-bruma|botica-palacio|maestro)-miniatura')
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
