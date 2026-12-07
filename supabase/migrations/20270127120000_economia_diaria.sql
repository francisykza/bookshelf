-- 1.217 · Una economía que reconforte, bloque 1: lo diario (docs/qa/economia-reconfortante.md). Francisco, 7-12-2026: «Que se
-- sienta reconfortante y no frustrante las recompensas que se puedan conseguir en el día a día»; eligió «Lo diario primero» y
-- aprobó «Sí, 20 Plumas» y «Sí, 5 % con tope 40».
--  · El encargo de leer da 20 Plumas (los otros dos, 10, como siempre). Todo lo demás de piso_mision_diaria, igual.
--  · «Otro encargo»: una vez al día, uno de los dos encargos que rotan (nunca el de leer) y que aún no has hecho se cambia por otro
--    de la misma lista que no tengas hoy (piso_diarias_otro). Tus tres de hoy, con el cambio, las da piso_mis_diarias.
--  · La hucha engorda: cada lunes, 1 de cada 20 Libocoins que haya dentro, como mucho 40 a la semana y nunca más de lo que le falte
--    a la meta (séptima excepción a «los Libocoins solo se ganan leyendo»). Se cobra la primera vez que se mira la hucha desde el
--    lunes; si no se ha mirado en semanas, las que falten, hasta 4. Sin meta (casa entera), nada.
--  · piso_hoy(dia): el tique del día, lo que has ganado hoy en cada sitio (solo leer lo que ya está guardado) y la siguiente meta.
-- Necesita las de la hucha (1.208), el calendario (1.209), el huerto (1.210–1.214) y la del café (niveles). Re-ejecutable. La
-- aplica Francisco en el SQL Editor. Probada con PGlite (src/features/edificio/__tests__/economia-diaria.rls.test.js).

alter table public.piso_cuentas add column if not exists hucha_lunes date;
alter table public.piso_cuentas add column if not exists hucha_engorde smallint not null default 0;
alter table public.piso_cuentas add column if not exists hucha_engorde_dia date;
alter table public.piso_cuentas drop constraint if exists piso_cuentas_hucha_engorde_check;
alter table public.piso_cuentas add constraint piso_cuentas_hucha_engorde_check check (hucha_engorde between 0 and 160);

-- ── Otro encargo: uno al día ──
create table if not exists public.piso_diarias_otro (
  user_id uuid not null references auth.users (id) on delete cascade,
  dia     date not null,
  quita   text not null check (quita in ('cafe', 'casino', 'albaran', 'tablon', 'visita', 'decorar', 'armario')),
  pone    text not null check (pone in ('cafe', 'casino', 'albaran', 'tablon', 'visita', 'decorar', 'armario')),
  creado  timestamptz not null default now(),
  primary key (user_id, dia)
);
alter table public.piso_diarias_otro enable row level security;
revoke all on table public.piso_diarias_otro from anon, authenticated;

-- Tus tres encargos de un día: los de todo el mundo (piso_diarias_del_dia) con tu cambio, si lo hiciste
create or replace function public.piso_mis_diarias(me uuid, dia date)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select array_replace(public.piso_diarias_del_dia(dia), o.quita, o.pone) from public.piso_diarias_otro o where o.user_id = me and o.dia = piso_mis_diarias.dia),
    public.piso_diarias_del_dia(dia)
  );
$$;
revoke all on function public.piso_mis_diarias(uuid, date) from public, anon, authenticated;

-- Las Plumas de un encargo
create or replace function public.piso_plumas_de(mision text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when mision = 'leer' then 20 else 10 end;
$$;
revoke all on function public.piso_plumas_de(text) from public, anon, authenticated;

-- ── Mi armario (como en la 1.195), con tus tres de hoy (`diarias`) y si aún puedes pedir otro (`otra`) ──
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
    'cambiadas', case when c.cambio_semana = date_trunc('week', current_date)::date then c.cambio_plumas else 0 end,
    'diarias', to_jsonb(public.piso_mis_diarias(me, dia)),
    'otra', not exists (select 1 from public.piso_diarias_otro o where o.user_id = me and o.dia = piso_mi_armario.dia)
  );
end;
$$;
revoke all on function public.piso_mi_armario(date) from public, anon;
grant execute on function public.piso_mi_armario(date) to authenticated;

-- ── Contar un encargo (como en la 1.214), con tus tres de hoy y 20 Plumas el de leer ──
create or replace function public.piso_mision_diaria(mision text, dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  hoy text[] := public.piso_mis_diarias(me, dia);
  hechas integer;
  premio text;
  ganados integer := 0;
  pieza text := null;
  sobre text := null;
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
    -- Las Plumas del encargo y, si llegan, la pieza de la miniatura
    perform public.piso_inventario_asegurar(me);
    update public.piso_cuentas set plumas = least(100000, plumas + public.piso_plumas_de(mision)) where user_id = me;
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
      -- 1.214 · El sobre de don Celestino para tu huerto
      sobre := public.piso_huerto_sobre(me);
    end if;
  end if;
  res := public.piso_mi_armario(dia);
  res := jsonb_set(jsonb_set(jsonb_set(res, '{nueva}', coalesce(to_jsonb(premio), 'null'::jsonb)), '{tickets}', to_jsonb(ganados)), '{pieza}', coalesce(to_jsonb(pieza), 'null'::jsonb));
  res := jsonb_set(res, '{sobre}', coalesce(to_jsonb(sobre), 'null'::jsonb));
  if pieza is not null then
    res := jsonb_set(res, '{inventario}', public.piso_mi_inventario());
  end if;
  return res;
end;
$$;
revoke all on function public.piso_mision_diaria(text, date) from public, anon;
grant execute on function public.piso_mision_diaria(text, date) to authenticated;

-- ── Pedir otro encargo: uno de los que rotan, sin hacer, una vez al día. El nuevo, el siguiente de la lista que no tengas hoy ──
create or replace function public.piso_diaria_otra(mision text, dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  hoy text[];
  pool text[] := array['cafe', 'casino', 'albaran', 'tablon', 'visita', 'decorar', 'armario'];
  n integer;
  nueva text;
begin
  if dia is null or dia > current_date + 1 or dia < current_date - 1 then
    raise exception 'Ese día ya no se puede cambiar.' using errcode = 'P0001';
  end if;
  if mision = 'leer' then
    raise exception 'El de leer no se cambia.' using errcode = 'P0001';
  end if;
  hoy := public.piso_mis_diarias(me, dia);
  if mision is null or not (mision = any (hoy)) then
    raise exception 'Esa no es una misión de ese día.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.piso_diarias_otro o where o.user_id = me and o.dia = piso_diaria_otra.dia) then
    raise exception 'Hoy ya has cambiado un encargo.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.piso_diarias d where d.user_id = me and d.dia = piso_diaria_otra.dia and d.mision = piso_diaria_otra.mision) then
    raise exception 'Ese encargo ya está hecho.' using errcode = 'P0001';
  end if;
  -- El siguiente de la lista desde el que deja, saltando los que ya tienes hoy
  n := array_position(pool, mision);
  for k in 1..6 loop
    nueva := pool[((n - 1 + k) % 7) + 1];
    exit when not (nueva = any (hoy));
  end loop;
  insert into public.piso_diarias_otro (user_id, dia, quita, pone) values (me, dia, mision, nueva);
  return public.piso_mi_armario(dia) || jsonb_build_object('cambiada', mision, 'nueva', nueva);
end;
$$;
revoke all on function public.piso_diaria_otra(text, date) from public, anon;
grant execute on function public.piso_diaria_otra(text, date) to authenticated;

-- ── La hucha engorda: lo de los lunes que falten (hasta 4), sobre lo que hay dentro ──
create or replace function public.piso_hucha_engordar(me uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  lunes date := date_trunc('week', current_date)::date;
  c record;
  meta jsonb;
  semanas integer;
  h integer;
  precio integer;
  va integer;
  total integer := 0;
begin
  select k.hucha, k.hucha_lunes, k.obras, k.reformas into c from public.piso_cuentas k where k.user_id = me for update;
  if not found then
    return;
  end if;
  -- La primera vez solo se empieza a contar: engorda desde el lunes siguiente
  if c.hucha_lunes is null then
    update public.piso_cuentas set hucha_lunes = lunes, hucha_engorde = 0 where user_id = me;
    return;
  end if;
  semanas := least(4, (lunes - c.hucha_lunes) / 7);
  if semanas <= 0 then
    return;
  end if;
  meta := public.piso_hucha_meta(c.obras, c.reformas);
  h := c.hucha;
  if meta is not null then
    precio := (meta ->> 'precio')::integer;
    for k in 1..semanas loop
      va := greatest(0, least(40, h / 20, precio - h));
      h := h + va;
      total := total + va;
    end loop;
  end if;
  update public.piso_cuentas set hucha = h, hucha_lunes = lunes, hucha_engorde = total, hucha_engorde_dia = case when total > 0 then current_date end where user_id = me;
end;
$$;
revoke all on function public.piso_hucha_engordar(uuid) from public, anon, authenticated;

-- piso_hucha (como en la 1.208), engordada y con lo que echó Libo este lunes (`engorde`, 0 si nada)
create or replace function public.piso_hucha()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  c record;
begin
  perform public.piso_inventario_asegurar(me);
  perform public.piso_hucha_engordar(me);
  select k.tickets, k.hucha, k.obras, k.reformas, k.hucha_lunes, k.hucha_engorde into c from public.piso_cuentas k where k.user_id = me;
  return jsonb_build_object(
    'hucha', c.hucha,
    'tickets', c.tickets,
    'meta', public.piso_hucha_meta(c.obras, c.reformas),
    'engorde', case when c.hucha_lunes = date_trunc('week', current_date)::date then c.hucha_engorde else 0 end
  );
end;
$$;
revoke all on function public.piso_hucha() from public, anon;
grant execute on function public.piso_hucha() to authenticated;

-- ── El tique del día: lo ganado hoy en cada sitio (de lo que ya está guardado) y lo que falta para la siguiente meta ──
-- Lo que guarda la hora (libros terminados, misiones semanales) se cuenta en la hora de España, como la app.
create or replace function public.piso_hoy(dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  c record;
  hoy text[];
  hechas text[];
  casilla integer;
  vuelta integer;
  calendario integer := 0;
  encargos integer := 0;
  plumas integer := 0;
begin
  if dia is null or dia > current_date + 1 or dia < current_date - 1 then
    raise exception 'Ese día no se puede ver.' using errcode = 'P0001';
  end if;
  perform public.piso_inventario_asegurar(me);
  perform public.piso_hucha_engordar(me);
  select k.tickets, k.hucha, k.obras, k.reformas, k.visitas, k.visita_dia, k.huerto_dia, k.huerto_hoy, k.hucha_engorde_dia, k.hucha_engorde
    into c from public.piso_cuentas k where k.user_id = me;
  -- El calendario: el premio de la casilla de hoy, si la has marcado
  if c.visita_dia = dia and c.visitas > 0 then
    casilla := ((c.visitas - 1) % 28) + 1;
    vuelta := ((c.visitas - 1) / 28) + 1;
    calendario := (public.piso_calendario_premio(casilla, vuelta) ->> 'tickets')::integer;
  end if;
  -- Los encargos: sus Plumas y, con los tres y el armario completo, sus 5 Libocoins
  hoy := public.piso_mis_diarias(me, dia);
  select coalesce(array_agg(d.mision), '{}') into hechas from public.piso_diarias d where d.user_id = me and d.dia = piso_hoy.dia and d.mision = any (hoy);
  select coalesce(sum(public.piso_plumas_de(m)), 0) into plumas from unnest(hechas) as m;
  if cardinality(hechas) = 3 and not exists (select 1 from public.piso_prendas x where x.user_id = me and (x.ganada at time zone 'Europe/Madrid')::date = dia) then
    encargos := 5;
  end if;
  return jsonb_build_object(
    'dia', dia,
    'lineas', jsonb_build_object(
      'calendario', calendario,
      'leer', coalesce((select g.tickets from public.piso_ganados g where g.user_id = me and g.clave = 'leer:' || to_char(dia, 'YYYY-MM-DD')), 0),
      'libros', coalesce((select sum(g.tickets) from public.piso_ganados g where g.user_id = me and g.clave like 'libro:%' and (g.created_at at time zone 'Europe/Madrid')::date = dia), 0),
      'encargos', encargos,
      'semana', coalesce((select sum(r.tickets) from public.piso_reclamos r where r.user_id = me and r.clave like 'mision:%' and (r.created_at at time zone 'Europe/Madrid')::date = dia), 0),
      'cafe', coalesce((select d.tickets from public.cafe_dias d where d.user_id = me and d.dia = piso_hoy.dia), 0),
      'huerto', case when c.huerto_dia = dia then c.huerto_hoy else 0 end,
      'hucha', case when c.hucha_engorde_dia between dia - 1 and dia + 1 and c.hucha_engorde_dia >= date_trunc('week', dia)::date then c.hucha_engorde else 0 end
    ),
    'plumas', plumas,
    'encargos', cardinality(hechas),
    'tickets', c.tickets,
    'hucha', c.hucha,
    'meta', public.piso_hucha_meta(c.obras, c.reformas)
  );
end;
$$;
revoke all on function public.piso_hoy(date) from public, anon;
grant execute on function public.piso_hoy(date) to authenticated;
