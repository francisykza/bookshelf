-- 1.233 · LiboPremium, fase 1, bloque 3 (Francisco, 8-12-2026, «Sí, el bloque 3»; docs/qa/libopremium.md §1 y §4): lo que da cada
-- plan en Libocoins. **Cada mes**, 200 con LiboPremium y 500 con LiboPremium+ (en vez de 200, no además): al activarlo y, mientras
-- siga, cada 30 días; si subes de LiboPremium a + dentro del mes, la diferencia (300) ese día, nunca dos veces; si bajas, nada
-- más. **Cada día**, +15 o +30 la primera vez que entras ese día (no se acumulan los días que no entras); si subes a + ese día, la
-- diferencia. Dejar de probarlo y volver a activarlo no vuelve a dar el mes ni el día: lo cobrado se apunta aparte
-- (`socio_cobros`) y no se borra al dejarlo. La mesa de socio del casino es solo de aspecto y no toca el servidor.
--  · socio_cobrar(me, dia): da lo que toque, por dentro (nadie la llama desde fuera).
--  · socio_al_dia(dia): la llama la app al entrar con cuenta; cobra lo que toque y devuelve el estado, lo recibido y el saldo.
--  · socio_mi_estado() y socio_probar(plan): como en la 1.232, más lo del mes; activar cobra el mes al momento.
--  · piso_hoy(dia): copiada de 20270127120000_economia_diaria.sql (la última que la define), más las líneas `socio` y `socio_mes`
--    del tique del día.
-- Probada con PGlite (src/features/premium/__tests__/socio-monedas.rls.test.js). No borra ni cambia ningún dato guardado.

create table if not exists public.socio_cobros (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  mes_desde  date,
  mes_pagado smallint not null default 0 check (mes_pagado between 0 and 500),
  dia        date,
  dia_pagado smallint not null default 0 check (dia_pagado between 0 and 30)
);
alter table public.socio_cobros enable row level security;
revoke all on table public.socio_cobros from anon, authenticated;

-- El día de hoy en Libotown (para el mes, que no depende del reloj del aparato)
create or replace function public.socio_hoy()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Europe/Madrid')::date;
$$;
revoke all on function public.socio_hoy() from public, anon, authenticated;

-- Lo que da cada plan
create or replace function public.socio_monedas(plan text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case plan when 'plus' then '{"mes": 500, "dia": 30}'::jsonb when 'premium' then '{"mes": 200, "dia": 15}'::jsonb else '{"mes": 0, "dia": 0}'::jsonb end;
$$;
revoke all on function public.socio_monedas(text) from public, anon, authenticated;

-- Cobra lo que toque a `me`: el mes (si empieza uno nuevo, o la diferencia si ha subido de plan) y, si `dia` no es null, el día
-- (solo un día posterior al último cobrado, para que cambiar la fecha del aparato no dé más). Devuelve { mes, dia } cobrados ahora.
create or replace function public.socio_cobrar(me uuid, dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  plan text := public.socio_plan_de(me);
  cifras jsonb := public.socio_monedas(plan);
  hoy date := public.socio_hoy();
  k record;
  dar_mes integer := 0;
  dar_dia integer := 0;
begin
  if plan is null or me is null then
    return jsonb_build_object('mes', 0, 'dia', 0);
  end if;
  perform public.piso_inventario_asegurar(me);
  insert into public.socio_cobros (user_id) values (me) on conflict (user_id) do nothing;
  select * into k from public.socio_cobros s where s.user_id = me for update;
  if k.mes_desde is null or hoy >= k.mes_desde + 30 then
    dar_mes := (cifras ->> 'mes')::integer;
    update public.socio_cobros set mes_desde = hoy, mes_pagado = dar_mes where user_id = me;
  elsif (cifras ->> 'mes')::integer > k.mes_pagado then
    dar_mes := (cifras ->> 'mes')::integer - k.mes_pagado;
    update public.socio_cobros set mes_pagado = (cifras ->> 'mes')::integer where user_id = me;
  end if;
  if socio_cobrar.dia is not null then
    if socio_cobrar.dia < hoy - 1 or socio_cobrar.dia > hoy + 1 then
      raise exception 'Ese día no se puede ver.' using errcode = 'P0001';
    end if;
    if k.dia is null or socio_cobrar.dia > k.dia then
      dar_dia := (cifras ->> 'dia')::integer;
      update public.socio_cobros set dia = socio_cobrar.dia, dia_pagado = dar_dia where user_id = me;
    elsif socio_cobrar.dia = k.dia and (cifras ->> 'dia')::integer > k.dia_pagado then
      dar_dia := (cifras ->> 'dia')::integer - k.dia_pagado;
      update public.socio_cobros set dia_pagado = (cifras ->> 'dia')::integer where user_id = me;
    end if;
  end if;
  if dar_mes + dar_dia > 0 then
    update public.piso_cuentas set tickets = least(100000, tickets + dar_mes + dar_dia) where user_id = me;
  end if;
  return jsonb_build_object('mes', dar_mes, 'dia', dar_dia);
end;
$$;
revoke all on function public.socio_cobrar(uuid, date) from public, anon, authenticated;

-- Como en la 1.232, más lo del mes: lo cobrado en el mes en curso y cuándo llega el siguiente (si hay plan)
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
    )
  );
$$;
revoke all on function public.socio_mi_estado() from public, anon;
grant execute on function public.socio_mi_estado() to authenticated;

-- Al entrar con cuenta: cobra lo que toque hoy y devuelve el estado, lo recibido ahora y el saldo
create or replace function public.socio_al_dia(dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  cobrado jsonb := public.socio_cobrar(me, dia);
begin
  return public.socio_mi_estado() || jsonb_build_object(
    'cobrado', cobrado,
    'tickets', (select k.tickets from public.piso_cuentas k where k.user_id = me)
  );
end;
$$;
revoke all on function public.socio_al_dia(date) from public, anon;
grant execute on function public.socio_al_dia(date) to authenticated;

-- Como en la 1.232 (20270208120000_socio_estado.sql), y al activarlo o subir de plan, el mes al momento
create or replace function public.socio_probar(plan text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  cobrado jsonb;
begin
  if not exists (select 1 from public.socio_probadores p where p.user_id = me) then
    raise exception 'socio:probador' using errcode = 'P0001';
  end if;
  if plan is null or plan not in ('premium', 'plus') then
    raise exception 'socio:plan' using errcode = 'P0001';
  end if;
  insert into public.socio_estado (user_id, plan, prueba) values (me, socio_probar.plan, true)
  on conflict (user_id) do update set plan = excluded.plan where public.socio_estado.prueba;
  cobrado := public.socio_cobrar(me, null);
  return public.socio_mi_estado() || jsonb_build_object(
    'cobrado', cobrado,
    'tickets', (select k.tickets from public.piso_cuentas k where k.user_id = me)
  );
end;
$$;
revoke all on function public.socio_probar(text) from public, anon;
grant execute on function public.socio_probar(text) to authenticated;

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
  socio record;
begin
  if dia is null or dia > current_date + 1 or dia < current_date - 1 then
    raise exception 'Ese día no se puede ver.' using errcode = 'P0001';
  end if;
  perform public.piso_inventario_asegurar(me);
  perform public.piso_hucha_engordar(me);
  -- 1.233 · Los Libocoins de LiboPremium de hoy (y los del mes, si tocan), antes de leer el saldo
  perform public.socio_cobrar(me, dia);
  select s.dia, s.dia_pagado, s.mes_desde, s.mes_pagado into socio from public.socio_cobros s where s.user_id = me;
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
      'hucha', case when c.hucha_engorde_dia between dia - 1 and dia + 1 and c.hucha_engorde_dia >= date_trunc('week', dia)::date then c.hucha_engorde else 0 end,
      'socio', case when socio.dia = dia then socio.dia_pagado else 0 end,
      'socio_mes', case when socio.mes_desde = public.socio_hoy() then socio.mes_pagado else 0 end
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
