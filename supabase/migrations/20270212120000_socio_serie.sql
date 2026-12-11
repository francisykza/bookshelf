-- 1.244 · LiboPremium+, la serie de socio (Francisco, 8-12-2026, «B, una serie nueva de socio»; docs/qa/libopremium.md §2.4 y §2.6):
-- «El puente de los jinetes» (src/features/edificio/miniaturaPuente.js), seis piezas en su expositor de roca y bronce. Al verla en
-- dibujo, «Hazla más espectacular y escenografíca, y que los dragones se vean más imponentes» y, el 11-12-2026, «Sí, pártela».
--
-- · No se monta con Plumas ni se elige: con LiboPremium+, **la primera pieza al unirte y otra cada mes** (una por cada mes de
--   socio, el mismo de los Libocoins de `socio_cobros`). Si lo dejas, lo montado se queda y sigue al volver; dejarlo y volver a
--   activarlo dentro del mismo mes no da otra.
-- · Cada fase es el expositor con el puente en esa fase, 2 × 2 y en el suelo; el expositor llega con la primera pieza y no va en
--   vitrinas. Lo que llevas se apunta en `piso_cuentas.series` ('puente'), como las demás (así lo ven tus visitas), pero no cuenta
--   en el total de piezas de las de Plumas (`miniatura`, hasta 60), que solo suma las de `piso_miniaturas_orden()`.
-- · La pieza llega en la respuesta de `socio_al_dia` y de `socio_probar` (`serie`: { pieza, desde }, y el inventario), una vez;
--   si la dio otra llamada (`piso_hoy` también cobra), espera apuntada hasta la siguiente de esas dos.
-- · En la galería, su sitio fijo (1, 5), de 2 × 2, junto al arco (el mismo que SITIOS_GALERIA en galeriaMuseo.js), y se puede
--   girar en su peana.
--
-- Necesita la de la 1.235 (20270210120000_socio_bienvenida.sql) y la de la 1.226 (20270203120000_giros_galeria.sql).
-- Re-ejecutable: seis filas del catálogo, una tabla nueva y funciones redefinidas con las mismas firmas (piso_miniatura_fase_id,
-- piso_miniaturas_especiales, piso_miniatura_una, piso_sala_paso_tapado, piso_valido, socio_cobrar, socio_al_dia y socio_probar,
-- copiadas de las últimas que las definen con lo del puente). No borra datos ni cambia políticas. La aplica Francisco en el SQL
-- Editor. Probada con PGlite (src/features/premium/__tests__/socio-serie.rls.test.js).

-- ── El puente de los jinetes, en el catálogo (los mismos que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('puente-jinetes-miniatura-uno', 'suelo', 2, 2, null, 3, 'especial'),
  ('puente-jinetes-miniatura-dos', 'suelo', 2, 2, null, 3, 'especial'),
  ('puente-jinetes-miniatura-tres', 'suelo', 2, 2, null, 3, 'especial'),
  ('puente-jinetes-miniatura-cuatro', 'suelo', 2, 2, null, 3, 'especial'),
  ('puente-jinetes-miniatura-cinco', 'suelo', 2, 2, null, 3, 'especial'),
  ('puente-jinetes-miniatura', 'suelo', 2, 2, null, 3, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── Lo de cada cuenta: el mes de socio de la última pieza y la pieza que aún no se ha contado a la app ──
create table if not exists public.socio_serie (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  mes       date,
  pieza     text,
  desde     smallint check (desde between 0 and 5)
);
alter table public.socio_serie enable row level security;
revoke all on table public.socio_serie from anon, authenticated;

-- ── Las especiales (traen su expositor y no van en vitrinas), ahora con el puente ──
create or replace function public.piso_miniaturas_especiales()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['banos', 'bruma', 'arena', 'libo', 'botica', 'puente'];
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
            when 'puente' then 'puente-jinetes-miniatura'
          end)
      || case when fase = 6 then '' else '-' || (array['uno', 'dos', 'tres', 'cuatro', 'cinco'])[fase] end
  end;
$$;
revoke all on function public.piso_miniatura_fase_id(text, integer) from public, anon, authenticated;

-- ── Una pieza de la que montas con Plumas (la de la 1.216): el total solo suma las de Plumas, no la serie de socio ──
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
         miniatura = least(60, (select coalesce(sum((v.value)::integer), 0) from jsonb_each_text(k.series || jsonb_build_object(serie, fase + 1)) v where v.key = any (public.piso_miniaturas_orden())))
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

-- ── La siguiente pieza del puente: la fase nueva en tu inventario y en tu piso (donde esté la de antes), y apuntada para la app.
-- Devuelve el id nuevo, o null si ya está acabado ──
create or replace function public.socio_serie_pieza(me uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  fase integer;
  viejo text;
  nuevo text;
  cambia jsonb;
begin
  perform public.piso_inventario_asegurar(me);
  select coalesce((k.series ->> 'puente')::integer, 0) into fase from public.piso_cuentas k where k.user_id = me for update;
  if not found or fase >= 6 then
    return null;
  end if;
  viejo := public.piso_miniatura_fase_id('puente', fase);
  nuevo := public.piso_miniatura_fase_id('puente', fase + 1);
  update public.piso_cuentas k set series = k.series || jsonb_build_object('puente', fase + 1) where k.user_id = me;
  if viejo is not null then
    update public.piso_inventario v set copias = 0 where v.user_id = me and v.mueble = viejo;
  end if;
  perform public.piso_sumar(me, nuevo, 1);
  -- En tu piso: la fase vieja pasa a la nueva, donde esté (colocada, aparcada o en una sala), como en piso_miniatura_una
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
revoke all on function public.socio_serie_pieza(uuid) from public, anon, authenticated;

-- ── Con LiboPremium+, la pieza de este mes de socio (`mes`: el comienzo del mes de `socio_cobros`), si aún no ha llegado. Lo
-- llegado y no contado a la app se suma (si llegan dos antes de contarlo, `desde` sigue siendo la de antes de la primera) ──
create or replace function public.socio_serie_al_dia(me uuid, mes date)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r record;
  fase integer;
  nueva text;
begin
  if me is null or mes is null or public.socio_plan_de(me) is distinct from 'plus' then
    return null;
  end if;
  insert into public.socio_serie (user_id) values (me) on conflict (user_id) do nothing;
  select * into r from public.socio_serie s where s.user_id = me for update;
  if r.mes is not distinct from socio_serie_al_dia.mes then
    return null;
  end if;
  select coalesce((k.series ->> 'puente')::integer, 0) into fase from public.piso_cuentas k where k.user_id = me;
  update public.socio_serie set mes = socio_serie_al_dia.mes where user_id = me;
  if fase >= 6 then
    return null;
  end if;
  nueva := public.socio_serie_pieza(me);
  if nueva is not null then
    update public.socio_serie s set pieza = nueva, desde = coalesce(r.desde, fase)::smallint where s.user_id = me;
  end if;
  return nueva;
end;
$$;
revoke all on function public.socio_serie_al_dia(uuid, date) from public, anon, authenticated;

-- ── Lo que ha llegado de la serie y aún no se ha contado a la app: { serie: { pieza, desde }, inventario }, una sola vez ──
create or replace function public.socio_serie_entregar(me uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r record;
begin
  select * into r from public.socio_serie s where s.user_id = me and s.pieza is not null for update;
  if not found then
    return '{}'::jsonb;
  end if;
  update public.socio_serie set pieza = null, desde = null where user_id = me;
  return jsonb_build_object('serie', jsonb_build_object('pieza', r.pieza, 'desde', r.desde), 'inventario', public.piso_mi_inventario());
end;
$$;
revoke all on function public.socio_serie_entregar(uuid) from public, anon, authenticated;

-- ── Cobra lo que toque a `me` (la de la 1.233) y, con LiboPremium+, la pieza del mes ──
create or replace function public.socio_cobrar(me uuid, dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  plan text := public.socio_plan_de(me);
  cifras jsonb := public.socio_monedas(plan);
  hoy date := public.socio_hoy();
  k record;
  dar_mes integer := 0;
  dar_dia integer := 0;
begin
  if plan is null or me is null then
    return jsonb_build_object('mes', 0, 'dia', 0);
  end if;
  perform public.piso_inventario_asegurar(me);
  insert into public.socio_cobros (user_id) values (me) on conflict (user_id) do nothing;
  select * into k from public.socio_cobros s where s.user_id = me for update;
  if k.mes_desde is null or hoy >= k.mes_desde + 30 then
    dar_mes := (cifras ->> 'mes')::integer;
    update public.socio_cobros set mes_desde = hoy, mes_pagado = dar_mes where user_id = me;
  elsif (cifras ->> 'mes')::integer > k.mes_pagado then
    dar_mes := (cifras ->> 'mes')::integer - k.mes_pagado;
    update public.socio_cobros set mes_pagado = (cifras ->> 'mes')::integer where user_id = me;
  end if;
  if socio_cobrar.dia is not null then
    if socio_cobrar.dia < hoy - 1 or socio_cobrar.dia > hoy + 1 then
      raise exception 'Ese día no se puede ver.' using errcode = 'P0001';
    end if;
    if k.dia is null or socio_cobrar.dia > k.dia then
      dar_dia := (cifras ->> 'dia')::integer;
      update public.socio_cobros set dia = socio_cobrar.dia, dia_pagado = dar_dia where user_id = me;
    elsif socio_cobrar.dia = k.dia and (cifras ->> 'dia')::integer > k.dia_pagado then
      dar_dia := (cifras ->> 'dia')::integer - k.dia_pagado;
      update public.socio_cobros set dia_pagado = (cifras ->> 'dia')::integer where user_id = me;
    end if;
  end if;
  if dar_mes + dar_dia > 0 then
    update public.piso_cuentas set tickets = least(100000, tickets + dar_mes + dar_dia) where user_id = me;
  end if;
  -- 1.244 · La serie de socio: con LiboPremium+, una pieza por cada mes de socio (el de `socio_cobros`), la primera al unirte
  if plan = 'plus' then
    perform public.socio_serie_al_dia(me, (select s.mes_desde from public.socio_cobros s where s.user_id = me));
  end if;
  return jsonb_build_object('mes', dar_mes, 'dia', dar_dia);
end;
$$;
revoke all on function public.socio_cobrar(uuid, date) from public, anon, authenticated;

-- ── Al entrar con cuenta (la de la 1.233), con lo que haya llegado de la serie ──
create or replace function public.socio_al_dia(dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  cobrado jsonb := public.socio_cobrar(me, dia);
begin
  return public.socio_mi_estado() || jsonb_build_object(
    'cobrado', cobrado,
    'tickets', (select k.tickets from public.piso_cuentas k where k.user_id = me)
  ) || public.socio_serie_entregar(me);
end;
$$;
revoke all on function public.socio_al_dia(date) from public, anon;
grant execute on function public.socio_al_dia(date) to authenticated;

-- ── Probar un plan (la de la 1.233): al activar LiboPremium+, la primera pieza al momento ──
create or replace function public.socio_probar(plan text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  cobrado jsonb;
begin
  if not exists (select 1 from public.socio_probadores p where p.user_id = me) then
    raise exception 'socio:probador' using errcode = 'P0001';
  end if;
  if plan is null or plan not in ('premium', 'plus') then
    raise exception 'socio:plan' using errcode = 'P0001';
  end if;
  insert into public.socio_estado (user_id, plan, prueba) values (me, socio_probar.plan, true)
  on conflict (user_id) do update set plan = excluded.plan where public.socio_estado.prueba;
  cobrado := public.socio_cobrar(me, null);
  return public.socio_mi_estado() || jsonb_build_object(
    'cobrado', cobrado,
    'tickets', (select k.tickets from public.piso_cuentas k where k.user_id = me)
  ) || public.socio_serie_entregar(me);
end;
$$;
revoke all on function public.socio_probar(text) from public, anon;
grant execute on function public.socio_probar(text) to authenticated;

-- ── La galería: los sitios de la 1.225 y el del puente ──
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
          -- banos, bruma, arena, libo, maestro, bosque, botica y, desde la 1.244, el puente (la serie de socio)
          (1, 0, 2, 2), (6, 0, 2, 2), (1, 8, 2, 2), (6, 8, 2, 2), (10, 3, 2, 2), (10, 0, 2, 2), (10, 8, 2, 2), (1, 5, 2, 2),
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

-- ── El piso (el de la 1.226): el puente también se puede girar en su peana ──
create or replace function public.piso_valido(layout jsonb)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  it jsonb;
  ex record;
  gi record;
  s record;
  lado integer := 9;
  tope integer := 40;
  hueco_der integer;
  hueco_frente integer;
begin
  if layout is null or jsonb_typeof(layout) <> 'object' then
    return false;
  end if;
  if exists (select 1 from jsonb_object_keys(layout) k where k not in ('v', 'pared', 'suelo', 'sueloTono', 'revest', 'items', 'ocultos', 'expositores', 'giros', 'tam', 'salas')) then
    return false;
  end if;
  -- 1.197: con obras, el lado del piso (10, 11 o 12) y los muebles que caben (46, 52 o 60); sin `tam`, 9 × 9 y 40
  if layout ? 'tam' then
    if not public.piso_entero(layout -> 'tam') or (layout ->> 'tam')::integer not between 9 and 12 then
      return false;
    end if;
    lado := (layout ->> 'tam')::integer;
    tope := public.piso_muebles_de(lado);
  end if;
  -- 1.204: las salas de la casa, cada una con sus medidas, solo lo de suelo
  if layout ? 'salas' then
    if jsonb_typeof(layout -> 'salas') <> 'object' then
      return false;
    end if;
    for s in select key, value from jsonb_each(layout -> 'salas') loop
      if s.key not in ('terraza', 'galeria') then
        return false;
      end if;
      if not public.piso_lista_valida(s.value, public.piso_sala_ancho(s.key), public.piso_sala_fondo(s.key), public.piso_sala_muebles(s.key), true, null, null) then
        return false;
      end if;
      -- Detrás del paso, nada de suelo (lo de encima va sobre algo de suelo, y lo de pared ya no entra en una sala)
      if exists (
        select 1
        from jsonb_array_elements(s.value) e
        join public.piso_catalogo k on k.id = e ->> 'id'
        where k.capa = 'suelo'
          and public.piso_sala_paso_tapado(s.key, (e ->> 'x')::integer, (e ->> 'y')::integer,
                case when (e ->> 'rot')::integer % 2 = 1 then k.d else k.w end,
                case when (e ->> 'rot')::integer % 2 = 1 then k.w else k.d end)
      ) then
        return false;
      end if;
    end loop;
    if layout -> 'salas' ? 'galeria' then
      hueco_der := public.piso_sala_hueco('galeria');
    end if;
    if layout -> 'salas' ? 'terraza' then
      hueco_frente := public.piso_sala_hueco('terraza');
    end if;
  end if;
  -- 1.89: lo retirado que ya no cabe en su sitio se aparca aquí, sin dibujarse ni ocupar sitio; volverá a pasar por todas las
  -- comprobaciones (también la de copias) cuando regrese a items
  if layout ? 'ocultos' then
    if jsonb_typeof(layout -> 'ocultos') <> 'array' or jsonb_array_length(layout -> 'ocultos') > tope then
      return false;
    end if;
    for it in select e from jsonb_array_elements(layout -> 'ocultos') e loop
      if jsonb_typeof(it) <> 'object' or jsonb_typeof(it -> 'id') is distinct from 'string' or not public.piso_entero(it -> 'uid') or (it ->> 'uid')::integer < 1 then
        return false;
      end if;
      if exists (select 1 from jsonb_object_keys(it) k where k not in ('uid', 'id', 'x', 'y', 'rot', 'pared', 'a', 'tono', 'acabado')) then
        return false;
      end if;
      if not exists (select 1 from public.piso_catalogo k where k.id = it ->> 'id') then
        return false;
      end if;
    end loop;
  end if;
  -- 1.192: a qué expositor va cada miniatura, { serie: uid }; cada uid, el de un expositor de la casa (a la vista, en una sala o
  -- aparcado)
  if layout ? 'expositores' then
    if jsonb_typeof(layout -> 'expositores') <> 'object' then
      return false;
    end if;
    for ex in select key, value from jsonb_each(layout -> 'expositores') loop
      if ex.key not in ('libreria', 'victoriana', 'barco', 'dragon', 'bar') or not public.piso_entero(ex.value) then
        return false;
      end if;
      if not exists (
        select 1
        from (select e from public.piso_colocados(layout) e union all select e from jsonb_array_elements(coalesce(layout -> 'ocultos', '[]'::jsonb)) e) t
        where t.e ->> 'id' in ('vitrina-miniaturas', 'aparador-miniaturas', 'torre-miniaturas') and t.e -> 'uid' = ex.value
      ) then
        return false;
      end if;
    end loop;
  end if;
  -- 1.226: cómo va girada cada miniatura en su peana de la galería, { serie: 1 | 2 | 3 } (cuartos de vuelta sobre su sitio); en el
  -- sitio alargado de la torre del dragón, solo media vuelta (2)
  if layout ? 'giros' then
    if jsonb_typeof(layout -> 'giros') <> 'object' then
      return false;
    end if;
    for gi in select key, value from jsonb_each(layout -> 'giros') loop
      if gi.key not in ('banos', 'bruma', 'arena', 'libo', 'maestro', 'bosque', 'botica', 'puente', 'libreria', 'victoriana', 'barco', 'dragon', 'bar')
         or not public.piso_entero(gi.value) then
        return false;
      end if;
      if (gi.value #>> '{}')::integer not between 1 and 3 or (gi.key = 'dragon' and (gi.value #>> '{}')::integer <> 2) then
        return false;
      end if;
    end loop;
  end if;
  if not public.piso_entero(layout -> 'v') or (layout ->> 'v')::integer <> 1 then
    return false;
  end if;
  -- 1.218: dos colores más (terracota y verde botella) y el revestimiento, uno de la lista (sin él, liso)
  -- 1.224: seis suelos más y, en ellos, su tono (1 o 2; sin él, el primero)
  if coalesce(layout ->> 'pared', '') not in ('yeso', 'salvia', 'rosa', 'noche', 'terracota', 'botella') or coalesce(layout ->> 'suelo', '') not in ('tablas', 'damero', 'barro', 'encalada', 'nogal', 'hexagonal', 'espiga', 'terrazo', 'hidraulico') then
    return false;
  end if;
  if layout ? 'sueloTono' and (public.piso_pared_es(layout ->> 'suelo') is distinct from 'suelo' or not public.piso_entero(layout -> 'sueloTono') or (layout ->> 'sueloTono')::integer not between 1 and 2) then
    return false;
  end if;
  if layout ? 'revest' and (jsonb_typeof(layout -> 'revest') is distinct from 'string' or public.piso_pared_es(layout ->> 'revest') is distinct from 'revest') then
    return false;
  end if;
  if not public.piso_lista_valida(layout -> 'items', lado, lado, tope, false, hueco_der, hueco_frente) then
    return false;
  end if;
  -- 1.204: un `uid` no se repite en toda la casa
  if exists (select 1 from public.piso_colocados(layout) e group by e -> 'uid' having count(*) > 1) then
    return false;
  end if;
  return true;
end;
$$;
revoke all on function public.piso_valido(jsonb) from public, anon, authenticated;
