-- 1.230 (§230) · La hora de cada aviso del ordenador (Francisco, 8-12-2026: «que salga la hora a la que te han dejado la
-- notificación de las cosas»; elegido «Hoy, 18:42 / ayer, 9:05 / 3 dic, 18:42»). No borra ni cambia nada de lo guardado: solo
-- añade a lo que ya devuelven dos funciones la hora a la que se dejó cada cosa, para que el aviso la diga.
-- - `amigos_panel()` (de la 1.153, `20270101120000_amigos.sql`, copiada tal cual): `creada` en cada propuesta de leer a la vez y
--   en cada llave (las solicitudes ya traían `desde` y las recomendaciones `creada`).
-- - `cafe_amigo_de(uid)` (de la 1.229, `20270205120000_cafe_taller_amigo.sql`, copiada tal cual): `creado`, cuándo te mandó el
--   libro tu amigo (lo usan `cafe_taller_de` y `cafe_por_restaurar`, que no cambian).
-- Mismos permisos que tenían.

-- Lo de tus amigos, como en la 1.153, con `creada` en las propuestas y las llaves
create or replace function public.amigos_panel()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.amigos_yo();
  mi_ed uuid;
  mios public.amigos_lectura;
begin
  perform public.amigos_mi_codigo();
  select v.edificio into mi_ed from public.edificio_vecinos v where v.user_id = me;
  select * into mios from public.amigos_lectura x where x.user_id = me;
  return jsonb_build_object(
    'codigo', (select c.codigo from public.amigos_codigos c where c.user_id = me),
    'ajustes', jsonb_build_object(
      'leyendo', coalesce(mios.ver_leyendo, true),
      'terminados', coalesce(mios.ver_terminados, true),
      'juntos', coalesce(mios.ver_juntos, true)
    ),
    'amigos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_id', p.user_id, 'alias', p.alias, 'avatar_id', p.avatar_id,
        'vecino', mi_ed is not null and exists (select 1 from public.edificio_vecinos v where v.user_id = p.user_id and v.edificio = mi_ed),
        'leyendo', case when coalesce(l.ver_leyendo, true) then coalesce(l.leyendo, '[]'::jsonb) end,
        'terminados', case when coalesce(l.ver_terminados, true) then coalesce(l.terminados, '[]'::jsonb) end
      ) order by lower(p.alias))
      from public.follows f
      join public.profiles p on p.user_id = f.followed
      left join public.amigos_lectura l on l.user_id = p.user_id
      where f.follower = me and public.edificio_amigos_entre(me, f.followed)
    ), '[]'::jsonb),
    'solicitudes', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', p.user_id, 'alias', p.alias, 'avatar_id', p.avatar_id, 'desde', f.created_at) order by f.created_at desc)
      from public.follows f
      join public.profiles p on p.user_id = f.follower
      where f.followed = me and public.community_member(f.follower) and not public.edificio_bloqueo_entre(me, f.follower)
        and not exists (select 1 from public.follows g where g.follower = me and g.followed = f.follower)
    ), '[]'::jsonb),
    'esperando', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', p.user_id, 'alias', p.alias, 'avatar_id', p.avatar_id) order by f.created_at desc)
      from public.follows f
      join public.profiles p on p.user_id = f.followed
      where f.follower = me and public.community_member(f.followed) and not public.edificio_bloqueo_entre(me, f.followed)
        and not exists (select 1 from public.follows g where g.follower = f.followed and g.followed = me)
    ), '[]'::jsonb),
    'recomendaciones', coalesce((
      select jsonb_agg(jsonb_build_object('id', r.id, 'de', r.de, 'alias', p.alias, 'avatar_id', p.avatar_id, 'titulo', r.titulo, 'autor', r.autor,
        'frase', r.frase, 'creada', r.creada, 'vista', r.vista is not null) order by r.creada desc)
      from (
        select * from public.amigos_recomendaciones x
        where x.para = me and not public.edificio_bloqueo_entre(me, x.de)
        order by x.creada desc limit 20
      ) r
      left join public.profiles p on p.user_id = r.de
    ), '[]'::jsonb),
    'juntos', coalesce((
      select jsonb_agg(jsonb_build_object('id', j.id, 'con', otro, 'alias', p.alias, 'avatar_id', p.avatar_id, 'titulo', j.titulo, 'autor', j.autor,
        'estado', j.estado, 'propuse', j.de = me,
        'avance_mio', case when j.de = me then j.avance_de else j.avance_para end,
        'avance_suyo', case when coalesce(l.ver_juntos, true) then (case when j.de = me then j.avance_para else j.avance_de end) end,
        'creada', j.creada
      ) order by j.creada desc)
      from public.amigos_juntos j
      cross join lateral (select case when j.de = me then j.para else j.de end otro) o
      left join public.profiles p on p.user_id = o.otro
      left join public.amigos_lectura l on l.user_id = o.otro
      where me in (j.de, j.para) and j.estado <> 'retirada' and not public.edificio_bloqueo_entre(me, o.otro)
    ), '[]'::jsonb),
    'llaves', coalesce((
      select jsonb_agg(jsonb_build_object('codigo', k.codigo, 'de', k.de, 'alias', p.alias, 'avatar_id', p.avatar_id, 'caduca', k.caduca, 'creada', k.creada) order by k.creada desc)
      from public.edificio_llaves k
      left join public.profiles p on p.user_id = k.de
      where k.para = me and public.edificio_llave_viva(k) and not public.edificio_bloqueo_entre(me, k.de)
        and (mi_ed is null or k.edificio <> mi_ed)
    ), '[]'::jsonb),
    'llaves_dadas', coalesce((
      select jsonb_agg(k.para)
      from public.edificio_llaves k
      where k.de = me and k.para is not null and public.edificio_llave_viva(k)
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.amigos_panel() from public, anon;
grant execute on function public.amigos_panel() to authenticated;

-- El libro de un amigo que espera en el banco de `uid` (o null), ahora con `creado`
create or replace function public.cafe_amigo_de(uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', a.id, 'titulo', a.titulo, 'genero', a.genero, 'danos', to_jsonb(a.danos), 'llega', a.dia,
                            'de', a.de, 'alias', coalesce(p.alias, 'Un amigo'), 'avatar_id', p.avatar_id, 'creado', a.creado)
    from public.cafe_envios a
    left join public.profiles p on p.user_id = a.de
   where a.para = uid and a.hecho is null
   order by a.id
   limit 1;
$$;
revoke all on function public.cafe_amigo_de(uuid) from public, anon, authenticated;
