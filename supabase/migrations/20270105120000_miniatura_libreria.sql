-- 1.171 · La librería en miniatura, por piezas, y las Plumas de las misiones del día (docs/qa/miniatura-libreria.md).
-- Francisco, 29-11-2026: «Sí, por piezas» y, después, «Y si lo ligamos a las misiones para que se incentive el uso de todas las
-- funciones de la app y que esos puntos usen esta moneda que te paso. Que haciendo todas misiones puedas tener una pieza cada 3
-- dias» (eligió las cuatro recomendadas).
--
-- · Un adorno de «encima» que se monta en 6 piezas. Cada fase es una fila del catálogo (`libreria-miniatura-uno` a `-cinco` y
--   `libreria-miniatura`, la acabada), todas 'especial' (no se compran, no salen en sobres, no se regalan ni se reciclan): así el
--   piso guarda la fase en el id y las visitas, la validación del piso y las copias funcionan como siempre.
-- · Las misiones del día se rehacen por toda la app: tres al día, la primera siempre «apunta una lectura» (`leer`) y las otras dos
--   rotan entre siete (el café, el casino, el albarán del almacén, el tablón, visitar un piso, decorar el tuyo y cambiarte de
--   ropa). Iguales para todo el mundo y salen de la fecha, como antes (`missionsOf` en src/features/edificio/dailyMissions.js).
-- · Cada misión del día da 10 Plumas (la moneda de Olmo) y una pieza cuesta 90: con las tres del día, una pieza cada 3 días. Al
--   llegar a 90, la pieza llega sola: tu copia pasa a la fase siguiente, también si está colocada (o aparcada en `ocultos`).
--   Acabada la librería, las Plumas se guardan para las miniaturas que vengan. Nunca se compran, no se cambian por Libocoins ni
--   pasan entre cuentas.
-- · El premio de las tres del día no cambia: la prenda siguiente o, con el armario completo, 5 tickets (1.79).
--
-- Necesita el edificio, el inventario, la tienda y las misiones del día (1.70 y 1.79). Re-ejecutable: seis filas del catálogo,
-- dos columnas nuevas en `piso_cuentas` (con 0 de partida), dos funciones nuevas y tres redefinidas (`piso_diarias_del_dia`,
-- `piso_mi_armario` y `piso_mision_diaria`, con las mismas firmas). No borra datos ni cambia políticas. Lo hecho hoy con las
-- misiones de antes se queda en `piso_diarias`, pero ya no cuenta para las tres de hoy. La aplica Francisco en el SQL Editor.
-- Probada con PGlite (src/features/edificio/__tests__/miniatura.rls.test.js y diarias.rls.test.js).

-- ── Las seis fases, en el catálogo (las mismas que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('libreria-miniatura-uno', 'encima', 1, 1, null, 3, 'especial'),
  ('libreria-miniatura-dos', 'encima', 1, 1, null, 3, 'especial'),
  ('libreria-miniatura-tres', 'encima', 1, 1, null, 3, 'especial'),
  ('libreria-miniatura-cuatro', 'encima', 1, 1, null, 3, 'especial'),
  ('libreria-miniatura-cinco', 'encima', 1, 1, null, 3, 'especial'),
  ('libreria-miniatura', 'encima', 1, 1, null, 3, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── Las Plumas y las piezas de cada cuenta (piso_cuentas no la lee ni la escribe nadie directamente) ──
alter table public.piso_cuentas add column if not exists plumas integer not null default 0;
alter table public.piso_cuentas add column if not exists miniatura smallint not null default 0;
alter table public.piso_cuentas drop constraint if exists piso_cuentas_plumas_check;
alter table public.piso_cuentas add constraint piso_cuentas_plumas_check check (plumas >= 0 and plumas <= 100000);
alter table public.piso_cuentas drop constraint if exists piso_cuentas_miniatura_check;
alter table public.piso_cuentas add constraint piso_cuentas_miniatura_check check (miniatura between 0 and 6);

-- El id del catálogo de cada fase (1 a 6)
create or replace function public.piso_miniatura_id(fase integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when fase >= 6 then 'libreria-miniatura' when fase >= 1 then 'libreria-miniatura-' || (array['uno', 'dos', 'tres', 'cuatro', 'cinco'])[fase] else null end;
$$;
revoke all on function public.piso_miniatura_id(integer) from public, anon, authenticated;

-- Gasta 90 Plumas en una pieza mientras las haya y no esté acabada. Solo desde piso_mision_diaria (la cuenta ya existe y está
-- cerrada para esta transacción). Devuelve la fase nueva (su id) o null si no ha llegado ninguna.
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
  if not found or c.miniatura >= 6 or c.plumas < 90 then
    return null;
  end if;
  viejo := public.piso_miniatura_id(c.miniatura);
  -- Una pieza por llamada: cada misión da 10, así que nunca se juntan 180 de golpe
  update public.piso_cuentas set plumas = plumas - 90, miniatura = miniatura + 1 where user_id = me;
  nuevo := public.piso_miniatura_id(c.miniatura + 1);
  if viejo is not null then
    update public.piso_inventario v set copias = 0 where v.user_id = me and v.mueble = viejo;
  end if;
  perform public.piso_sumar(me, nuevo, 1);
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

-- ── Las tres del día, por toda la app: `leer` siempre y dos de las siete que rotan (las mismas que en dailyMissions.js) ──
create or replace function public.piso_diarias_del_dia(dia date)
returns text[]
language sql
immutable
set search_path = ''
as $$
  with pool as (select array['cafe', 'casino', 'albaran', 'tablon', 'visita', 'decorar', 'armario'] as p),
       n as (select (dia - date '2026-01-01') as n)
  select array[
    'leer',
    p[(((n + 0) % 7 + 7) % 7) + 1],
    p[(((n + 3) % 7 + 7) % 7) + 1]
  ] from pool, n;
$$;

-- Mi armario: las prendas ganadas, las misiones hechas de un día y, desde la 1.171, tus Plumas y tus piezas
create or replace function public.piso_mi_armario(dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
begin
  return jsonb_build_object(
    'prendas', coalesce((select jsonb_agg(x.prenda order by x.ganada, x.prenda) from public.piso_prendas x where x.user_id = me), '[]'::jsonb),
    'hechas', coalesce((select jsonb_agg(d.mision order by d.hecha) from public.piso_diarias d where d.user_id = me and d.dia = piso_mi_armario.dia), '[]'::jsonb),
    'nueva', null,
    'plumas', coalesce((select c.plumas from public.piso_cuentas c where c.user_id = me), 0),
    'piezas', coalesce((select c.miniatura from public.piso_cuentas c where c.user_id = me), 0)
  );
end;
$$;
revoke all on function public.piso_mi_armario(date) from public, anon;
grant execute on function public.piso_mi_armario(date) to authenticated;

-- Contar una misión del día: +10 Plumas (y la pieza si llegas a 90); con las tres, la prenda siguiente o 5 tickets (1.79).
-- Devuelve el armario con `nueva` (la prenda), `tickets` (los ganados), `pieza` (la fase nueva o null) e `inventario`.
create or replace function public.piso_mision_diaria(mision text, dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  hoy text[] := public.piso_diarias_del_dia(dia);
  hechas integer;
  premio text;
  ganados integer := 0;
  pieza text := null;
  res jsonb;
begin
  -- Hoy, ayer o mañana (por las zonas horarias)
  if dia > current_date + 1 or dia < current_date - 1 then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  if not (mision = any (hoy)) then
    raise exception 'Esa no es una misión de ese día.' using errcode = 'P0001';
  end if;
  insert into public.piso_diarias (user_id, dia, mision) values (me, dia, mision) on conflict do nothing;
  if found then
    -- Las Plumas de la misión y, si llegan a 90, la pieza de la miniatura
    perform public.piso_inventario_asegurar(me);
    update public.piso_cuentas set plumas = least(100000, plumas + 10) where user_id = me;
    pieza := public.piso_miniatura_avanzar(me);
    select count(*) into hechas from public.piso_diarias d where d.user_id = me and d.dia = piso_mision_diaria.dia and d.mision = any (hoy);
    if hechas = 3 then
      select p into premio from unnest(public.piso_prendas_orden()) with ordinality as o(p, k)
        where not exists (select 1 from public.piso_prendas x where x.user_id = me and x.prenda = o.p)
        order by k limit 1;
      if premio is not null then
        insert into public.piso_prendas (user_id, prenda) values (me, premio) on conflict do nothing;
      else
        -- Ya tienes todo el armario: tickets en su lugar (una vez por día, porque las tres solo se completan una vez)
        update public.piso_cuentas set tickets = least(100000, tickets + 5) where user_id = me;
        ganados := 5;
      end if;
    end if;
  end if;
  res := public.piso_mi_armario(dia);
  res := jsonb_set(jsonb_set(jsonb_set(res, '{nueva}', coalesce(to_jsonb(premio), 'null'::jsonb)), '{tickets}', to_jsonb(ganados)), '{pieza}', coalesce(to_jsonb(pieza), 'null'::jsonb));
  if pieza is not null then
    res := jsonb_set(res, '{inventario}', public.piso_mi_inventario());
  end if;
  return res;
end;
$$;
revoke all on function public.piso_mision_diaria(text, date) from public, anon;
grant execute on function public.piso_mision_diaria(text, date) to authenticated;
