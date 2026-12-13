-- 1.247.0 · El ritmo del café: la propina de la Zona Dorada y la racha «Buena mano» (Francisco, 13-12-2026, «Sí, adelante»;
-- SPEC §247). Solo granos: ni reputación, ni estrellas, ni tickets. Cifras aprobadas:
-- - La propina: +2 granos por gesto al punto, con un máximo de 2 por cliente (+4). Los gestos se hacen en la app, así que el
--   servidor no puede verlos: lo que hace es ponerles ese tope.
-- - «Buena mano»: desde el tercer cliente seguido de 3 estrellas de la jornada (él incluido), la base de la taza se paga a
--   x1,5, redondeando hacia arriba. Con menos de 3 estrellas vuelve a empezar; al cambiar de día, también. Nunca quita nada.
--   La calcula el servidor con lo servido. El influencer (300 y pico) ni suma ni corta.
-- `cafe_despachar` sirve con `cafe_entregar` (que no cambia) y suma lo de aquí en la misma operación: un cliente se cobra una vez.

alter table public.cafe_servicios add column if not exists propina smallint not null default 0 check (propina between 0 and 4);
alter table public.cafe_servicios add column if not exists buena_mano smallint not null default 0 check (buena_mano between 0 and 20);

-- Cuántos clientes seguidos de 3 estrellas llevas ese día, contando desde el último atendido hacia atrás
create or replace function public.cafe_racha(uid uuid, dia date)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
    from public.cafe_servicios s
   where s.user_id = uid and s.dia = cafe_racha.dia and s.cliente < 300 and s.estrellas = 3
     and s.creado > coalesce((select max(m.creado) from public.cafe_servicios m
                               where m.user_id = uid and m.dia = cafe_racha.dia and m.cliente < 300 and m.estrellas < 3), '-infinity'::timestamptz);
$$;
revoke all on function public.cafe_racha(uuid, date) from public, anon, authenticated;

-- El día del café (de 20261219120000_cafe_influencer.sql), con la racha que llevas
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
    'clientes', coalesce((
      select jsonb_agg(jsonb_build_object('n', n, 'semilla', public.cafe_semilla(uid, d.dia, 'c' || n), 'servido', s.cliente is not null,
               'encaja', s.encaja, 'estrellas', s.estrellas, 'excentrico', n = d.clientes,
               'quien', case when n = d.clientes then public.cafe_semilla(uid, d.dia, 'c' || n) % 6 end) order by n)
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

-- Servir (lo mismo que `cafe_entregar`) con la propina de los gestos al punto y la buena mano
create or replace function public.cafe_despachar(dia date, cliente integer, receta text[], libro text default null, libro_ok boolean[] default null, al_punto integer default 0)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  r jsonb;
  dado jsonb;
  base integer;
  racha integer;
  extra_punto integer := 2 * least(2, greatest(0, coalesce(al_punto, 0)));
  mano integer := 0;
begin
  r := public.cafe_entregar(dia, cliente, receta, libro, libro_ok);
  dado := r -> 'dado';
  -- La base: lo que paga la taza, sin el libro ni el tueste
  base := (dado ->> 'granos')::integer - (dado ->> 'extra')::integer - (dado ->> 'bono_granos')::integer;
  racha := public.cafe_racha(me, dia);
  if racha >= 3 then
    mano := ceil(base * 0.5)::integer;
  end if;
  if extra_punto + mano > 0 then
    update public.cafe_servicios s
       set granos = s.granos + extra_punto + mano, propina = extra_punto, buena_mano = mano
     where s.user_id = me and s.dia = cafe_despachar.dia and s.cliente = cafe_despachar.cliente;
    update public.cafe_locales x set granos = least(100000, x.granos + extra_punto + mano), actualizado = now() where x.user_id = me;
  end if;
  return r || jsonb_build_object('cafe', public.cafe_json(me),
    'dado', dado || jsonb_build_object('granos', (dado ->> 'granos')::integer + extra_punto + mano, 'base', base, 'propina', extra_punto, 'buena_mano', mano, 'racha', racha));
end;
$$;
revoke all on function public.cafe_despachar(date, integer, text[], text, boolean[], integer) from public, anon;
grant execute on function public.cafe_despachar(date, integer, text[], text, boolean[], integer) to authenticated;
