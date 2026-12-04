-- 1.195 · Eliges qué miniatura montas, la casa de baños en su pabellón y el cambio de Libocoins por Plumas
-- (docs/qa/miniaturas-elegir.md). Francisco, 3-12-2026, tras ver la casa de baños en dibujo: «Con plumas pero que esta traiga su
-- pabellón incluido y que por lo mismo cueste más de conseguir, además añade el selector de miniatura para elegir cual quieres
-- conseguir»; maqueta aprobada («Si»): 150 Plumas por pieza de la casa de baños y el pabellón llega con su primera pieza. En el
-- mismo mensaje: «añade una manera para que de manera limitada puedas cambiar libocoins por plumas» (cifras elegidas: «2 por 1, 30
-- a la semana»). Solo el género y el ambiente: ni nombres, ni logotipos, ni decorados reconocibles.
--
-- · Las piezas se cuentan por miniatura (`piso_cuentas.series`: {"libreria": 6, "victoriana": 2…}) y no en una sola cola. Nadie
--   pierde nada: se sacan del contador de antes (`miniatura`, de 0 a 30, en el orden librería, casa, barco, torre y bar). El
--   contador sigue, con el total de piezas (ahora de 0 a 36), para la app de antes.
-- · `piso_cuentas.elegida`: la miniatura que montas. Sin elegir, o acabada la elegida, la primera sin acabar en el orden de siempre
--   (librería, casa, barco, torre, bar y la casa de baños): quien no elija sigue como hasta ahora.
-- · La casa de baños (`casa-banos-miniatura-uno` a `-cinco` y `casa-banos-miniatura`) va dentro de su pabellón con luces: cada fase
--   es el pabellón con la casa en esa fase, 2 × 2 y en el suelo. No va en vitrinas ni expositores. Cada pieza, 150 Plumas.
-- · Libocoins (por dentro, `tickets`) por Plumas: 2 por Pluma, de 10 en 10, hasta 30 Plumas por semana (de lunes a domingo). Nunca
--   al revés ni entre cuentas. La semana y lo cambiado se cuentan aquí (`cambio_semana`, `cambio_plumas`).
-- · Con Plumas de sobra (las que se guardaron con todo acabado, o al elegir una más barata), llegan las piezas que den, de una vez.
--
-- Necesita las de la 1.171 a la 1.192. Re-ejecutable: seis filas del catálogo, cuatro columnas (con su límite), las piezas de cada
-- cuenta (solo donde aún no se han contado), funciones nuevas y redefinidas con las mismas firmas (`piso_miniatura_avanzar`,
-- `piso_mi_armario`, `piso_visita`). No borra datos ni cambia políticas. La aplica Francisco en el SQL Editor. Probada con PGlite
-- (src/features/edificio/__tests__/miniaturas-elegir.rls.test.js).

-- ── La casa de baños en su pabellón, en el catálogo (las mismas que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('casa-banos-miniatura-uno', 'suelo', 2, 2, null, 3, 'especial'),
  ('casa-banos-miniatura-dos', 'suelo', 2, 2, null, 3, 'especial'),
  ('casa-banos-miniatura-tres', 'suelo', 2, 2, null, 3, 'especial'),
  ('casa-banos-miniatura-cuatro', 'suelo', 2, 2, null, 3, 'especial'),
  ('casa-banos-miniatura-cinco', 'suelo', 2, 2, null, 3, 'especial'),
  ('casa-banos-miniatura', 'suelo', 2, 2, null, 3, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── Las piezas de cada miniatura, la elegida y el cambio de la semana ──
alter table public.piso_cuentas add column if not exists series jsonb not null default '{}'::jsonb;
alter table public.piso_cuentas add column if not exists elegida text;
alter table public.piso_cuentas add column if not exists cambio_semana date;
alter table public.piso_cuentas add column if not exists cambio_plumas smallint not null default 0;
alter table public.piso_cuentas drop constraint if exists piso_cuentas_series_check;
alter table public.piso_cuentas add constraint piso_cuentas_series_check check (jsonb_typeof(series) = 'object');
alter table public.piso_cuentas drop constraint if exists piso_cuentas_elegida_check;
alter table public.piso_cuentas add constraint piso_cuentas_elegida_check check (elegida is null or elegida in ('libreria', 'victoriana', 'barco', 'dragon', 'bar', 'banos'));
alter table public.piso_cuentas drop constraint if exists piso_cuentas_cambio_plumas_check;
alter table public.piso_cuentas add constraint piso_cuentas_cambio_plumas_check check (cambio_plumas between 0 and 30);
alter table public.piso_cuentas drop constraint if exists piso_cuentas_miniatura_check;
alter table public.piso_cuentas add constraint piso_cuentas_miniatura_check check (miniatura between 0 and 36);

-- Las piezas de antes, por miniatura (solo en las cuentas que aún no las tienen contadas así)
update public.piso_cuentas c
   set series = jsonb_build_object(
     'libreria', greatest(0, least(6, c.miniatura)),
     'victoriana', greatest(0, least(6, c.miniatura - 6)),
     'barco', greatest(0, least(6, c.miniatura - 12)),
     'dragon', greatest(0, least(6, c.miniatura - 18)),
     'bar', greatest(0, least(6, c.miniatura - 24)))
 where c.miniatura > 0 and c.series = '{}'::jsonb;

-- ── Las miniaturas, en el orden de siempre, y lo que cuesta cada pieza ──
create or replace function public.piso_miniaturas_orden()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['libreria', 'victoriana', 'barco', 'dragon', 'bar', 'banos'];
$$;
revoke all on function public.piso_miniaturas_orden() from public, anon, authenticated;

create or replace function public.piso_miniatura_precio(serie text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when serie = 'banos' then 150 else 90 end;
$$;
revoke all on function public.piso_miniatura_precio(text) from public, anon, authenticated;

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
          end)
      || case when fase = 6 then '' else '-' || (array['uno', 'dos', 'tres', 'cuatro', 'cinco'])[fase] end
  end;
$$;
revoke all on function public.piso_miniatura_fase_id(text, integer) from public, anon, authenticated;

-- La que montas: la elegida si no está acabada; si no, la primera sin acabar en el orden de siempre; null con todas acabadas
create or replace function public.piso_miniatura_montando(series jsonb, elegida text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when elegida = any (public.piso_miniaturas_orden()) and coalesce((series ->> elegida)::integer, 0) < 6 then elegida
    else (select s from unnest(public.piso_miniaturas_orden()) with ordinality as o(s, k)
           where coalesce((series ->> o.s)::integer, 0) < 6 order by k limit 1)
  end;
$$;
revoke all on function public.piso_miniatura_montando(jsonb, text) from public, anon, authenticated;

-- ── Una pieza de la que montas, si te llegan las Plumas. Devuelve su id o null ──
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
         miniatura = least(36, (select coalesce(sum((v.value)::integer), 0) from jsonb_each_text(k.series || jsonb_build_object(serie, fase + 1)) v))
   where k.user_id = me;
  if viejo is not null then
    update public.piso_inventario v set copias = 0 where v.user_id = me and v.mueble = viejo;
  end if;
  perform public.piso_sumar(me, nuevo, 1);
  -- La vitrina de cristal llega con la primera pieza de todas las de vitrina (la casa de baños trae su pabellón)
  if serie <> 'banos' and fase = 0
     and (select coalesce(sum((v.value)::integer), 0) from jsonb_each_text(c.series) v where v.key <> 'banos') = 0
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

-- La misma firma que en la 1.171 (la llama piso_mision_diaria): ahora, todas las piezas que den tus Plumas (como mucho seis, las
-- de una miniatura entera) y devuelve la última, o null
create or replace function public.piso_miniatura_avanzar(me uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  ultima text := null;
  otra text;
begin
  for k in 1..6 loop
    otra := public.piso_miniatura_una(me);
    exit when otra is null;
    ultima := otra;
  end loop;
  return ultima;
end;
$$;
revoke all on function public.piso_miniatura_avanzar(uuid) from public, anon, authenticated;

-- ── Mi armario, con lo de las miniaturas: las piezas de cada una, la que montas, lo que cuesta su pieza y lo cambiado esta semana ──
create or replace function public.piso_mi_armario(dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  c record;
  montando text;
begin
  select k.plumas, k.miniatura, k.series, k.elegida, k.cambio_semana, k.cambio_plumas into c from public.piso_cuentas k where k.user_id = me;
  montando := public.piso_miniatura_montando(coalesce(c.series, '{}'::jsonb), c.elegida);
  return jsonb_build_object(
    'prendas', coalesce((select jsonb_agg(x.prenda order by x.ganada, x.prenda) from public.piso_prendas x where x.user_id = me), '[]'::jsonb),
    'hechas', coalesce((select jsonb_agg(d.mision order by d.hecha) from public.piso_diarias d where d.user_id = me and d.dia = piso_mi_armario.dia), '[]'::jsonb),
    'nueva', null,
    'plumas', coalesce(c.plumas, 0),
    'piezas', coalesce(c.miniatura, 0),
    'series', coalesce(c.series, '{}'::jsonb),
    'montando', montando,
    'precio', case when montando is null then null else public.piso_miniatura_precio(montando) end,
    'cambiadas', case when c.cambio_semana = date_trunc('week', current_date)::date then c.cambio_plumas else 0 end
  );
end;
$$;
revoke all on function public.piso_mi_armario(date) from public, anon;
grant execute on function public.piso_mi_armario(date) to authenticated;

-- ── Elegir qué miniatura montas. Con Plumas de sobra para ella, sus piezas llegan ya. Devuelve el armario (con `pieza` e
--    `inventario` si ha llegado alguna) ──
create or replace function public.piso_miniatura_elegir(serie text, dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  pieza text;
  res jsonb;
begin
  if serie is null or not (serie = any (public.piso_miniaturas_orden())) then
    raise exception 'Esa miniatura no existe.' using errcode = 'P0001';
  end if;
  perform public.piso_inventario_asegurar(me);
  if coalesce((select (k.series ->> serie)::integer from public.piso_cuentas k where k.user_id = me), 0) >= 6 then
    raise exception 'Esa miniatura ya está acabada.' using errcode = 'P0001';
  end if;
  update public.piso_cuentas set elegida = serie where user_id = me;
  pieza := public.piso_miniatura_avanzar(me);
  res := public.piso_mi_armario(dia) || jsonb_build_object('pieza', pieza);
  if pieza is not null then
    res := res || jsonb_build_object('inventario', public.piso_mi_inventario());
  end if;
  return res;
end;
$$;
revoke all on function public.piso_miniatura_elegir(text, date) from public, anon;
grant execute on function public.piso_miniatura_elegir(text, date) to authenticated;

-- ── Cambiar Libocoins por Plumas: 2 por Pluma, de 10 en 10, hasta 30 Plumas por semana. Devuelve el armario con tu inventario
--    (y tu saldo) y, si llegan a una pieza, `pieza` ──
create or replace function public.piso_plumas_cambiar(cuantas integer, dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  semana date := date_trunc('week', current_date)::date;
  c record;
  usadas integer;
  pieza text;
begin
  if cuantas is null or cuantas not in (10, 20, 30) then
    raise exception 'Las Plumas se cambian de 10 en 10, hasta 30.' using errcode = 'P0001';
  end if;
  perform public.piso_inventario_asegurar(me);
  select k.tickets, k.cambio_semana, k.cambio_plumas into c from public.piso_cuentas k where k.user_id = me for update;
  usadas := case when c.cambio_semana = semana then c.cambio_plumas else 0 end;
  if usadas + cuantas > 30 then
    raise exception 'Esta semana ya no puedes cambiar tantas: te quedan %.', 30 - usadas using errcode = 'P0001';
  end if;
  if c.tickets < cuantas * 2 then
    raise exception 'No tienes Libocoins suficientes.' using errcode = 'P0001';
  end if;
  update public.piso_cuentas
     set tickets = tickets - cuantas * 2,
         plumas = least(100000, plumas + cuantas),
         cambio_semana = semana,
         cambio_plumas = usadas + cuantas
   where user_id = me;
  pieza := public.piso_miniatura_avanzar(me);
  return public.piso_mi_armario(dia) || jsonb_build_object('pieza', pieza, 'inventario', public.piso_mi_inventario());
end;
$$;
revoke all on function public.piso_plumas_cambiar(integer, date) from public, anon;
grant execute on function public.piso_plumas_cambiar(integer, date) to authenticated;

-- ── La visita (la de la 1.172), con las piezas de cada miniatura de quien te recibe: sus vitrinas enseñan las suyas ──
create or replace function public.piso_visita(lector uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  salida jsonb;
begin
  if me is null or lector is null or lector = me then
    return null;
  end if;
  if not public.community_member(me) or not public.community_member(lector) or public.is_blocked_pair(lector) then
    return null;
  end if;
  if not public.mismo_edificio(lector)
     and not exists (select 1 from public.follows f where f.follower = me and f.followed = lector) then
    return null;
  end if;
  select jsonb_build_object('user_id', s.user_id, 'alias', p.alias, 'avatar_id', p.avatar_id, 'puerta', v.puerta, 'layout', s.layout,
                            'miniaturas', coalesce((select least(30, k.miniatura) from public.piso_cuentas k where k.user_id = s.user_id), 0),
                            'series', coalesce((select k.series from public.piso_cuentas k where k.user_id = s.user_id), '{}'::jsonb))
    into salida
    from public.pisos s
    join public.edificio_vecinos v on v.user_id = s.user_id
    join public.profiles p on p.user_id = s.user_id
   where s.user_id = lector;
  return salida;
end;
$$;
revoke all on function public.piso_visita(uuid) from public, anon;
grant execute on function public.piso_visita(uuid) to authenticated;
