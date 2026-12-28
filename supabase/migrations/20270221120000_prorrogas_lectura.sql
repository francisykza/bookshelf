begin;
alter table public.cartas_prestamo
 add column prorroga text check(prorroga in ('pedida','aceptada','denegada')),
 add column dias integer check(dias in (3,7,14)),
 add column turno uuid,
 add column revision integer not null default 0;

-- La decisión usa el turno que vio el lector. Una respuesta atrasada no sirve para otra petición.
create or replace function public.viajeros_cartas(accion text default 'lista', carta uuid default null, datos jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 yo uuid:=auth.uid();
 destino uuid;
 fila public.cartas_prestamo%rowtype;
 siguiente text;
 extra integer;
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
 elsif accion in ('pedir_plazo','retirar_plazo','ampliar','mantener','leer_plazo') then
  select * into fila from public.cartas_prestamo where id=carta and yo in (emisor,receptor) for update;
  if not found or fila.estado<>'activo' or fila.vence is null
    or fila.revision is distinct from (datos->>'revision')::integer then
   raise exception 'Revisa el estado del préstamo';
  end if;
  if accion in ('pedir_plazo','ampliar','mantener') and (
    public.community_member(fila.emisor) is not true or public.community_member(fila.receptor) is not true
    or public.is_blocked_pair(case when yo=fila.emisor then fila.receptor else fila.emisor end) is not false
  ) then raise exception 'Prórroga no disponible'; end if;
  if accion='pedir_plazo' and yo=fila.receptor and fila.prorroga is null then
   extra:=(datos->>'dias')::integer;
   if extra is null or extra not in (3,7,14) or fila.vence+extra<=current_date then
    raise exception 'Plazo no válido';
   end if;
   update public.cartas_prestamo set prorroga='pedida',dias=extra,turno=gen_random_uuid(),revision=revision+1 where id=carta;
  elsif fila.turno is null or fila.turno is distinct from (datos->>'turno')::uuid then
   raise exception 'Petición desactualizada';
  elsif accion in ('ampliar','mantener') and yo=fila.emisor and fila.prorroga='pedida' then
   if accion='ampliar' and fila.vence+fila.dias<=current_date then raise exception 'El plazo ya venció'; end if;
   update public.cartas_prestamo set
    prorroga=case when accion='ampliar' then 'aceptada' else 'denegada' end,
    vence=case when accion='ampliar' then vence+dias else vence end,revision=revision+1 where id=carta;
  elsif yo=fila.receptor and ((accion='retirar_plazo' and fila.prorroga='pedida') or
        (accion='leer_plazo' and fila.prorroga in ('aceptada','denegada'))) then
   update public.cartas_prestamo set prorroga=null,dias=null,turno=null,revision=revision+1 where id=carta;
  else raise exception 'Acción de plazo no permitida'; end if;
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
  update public.cartas_prestamo set estado=siguiente,prorroga=null,dias=null,turno=null,revision=revision+1,
    inicio=case when accion='aceptar' then current_date else inicio end,
    fin=case when accion='confirmar' then current_date else fin end,
    mensaje='' where id=carta;
 end if;
 return jsonb_build_object('uid',yo,'cartas',coalesce((
 select jsonb_agg(jsonb_build_object('id',c.id,'out',yo=c.emisor,'ejemplar',case when yo=c.emisor then c.ejemplar end,
 'titulo',c.titulo,'autor',c.autor,'paginas',c.paginas,'vence',c.vence,'estado',c.estado,'inicio',c.inicio,'fin',c.fin,
 'revision',c.revision,'prorroga',c.prorroga,'dias',c.dias,'turno',c.turno,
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
