-- 1.232 · LiboPremium, fase 1, bloque 2 (Francisco, 8-12-2026, «Sí, el bloque 2»; docs/qa/libopremium.md §4): las cuentas de prueba
-- (`socio_probadores`, de la 1.231) pueden activar LiboPremium o LiboPremium+ para probarlo, sin precios ni pagos, y dejarlo
-- cuando quieran. Con eso, `piso_es_suscriptor()` dice la verdad por primera vez: quien lo prueba es socio (la colección premium
-- al 40 % y Olmo en su café, que ya estaban enchufados a esa función y a su gemela de la app). Lo demás de cada plan (los
-- Libocoins del mes y del día, la mesa del casino, los regalos de bienvenida, la serie y los marcos) llega en los bloques 3 a 5.
-- Y, decidido al enchufarlo («No se regala»): lo de la colección premium no se puede regalar (`piso_regalar`, copiada de
-- 20270125120000_huerto_sobres_ramitos.sql con esa comprobación más). No borra ni cambia ningún dato guardado.

-- El plan de cada socio. `prueba`: activado por una cuenta de prueba (cuenta solo mientras siga en `socio_probadores`)
create table if not exists public.socio_estado (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  plan     text not null check (plan in ('premium', 'plus')),
  prueba   boolean not null default true,
  desde    timestamptz not null default now()
);
alter table public.socio_estado enable row level security;
revoke all on table public.socio_estado from anon, authenticated;

-- El plan de quien llama, si cuenta: el de pago, o el de prueba mientras siga siendo cuenta de prueba
create or replace function public.socio_plan_de(uid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.plan from public.socio_estado s
  where s.user_id = uid and (not s.prueba or exists (select 1 from public.socio_probadores p where p.user_id = uid));
$$;
revoke all on function public.socio_plan_de(uuid) from public, anon, authenticated;

-- Lo que la app necesita saber: si prueba LiboPremium y qué plan tiene (null, ninguno)
create or replace function public.socio_mi_estado()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'probador', exists (select 1 from public.socio_probadores p where p.user_id = auth.uid()),
    'plan', public.socio_plan_de(auth.uid())
  );
$$;
revoke all on function public.socio_mi_estado() from public, anon;
grant execute on function public.socio_mi_estado() to authenticated;

-- Activar un plan para probarlo (o cambiar de uno a otro): solo las cuentas de prueba
create or replace function public.socio_probar(plan text)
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
  if plan is null or plan not in ('premium', 'plus') then
    raise exception 'socio:plan' using errcode = 'P0001';
  end if;
  insert into public.socio_estado (user_id, plan, prueba) values (me, socio_probar.plan, true)
  on conflict (user_id) do update set plan = excluded.plan where public.socio_estado.prueba;
  return public.socio_mi_estado();
end;
$$;
revoke all on function public.socio_probar(text) from public, anon;
grant execute on function public.socio_probar(text) to authenticated;

-- Dejar de probarlo: se quita el plan de prueba (lo comprado y lo ganado mientras tanto se queda)
create or replace function public.socio_dejar_de_probar()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
begin
  delete from public.socio_estado s where s.user_id = me and s.prueba;
  return public.socio_mi_estado();
end;
$$;
revoke all on function public.socio_dejar_de_probar() from public, anon;
grant execute on function public.socio_dejar_de_probar() to authenticated;

-- ¿Es suscriptor quien llama? (de 20261229120000_almacen_colecciones.sql, que respondía siempre que no). Mismos permisos
create or replace function public.piso_es_suscriptor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.socio_plan_de(auth.uid()) is not null;
$$;
revoke all on function public.piso_es_suscriptor() from public, anon;
grant execute on function public.piso_es_suscriptor() to authenticated;

-- ── Regalar un mueble (como en 20270125120000_huerto_sobres_ramitos.sql), sin lo de la colección premium ──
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
  -- 1.232 · Lo de la colección premium no se regala (Francisco, 8-12-2026: «No se regala»), lo compraras al precio que fuera
  if exists (select 1 from jsonb_array_elements(public.piso_premium()) x where x ->> 'id' = mueble) then
    raise exception 'Lo de la colección premium no se regala.' using errcode = 'P0001';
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
