begin;
create table public.cartas_prestamo(
 id uuid primary key default gen_random_uuid(),
 emisor uuid not null references auth.users(id) on delete cascade,
 receptor uuid not null references auth.users(id) on delete cascade,
 ejemplar text not null check(length(ejemplar) between 1 and 150),
 titulo text not null check(length(titulo) between 1 and 300),
 autor text not null check(length(autor)<=200),
 paginas integer check(paginas between 1 and 1000000),
 mensaje text not null check(length(mensaje)<=240),
 vence date,
 estado text not null default 'pendiente' check(estado in ('pendiente','activo','devolucion','cerrado','rechazado','retirado')),
 creado timestamptz not null default now(), inicio date, fin date,
 check(emisor<>receptor)
);
alter table public.cartas_prestamo enable row level security;
revoke all on public.cartas_prestamo from public,anon,authenticated;
create unique index carta_ejemplar_abierto on public.cartas_prestamo(emisor,ejemplar)
 where estado in ('pendiente','activo','devolucion');
create unique index carta_lectura_abierta on public.cartas_prestamo(receptor,lower(titulo),lower(autor))
 where estado in ('activo','devolucion');
create index carta_emisor on public.cartas_prestamo(emisor);
create index carta_receptor on public.cartas_prestamo(receptor);

-- Sin acceso directo. El titular se obtiene de la sesión, nunca del formulario.
create function public.viajeros_cartas(accion text default 'lista', carta uuid default null, datos jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 yo uuid:=auth.uid();
 destino uuid;
 fila public.cartas_prestamo%rowtype;
 siguiente text;
begin
 if yo is null then raise exception 'Sin sesión'; end if;
 if accion='enviar' then
  destino:=(datos->>'para')::uuid;
  if not (coalesce(public.community_member(yo),false) and coalesce(public.community_member(destino),false)
    and not public.is_blocked_pair(destino)
    and exists(select from public.follows where follower=yo and followed=destino))
    or destino=yo or (datos->>'vence')::date < current_date-1
    or (select count(*) from public.cartas_prestamo where emisor=yo and creado>now()-interval '24 hours')>=20
    then raise exception 'Envío no disponible'; end if;
  insert into public.cartas_prestamo(emisor,receptor,ejemplar,titulo,autor,paginas,mensaje,vence)
  values(yo,destino,datos->>'ejemplar',trim(datos->>'titulo'),trim(coalesce(datos->>'autor','')),
   (datos->>'paginas')::integer,coalesce(datos->>'mensaje',''),(datos->>'vence')::date);
 elsif accion<>'lista' then
  select * into fila from public.cartas_prestamo where id=carta and yo in (emisor,receptor) for update;
  if not found then raise exception 'Carta no disponible'; end if;
  siguiente:=case
   when accion='retirar' and yo=fila.emisor and fila.estado='pendiente' then 'retirado'
   when accion='rechazar' and yo=fila.receptor and fila.estado='pendiente' then 'rechazado'
   when accion='aceptar' and yo=fila.receptor and fila.estado='pendiente'
    and public.community_member(yo) and public.community_member(fila.emisor)
    and not public.is_blocked_pair(fila.emisor)
    and exists(select from public.follows where follower=fila.emisor and followed=yo) then 'activo'
   when accion='devolver' and yo=fila.receptor and fila.estado='activo' then 'devolucion'
   when accion='confirmar' and yo=fila.emisor and fila.estado='devolucion' then 'cerrado'
   when accion='esperar' and yo=fila.emisor and fila.estado='devolucion' then 'activo'
   end;
  if siguiente is null then raise exception 'Transición no permitida'; end if;
  update public.cartas_prestamo set estado=siguiente,
    inicio=case when accion='aceptar' then current_date else inicio end,
    fin=case when accion='confirmar' then current_date else fin end,
    mensaje='' where id=carta;
 end if;
 return jsonb_build_object('uid',yo,'cartas',coalesce((
 select jsonb_agg(jsonb_build_object('id',c.id,'out',yo=c.emisor,'ejemplar',case when yo=c.emisor then c.ejemplar end,
 'titulo',c.titulo,'autor',c.autor,'paginas',c.paginas,'vence',c.vence,'estado',c.estado,'inicio',c.inicio,'fin',c.fin,
 'alias',case when not vis.oculto then p.alias end,
 'mensaje',case when not vis.oculto then c.mensaje else '' end) order by c.creado desc)
 from public.cartas_prestamo c
 cross join lateral (select case when yo=c.emisor then c.receptor else c.emisor end otro) par
 cross join lateral (select public.is_blocked_pair(par.otro) or not public.community_member(par.otro)
 or not public.community_member(yo) as oculto) vis
 left join public.profiles p on p.user_id=par.otro
 where yo in (c.emisor,c.receptor) and (c.estado<>'pendiente' or yo=c.emisor or
 (not vis.oculto and exists(select from public.follows where follower=c.emisor and followed=yo)))
 ),'[]'::jsonb));
end $$;
revoke all on function public.viajeros_cartas(text,uuid,jsonb) from public,anon;
grant execute on function public.viajeros_cartas(text,uuid,jsonb) to authenticated;
commit;
