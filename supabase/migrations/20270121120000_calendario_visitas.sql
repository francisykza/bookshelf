-- 1.209 · El calendario de visitas y más formas de ganar Libocoins. Francisco, 5-12-2026: «Había pensado en introducir un login
-- y metodos para conseguir monedas porque actualmente son muy pocas las maneras de conseguir monedas y que deje cancha para
-- conseguir más con la suscripción futura» y «Que la recompensa final del login sea una miniatura de una pelicula iconica»;
-- eligió «28 visitas, sin racha» y la miniatura «Bosque bajo la lluvia».
--
--  · El calendario (quinta excepción a «los Libocoins solo se ganan leyendo», pedida por él): cada día que entras marcas una
--    casilla, sin tener que ser seguidos y sin perder nada por saltarte uno. 28 casillas por vuelta; cada casilla da Libocoins
--    (más cada semana de casillas), las 7, 14 y 21 algo mejor y la 28 de la primera vuelta, la miniatura única «Bosque bajo la
--    lluvia» (después, Libocoins). Lo que da cada casilla lo dice piso_calendario_premio (el mismo que calendario.js de la app).
--      piso_cuentas.visitas: casillas marcadas en total; piso_cuentas.visita_dia: el último día marcado.
--      piso_calendario(): las casillas marcadas, la vuelta, si hoy se puede marcar y tu saldo.
--      piso_calendario_marcar(dia): marca la casilla de hoy (`dia`, la fecha de tu aparato: hoy, ayer o mañana por las zonas
--      horarias; nunca dos veces el mismo día ni uno anterior al último) y da su premio.
--  · Lo que se gana leyendo (cifras propuestas, las aprueba él):
--      piso_cobrar_lectura(dia): el primer día que apuntas lectura, 10 Libocoins (una vez por día).
--      piso_cobrar_libro(libro, semana): cada libro que terminas, 40 Libocoins (una vez por libro), hasta 3 libros por semana.
--    Las cuenta piso_ganados (una fila por cobro; sin acceso directo de nadie: solo estas funciones).
--  · La miniatura «Bosque bajo la lluvia» (bosque-miniatura), en el catálogo: única, de suelo, 2 × 2, como la estatua del maestro.
--
-- Necesita la tienda (1.67) y la de la estatua (1.201). Re-ejecutable. No borra datos ni cambia políticas de lo que ya había. La
-- aplica Francisco en el SQL Editor. Probada con PGlite (src/features/edificio/__tests__/calendario.rls.test.js).

-- ── La miniatura, en el catálogo (la misma que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('bosque-miniatura', 'suelo', 2, 2, null, 1, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── El calendario ──
alter table public.piso_cuentas add column if not exists visitas integer not null default 0;
alter table public.piso_cuentas add column if not exists visita_dia date;
alter table public.piso_cuentas drop constraint if exists piso_cuentas_visitas_check;
alter table public.piso_cuentas add constraint piso_cuentas_visitas_check check (visitas between 0 and 100000);

-- Lo que da la casilla `n` (1 a 28) de la vuelta `vuelta` (1, 2…): { tickets, mueble? }
create or replace function public.piso_calendario_premio(n integer, vuelta integer)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case
    when n = 28 and vuelta = 1 then jsonb_build_object('tickets', 150, 'mueble', 'bosque-miniatura')
    when n = 28 then jsonb_build_object('tickets', 300)
    when n % 7 = 0 then jsonb_build_object('tickets', 60 + (n / 7) * 20)
    else jsonb_build_object('tickets', 15 + ((n - 1) / 7 + 1) * 5)
  end;
$$;
revoke all on function public.piso_calendario_premio(integer, integer) from public, anon, authenticated;

create or replace function public.piso_calendario(dia date default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  c record;
  hecho integer;
begin
  select k.tickets, k.visitas, k.visita_dia into c from public.piso_cuentas k where k.user_id = me;
  -- Casillas de esta vuelta: 0 a 27, o 28 con la vuelta llena (la siguiente empieza al marcar otra)
  hecho := case when c.visitas = 0 then 0 else ((c.visitas - 1) % 28) + 1 end;
  return jsonb_build_object(
    'visitas', c.visitas,
    'marcadas', hecho,
    'vuelta', case when c.visitas = 0 then 1 else ((c.visitas - 1) / 28) + 1 end,
    'ultimo', c.visita_dia,
    'puede', c.visita_dia is null or coalesce(dia, current_date) > c.visita_dia,
    'tickets', c.tickets
  );
end;
$$;
revoke all on function public.piso_calendario(date) from public, anon;
grant execute on function public.piso_calendario(date) to authenticated;

create or replace function public.piso_calendario_marcar(dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  c record;
  total integer;
  casilla integer;
  vuelta integer;
  premio jsonb;
  regalo text;
begin
  -- Hoy, ayer o mañana (por las zonas horarias), como las misiones del día
  if dia is null or dia > current_date + 1 or dia < current_date - 1 then
    raise exception 'Ese día ya no se puede marcar.' using errcode = 'P0001';
  end if;
  select k.visitas, k.visita_dia into c from public.piso_cuentas k where k.user_id = me for update;
  if c.visita_dia is not null and dia <= c.visita_dia then
    raise exception 'Hoy ya has marcado tu visita.' using errcode = 'P0001';
  end if;
  total := c.visitas + 1;
  casilla := ((total - 1) % 28) + 1;
  vuelta := ((total - 1) / 28) + 1;
  premio := public.piso_calendario_premio(casilla, vuelta);
  regalo := premio ->> 'mueble';
  update public.piso_cuentas
    set visitas = total, visita_dia = dia, tickets = least(100000, tickets + (premio ->> 'tickets')::integer)
    where user_id = me;
  -- La miniatura, una sola vez (si ya la tuvieras, no se repite)
  if regalo is not null then
    if exists (select 1 from public.piso_inventario v where v.user_id = me and v.mueble = regalo and v.copias > 0) then
      regalo := null;
    else
      perform public.piso_sumar(me, regalo, 1);
    end if;
  end if;
  return public.piso_calendario(dia) || jsonb_build_object(
    'casilla', casilla,
    'premio', jsonb_build_object('tickets', (premio ->> 'tickets')::integer, 'mueble', regalo),
    'inventario', public.piso_mi_inventario()
  );
end;
$$;
revoke all on function public.piso_calendario_marcar(date) from public, anon;
grant execute on function public.piso_calendario_marcar(date) to authenticated;

-- ── Lo que se gana leyendo ──
create table if not exists public.piso_ganados (
  user_id    uuid not null references auth.users (id) on delete cascade,
  clave      text not null check (clave ~ '^(leer:[0-9]{4}-[0-9]{2}-[0-9]{2}|libro:[A-Za-z0-9_-]{1,64})$'),
  semana     date,
  tickets    smallint not null check (tickets between 0 and 1000),
  created_at timestamptz not null default now(),
  primary key (user_id, clave)
);
alter table public.piso_ganados enable row level security;
revoke all on public.piso_ganados from anon, authenticated;

-- Lo cobrado esta semana y hoy, para que la app lo enseñe sin adivinar
create or replace function public.piso_ganado_leyendo(dia date, semana date)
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
    'leer_hoy', exists (select 1 from public.piso_ganados g where g.user_id = me and g.clave = 'leer:' || to_char(dia, 'YYYY-MM-DD')),
    'libros_semana', (select count(*) from public.piso_ganados g where g.user_id = me and g.clave like 'libro:%' and g.semana = piso_ganado_leyendo.semana),
    'tickets', (select k.tickets from public.piso_cuentas k where k.user_id = me)
  );
end;
$$;
revoke all on function public.piso_ganado_leyendo(date, date) from public, anon;
grant execute on function public.piso_ganado_leyendo(date, date) to authenticated;

create or replace function public.piso_cobrar_lectura(dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  ganados integer := 0;
begin
  if dia is null or dia > current_date + 1 or dia < current_date - 1 then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  insert into public.piso_ganados (user_id, clave, tickets) values (me, 'leer:' || to_char(dia, 'YYYY-MM-DD'), 10) on conflict do nothing;
  if found then
    update public.piso_cuentas set tickets = least(100000, tickets + 10) where user_id = me;
    ganados := 10;
  end if;
  return jsonb_build_object('ganados', ganados, 'inventario', public.piso_mi_inventario());
end;
$$;
revoke all on function public.piso_cobrar_lectura(date) from public, anon;
grant execute on function public.piso_cobrar_lectura(date) to authenticated;

create or replace function public.piso_cobrar_libro(libro text, semana date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  ganados integer := 0;
  van integer;
begin
  if libro is null or libro !~ '^[A-Za-z0-9_-]{1,64}$' then
    raise exception 'Ese libro no se puede contar.' using errcode = 'P0001';
  end if;
  -- Un lunes de esta semana (con un día de margen por las zonas horarias)
  if semana is null or extract(isodow from semana) <> 1 or semana > current_date + 1 or semana < current_date - 8 then
    raise exception 'Esa semana ya no se puede contar.' using errcode = 'P0001';
  end if;
  perform 1 from public.piso_cuentas k where k.user_id = me for update;
  select count(*) into van from public.piso_ganados g where g.user_id = me and g.clave like 'libro:%' and g.semana = piso_cobrar_libro.semana;
  if van < 3 then
    insert into public.piso_ganados (user_id, clave, semana, tickets) values (me, 'libro:' || libro, semana, 40) on conflict do nothing;
    if found then
      update public.piso_cuentas set tickets = least(100000, tickets + 40) where user_id = me;
      ganados := 40;
    end if;
  end if;
  return jsonb_build_object('ganados', ganados, 'inventario', public.piso_mi_inventario());
end;
$$;
revoke all on function public.piso_cobrar_libro(text, date) from public, anon;
grant execute on function public.piso_cobrar_libro(text, date) to authenticated;
