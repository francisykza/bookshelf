-- 1.166 (docs/qa/comunidad-amigos.md, bloque 1; Francisco, 28-11-2026: «no veo la opción de dejar regalos y que luego se vea el
-- regalo [...] en la habitación de la otra persona envuelto y que le des y salga el objeto»; decidido «Amigos y vecinos»).
-- La aplica Francisco en el SQL Editor. Probada con PGlite (regalosAmigos.rls.test.js).
--   · Se regala a un vecino de tu edificio (como hasta ahora) **o a un amigo** (os seguís los dos, con la comunidad y sin
--     bloqueo: `edificio_amigos_entre`). El resto de reglas no cambia: uno al día, hasta «raro», de lo que tengas más de uno.
--   · El regalo llega envuelto: `abierto` es nulo hasta que quien lo recibe lo abre en su habitación. El mueble ya es suyo desde
--     el primer momento (está en su inventario); abrirlo solo lo desenvuelve. Los regalos de antes cuentan como abiertos.
--   · `piso_puedo_regalar(para)` dice si a esa persona se le puede regalar (para enseñar la caja), sin dar nada más.

alter table public.piso_regalos add column if not exists abierto timestamptz;
update public.piso_regalos set abierto = creado where abierto is null;
create index if not exists piso_regalos_por_abrir on public.piso_regalos (para) where abierto is null;

-- A quién se le puede regalar: un vecino visible o un amigo
create or replace function public.piso_puede_recibir(me uuid, para uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select me is not null and para is not null and me <> para
    and (public.piso_vecino_visible(para) or public.edificio_amigos_entre(me, para));
$$;
revoke all on function public.piso_puede_recibir(uuid, uuid) from public, anon, authenticated;

create or replace function public.piso_puedo_regalar(para uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.piso_puede_recibir(auth.uid(), para);
$$;
revoke all on function public.piso_puedo_regalar(uuid) from public, anon;
grant execute on function public.piso_puedo_regalar(uuid) to authenticated;

-- Regalar: lo mismo que en 20261123120000_muebles_reforma.sql, con amigos además de vecinos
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
  if exists (select 1 from public.piso_regalos r where r.de = me and r.creado > now() - interval '1 day') then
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

-- Tus regalos por abrir (los más antiguos primero; hasta 10), con quién te lo manda
create or replace function public.piso_regalos_por_abrir()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'de', r.de, 'alias', pr.alias, 'avatar_id', pr.avatar_id, 'mueble', r.mueble, 'acabado', r.acabado, 'creado', r.creado) order by r.creado), '[]'::jsonb)
  from (
    select * from public.piso_regalos x
    where x.para = auth.uid() and x.abierto is null
    order by x.creado limit 10
  ) r
  left join public.profiles pr on pr.user_id = r.de;
$$;
revoke all on function public.piso_regalos_por_abrir() from public, anon;
grant execute on function public.piso_regalos_por_abrir() to authenticated;

-- Abrir uno de tus regalos (solo los tuyos; abrirlo dos veces no hace nada)
create or replace function public.piso_regalo_abrir(regalo bigint)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Inicia sesión para abrir tus regalos.' using errcode = 'P0001';
  end if;
  update public.piso_regalos r set abierto = now() where r.id = regalo and r.para = me and r.abierto is null;
  return public.piso_regalos_por_abrir();
end;
$$;
revoke all on function public.piso_regalo_abrir(bigint) from public, anon;
grant execute on function public.piso_regalo_abrir(bigint) to authenticated;
