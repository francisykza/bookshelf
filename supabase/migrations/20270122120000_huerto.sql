-- 1.210 · Tu huertecito, en la terracita. Francisco, 4-12-2026: «pensemos en un minijuego en 3D de cultivar tus semillas muy cozy y
-- artesanal en macetas para tener tu propio huertecito»; el 5-12-2026 eligió «La terracita», «Riego y sol», «Cosecha diaria» y
-- «Hasta 20 al día», y pidió «que si la persona cuida sus plantas y hace los minijuegos bien cuando las coseche recoja monedas extra
-- diarias como recompensa» (sexta excepción a «los Libocoins solo se ganan leyendo», pedida por él).
--
--  · Seis macetas en la jardinera de la terracita (solo con esa reforma hecha: piso_cuentas.reformas >= 1).
--  · Las semillas, en piso_cuentas.huerto_semillas ({ albahaca, fresas, girasol }); al abrir el huerto la primera vez, el sobre de
--    bienvenida, una de cada.
--  · piso_huerto: una fila por maceta plantada. Plantar es sembrar y dar el primer riego (fase 1); cada día que la riegas, una fase
--    más hasta las suyas (albahaca 4, fresas 5, girasol 6). Nada se muere ni se seca.
--  · Cada riego vale de 1 a 3 (lo puntúa su minijuego en la app; aquí se acota): la media son sus estrellas (2,5 o más, tres; 1,75
--    o más, dos; si no, una). Ya madura, cada día que la riegas da fruto: al recogerlo, 2, 3 o 4 Libocoins según sus estrellas, y
--    uno más si ese día has cobrado tu lectura (su sol). Entre todas, como mucho 20 al día (piso_cuentas.huerto_dia/huerto_hoy).
--  · Las mismas cifras que src/features/edificio/huerto.js (lo comprueba huerto.rls.test.js).
--  · `dia`: la fecha de tu aparato (hoy, ayer o mañana por las zonas horarias), como el calendario.
--
-- Necesita la de las reformas (1.204) y la del calendario (1.209, por piso_ganados). Re-ejecutable. No borra datos ni cambia
-- políticas de lo que ya había. La aplica Francisco en el SQL Editor. Probada con PGlite (src/features/edificio/__tests__/huerto.rls.test.js).

alter table public.piso_cuentas add column if not exists huerto_semillas jsonb;
alter table public.piso_cuentas add column if not exists huerto_dia date;
alter table public.piso_cuentas add column if not exists huerto_hoy smallint not null default 0;
alter table public.piso_cuentas drop constraint if exists piso_cuentas_huerto_hoy_check;
alter table public.piso_cuentas add constraint piso_cuentas_huerto_hoy_check check (huerto_hoy between 0 and 1000);

create table if not exists public.piso_huerto (
  user_id  uuid not null references auth.users (id) on delete cascade,
  maceta   smallint not null check (maceta between 1 and 6),
  planta   text not null check (planta in ('albahaca', 'fresas', 'girasol')),
  fase     smallint not null default 1 check (fase between 1 and 12),
  riegos   integer not null default 1 check (riegos between 0 and 100000),
  mimo     integer not null default 0 check (mimo between 0 and 300000),
  plantada date not null,
  regada   date,
  recogida date,
  primary key (user_id, maceta)
);
alter table public.piso_huerto enable row level security;
revoke all on public.piso_huerto from anon, authenticated;

-- ── Las cifras (las mismas que huerto.js) ──
create or replace function public.piso_huerto_fases(planta text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case planta when 'albahaca' then 4 when 'fresas' then 5 when 'girasol' then 6 end;
$$;
revoke all on function public.piso_huerto_fases(text) from public, anon, authenticated;

create or replace function public.piso_huerto_estrellas(mimo integer, riegos integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when riegos is null or riegos <= 0 then 1
    when mimo * 4 >= riegos * 10 then 3
    when mimo * 4 >= riegos * 7 then 2
    else 1
  end;
$$;
revoke all on function public.piso_huerto_estrellas(integer, integer) from public, anon, authenticated;

create or replace function public.piso_huerto_monedas(estrellas integer, sol boolean)
returns integer
language sql
immutable
set search_path = ''
as $$
  select (case greatest(1, least(3, estrellas)) when 1 then 2 when 2 then 3 else 4 end) + (case when sol then 1 else 0 end);
$$;
revoke all on function public.piso_huerto_monedas(integer, boolean) from public, anon, authenticated;

-- ── Ayudas ──
-- El día que manda la app: hoy, ayer o mañana (por las zonas horarias)
create or replace function public.piso_huerto_dia(dia date)
returns date
language plpgsql
immutable
set search_path = ''
as $$
begin
  if dia is null then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  return dia;
end;
$$;
revoke all on function public.piso_huerto_dia(date) from public, anon, authenticated;

-- Con la terracita hecha, y el sobre de bienvenida la primera vez. Devuelve si la tiene.
create or replace function public.piso_huerto_listo(me uuid)
returns boolean
language plpgsql
volatile
set search_path = ''
as $$
declare
  c record;
begin
  perform public.piso_inventario_asegurar(me);
  select k.reformas, k.huerto_semillas into c from public.piso_cuentas k where k.user_id = me;
  if coalesce(c.reformas, 0) < 1 then
    return false;
  end if;
  if c.huerto_semillas is null then
    update public.piso_cuentas set huerto_semillas = '{"albahaca": 1, "fresas": 1, "girasol": 1}'::jsonb where user_id = me;
  end if;
  return true;
end;
$$;
revoke all on function public.piso_huerto_listo(uuid) from public, anon, authenticated;

-- ── Lo que se ve ──
create or replace function public.piso_huerto(dia date default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  d date := coalesce(dia, current_date);
  c record;
  macetas jsonb;
begin
  if not public.piso_huerto_listo(me) then
    return jsonb_build_object('terraza', false, 'macetas', '[]'::jsonb, 'semillas', '{}'::jsonb, 'ganado', 0, 'tope', 20, 'sol', false,
      'tickets', (select k.tickets from public.piso_cuentas k where k.user_id = me));
  end if;
  select k.tickets, k.huerto_semillas, k.huerto_dia, k.huerto_hoy into c from public.piso_cuentas k where k.user_id = me;
  select coalesce(jsonb_agg(jsonb_build_object(
      'maceta', h.maceta, 'planta', h.planta, 'fase', h.fase, 'riegos', h.riegos, 'mimo', h.mimo,
      'regada', h.regada is not null and h.regada >= d, 'recogida', h.recogida is not null and h.recogida >= d
    ) order by h.maceta), '[]'::jsonb)
    into macetas from public.piso_huerto h where h.user_id = me;
  return jsonb_build_object(
    'terraza', true,
    'macetas', macetas,
    'semillas', c.huerto_semillas,
    'ganado', case when c.huerto_dia = d then c.huerto_hoy else 0 end,
    'tope', 20,
    'sol', exists (select 1 from public.piso_ganados g where g.user_id = me and g.clave = 'leer:' || to_char(d, 'YYYY-MM-DD')),
    'tickets', c.tickets
  );
end;
$$;
revoke all on function public.piso_huerto(date) from public, anon;
grant execute on function public.piso_huerto(date) to authenticated;

-- ── Plantar: sembrar en una maceta vacía y darle su primer riego (`punto`, de 1 a 3) ──
create or replace function public.piso_huerto_plantar(maceta integer, planta text, dia date, punto integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  d date := public.piso_huerto_dia(dia);
  quedan integer;
begin
  if d > current_date + 1 or d < current_date - 1 then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  if maceta is null or maceta < 1 or maceta > 6 then
    raise exception 'Esa maceta no está en tu jardinera.' using errcode = 'P0001';
  end if;
  if public.piso_huerto_fases(planta) is null then
    raise exception 'Esa semilla no se puede plantar.' using errcode = 'P0001';
  end if;
  if not public.piso_huerto_listo(me) then
    raise exception 'Tu huerto está en la terracita: primero, esa reforma.' using errcode = 'P0001';
  end if;
  perform 1 from public.piso_cuentas k where k.user_id = me for update;
  if exists (select 1 from public.piso_huerto h where h.user_id = me and h.maceta = piso_huerto_plantar.maceta) then
    raise exception 'Esa maceta ya tiene su planta.' using errcode = 'P0001';
  end if;
  select coalesce((k.huerto_semillas ->> planta)::integer, 0) into quedan from public.piso_cuentas k where k.user_id = me;
  if quedan < 1 then
    raise exception 'No te quedan semillas de esa.' using errcode = 'P0001';
  end if;
  update public.piso_cuentas set huerto_semillas = huerto_semillas || jsonb_build_object(planta, quedan - 1) where user_id = me;
  insert into public.piso_huerto (user_id, maceta, planta, fase, riegos, mimo, plantada, regada)
    values (me, maceta, planta, 1, 1, greatest(1, least(3, coalesce(punto, 1))), d, d);
  return public.piso_huerto(d);
end;
$$;
revoke all on function public.piso_huerto_plantar(integer, text, date, integer) from public, anon;
grant execute on function public.piso_huerto_plantar(integer, text, date, integer) to authenticated;

-- ── Regar: una vez por maceta y día; crece una fase hasta madurar. `punto`, de 1 a 3 ──
create or replace function public.piso_huerto_regar(maceta integer, dia date, punto integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  d date := public.piso_huerto_dia(dia);
  h record;
  p integer := greatest(1, least(3, coalesce(punto, 1)));
begin
  if d > current_date + 1 or d < current_date - 1 then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  select x.planta, x.fase, x.regada into h from public.piso_huerto x where x.user_id = me and x.maceta = piso_huerto_regar.maceta for update;
  if not found then
    raise exception 'En esa maceta aún no hay nada plantado.' using errcode = 'P0001';
  end if;
  if h.regada is not null and h.regada >= d then
    raise exception 'Hoy ya la has regado.' using errcode = 'P0001';
  end if;
  update public.piso_huerto x
    set fase = least(public.piso_huerto_fases(h.planta), x.fase + 1), riegos = x.riegos + 1, mimo = x.mimo + p, regada = d
    where x.user_id = me and x.maceta = piso_huerto_regar.maceta;
  return public.piso_huerto(d) || jsonb_build_object('punto', p);
end;
$$;
revoke all on function public.piso_huerto_regar(integer, date, integer) from public, anon;
grant execute on function public.piso_huerto_regar(integer, date, integer) to authenticated;

-- ── Recoger: madura y regada hoy, una vez al día; Libocoins según sus estrellas y el sol, hasta 20 al día entre todas ──
create or replace function public.piso_huerto_recoger(maceta integer, dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  d date := public.piso_huerto_dia(dia);
  h record;
  c record;
  estrellas integer;
  sol boolean;
  valen integer;
  llevas integer;
  dar integer;
begin
  if d > current_date + 1 or d < current_date - 1 then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  perform 1 from public.piso_cuentas k where k.user_id = me for update;
  select x.planta, x.fase, x.riegos, x.mimo, x.regada, x.recogida into h from public.piso_huerto x where x.user_id = me and x.maceta = piso_huerto_recoger.maceta for update;
  if not found then
    raise exception 'En esa maceta aún no hay nada plantado.' using errcode = 'P0001';
  end if;
  if h.fase < public.piso_huerto_fases(h.planta) then
    raise exception 'Aún no ha dado fruto: sigue regándola.' using errcode = 'P0001';
  end if;
  if h.regada is null or h.regada < d then
    raise exception 'Riégala primero: así sigue dando fruto.' using errcode = 'P0001';
  end if;
  if h.recogida is not null and h.recogida >= d then
    raise exception 'Hoy ya la has recogido.' using errcode = 'P0001';
  end if;
  estrellas := public.piso_huerto_estrellas(h.mimo, h.riegos);
  sol := exists (select 1 from public.piso_ganados g where g.user_id = me and g.clave = 'leer:' || to_char(d, 'YYYY-MM-DD'));
  valen := public.piso_huerto_monedas(estrellas, sol);
  select k.huerto_dia, k.huerto_hoy into c from public.piso_cuentas k where k.user_id = me;
  llevas := case when c.huerto_dia = d then c.huerto_hoy else 0 end;
  dar := greatest(0, least(valen, 20 - llevas));
  update public.piso_cuentas set tickets = least(100000, tickets + dar), huerto_dia = d, huerto_hoy = llevas + dar where user_id = me;
  update public.piso_huerto x set recogida = d where x.user_id = me and x.maceta = piso_huerto_recoger.maceta;
  return public.piso_huerto(d) || jsonb_build_object('ganados', dar, 'valen', valen, 'estrellas', estrellas, 'con_sol', sol);
end;
$$;
revoke all on function public.piso_huerto_recoger(integer, date) from public, anon;
grant execute on function public.piso_huerto_recoger(integer, date) to authenticated;
