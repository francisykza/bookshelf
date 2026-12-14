-- 1.249.0 · El cierre de caja y los lectores que vuelven (Francisco, 13-12-2026, «Sí, constrúyela»; SPEC §249). Solo granos: ni
-- reputación, ni estrellas, ni tickets. Cifras aprobadas:
-- - El bono del turno: +15 granos, una vez por día de café, cuando ya no queda nadie por atender (`cafe_cierre`).
-- - El lector que vuelve: 1 de cada 4 clientes corrientes que piden libro (nunca el excéntrico, el influencer, un habitual con
--   nombre ni quien pide comida) vuelve por uno de tus leídos que se llevó con 3 estrellas. Es la misma persona (`cara`, la semilla de
--   su aspecto de entonces). Con 3 estrellas, +4 granos, que «Buena mano» no multiplica.
-- El historial no necesita tabla: sale de `cafe_servicios` (los 8 últimos títulos distintos de otros días). Nada se borra.

alter table public.cafe_dias add column if not exists cerrado timestamptz;
alter table public.cafe_dias add column if not exists bono_cierre smallint not null default 0 check (bono_cierre between 0 and 15);
alter table public.cafe_servicios add column if not exists fidelidad smallint not null default 0 check (fidelidad between 0 and 4);
-- La semilla del aspecto de un lector que volvió (null: el suyo de ese día), para que siga siendo la misma persona otra vez
alter table public.cafe_servicios add column if not exists cara integer;

create or replace function public.cafe_bono_turno()
returns integer language sql immutable set search_path = '' as $$ select 15; $$;
revoke all on function public.cafe_bono_turno() from public, anon, authenticated;
create or replace function public.cafe_fiel_granos()
returns integer language sql immutable set search_path = '' as $$ select 4; $$;
revoke all on function public.cafe_fiel_granos() from public, anon, authenticated;

-- Los últimos 8 de tus leídos que alguien se llevó con 3 estrellas antes de ese día (uno por título, del más reciente al más antiguo)
create or replace function public.cafe_recomendados(uid uuid, antes date)
returns table (puesto integer, clave text, titulo text, genero text, cara integer)
language sql
stable
security definer
set search_path = ''
as $$
  select (row_number() over (order by u.dia desc, u.creado desc, u.cliente desc))::integer, u.libro, b.titulo, b.genero,
         coalesce(u.cara, public.cafe_semilla(uid, u.dia, 'c' || u.cliente))
    from (select distinct on (s.libro) s.libro, s.dia, s.creado, s.cliente, s.cara
            from public.cafe_servicios s
            join public.cafe_dias d on d.user_id = s.user_id and d.dia = s.dia
           where s.user_id = uid and s.dia < antes and s.estrellas = 3 and s.encaja and s.libro is not null and s.libro not like 'cat:%'
             and (s.cliente < d.clientes or s.cliente between 201 and 203)
           order by s.libro, s.dia desc, s.creado desc, s.cliente desc) u
    join public.cafe_libros b on b.user_id = uid and b.clave = u.libro
   order by u.dia desc, u.creado desc, u.cliente desc
   limit 8;
$$;
revoke all on function public.cafe_recomendados(uuid, date) from public, anon, authenticated;

-- ¿Es este cliente un lector que vuelve? { clave, titulo, genero, cara } o null. Sale de la semilla del día, como todo lo del cliente;
-- dos del mismo día vuelven por libros distintos.
create or replace function public.cafe_vuelve(uid uuid, dia date, cliente integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  n integer;
  antes integer;
  cuantos integer;
  r record;
begin
  select d.clientes into n from public.cafe_dias d where d.user_id = uid and d.dia = cafe_vuelve.dia;
  if n is null or cliente is null or cliente not between 1 and n - 1
     or public.cafe_semilla(uid, cafe_vuelve.dia, 'v' || cliente) % 4 <> 0
     or public.cafe_pide_comida(uid, cafe_vuelve.dia, cliente) is not null then
    return null;
  end if;
  select count(*)::integer into cuantos from public.cafe_recomendados(uid, cafe_vuelve.dia);
  select count(*)::integer into antes from generate_series(1, cliente - 1) k
   where public.cafe_semilla(uid, cafe_vuelve.dia, 'v' || k) % 4 = 0 and public.cafe_pide_comida(uid, cafe_vuelve.dia, k) is null;
  if antes >= cuantos then
    return null;
  end if;
  select * into r from public.cafe_recomendados(uid, cafe_vuelve.dia) x
   where x.puesto = 1 + (public.cafe_semilla(uid, cafe_vuelve.dia, 'vuelve') + antes) % cuantos;
  return jsonb_build_object('clave', r.clave, 'titulo', r.titulo, 'genero', r.genero, 'cara', r.cara);
end;
$$;
revoke all on function public.cafe_vuelve(uuid, date, integer) from public, anon, authenticated;

-- El día del café (de 20270213120000_cafe_ritmo.sql), con quién vuelve y si la caja ya está cerrada
create or replace function public.cafe_dia_json(uid uuid, dia date)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'dia', d.dia,
    'carta', to_jsonb(d.carta),
    'tickets', d.tickets,
    'reparto', d.reparto,
    'racha', public.cafe_racha(uid, d.dia),
    'cerrado', d.cerrado is not null,
    'clientes', coalesce((
      select jsonb_agg(jsonb_build_object('n', n, 'semilla', public.cafe_semilla(uid, d.dia, 'c' || n), 'servido', s.cliente is not null,
               'encaja', s.encaja, 'estrellas', s.estrellas, 'excentrico', n = d.clientes,
               'quien', case when n = d.clientes then public.cafe_semilla(uid, d.dia, 'c' || n) % 6 end,
               'vuelve', public.cafe_vuelve(uid, d.dia, n)) order by n)
        from generate_series(1, d.clientes) n
        left join public.cafe_servicios s on s.user_id = uid and s.dia = d.dia and s.cliente = n), '[]'::jsonb),
    'habituales', coalesce((
      select jsonb_agg(jsonb_build_object('n', 100 + k, 'quien', public.cafe_quien(uid, d.dia, k), 'semilla', public.cafe_semilla(uid, d.dia, 'h' || k || 'p'),
               'servido', s.cliente is not null, 'encaja', s.encaja, 'estrellas', s.estrellas) order by k)
        from generate_series(1, d.habituales) k
        left join public.cafe_servicios s on s.user_id = uid and s.dia = d.dia and s.cliente = 100 + k), '[]'::jsonb),
    'virales', coalesce((
      select jsonb_agg(jsonb_build_object('n', 200 + k, 'semilla', public.cafe_semilla(uid, d.dia, 'c' || (200 + k)), 'servido', s.cliente is not null,
               'encaja', s.encaja, 'estrellas', s.estrellas) order by k)
        from generate_series(1, d.virales) k
        left join public.cafe_servicios s on s.user_id = uid and s.dia = d.dia and s.cliente = 200 + k), '[]'::jsonb),
    'virales_de', d.virales_de,
    'influencer', public.cafe_influencer_de(uid, d.dia))
  from public.cafe_dias d where d.user_id = uid and d.dia = cafe_dia_json.dia;
$$;
revoke all on function public.cafe_dia_json(uuid, date) from public, anon, authenticated;

-- Servir (de 20270214120000_cafe_equipo.sql), con el bono del lector que vuelve
create or replace function public.cafe_despachar(dia date, cliente integer, receta text[], libro text default null, libro_ok boolean[] default null, al_punto integer default 0)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  l public.cafe_locales;
  r jsonb;
  dado jsonb;
  base integer;
  racha integer;
  extra_punto integer := 2 * least(2, greatest(0, coalesce(al_punto, 0)));
  mano integer := 0;
  por_molinillo integer := 0;
  por_sello integer := 0;
  vuelve jsonb;
  fiel integer := 0;
  suma integer;
begin
  r := public.cafe_entregar(dia, cliente, receta, libro, libro_ok);
  dado := r -> 'dado';
  select * into l from public.cafe_locales x where x.user_id = me;
  -- La base: lo que paga la taza, sin el libro ni el tueste
  base := (dado ->> 'granos')::integer - (dado ->> 'extra')::integer - (dado ->> 'bono_granos')::integer;
  racha := public.cafe_racha(me, dia);
  if racha >= 3 then
    mano := ceil(base * 0.5)::integer;
  end if;
  por_molinillo := 2 * l.molinillo_artesanal;
  if coalesce((dado ->> 'llevado')::boolean, false) and libro not like 'cat:%' then
    por_sello := 2 * l.sello_lacre;
  end if;
  -- El lector que vuelve, contento con 3 estrellas: su bono, aparte de la base
  vuelve := public.cafe_vuelve(me, dia, cliente);
  if vuelve is not null and (dado ->> 'estrellas')::integer = 3 then
    fiel := public.cafe_fiel_granos();
  end if;
  suma := extra_punto + mano + por_molinillo + por_sello + fiel;
  if suma > 0 or vuelve is not null then
    update public.cafe_servicios s
       set granos = s.granos + suma, propina = extra_punto, buena_mano = mano, equipo = por_molinillo + por_sello,
           fidelidad = fiel, cara = (vuelve ->> 'cara')::integer
     where s.user_id = me and s.dia = cafe_despachar.dia and s.cliente = cafe_despachar.cliente;
    update public.cafe_locales x set granos = least(100000, x.granos + suma), actualizado = now() where x.user_id = me;
  end if;
  return r || jsonb_build_object('cafe', public.cafe_json(me),
    'dado', dado || jsonb_build_object('granos', (dado ->> 'granos')::integer + suma, 'base', base, 'propina', extra_punto, 'buena_mano', mano, 'racha', racha,
      'molinillo', por_molinillo, 'sello', por_sello, 'fidelidad', fiel));
end;
$$;
revoke all on function public.cafe_despachar(date, integer, text[], text, boolean[], integer) from public, anon;
grant execute on function public.cafe_despachar(date, integer, text[], text, boolean[], integer) to authenticated;

-- Cerrar la caja: con todos atendidos, el resumen del turno y, la primera vez, su bono. `nuevo` dice si se acaba de cobrar.
create or replace function public.cafe_cierre(dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  d public.cafe_dias;
  inf jsonb;
  servidos integer;
  nuevo boolean := false;
  t record;
  comida integer;
  mejor integer;
begin
  perform 1 from public.cafe_locales x where x.user_id = me and x.inaugurado is not null for update;
  if not found then
    raise exception 'cafe:cerrado' using errcode = 'P0001';
  end if;
  select * into d from public.cafe_dias x where x.user_id = me and x.dia = cafe_cierre.dia for update;
  if not found or not public.cafe_dia_valido(dia) then
    raise exception 'cafe:dia' using errcode = 'P0001';
  end if;
  if d.cerrado is null then
    select count(*)::integer into servidos from public.cafe_servicios s where s.user_id = me and s.dia = d.dia and s.cliente < 300;
    inf := public.cafe_influencer_de(me, d.dia);
    if d.clientes < 1 or servidos < d.clientes + d.habituales + d.virales or (inf is not null and not (inf ->> 'servido')::boolean) then
      raise exception 'cafe:pendientes' using errcode = 'P0001';
    end if;
    nuevo := true;
    update public.cafe_dias x set cerrado = now(), bono_cierre = public.cafe_bono_turno() where x.user_id = me and x.dia = d.dia returning * into d;
    update public.cafe_locales x set granos = least(100000, x.granos + d.bono_cierre), actualizado = now() where x.user_id = me;
  end if;
  select count(*)::integer as clientes, coalesce(sum(s.granos), 0)::integer as granos, coalesce(sum(s.reputacion), 0)::integer as reputacion
    into t from public.cafe_servicios s where s.user_id = me and s.dia = d.dia;
  select coalesce(sum(v.granos), 0)::integer into comida from public.cafe_obrador_ventas v where v.user_id = me and v.dia = d.dia;
  -- La mejor racha de 3 estrellas seguidas (el influencer ni suma ni corta, como en `cafe_racha`)
  select coalesce(max(g.n), 0)::integer into mejor
    from (select count(*) filter (where o.estrellas = 3) as n
            from (select s.estrellas, count(*) filter (where s.estrellas < 3) over (order by s.creado, s.cliente) as grupo
                    from public.cafe_servicios s where s.user_id = me and s.dia = d.dia and s.cliente < 300) o
           group by o.grupo) g;
  return jsonb_build_object('cafe', public.cafe_json(me), 'dia', public.cafe_dia_json(me, d.dia),
    'cierre', jsonb_build_object('clientes', t.clientes, 'racha', mejor, 'granos', t.granos + comida, 'reputacion', t.reputacion, 'bono', d.bono_cierre, 'nuevo', nuevo));
end;
$$;
revoke all on function public.cafe_cierre(date) from public, anon;
grant execute on function public.cafe_cierre(date) to authenticated;
