-- 1.214 · El huerto, bloque 3: los sobres de don Celestino y el ramito. Francisco, 6-12-2026: «Vamos con los bloques 2 y 3 del
-- huerto»; eligió «Uno al día» (los sobres) y «Al cosechar entera» (el ramito).
--
--  · El sobre de don Celestino: el día que haces sus tres encargos, además de lo de siempre (la prenda o los 5 Libocoins), te da un
--    sobre con una semilla (piso_huerto_sobre), si ya tienes la terracita. Primero, de las plantas que aún no están en tu herbario
--    (la que menos tienes, entre semillas y macetas; a igualdad, menta, tomatitos, lavanda, albahaca, fresas y girasol); con el
--    herbario completo, de la que menos tienes. Menta, tomatitos y lavanda solo llegan así. Como mucho, 99 de cada.
--  · El ramito: cosechar entera guarda un ramito de esa planta (piso_cuentas.huerto_ramitos, como mucho 9 de cada).
--  · Regalar un ramito (piso_huerto_regalar_ramito): uno al día, a un amigo o a un vecino, como los regalos. Le llega envuelto
--    (piso_regalos, con `abierto` nulo) y queda como adorno: un jarrito con su ramito (ramito-<planta>, especial). No cuenta para el
--    regalo de mueble del día (piso_regalar), que sigue aparte.
--
-- Necesita las del huerto (1.210 a 1.213), la de los regalos a amigos (1.166) y la de la miniatura (1.171). Re-ejecutable. No
-- borra datos ni cambia políticas de lo que ya había. La aplica Francisco en el SQL Editor. Probada con PGlite (huerto.rls.test.js).

-- ── Los ramitos, en el catálogo (los mismos que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('ramito-albahaca', 'encima', 1, 1, null, 1, 'especial'),
  ('ramito-fresas', 'encima', 1, 1, null, 1, 'especial'),
  ('ramito-girasol', 'encima', 1, 1, null, 1, 'especial'),
  ('ramito-menta', 'encima', 1, 1, null, 1, 'especial'),
  ('ramito-tomatitos', 'encima', 1, 1, null, 1, 'especial'),
  ('ramito-lavanda', 'encima', 1, 1, null, 1, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

alter table public.piso_cuentas add column if not exists huerto_ramitos jsonb;

-- ── ¿Has regalado ya un ramito hoy? (en las últimas 24 horas, como los regalos) ──
create or replace function public.piso_huerto_ramito_hoy(me uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.piso_regalos r where r.de = me and r.mueble like 'ramito-%' and r.creado > now() - interval '1 day');
$$;
revoke all on function public.piso_huerto_ramito_hoy(uuid) from public, anon, authenticated;

-- ── El sobre de don Celestino: suma una semilla a `me` y dice de qué (null sin terracita o con todo a 99) ──
create or replace function public.piso_huerto_sobre(me uuid)
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  c record;
  la_semilla text;
  n integer;
begin
  if not public.piso_huerto_listo(me) then
    return null;
  end if;
  select k.huerto_semillas, k.huerto_herbario into c from public.piso_cuentas k where k.user_id = me for update;
  select o.p into la_semilla
    from unnest(array['menta', 'tomatitos', 'lavanda', 'albahaca', 'fresas', 'girasol']) with ordinality as o(p, k)
   where coalesce((c.huerto_semillas ->> o.p)::integer, 0) < 99
   order by (c.huerto_herbario -> o.p) is not null,
            coalesce((c.huerto_semillas ->> o.p)::integer, 0) + (select count(*) from public.piso_huerto h where h.user_id = me and h.planta = o.p),
            o.k
   limit 1;
  if la_semilla is null then
    return null;
  end if;
  n := coalesce((c.huerto_semillas ->> la_semilla)::integer, 0);
  update public.piso_cuentas set huerto_semillas = coalesce(huerto_semillas, '{}'::jsonb) || jsonb_build_object(la_semilla, n + 1) where user_id = me;
  return la_semilla;
end;
$$;
revoke all on function public.piso_huerto_sobre(uuid) from public, anon, authenticated;

-- ── Contar una misión del día (como en 20270105120000_miniatura_libreria.sql) y, con las tres, además el sobre (`sobre`) ──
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

-- ── Lo que se ve (como en la 1.213, con `ramitos` y `ramito_hoy`) ──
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
      'ramitos', '{}'::jsonb, 'ramito_hoy', public.piso_huerto_ramito_hoy(me),
      'tickets', (select k.tickets from public.piso_cuentas k where k.user_id = me));
  end if;
  select k.tickets, k.huerto_semillas, k.huerto_dia, k.huerto_hoy, k.huerto_efecto, k.huerto_herbario, k.huerto_ramitos into c from public.piso_cuentas k where k.user_id = me;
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
    'ramitos', coalesce(c.huerto_ramitos, '{}'::jsonb),
    'ramito_hoy', public.piso_huerto_ramito_hoy(me),
    'tickets', c.tickets
  );
end;
$$;
revoke all on function public.piso_huerto(date) from public, anon;
grant execute on function public.piso_huerto(date) to authenticated;

-- ── Cosechar entera (como en la 1.213) y, además, un ramito de esa planta (`ramito`, null si ya tienes 9) ──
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
  ramos integer;
  ramito text := null;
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
  select coalesce((k.huerto_semillas ->> h.planta)::integer, 0), coalesce((k.huerto_ramitos ->> h.planta)::integer, 0) into quedan, ramos
    from public.piso_cuentas k where k.user_id = me;
  update public.piso_cuentas set huerto_semillas = coalesce(huerto_semillas, '{}'::jsonb) || jsonb_build_object(h.planta, least(99, quedan + vuelven)) where user_id = me;
  if ramos < 9 then
    update public.piso_cuentas set huerto_ramitos = coalesce(huerto_ramitos, '{}'::jsonb) || jsonb_build_object(h.planta, ramos + 1) where user_id = me;
    ramito := h.planta;
  end if;
  nueva := public.piso_huerto_anotar(me, h.planta, d, estrellas, h.perfecta);
  return public.piso_huerto(d) || jsonb_build_object('cosechada', h.planta, 'semillas_vuelven', vuelven, 'estrellas', estrellas, 'lamina_nueva', nueva, 'ramito', ramito);
end;
$$;
revoke all on function public.piso_huerto_cosechar(integer, date) from public, anon;
grant execute on function public.piso_huerto_cosechar(integer, date) to authenticated;

-- ── Regalar un ramito: uno al día, a un amigo o a un vecino; le llega envuelto y queda como adorno ──
create or replace function public.piso_huerto_regalar_ramito(para uuid, planta text, dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  d date := public.piso_huerto_dia(dia);
  n integer;
  mueble text;
begin
  if d > current_date + 1 or d < current_date - 1 then
    raise exception 'Ese día ya no se puede contar.' using errcode = 'P0001';
  end if;
  if planta is null or planta not in ('albahaca', 'fresas', 'girasol', 'menta', 'tomatitos', 'lavanda') then
    raise exception 'Ese ramito no existe.' using errcode = 'P0001';
  end if;
  if not public.piso_puede_recibir(me, para) then
    raise exception 'Solo se puede regalar a un amigo o a un vecino de tu edificio.' using errcode = 'P0001';
  end if;
  perform 1 from public.piso_cuentas k where k.user_id = me for update;
  if public.piso_huerto_ramito_hoy(me) then
    raise exception 'Ya has regalado tu ramito de hoy; mañana, otro.' using errcode = 'P0001';
  end if;
  select coalesce((k.huerto_ramitos ->> planta)::integer, 0) into n from public.piso_cuentas k where k.user_id = me;
  if coalesce(n, 0) < 1 then
    raise exception 'No te quedan ramitos de esa planta: salen al cosecharla entera.' using errcode = 'P0001';
  end if;
  mueble := 'ramito-' || planta;
  update public.piso_cuentas set huerto_ramitos = huerto_ramitos || jsonb_build_object(planta, n - 1) where user_id = me;
  perform public.piso_inventario_asegurar(para);
  perform public.piso_sumar(para, mueble, 1);
  insert into public.piso_regalos (de, para, mueble) values (me, para, mueble);
  return public.piso_huerto(d) || jsonb_build_object('regalado', planta);
end;
$$;
revoke all on function public.piso_huerto_regalar_ramito(uuid, text, date) from public, anon;
grant execute on function public.piso_huerto_regalar_ramito(uuid, text, date) to authenticated;

-- ── Regalar un mueble (como en 20270103120000_regalos_amigos.sql): el ramito del día no cuenta como tu regalo de hoy ──
create or replace function public.piso_regalar(para uuid, mueble text, acabado text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  k public.piso_catalogo;
  tengo integer;
begin
  if public.piso_retirado(mueble) then
    raise exception 'Ese mueble está en reforma.' using errcode = 'P0001';
  end if;
  if not public.piso_puede_recibir(me, para) then
    raise exception 'Solo se puede regalar a un amigo o a un vecino de tu edificio.' using errcode = 'P0001';
  end if;
  select * into k from public.piso_catalogo c where c.id = mueble;
  if k.id is null or k.saga is not null or k.rareza not in ('comun', 'poco-comun', 'raro') then
    raise exception 'Ese mueble no se puede regalar: solo hasta «raro».' using errcode = 'P0001';
  end if;
  perform 1 from public.piso_cuentas c where c.user_id = me for update;
  if exists (select 1 from public.piso_regalos r where r.de = me and r.mueble not like 'ramito-%' and r.creado > now() - interval '1 day') then
    raise exception 'Ya has hecho tu regalo de hoy; mañana, otro.' using errcode = 'P0001';
  end if;
  select coalesce((select v.copias from public.piso_inventario v where v.user_id = me and v.mueble = piso_regalar.mueble), 0) into tengo;
  if tengo < 2 then
    raise exception 'Solo se regala un mueble del que tengas más de uno.' using errcode = 'P0001';
  end if;
  if public.piso_libres(me, mueble, acabado) < 1 then
    raise exception 'No tienes copias libres de ese mueble: guárdalo antes de regalarlo.' using errcode = 'P0001';
  end if;
  perform public.piso_inventario_asegurar(para);
  perform public.piso_sumar(me, mueble, -1);
  perform public.piso_sumar(para, mueble, 1);
  if acabado is not null then
    perform public.piso_acabado_sumar(me, mueble, acabado, -1);
    perform public.piso_acabado_sumar(para, mueble, acabado, 1);
  end if;
  insert into public.piso_regalos (de, para, mueble, acabado) values (me, para, mueble, acabado);
  return public.piso_mi_inventario();
end;
$$;
revoke all on function public.piso_regalar(uuid, text, text) from public, anon;
grant execute on function public.piso_regalar(uuid, text, text) to authenticated;
