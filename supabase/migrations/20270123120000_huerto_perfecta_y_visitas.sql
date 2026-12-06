-- 1.212 · La planta perfecta y lo que ve quien te visita. Francisco, 6-12-2026: «Si consigues una planta perfecta que tenga x
-- porcentaje de salir, te de el doble de monedas y la puedas traspasar a tu hogar y te de un efecto durante un día aparte de ser
-- decorativa»; eligió «1 de cada 5 con 3★» y «Lectura con premio». Y de las visitas: «no salen todas sus miniaturas, ni la hucha ni
-- las plantas».
--
--  · La planta perfecta: la que madura con tres estrellas tiene 1 de cada 5 de salir perfecta (lo sortea el servidor al darle el
--    riego con el que madura; piso_huerto_suerte). Cada cosecha suya da el doble, dentro del tope de 20 al día.
--  · Llevarla a tu piso (piso_huerto_llevar): deja la maceta libre y llega a tu inventario como adorno de suelo (planta-perfecta-
--    albahaca/fresas/girasol, especiales: no se compran, ni se regalan ni se reciclan). Ese día, «Lectura con premio»: apuntar
--    lectura da 20 Libocoins en vez de 10 (piso_cuentas.huerto_efecto); si ese día ya habías cobrado tu lectura, se pagan al
--    llevarla los 10 que faltan.
--  · piso_visita_casa(lector): lo que ve quien te visita, con los mismos permisos que piso_visita: lo lleno que está tu hucha (de 0
--    a 1, no lo que hay dentro) y las plantas de tu terracita, solo para mirar.
--
-- Necesita la del huerto (1.210), la de la hucha (1.208) y la del calendario (1.209). Re-ejecutable. No borra datos ni cambia
-- políticas de lo que ya había. La aplica Francisco en el SQL Editor. Probada con PGlite (huerto.rls.test.js, pisoVisita.rls.test.js).

-- ── Los adornos nuevos, en el catálogo (los mismos que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('planta-perfecta-albahaca', 'suelo', 1, 1, null, 1, 'especial'),
  ('planta-perfecta-fresas', 'suelo', 1, 1, null, 1, 'especial'),
  ('planta-perfecta-girasol', 'suelo', 1, 1, null, 1, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

alter table public.piso_huerto add column if not exists perfecta boolean not null default false;
alter table public.piso_cuentas add column if not exists huerto_efecto date;

-- ── La suerte (de 0 a 1): aparte, para que las pruebas la puedan fijar ──
create or replace function public.piso_huerto_suerte()
returns double precision
language sql
volatile
set search_path = ''
as $$
  select random();
$$;
revoke all on function public.piso_huerto_suerte() from public, anon, authenticated;

-- ── Lo que se ve (como en la 1.210, con `perfecta` en cada maceta y `efecto`: si hoy apuntar lectura da 20) ──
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
      'efecto', coalesce((select k.huerto_efecto = d from public.piso_cuentas k where k.user_id = me), false),
      'tickets', (select k.tickets from public.piso_cuentas k where k.user_id = me));
  end if;
  select k.tickets, k.huerto_semillas, k.huerto_dia, k.huerto_hoy, k.huerto_efecto into c from public.piso_cuentas k where k.user_id = me;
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
    'tickets', c.tickets
  );
end;
$$;
revoke all on function public.piso_huerto(date) from public, anon;
grant execute on function public.piso_huerto(date) to authenticated;

-- ── Regar (como en la 1.210): el riego con el que madura con tres estrellas sortea si sale perfecta (1 de cada 5) ──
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
  fases integer;
  madura boolean;
  sale boolean := false;
begin
  if d > current_date + 1 or d < current_date - 1 then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  select x.planta, x.fase, x.regada, x.riegos, x.mimo, x.perfecta into h from public.piso_huerto x where x.user_id = me and x.maceta = piso_huerto_regar.maceta for update;
  if not found then
    raise exception 'En esa maceta aún no hay nada plantado.' using errcode = 'P0001';
  end if;
  if h.regada is not null and h.regada >= d then
    raise exception 'Hoy ya la has regado.' using errcode = 'P0001';
  end if;
  fases := public.piso_huerto_fases(h.planta);
  madura := h.fase < fases and h.fase + 1 >= fases;
  if madura and not h.perfecta and public.piso_huerto_estrellas(h.mimo + p, h.riegos + 1) = 3 then
    sale := public.piso_huerto_suerte() < 0.2;
  end if;
  update public.piso_huerto x
    set fase = least(fases, x.fase + 1), riegos = x.riegos + 1, mimo = x.mimo + p, regada = d, perfecta = x.perfecta or sale
    where x.user_id = me and x.maceta = piso_huerto_regar.maceta;
  return public.piso_huerto(d) || jsonb_build_object('punto', p, 'perfecta', sale);
end;
$$;
revoke all on function public.piso_huerto_regar(integer, date, integer) from public, anon;
grant execute on function public.piso_huerto_regar(integer, date, integer) to authenticated;

-- ── Recoger (como en la 1.210): la perfecta da el doble, dentro del tope de 20 al día ──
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
  select x.planta, x.fase, x.riegos, x.mimo, x.regada, x.recogida, x.perfecta into h from public.piso_huerto x where x.user_id = me and x.maceta = piso_huerto_recoger.maceta for update;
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
  valen := public.piso_huerto_monedas(estrellas, sol) * (case when h.perfecta then 2 else 1 end);
  select k.huerto_dia, k.huerto_hoy into c from public.piso_cuentas k where k.user_id = me;
  llevas := case when c.huerto_dia = d then c.huerto_hoy else 0 end;
  dar := greatest(0, least(valen, 20 - llevas));
  update public.piso_cuentas set tickets = least(100000, tickets + dar), huerto_dia = d, huerto_hoy = llevas + dar where user_id = me;
  update public.piso_huerto x set recogida = d where x.user_id = me and x.maceta = piso_huerto_recoger.maceta;
  return public.piso_huerto(d) || jsonb_build_object('ganados', dar, 'valen', valen, 'estrellas', estrellas, 'con_sol', sol, 'perfecta', h.perfecta);
end;
$$;
revoke all on function public.piso_huerto_recoger(integer, date) from public, anon;
grant execute on function public.piso_huerto_recoger(integer, date) to authenticated;

-- ── Llevar la perfecta a tu piso: deja la maceta libre, llega a tu inventario y ese día leer da 20 ──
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
begin
  if d > current_date + 1 or d < current_date - 1 then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  perform 1 from public.piso_cuentas k where k.user_id = me for update;
  select x.planta, x.fase, x.perfecta into h from public.piso_huerto x where x.user_id = me and x.maceta = piso_huerto_llevar.maceta for update;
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
  return public.piso_huerto(d) || jsonb_build_object('llevada', h.planta, 'mueble', mueble, 'extra', extra, 'inventario', public.piso_mi_inventario());
end;
$$;
revoke all on function public.piso_huerto_llevar(integer, date) from public, anon;
grant execute on function public.piso_huerto_llevar(integer, date) to authenticated;

-- ── Leer (como en la 1.209): el día que llevas tu planta perfecta a casa, 20 en vez de 10 ──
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
  vale integer;
begin
  if dia is null or dia > current_date + 1 or dia < current_date - 1 then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  vale := case when exists (select 1 from public.piso_cuentas k where k.user_id = me and k.huerto_efecto = dia) then 20 else 10 end;
  insert into public.piso_ganados (user_id, clave, tickets) values (me, 'leer:' || to_char(dia, 'YYYY-MM-DD'), vale) on conflict do nothing;
  if found then
    update public.piso_cuentas set tickets = least(100000, tickets + vale) where user_id = me;
    ganados := vale;
  end if;
  return jsonb_build_object('ganados', ganados, 'inventario', public.piso_mi_inventario());
end;
$$;
revoke all on function public.piso_cobrar_lectura(date) from public, anon;
grant execute on function public.piso_cobrar_lectura(date) to authenticated;

-- ── Lo que ve quien te visita: tu hucha (lo llena que está, de 0 a 1) y tu terracita (las plantas, solo para mirar) ──
create or replace function public.piso_visita_casa(lector uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  c record;
  meta jsonb;
  macetas jsonb;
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
  select k.hucha, k.obras, k.reformas into c from public.piso_cuentas k where k.user_id = lector;
  if not found then
    return jsonb_build_object('hucha', 0, 'huerto', jsonb_build_object('terraza', false, 'macetas', '[]'::jsonb));
  end if;
  meta := public.piso_hucha_meta(c.obras, c.reformas);
  select coalesce(jsonb_agg(jsonb_build_object(
      'maceta', h.maceta, 'planta', h.planta, 'fase', h.fase, 'riegos', h.riegos, 'mimo', h.mimo, 'perfecta', h.perfecta,
      'regada', h.regada is not null and h.regada >= current_date, 'recogida', h.recogida is not null and h.recogida >= current_date
    ) order by h.maceta), '[]'::jsonb)
    into macetas from public.piso_huerto h where h.user_id = lector and coalesce(c.reformas, 0) >= 1;
  return jsonb_build_object(
    'hucha', case when meta is null or coalesce((meta ->> 'precio')::numeric, 0) <= 0 then 0
                  else round(least(1, greatest(0, coalesce(c.hucha, 0)::numeric / (meta ->> 'precio')::numeric)), 2) end,
    'huerto', jsonb_build_object('terraza', coalesce(c.reformas, 0) >= 1, 'macetas', macetas)
  );
end;
$$;
revoke all on function public.piso_visita_casa(uuid) from public, anon;
grant execute on function public.piso_visita_casa(uuid) to authenticated;
