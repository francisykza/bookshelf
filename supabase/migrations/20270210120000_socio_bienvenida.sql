-- 1.235 · LiboPremium, fase 1, bloque 4 (Francisco, 8-12-2026, «Sí, el bloque 4»; docs/qa/libopremium.md §1 y §4): el regalo de
-- bienvenida. Con cualquiera de los dos planes, **una estantería o una mesita** a elegir entre 3 + 3 (las de la ficha), la primera
-- vez; con LiboPremium+, además, **una miniatura entera** a elegir entre la librería, la casa victoriana y el barco en botella
-- (decidido el 8-12-2026), la primera vez; si ya la tienes acabada, no se puede elegir. Lo que falta de la miniatura llega pieza
-- a pieza, como si la montaras (las mismas funciones de siempre, sin gastar tus Plumas ni cambiar la que estás montando).
-- «Volver a empezar la prueba» (solo cuentas de prueba): se puede volver a elegir; lo ya recibido se queda (decidido: «Se quedan»).
--  · socio_recoger(mueble, miniatura): recoge lo que se pida y aún no se haya recogido; devuelve el estado, lo recibido y el
--    inventario.
--  · socio_volver_a_empezar(): olvida lo recogido (solo para las cuentas de prueba).
--  · socio_mi_estado(): como en la 1.233, más `regalo` ({ mueble, miniatura } recogidos) y `acabadas` (de las tres de +, las que
--    ya tienes enteras).
-- Probada con PGlite (src/features/premium/__tests__/socio-bienvenida.rls.test.js). No borra ni cambia ningún dato guardado.

create table if not exists public.socio_regalos (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  mueble    text,
  miniatura text,
  creado    timestamptz not null default now()
);
alter table public.socio_regalos enable row level security;
revoke all on table public.socio_regalos from anon, authenticated;

-- Lo que se puede elegir (los mismos que BIENVENIDA y MINIATURAS_PLUS de src/features/premium/LiboPremium.jsx)
create or replace function public.socio_bienvenida_muebles()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['libreria-nogal', 'estanteria-arco', 'estanteria-santuario', 'mesita-costura', 'kotatsu', 'mesa-raices'];
$$;
revoke all on function public.socio_bienvenida_muebles() from public, anon, authenticated;

create or replace function public.socio_bienvenida_miniaturas()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['libreria', 'victoriana', 'barco'];
$$;
revoke all on function public.socio_bienvenida_miniaturas() from public, anon, authenticated;

-- Como en la 1.233 (20270209120000_socio_monedas.sql), más lo recogido y las miniaturas de + que ya tienes enteras
create or replace function public.socio_mi_estado()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'probador', exists (select 1 from public.socio_probadores p where p.user_id = auth.uid()),
    'plan', public.socio_plan_de(auth.uid()),
    'mes', (
      select jsonb_build_object('pagado', s.mes_pagado, 'siguiente', s.mes_desde + 30)
      from public.socio_cobros s
      where s.user_id = auth.uid() and s.mes_desde is not null and public.socio_plan_de(auth.uid()) is not null and s.mes_desde + 30 > public.socio_hoy()
    ),
    'regalo', coalesce((select jsonb_build_object('mueble', r.mueble, 'miniatura', r.miniatura) from public.socio_regalos r where r.user_id = auth.uid()), jsonb_build_object('mueble', null, 'miniatura', null)),
    'acabadas', coalesce((
      select jsonb_agg(m order by m) from unnest(public.socio_bienvenida_miniaturas()) m
      where coalesce((select (k.series ->> m)::integer from public.piso_cuentas k where k.user_id = auth.uid()), 0) >= 6
    ), '[]'::jsonb)
  );
$$;
revoke all on function public.socio_mi_estado() from public, anon;
grant execute on function public.socio_mi_estado() to authenticated;

-- Recoger el regalo de bienvenida: el mueble (cualquier plan) y la miniatura (solo LiboPremium+), cada uno una vez
create or replace function public.socio_recoger(mueble text default null, miniatura text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  plan text := public.socio_plan_de(me);
  r record;
  c record;
  fase integer;
  pieza text := null;
  desde integer := null;
begin
  if plan is null then
    raise exception 'socio:plan' using errcode = 'P0001';
  end if;
  if socio_recoger.mueble is null and socio_recoger.miniatura is null then
    raise exception 'socio:nada' using errcode = 'P0001';
  end if;
  perform public.piso_inventario_asegurar(me);
  insert into public.socio_regalos (user_id) values (me) on conflict (user_id) do nothing;
  select * into r from public.socio_regalos s where s.user_id = me for update;
  if socio_recoger.mueble is not null then
    if not (socio_recoger.mueble = any (public.socio_bienvenida_muebles())) then
      raise exception 'socio:mueble' using errcode = 'P0001';
    end if;
    if r.mueble is not null then
      raise exception 'socio:mueble-ya' using errcode = 'P0001';
    end if;
  end if;
  if socio_recoger.miniatura is not null then
    if plan <> 'plus' then
      raise exception 'socio:plus' using errcode = 'P0001';
    end if;
    if not (socio_recoger.miniatura = any (public.socio_bienvenida_miniaturas())) then
      raise exception 'socio:miniatura' using errcode = 'P0001';
    end if;
    if r.miniatura is not null then
      raise exception 'socio:miniatura-ya' using errcode = 'P0001';
    end if;
  end if;
  -- El mueble, a tu inventario (llega en su caja)
  if socio_recoger.mueble is not null then
    perform public.piso_sumar(me, socio_recoger.mueble, 1);
    update public.socio_regalos set mueble = socio_recoger.mueble where user_id = me;
  end if;
  -- La miniatura: lo que falte, pieza a pieza, con las Plumas justas puestas por el regalo; la que montabas sigue siendo la tuya
  if socio_recoger.miniatura is not null then
    select k.series, k.elegida into c from public.piso_cuentas k where k.user_id = me for update;
    fase := coalesce((c.series ->> socio_recoger.miniatura)::integer, 0);
    if fase >= 6 then
      raise exception 'socio:miniatura-tienes' using errcode = 'P0001';
    end if;
    desde := fase;
    update public.piso_cuentas k
       set plumas = least(100000, k.plumas + public.piso_miniatura_precio(socio_recoger.miniatura) * (6 - fase)),
           elegida = socio_recoger.miniatura
     where k.user_id = me;
    for i in 1..6 loop
      exit when coalesce((select (k.series ->> socio_recoger.miniatura)::integer from public.piso_cuentas k where k.user_id = me), 0) >= 6;
      pieza := public.piso_miniatura_una(me);
      exit when pieza is null;
    end loop;
    update public.piso_cuentas k set elegida = c.elegida where k.user_id = me;
    update public.socio_regalos set miniatura = socio_recoger.miniatura where user_id = me;
  end if;
  return public.socio_mi_estado() || jsonb_build_object(
    'recibido', jsonb_build_object('mueble', socio_recoger.mueble, 'pieza', pieza, 'desde', desde),
    'inventario', public.piso_mi_inventario()
  );
end;
$$;
revoke all on function public.socio_recoger(text, text) from public, anon;
grant execute on function public.socio_recoger(text, text) to authenticated;

-- Volver a empezar la prueba: se puede volver a elegir el regalo; lo recibido se queda. Solo las cuentas de prueba.
create or replace function public.socio_volver_a_empezar()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
begin
  if not exists (select 1 from public.socio_probadores p where p.user_id = me) then
    raise exception 'socio:probador' using errcode = 'P0001';
  end if;
  delete from public.socio_regalos where user_id = me;
  return public.socio_mi_estado();
end;
$$;
revoke all on function public.socio_volver_a_empezar() from public, anon;
grant execute on function public.socio_volver_a_empezar() to authenticated;
