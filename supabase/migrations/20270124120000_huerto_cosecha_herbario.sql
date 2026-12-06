-- 1.213 · El huerto, bloque 2: las seis plantas, cosechar entera y el herbario. Francisco, 6-12-2026: «Vamos con los bloques 2 y 3
-- del huerto»; eligió «Solo la perfecta» (a tu piso solo va la perfecta), «Según estrellas» (las semillas al cosechar entera),
-- «Uno al día» (los sobres de don Celestino, bloque 3) y «Al cosechar entera» (el ramito, bloque 3).
--
--  · Tres plantas más: menta (4 riegos), tomatitos (5) y lavanda (6). Sus semillas llegarán con los sobres de don Celestino
--    (bloque 3); aquí ya se pueden plantar si las tienes.
--  · Cosechar entera (piso_huerto_cosechar): arranca una planta madura y deja la maceta libre. Devuelve semillas de lo mismo según
--    sus estrellas (1 o 2, una; 3, dos) y la apunta en tu herbario.
--  · El herbario (piso_cuentas.huerto_herbario): una lámina por planta que has cultivado hasta el final (cosechada entera o llevada
--    a tu piso por perfecta): { planta: { dia (la primera vez), veces, estrellas (las mejores), perfecta (alguna vez) } }.
--  · Las tres perfectas nuevas, en el catálogo (planta-perfecta-menta/tomatitos/lavanda, especiales).
--
-- Necesita las del huerto (1.210) y la de la planta perfecta (1.212). Re-ejecutable. No borra datos ni cambia políticas de lo que ya
-- había. La aplica Francisco en el SQL Editor. Probada con PGlite (huerto.rls.test.js).

-- ── Los adornos nuevos, en el catálogo (los mismos que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('planta-perfecta-menta', 'suelo', 1, 1, null, 1, 'especial'),
  ('planta-perfecta-tomatitos', 'suelo', 1, 1, null, 1, 'especial'),
  ('planta-perfecta-lavanda', 'suelo', 1, 1, null, 1, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── Las seis plantas ──
alter table public.piso_huerto drop constraint if exists piso_huerto_planta_check;
alter table public.piso_huerto add constraint piso_huerto_planta_check check (planta in ('albahaca', 'fresas', 'girasol', 'menta', 'tomatitos', 'lavanda'));

create or replace function public.piso_huerto_fases(planta text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case planta when 'albahaca' then 4 when 'fresas' then 5 when 'girasol' then 6 when 'menta' then 4 when 'tomatitos' then 5 when 'lavanda' then 6 end;
$$;
revoke all on function public.piso_huerto_fases(text) from public, anon, authenticated;

alter table public.piso_cuentas add column if not exists huerto_herbario jsonb;

-- ── Apunta una planta en el herbario de `me` (la primera vez, su lámina nueva). Devuelve si la lámina es nueva ──
create or replace function public.piso_huerto_anotar(me uuid, planta text, d date, estrellas integer, perfecta boolean)
returns boolean
language plpgsql
volatile
set search_path = ''
as $$
declare
  antes jsonb;
begin
  select k.huerto_herbario -> planta into antes from public.piso_cuentas k where k.user_id = me;
  update public.piso_cuentas set huerto_herbario = coalesce(huerto_herbario, '{}'::jsonb) || jsonb_build_object(planta, jsonb_build_object(
      'dia', coalesce(antes ->> 'dia', to_char(d, 'YYYY-MM-DD')),
      'veces', coalesce((antes ->> 'veces')::integer, 0) + 1,
      'estrellas', greatest(coalesce((antes ->> 'estrellas')::integer, 0), greatest(1, least(3, coalesce(estrellas, 1)))),
      'perfecta', coalesce((antes ->> 'perfecta')::boolean, false) or coalesce(perfecta, false)
    )) where user_id = me;
  return antes is null;
end;
$$;
revoke all on function public.piso_huerto_anotar(uuid, text, date, integer, boolean) from public, anon, authenticated;

-- ── Lo que se ve (como en la 1.212, con `herbario`) ──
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
      'efecto', coalesce((select k.huerto_efecto = d from public.piso_cuentas k where k.user_id = me), false), 'herbario', '{}'::jsonb,
      'tickets', (select k.tickets from public.piso_cuentas k where k.user_id = me));
  end if;
  select k.tickets, k.huerto_semillas, k.huerto_dia, k.huerto_hoy, k.huerto_efecto, k.huerto_herbario into c from public.piso_cuentas k where k.user_id = me;
  select coalesce(jsonb_agg(jsonb_build_object(
      'maceta', h.maceta, 'planta', h.planta, 'fase', h.fase, 'riegos', h.riegos, 'mimo', h.mimo, 'perfecta', h.perfecta,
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
    'efecto', c.huerto_efecto is not null and c.huerto_efecto = d,
    'herbario', coalesce(c.huerto_herbario, '{}'::jsonb),
    'tickets', c.tickets
  );
end;
$$;
revoke all on function public.piso_huerto(date) from public, anon;
grant execute on function public.piso_huerto(date) to authenticated;

-- ── Cosechar entera: arranca la planta madura, deja la maceta libre, devuelve semillas según sus estrellas y la apunta ──
create or replace function public.piso_huerto_cosechar(maceta integer, dia date)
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
  estrellas integer;
  vuelven integer;
  quedan integer;
  nueva boolean;
begin
  if d > current_date + 1 or d < current_date - 1 then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  perform 1 from public.piso_cuentas k where k.user_id = me for update;
  select x.planta, x.fase, x.riegos, x.mimo, x.perfecta into h from public.piso_huerto x where x.user_id = me and x.maceta = piso_huerto_cosechar.maceta for update;
  if not found then
    raise exception 'En esa maceta aún no hay nada plantado.' using errcode = 'P0001';
  end if;
  if h.fase < public.piso_huerto_fases(h.planta) then
    raise exception 'Aún no ha madurado: sigue regándola.' using errcode = 'P0001';
  end if;
  estrellas := public.piso_huerto_estrellas(h.mimo, h.riegos);
  vuelven := case when estrellas >= 3 then 2 else 1 end;
  delete from public.piso_huerto x where x.user_id = me and x.maceta = piso_huerto_cosechar.maceta;
  select coalesce((k.huerto_semillas ->> h.planta)::integer, 0) into quedan from public.piso_cuentas k where k.user_id = me;
  update public.piso_cuentas set huerto_semillas = coalesce(huerto_semillas, '{}'::jsonb) || jsonb_build_object(h.planta, least(99, quedan + vuelven)) where user_id = me;
  nueva := public.piso_huerto_anotar(me, h.planta, d, estrellas, h.perfecta);
  return public.piso_huerto(d) || jsonb_build_object('cosechada', h.planta, 'semillas_vuelven', vuelven, 'estrellas', estrellas, 'lamina_nueva', nueva);
end;
$$;
revoke all on function public.piso_huerto_cosechar(integer, date) from public, anon;
grant execute on function public.piso_huerto_cosechar(integer, date) to authenticated;

-- ── Llevar la perfecta a tu piso (como en la 1.212), y además, a tu herbario ──
create or replace function public.piso_huerto_llevar(maceta integer, dia date)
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
  mueble text;
  extra integer := 0;
  llave text := 'leer:' || to_char(d, 'YYYY-MM-DD');
  nueva boolean;
begin
  if d > current_date + 1 or d < current_date - 1 then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  perform 1 from public.piso_cuentas k where k.user_id = me for update;
  select x.planta, x.fase, x.riegos, x.mimo, x.perfecta into h from public.piso_huerto x where x.user_id = me and x.maceta = piso_huerto_llevar.maceta for update;
  if not found then
    raise exception 'En esa maceta aún no hay nada plantado.' using errcode = 'P0001';
  end if;
  if not h.perfecta then
    raise exception 'Solo las plantas perfectas se pueden llevar a tu piso.' using errcode = 'P0001';
  end if;
  if h.fase < public.piso_huerto_fases(h.planta) then
    raise exception 'Aún no ha madurado.' using errcode = 'P0001';
  end if;
  mueble := 'planta-perfecta-' || h.planta;
  delete from public.piso_huerto x where x.user_id = me and x.maceta = piso_huerto_llevar.maceta;
  perform public.piso_sumar(me, mueble, 1);
  update public.piso_cuentas set huerto_efecto = d where user_id = me;
  -- Si hoy ya habías cobrado tu lectura (a 10), los 10 que faltan
  update public.piso_ganados g set tickets = 20 where g.user_id = me and g.clave = llave and g.tickets < 20;
  if found then
    extra := 10;
    update public.piso_cuentas set tickets = least(100000, tickets + extra) where user_id = me;
  end if;
  nueva := public.piso_huerto_anotar(me, h.planta, d, public.piso_huerto_estrellas(h.mimo, h.riegos), true);
  return public.piso_huerto(d) || jsonb_build_object('llevada', h.planta, 'mueble', mueble, 'extra', extra, 'lamina_nueva', nueva, 'inventario', public.piso_mi_inventario());
end;
$$;
revoke all on function public.piso_huerto_llevar(integer, date) from public, anon;
grant execute on function public.piso_huerto_llevar(integer, date) to authenticated;
