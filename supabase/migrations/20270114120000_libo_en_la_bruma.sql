-- 1.199 · «Libo en la bruma», la cuarta especial: la estatua de Libo en pleno salto sobre un remolino de bruma, encima de su peana
-- de luz con la ciudad de ceniza (src/features/edificio/miniaturaLibo.js). Francisco, 4-12-2026, con la foto de una estatua de
-- coleccionista solo como género: «Podrías hacer otra que sea más tipo como la foto pero de libo con una capa de bruma»; tras
-- cuatro láminas, «Sí me convence» (partirla en piezas). Del libro, solo el ambiente (bruma, ceniza, monedas y líneas azules).
--
-- · Como el duelo y la arena: cada fase es la peana con la estatua en esa fase, 2 × 2 y en el suelo; la peana llega con la
--   primera pieza y no va en vitrinas ni expositores. Cada pieza, 150 Plumas.
-- · Se elige en el selector como las demás; sin elegir, va la última, detrás de la arena.
-- · El contador de antes (`miniatura`, el total de piezas) llega ahora hasta 54.
--
-- Necesita la de la 1.196 (20270111120000_miniaturas_especiales.sql). Re-ejecutable: seis filas del catálogo, dos límites y
-- cinco funciones redefinidas con las mismas firmas. No borra datos ni cambia políticas. La aplica Francisco en el SQL Editor.
-- Probada con PGlite (src/features/edificio/__tests__/miniatura-libo.rls.test.js).

-- ── Libo en la bruma, en el catálogo (los mismos que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('libo-bruma-miniatura-uno', 'suelo', 2, 2, null, 3, 'especial'),
  ('libo-bruma-miniatura-dos', 'suelo', 2, 2, null, 3, 'especial'),
  ('libo-bruma-miniatura-tres', 'suelo', 2, 2, null, 3, 'especial'),
  ('libo-bruma-miniatura-cuatro', 'suelo', 2, 2, null, 3, 'especial'),
  ('libo-bruma-miniatura-cinco', 'suelo', 2, 2, null, 3, 'especial'),
  ('libo-bruma-miniatura', 'suelo', 2, 2, null, 3, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── Se puede elegir y el total de piezas llega a 54 ──
alter table public.piso_cuentas drop constraint if exists piso_cuentas_elegida_check;
alter table public.piso_cuentas add constraint piso_cuentas_elegida_check check (elegida is null or elegida in ('libreria', 'victoriana', 'barco', 'dragon', 'bar', 'banos', 'bruma', 'arena', 'libo'));
alter table public.piso_cuentas drop constraint if exists piso_cuentas_miniatura_check;
alter table public.piso_cuentas add constraint piso_cuentas_miniatura_check check (miniatura between 0 and 54);

-- ── Las miniaturas, en el orden de siempre, y las especiales (las que traen su expositor) ──
create or replace function public.piso_miniaturas_orden()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['libreria', 'victoriana', 'barco', 'dragon', 'bar', 'banos', 'bruma', 'arena', 'libo'];
$$;
revoke all on function public.piso_miniaturas_orden() from public, anon, authenticated;

create or replace function public.piso_miniaturas_especiales()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['banos', 'bruma', 'arena', 'libo'];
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
          end)
      || case when fase = 6 then '' else '-' || (array['uno', 'dos', 'tres', 'cuatro', 'cinco'])[fase] end
  end;
$$;
revoke all on function public.piso_miniatura_fase_id(text, integer) from public, anon, authenticated;

-- ── Una pieza de la que montas, si te llegan las Plumas. Devuelve su id o null (la de la 1.196, con el total hasta 54) ──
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
         miniatura = least(54, (select coalesce(sum((v.value)::integer), 0) from jsonb_each_text(k.series || jsonb_build_object(serie, fase + 1)) v))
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
                from jsonb_array_elements(p.layout -> 'ocultos') with ordinality as t(e, o))) else '{}'::jsonb end,
           updated_at = now()
     where p.user_id = me
       and (exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p.layout -> 'items') = 'array' then p.layout -> 'items' else '[]'::jsonb end) e where e ->> 'id' = viejo)
         or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p.layout -> 'ocultos') = 'array' then p.layout -> 'ocultos' else '[]'::jsonb end) e where e ->> 'id' = viejo));
  end if;
  return nuevo;
end;
$$;
revoke all on function public.piso_miniatura_una(uuid) from public, anon, authenticated;
