-- Libotown · 1.250 · Vivir en el edificio de un amigo, sin llaves que escribir (docs/qa/amigos-vecinos.md). Francisco, 14-12-2026:
-- «más intuitiva, sencilla y por supuesto no debería suponer que la persona tenga que empezar de cero la habitación».
--
-- - Lo pide quien se muda: mira las puertas del edificio de su amigo (`edificio_puertas`), elige una y se lo pide
--   (`edificio_vivir_con`). Si el amigo ya le había invitado (una llave a su nombre, `amigos_dar_llave`), se muda al momento.
-- - El amigo contesta de un toque (`edificio_responder`). Con un sí, quien lo pidió se muda solo, a la puerta que eligió o, si ya no
--   está libre, a otra. Nadie entra sin que alguien de dentro diga que sí, como hasta ahora.
-- - Su piso, sus muebles, sus salas y sus paredes NO se tocan: son de su cuenta (`pisos`), no del edificio. Aquí solo cambia su fila
--   de `edificio_vecinos`.
-- - Una petición viva por persona (pedir otra retira la anterior), 14 días; tras un no, la misma amistad espera 7 días.
--
-- Aditiva y re-ejecutable. No mueve a nadie ni borra nada. Las llaves por código y enlace siguen igual.

create table if not exists public.edificio_peticiones (
  id       uuid primary key default gen_random_uuid(),
  de       uuid not null references auth.users (id) on delete cascade,
  para     uuid not null references auth.users (id) on delete cascade,
  puerta   text not null check (puerta ~ '^[1-5][AB]$'),
  estado   text not null default 'pendiente' check (estado in ('pendiente', 'aceptada', 'rechazada', 'retirada')),
  creada   timestamptz not null default now(),
  resuelta timestamptz,
  -- Quien se mudó ya ha visto «Ya vives con…»
  vista    boolean not null default false,
  check (de <> para)
);
create index if not exists edificio_peticiones_para on public.edificio_peticiones (para) where estado = 'pendiente';
create unique index if not exists edificio_peticiones_una on public.edificio_peticiones (de) where estado = 'pendiente';
alter table public.edificio_peticiones enable row level security;
revoke all on public.edificio_peticiones from anon, authenticated;

-- ¿Hay alguien en ese edificio con quien haya un bloqueo?
create or replace function public.edificio_con_bloqueo(quien uuid, ed uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.edificio_vecinos v where v.edificio = ed and v.user_id <> quien and public.edificio_bloqueo_entre(quien, v.user_id));
$$;
revoke all on function public.edificio_con_bloqueo(uuid, uuid) from public, anon, authenticated;

-- La mudanza, por dentro: a `quiere` si está libre en las plantas que hay (o en la que toca estrenar); si no, a otra. Devuelve la puerta.
-- Quien llama tiene ya el cerrojo del reparto
create or replace function public.edificio_mover(quien uuid, ed uuid, quiere text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  antes uuid;
  door text;
begin
  select p.puerta into door from public.edificio_puertas_de(ed) p where p.puerta = quiere and p.user_id is null;
  door := coalesce(door, public.edificio_puerta_libre(ed));
  if door is null then
    raise exception 'El edificio está lleno: no queda ninguna puerta libre.' using errcode = 'P0001';
  end if;
  select v.edificio into antes from public.edificio_vecinos v where v.user_id = quien;
  if antes is null then
    insert into public.edificio_vecinos (user_id, edificio, puerta) values (quien, ed, door);
  else
    -- Las llaves que dio de aquel edificio dejan de abrir
    update public.edificio_llaves x set retirada = true where x.de = quien and x.usada is null;
    update public.edificio_vecinos v set edificio = ed, puerta = door where v.user_id = quien;
    perform public.edificio_si_vacio(antes);
  end if;
  return door;
end;
$$;

-- Las puertas que se pueden ver de un edificio: las de sus plantas y, si están todas ocupadas, las de la siguiente (hasta la 5.ª)
create or replace function public.edificio_puertas_de(ed uuid)
returns table (puerta text, user_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  with alto as (
    select public.edificio_plantas(ed) as n, (select count(*) from public.edificio_vecinos v where v.edificio = ed) as hay
  )
  select f::text || l, v.user_id
    from alto
    cross join generate_series(1, 5) f
    cross join (values ('A'), ('B')) x(l)
    left join public.edificio_vecinos v on v.edificio = ed and v.puerta = f::text || l
   where f <= alto.n + case when alto.hay >= alto.n * 2 then 1 else 0 end;
$$;
revoke all on function public.edificio_puertas_de(uuid) from public, anon, authenticated;
revoke all on function public.edificio_mover(uuid, uuid, text) from public, anon, authenticated;

-- Una invitación viva de `amigo` a mi nombre (la llave de `amigos_dar_llave`), del edificio donde vive ahora
create or replace function public.edificio_invitacion_de(amigo uuid, quien uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select k.codigo
    from public.edificio_llaves k
    join public.edificio_vecinos v on v.user_id = k.de and v.edificio = k.edificio
   where k.de = amigo and k.para = quien and public.edificio_llave_viva(k)
   order by k.creada desc limit 1;
$$;
revoke all on function public.edificio_invitacion_de(uuid, uuid) from public, anon, authenticated;

-- ── Las puertas del edificio de un amigo ───────────────────────────────────────────────────────────────────────────────────
-- `motivo`: null si se puede; 'amigo' (no lo sois), 'sin_edificio', 'ya_vives', 'lleno' o 'no_se_puede'
create or replace function public.edificio_puertas(amigo uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  ed uuid;
  mio uuid;
  invitado boolean;
  hay boolean;
begin
  invitado := public.edificio_invitacion_de(amigo, me) is not null;
  if me is null or not public.community_member(me) or not (public.edificio_amigos_entre(me, amigo) or invitado) then
    return jsonb_build_object('motivo', 'amigo');
  end if;
  select v.edificio into ed from public.edificio_vecinos v where v.user_id = amigo;
  if ed is null then
    return jsonb_build_object('motivo', 'sin_edificio');
  end if;
  select v.edificio into mio from public.edificio_vecinos v where v.user_id = me;
  if mio = ed then
    return jsonb_build_object('motivo', 'ya_vives');
  end if;
  if public.edificio_con_bloqueo(me, ed) then
    return jsonb_build_object('motivo', 'no_se_puede');
  end if;
  select exists (select 1 from public.edificio_puertas_de(ed) p where p.user_id is null) into hay;
  return jsonb_build_object(
    'motivo', case when hay then null else 'lleno' end,
    'invitado', invitado,
    -- Con cuántos vecinos vives hoy (los dejarás de tener en tu edificio)
    'dejas', (select count(*) from public.edificio_vecinos v where v.edificio = mio and v.user_id <> me),
    'pedida', (select x.puerta from public.edificio_peticiones x where x.de = me and x.para = amigo and x.estado = 'pendiente' and x.creada > now() - interval '14 days'),
    'puertas', (
      select jsonb_agg(jsonb_build_object('puerta', p.puerta, 'libre', p.user_id is null,
               'alias', case when public.community_member(p.user_id) then f.alias end) order by left(p.puerta, 1) desc, right(p.puerta, 1))
        from public.edificio_puertas_de(ed) p
        left join public.profiles f on f.user_id = p.user_id)
  );
end;
$$;
revoke all on function public.edificio_puertas(uuid) from public, anon;
grant execute on function public.edificio_puertas(uuid) to authenticated;

-- ── Vivir con un amigo: pedírselo o, si ya te ha invitado, mudarte ─────────────────────────────────────────────────────────
create or replace function public.edificio_vivir_con(amigo uuid, quiere text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  v jsonb;
  ed uuid;
  cod text;
  door text;
begin
  if me is null or not public.community_member(me) then
    raise exception 'Activa la comunidad para mudarte.' using errcode = 'P0001';
  end if;
  if quiere is null or quiere !~ '^[1-5][AB]$' then
    raise exception 'Elige una puerta.' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('edificio_puerto_reparto'));
  v := public.edificio_puertas(amigo);
  if v->>'motivo' is not null then
    raise exception '%', case v->>'motivo'
      when 'ya_vives' then 'Ya vivís en el mismo edificio.'
      when 'lleno' then 'El edificio está lleno: no queda ninguna puerta libre.'
      when 'sin_edificio' then 'Tu amigo aún no tiene edificio.'
      when 'amigo' then 'Solo con amigos: os tenéis que añadir los dos.'
      else 'Ahora mismo no te puedes mudar a ese edificio.' end using errcode = 'P0001';
  end if;
  if not exists (select 1 from jsonb_array_elements(v->'puertas') p where p->>'puerta' = quiere and (p->>'libre')::boolean) then
    raise exception 'Esa puerta ya no está libre: elige otra.' using errcode = 'P0001';
  end if;
  cod := public.edificio_invitacion_de(amigo, me);
  if cod is not null then
    select x.edificio into ed from public.edificio_vecinos x where x.user_id = amigo;
    door := public.edificio_mover(me, ed, quiere);
    update public.edificio_llaves set usada = now(), usada_por = me where codigo = cod;
    update public.edificio_peticiones set estado = 'retirada', resuelta = now() where de = me and estado = 'pendiente';
    return jsonb_build_object('mudado', true, 'puerta', door);
  end if;
  if exists (select 1 from public.edificio_peticiones x where x.de = me and x.para = amigo and x.estado = 'rechazada' and x.resuelta > now() - interval '7 days') then
    raise exception 'Se lo pediste hace poco. Espera unos días o habladlo entre vosotros.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.edificio_peticiones x where x.de = me and x.creada > now() - interval '1 day') >= 10 then
    raise exception 'Has pedido muchas mudanzas hoy. Prueba mañana.' using errcode = 'P0001';
  end if;
  update public.edificio_peticiones set estado = 'retirada', resuelta = now() where de = me and estado = 'pendiente';
  insert into public.edificio_peticiones (de, para, puerta) values (me, amigo, quiere);
  return jsonb_build_object('mudado', false, 'puerta', quiere);
end;
$$;
revoke all on function public.edificio_vivir_con(uuid, text) from public, anon;
grant execute on function public.edificio_vivir_con(uuid, text) to authenticated;

-- ── Lo pendiente: lo que me han pedido, lo que he pedido y la mudanza que me acaban de aceptar ─────────────────────────────
create or replace function public.edificio_mis_peticiones()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'recibidas', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'de', x.de, 'alias', p.alias, 'avatar_id', p.avatar_id, 'puerta', x.puerta, 'creada', x.creada) order by x.creada desc)
        from public.edificio_peticiones x
        left join public.profiles p on p.user_id = x.de
       where x.para = auth.uid() and x.estado = 'pendiente' and x.creada > now() - interval '14 days'
         and public.edificio_amigos_entre(x.de, x.para)), '[]'::jsonb),
    'enviada', (
      select jsonb_build_object('id', x.id, 'para', x.para, 'alias', p.alias, 'puerta', x.puerta, 'creada', x.creada)
        from public.edificio_peticiones x
        left join public.profiles p on p.user_id = x.para
       where x.de = auth.uid() and x.estado = 'pendiente' and x.creada > now() - interval '14 days'
         and public.edificio_amigos_entre(x.de, x.para)),
    'hecha', (
      select jsonb_build_object('id', x.id, 'con', x.para, 'alias', p.alias, 'avatar_id', p.avatar_id, 'puerta', a.puerta, 'resuelta', x.resuelta)
        from public.edificio_peticiones x
        join public.edificio_vecinos a on a.user_id = x.de
        join public.edificio_vecinos b on b.user_id = x.para and b.edificio = a.edificio
        left join public.profiles p on p.user_id = x.para
       where x.de = auth.uid() and x.estado = 'aceptada' and not x.vista
       order by x.resuelta desc limit 1)
  );
$$;
revoke all on function public.edificio_mis_peticiones() from public, anon;
grant execute on function public.edificio_mis_peticiones() to authenticated;

-- ── Contestar: con un sí, quien lo pidió se muda ya ────────────────────────────────────────────────────────────────────────
create or replace function public.edificio_responder(peticion uuid, acepta boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  x public.edificio_peticiones;
  ed uuid;
  door text;
begin
  perform pg_advisory_xact_lock(hashtext('edificio_puerto_reparto'));
  select * into x from public.edificio_peticiones p
   where p.id = peticion and p.para = me and p.estado = 'pendiente' and p.creada > now() - interval '14 days' for update;
  if not found or not public.edificio_amigos_entre(x.de, me) then
    raise exception 'Esta petición ya no está.' using errcode = 'P0001';
  end if;
  if not coalesce(acepta, false) then
    update public.edificio_peticiones set estado = 'rechazada', resuelta = now() where id = x.id;
    return jsonb_build_object('mudado', false);
  end if;
  select v.edificio into ed from public.edificio_vecinos v where v.user_id = me;
  if ed is null or public.edificio_con_bloqueo(x.de, ed) then
    raise exception 'Ahora mismo no se puede mudar a tu edificio.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.edificio_vecinos v where v.user_id = x.de and v.edificio = ed) then
    update public.edificio_peticiones set estado = 'retirada', resuelta = now() where id = x.id;
    raise exception 'Ya vivís en el mismo edificio.' using errcode = 'P0001';
  end if;
  door := public.edificio_mover(x.de, ed, x.puerta);
  update public.edificio_peticiones set estado = 'aceptada', resuelta = now(), puerta = door where id = x.id;
  return jsonb_build_object('mudado', true, 'puerta', door);
end;
$$;
revoke all on function public.edificio_responder(uuid, boolean) from public, anon;
grant execute on function public.edificio_responder(uuid, boolean) to authenticated;

-- Retirar lo que he pedido, o dar por visto «Ya vives con…»
create or replace function public.edificio_peticion_quitar(peticion uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.edificio_peticiones x
     set estado = case when x.estado = 'pendiente' then 'retirada' else x.estado end,
         resuelta = coalesce(x.resuelta, now()),
         vista = true
   where x.id = peticion and x.de = auth.uid();
$$;
revoke all on function public.edificio_peticion_quitar(uuid) from public, anon;
grant execute on function public.edificio_peticion_quitar(uuid) to authenticated;

-- ── Si te mudas por otro camino (una llave, irte a uno propio), lo que tenías pedido se retira: un sí tardío no te mueve ───
create or replace function public.edificio_peticion_caduca()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.edificio_peticiones set estado = 'retirada', resuelta = now() where de = new.user_id and estado = 'pendiente';
  return new;
end;
$$;
revoke all on function public.edificio_peticion_caduca() from public, anon, authenticated;
drop trigger if exists edificio_peticion_caduca on public.edificio_vecinos;
create trigger edificio_peticion_caduca after update of edificio on public.edificio_vecinos
  for each row when (old.edificio is distinct from new.edificio) execute function public.edificio_peticion_caduca();
