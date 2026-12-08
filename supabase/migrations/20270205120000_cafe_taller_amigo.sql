-- 1.229 (§229) · El café-librería del bajo: el taller de la trastienda, segunda tanda, entrega 3b, el encargo de un amigo
-- (Francisco, 8-12-2026, «Sí, así»; plan en docs/qa/cafe-libreria.md §16.4 y §16.8). Requiere
-- `20270204120000_cafe_taller_segunda.sql` (ya aplicada). No borra nada: añade una tabla y funciones nuevas, y redefine
-- `cafe_taller_de` (copiada de la 1.133 con solo el encargo del amigo añadido) y `cafe_libro_taller` (de la 1.228, con los
-- libros de los amigos en el registro).
-- - Un amigo (os seguís los dos, con la comunidad y sin bloqueo: `edificio_amigos_entre`) que también tenga el taller te manda
--   uno de sus leídos (los de `cafe_tuyos`, los que su app ya manda al café) desde su banco: «Mandar un libro a…».
-- - Como mucho uno al día enviado y uno recibido por persona, y nadie te manda otro mientras haya uno esperando en tu banco. No
--   caduca. Sus daños, como los de un cliente para el nivel de quien lo restaura.
-- - Quien lo restaura gana la mitad que con un cliente (3 / 5 / 6 granos y 8 / 11 / 15 de reputación, aparte del tope diario y
--   sin tickets); quien lo manda, nada. No trae hallazgo (los hallazgos son de los encargos de los clientes).
-- - Al terminarlo vuelve a su dueño: `cafe_restaurados` le dice qué ha vuelto, quién lo restauró y con cuántas estrellas (para
--   el aviso del ordenador, el buzón, la ficha «antes / después» y la franja dorada del lomo en su café). Sin texto libre.
-- - Y al que lo recibe, `cafe_por_restaurar` le dice qué libro le espera en su banco y de quién (el aviso de su ordenador y su
--   buzón, que llevan directos al taller), sin tocar nada.
-- Las cifras, las mismas que `PREMIO_AMIGO` en src/features/edificio/cafe/cafeTaller.js (las pruebas lo comprueban). Todo por
-- funciones `security definer`; la tabla, con RLS y sin permisos directos. Re-ejecutable.

-- ── Los libros que se mandan los amigos ──
create table if not exists public.cafe_envios (
  id         bigint generated always as identity primary key,
  de         uuid not null references auth.users (id) on delete cascade,
  para       uuid not null references auth.users (id) on delete cascade,
  dia        date not null,
  clave      text not null check (char_length(clave) between 1 and 80),
  titulo     text not null check (char_length(titulo) between 1 and 200),
  genero     text not null check (char_length(genero) between 1 and 40),
  danos      text[] not null check (cardinality(danos) between 1 and 6
                                    and danos <@ array['polvo', 'manchas', 'arrugas', 'desgarro', 'cuadernillo', 'lomo', 'esquinas', 'dorado']),
  hecho      timestamptz,
  dia_hecho  date,
  estrellas  smallint check (estrellas is null or estrellas between 1 and 3),
  mimo       smallint[],
  granos     integer check (granos is null or granos between 0 and 100),
  reputacion integer check (reputacion is null or reputacion between 0 and 100),
  visto      boolean not null default false,
  creado     timestamptz not null default now(),
  check (de <> para)
);
alter table public.cafe_envios enable row level security;
revoke all on table public.cafe_envios from anon, authenticated;
-- Uno al día enviado y uno recibido por persona; y uno esperando, como mucho, en cada banco
create unique index if not exists cafe_envios_de_dia on public.cafe_envios (de, dia);
create unique index if not exists cafe_envios_para_dia on public.cafe_envios (para, dia);
create unique index if not exists cafe_envios_esperando on public.cafe_envios (para) where hecho is null;
create index if not exists cafe_envios_de on public.cafe_envios (de, hecho desc);

-- Lo que paga el encargo de un amigo según sus estrellas: [granos, reputación] (la mitad que el de un cliente)
create or replace function public.cafe_premio_amigo(estrellas integer)
returns integer[]
language sql
immutable
set search_path = ''
as $$
  select case estrellas when 3 then array[6, 15] when 2 then array[5, 11] else array[3, 8] end;
$$;
revoke all on function public.cafe_premio_amigo(integer) from public, anon, authenticated;

-- ¿Tiene esta cuenta el taller? (el café abierto y en el nivel del taller)
create or replace function public.cafe_con_taller(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.cafe_locales l
                  where l.user_id = uid and l.inaugurado is not null and l.nivel >= public.cafe_taller_nivel());
$$;
revoke all on function public.cafe_con_taller(uuid) from public, anon, authenticated;

-- El libro de un amigo que espera en el banco de `uid` (o null)
create or replace function public.cafe_amigo_de(uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', a.id, 'titulo', a.titulo, 'genero', a.genero, 'danos', to_jsonb(a.danos), 'llega', a.dia,
                            'de', a.de, 'alias', coalesce(p.alias, 'Un amigo'), 'avatar_id', p.avatar_id)
    from public.cafe_envios a
    left join public.profiles p on p.user_id = a.de
   where a.para = uid and a.hecho is null
   order by a.id
   limit 1;
$$;
revoke all on function public.cafe_amigo_de(uuid) from public, anon, authenticated;

-- ── El taller de una cuenta en un día (como en la 1.133, y además el libro del amigo que espera) ──
create or replace function public.cafe_taller_de(uid uuid, dia date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  l public.cafe_locales;
  e public.cafe_encargos;
  h public.cafe_encargos;
  v_n integer;
  v_k integer;
  v_libro integer;
  v_antes integer;
  v_danos text[];
begin
  select * into l from public.cafe_locales x where x.user_id = uid;
  if l.user_id is null or l.inaugurado is null or l.nivel < public.cafe_taller_nivel() then
    return null;
  end if;
  select * into e from public.cafe_encargos x where x.user_id = uid and x.hecho is null order by x.n limit 1;
  if e.user_id is null
     and not exists (select 1 from public.cafe_encargos x where x.user_id = uid and (x.llega = cafe_taller_de.dia or x.dia_hecho = cafe_taller_de.dia)) then
    select coalesce(max(x.n), 0) + 1 into v_n from public.cafe_encargos x where x.user_id = uid;
    if v_n = 1 then
      insert into public.cafe_encargos (user_id, n, llega, libro, quien, danos)
      values (uid, 1, cafe_taller_de.dia, 0, 0, array['polvo', 'arrugas', 'dorado'])
      on conflict on constraint cafe_encargos_pkey do nothing;
    else
      v_k := public.cafe_taller_cuantos(l.nivel, public.cafe_semilla(uid, cafe_taller_de.dia, 'tk'));
      select array_agg(t.d order by array_position(public.cafe_danos_taller(), t.d)) into v_danos
        from (select d from unnest(public.cafe_danos_taller()) d order by public.cafe_semilla(uid, cafe_taller_de.dia, 'td' || d), d limit v_k) t;
      -- Un libro distinto del anterior
      select x.libro into v_antes from public.cafe_encargos x where x.user_id = uid order by x.n desc limit 1;
      v_libro := public.cafe_semilla(uid, cafe_taller_de.dia, 'tl') % public.cafe_libros_taller();
      if v_libro = v_antes then
        v_libro := (v_libro + 1) % public.cafe_libros_taller();
      end if;
      insert into public.cafe_encargos (user_id, n, llega, libro, quien, danos)
      values (uid, v_n, cafe_taller_de.dia, v_libro, public.cafe_semilla(uid, cafe_taller_de.dia, 'tq') % public.cafe_clientes_taller(), v_danos)
      on conflict on constraint cafe_encargos_pkey do nothing;
    end if;
    select * into e from public.cafe_encargos x where x.user_id = uid and x.hecho is null order by x.n limit 1;
  end if;
  select * into h from public.cafe_encargos x where x.user_id = uid and x.dia_hecho = cafe_taller_de.dia order by x.n desc limit 1;
  return jsonb_build_object(
    'encargo', case when e.user_id is null then null
                    else jsonb_build_object('n', e.n, 'libro', e.libro, 'quien', e.quien, 'danos', to_jsonb(e.danos), 'llega', e.llega) end,
    'hechos', (select count(*) from public.cafe_encargos x where x.user_id = uid and x.hecho is not null),
    'hoy', case when h.user_id is null then null
                else jsonb_build_object('n', h.n, 'libro', h.libro, 'quien', h.quien, 'estrellas', h.estrellas, 'granos', h.granos, 'reputacion', h.reputacion) end,
    'amigo', public.cafe_amigo_de(uid));
end;
$$;
revoke all on function public.cafe_taller_de(uuid, date) from public, anon, authenticated;

-- ── Mandar un libro a un amigo ──
-- Lo que hace falta para elegir: tus amigos con taller (y si se les puede mandar ahora), si hoy ya mandaste uno, tus leídos que
-- están en casa y los que están fuera, en el banco de algún amigo
create or replace function public.cafe_taller_amigos(dia date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
begin
  if not public.cafe_con_taller(me) then
    raise exception 'cafe:taller' using errcode = 'P0001';
  end if;
  return jsonb_build_object(
    'amigos', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', p.user_id, 'alias', p.alias, 'avatar_id', p.avatar_id,
               'motivo', case when exists (select 1 from public.cafe_envios a where a.para = p.user_id and a.hecho is null) then 'espera'
                              when exists (select 1 from public.cafe_envios a where a.para = p.user_id and a.dia = cafe_taller_amigos.dia) then 'hoy'
                              else null end)
             order by lower(p.alias))
        from public.follows f
        join public.profiles p on p.user_id = f.followed
       where f.follower = me and public.edificio_amigos_entre(me, f.followed) and public.cafe_con_taller(f.followed)), '[]'::jsonb),
    'mandado', exists (select 1 from public.cafe_envios a where a.de = me and a.dia = cafe_taller_amigos.dia),
    'libros', coalesce((
      select jsonb_agg(jsonb_build_object('clave', t.clave, 'titulo', t.titulo, 'genero', t.genero) order by lower(t.titulo), t.clave)
        from public.cafe_tuyos t
       where t.user_id = me
         and not exists (select 1 from public.cafe_envios a where a.de = me and a.clave = t.clave and a.hecho is null)), '[]'::jsonb),
    'fuera', coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id, 'titulo', a.titulo, 'alias', coalesce(p.alias, 'Un amigo'), 'dia', a.dia) order by a.id desc)
        from public.cafe_envios a
        left join public.profiles p on p.user_id = a.para
       where a.de = me and a.hecho is null), '[]'::jsonb));
end;
$$;
revoke all on function public.cafe_taller_amigos(date) from public, anon;
grant execute on function public.cafe_taller_amigos(date) to authenticated;

-- Mandarlo: uno de tus leídos a un amigo con taller. Sus daños, como los de un cliente para el nivel de tu amigo
create or replace function public.cafe_mandar_libro(dia date, para uuid, clave text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  t public.cafe_tuyos;
  v_nivel integer;
  v_k integer;
  v_danos text[];
begin
  if not public.cafe_con_taller(me) then
    raise exception 'cafe:taller' using errcode = 'P0001';
  end if;
  if not public.edificio_amigos_entre(me, cafe_mandar_libro.para) or not public.cafe_con_taller(cafe_mandar_libro.para) then
    raise exception 'cafe:envio_amigo' using errcode = 'P0001';
  end if;
  select * into t from public.cafe_tuyos x where x.user_id = me and x.clave = cafe_mandar_libro.clave;
  if t.user_id is null
     or exists (select 1 from public.cafe_envios a where a.de = me and a.clave = cafe_mandar_libro.clave and a.hecho is null) then
    raise exception 'cafe:envio_libro' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.cafe_envios a where a.de = me and a.dia = cafe_mandar_libro.dia) then
    raise exception 'cafe:envio_mandado' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('cafe_envio:' || cafe_mandar_libro.para::text));
  if exists (select 1 from public.cafe_envios a
              where a.para = cafe_mandar_libro.para and (a.hecho is null or a.dia = cafe_mandar_libro.dia)) then
    raise exception 'cafe:envio_ocupado' using errcode = 'P0001';
  end if;
  select l.nivel into v_nivel from public.cafe_locales l where l.user_id = cafe_mandar_libro.para;
  v_k := public.cafe_taller_cuantos(v_nivel, public.cafe_semilla(me, cafe_mandar_libro.dia, 'ak'));
  select array_agg(x.d order by array_position(public.cafe_danos_taller(), x.d)) into v_danos
    from (select d from unnest(public.cafe_danos_taller()) d
           order by public.cafe_semilla(me, cafe_mandar_libro.dia, 'ad' || d), d limit v_k) x;
  insert into public.cafe_envios (de, para, dia, clave, titulo, genero, danos)
  values (me, cafe_mandar_libro.para, cafe_mandar_libro.dia, t.clave, t.titulo, t.genero, v_danos);
  return public.cafe_taller_amigos(cafe_mandar_libro.dia);
end;
$$;
revoke all on function public.cafe_mandar_libro(date, uuid, text) from public, anon;
grant execute on function public.cafe_mandar_libro(date, uuid, text) to authenticated;

-- ── Restaurar el libro de un amigo: como `cafe_restaurar`, con la mitad del premio y sin hallazgo; vuelve a su dueño ──
create or replace function public.cafe_restaurar_amigo(dia date, envio bigint, mimo smallint[])
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  l public.cafe_locales;
  a public.cafe_envios;
  v_estrellas integer;
  premio integer[];
  progreso jsonb;
begin
  perform public.cafe_abrir_dia(me, dia);
  select * into l from public.cafe_locales x where x.user_id = me for update;
  if l.nivel < public.cafe_taller_nivel() then
    raise exception 'cafe:taller' using errcode = 'P0001';
  end if;
  select * into a from public.cafe_envios x where x.id = cafe_restaurar_amigo.envio and x.para = me for update;
  if a.id is null or a.hecho is not null then
    raise exception 'cafe:encargo' using errcode = 'P0001';
  end if;
  if mimo is null or cardinality(mimo) <> cardinality(a.danos) or exists (select 1 from unnest(mimo) m where m is null or m not between 1 and 2) then
    raise exception 'cafe:mimo' using errcode = 'P0001';
  end if;
  v_estrellas := public.cafe_estrellas_taller(mimo);
  premio := public.cafe_premio_amigo(v_estrellas);
  update public.cafe_locales x
     set granos = least(100000, x.granos + premio[1]), reputacion = least(1000000, x.reputacion + premio[2]), actualizado = now()
   where x.user_id = me;
  update public.cafe_envios x
     set hecho = now(), dia_hecho = cafe_restaurar_amigo.dia, estrellas = v_estrellas, mimo = cafe_restaurar_amigo.mimo,
         granos = premio[1], reputacion = premio[2]
   where x.id = a.id;
  progreso := public.cafe_progreso(me, cafe_restaurar_amigo.dia);
  return jsonb_build_object('cafe', public.cafe_json(me), 'dia', public.cafe_dia_json(me, cafe_restaurar_amigo.dia), 'libros', public.cafe_libros_json(me),
    'taller', public.cafe_taller_de(me, cafe_restaurar_amigo.dia),
    'dado', jsonb_build_object('granos', premio[1], 'reputacion', premio[2], 'estrellas', v_estrellas, 'mimo', to_jsonb(cafe_restaurar_amigo.mimo),
                               'amigo', true),
    'progreso', progreso);
end;
$$;
revoke all on function public.cafe_restaurar_amigo(date, bigint, smallint[]) from public, anon;
grant execute on function public.cafe_restaurar_amigo(date, bigint, smallint[]) to authenticated;

-- ── Lo que te ha vuelto restaurado (del último al primero, hasta 60): para el aviso, el buzón, la ficha y el lomo dorado ──
create or replace function public.cafe_restaurados()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(r.j order by r.hecho desc), '[]'::jsonb)
    from (select a.hecho, jsonb_build_object('id', a.id, 'clave', a.clave, 'titulo', a.titulo, 'genero', a.genero, 'danos', to_jsonb(a.danos),
                                             'estrellas', a.estrellas, 'dia', a.dia_hecho, 'hecho', a.hecho, 'por', a.para,
                                             'alias', coalesce(p.alias, 'Un amigo'), 'avatar_id', p.avatar_id, 'visto', a.visto) j
            from public.cafe_envios a
            left join public.profiles p on p.user_id = a.para
           where a.de = public.piso_yo() and a.hecho is not null
           order by a.hecho desc
           limit 60) r;
$$;
revoke all on function public.cafe_restaurados() from public, anon;
grant execute on function public.cafe_restaurados() to authenticated;

-- Ya lo has visto (la ficha de vuelta): el aviso se quita
create or replace function public.cafe_restaurado_visto(envio bigint)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  update public.cafe_envios a set visto = true
   where a.id = cafe_restaurado_visto.envio and a.de = public.piso_yo() and a.hecho is not null;
  return public.cafe_restaurados();
end;
$$;
revoke all on function public.cafe_restaurado_visto(bigint) from public, anon;
grant execute on function public.cafe_restaurado_visto(bigint) to authenticated;

-- El libro de un amigo que te espera en el banco ({ id, titulo, genero, danos, llega, de, alias, avatar_id }, o null): solo lee,
-- para el aviso del ordenador y el buzón (sin abrir el día ni traer el encargo del cliente, como haría `cafe_taller`)
create or replace function public.cafe_por_restaurar()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.cafe_amigo_de(public.piso_yo());
$$;
revoke all on function public.cafe_por_restaurar() from public, anon;
grant execute on function public.cafe_por_restaurar() to authenticated;

-- ── El libro del taller (como en la 1.228), con los libros de los amigos que has restaurado ──
create or replace function public.cafe_libro_taller()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
begin
  return jsonb_build_object(
    'registro', coalesce((
      select jsonb_agg(r.j order by r.cuando desc)
        from (select u.cuando, u.j from (
                select x.hecho as cuando,
                       jsonb_build_object('n', x.n, 'libro', x.libro, 'quien', x.quien, 'dia', x.dia_hecho, 'estrellas', x.estrellas, 'hallazgo', x.hallazgo) as j
                  from public.cafe_encargos x
                 where x.user_id = me and x.hecho is not null
                union all
                select a.hecho,
                       jsonb_build_object('amigo', true, 'id', a.id, 'titulo', a.titulo, 'alias', coalesce(p.alias, 'Un amigo'), 'dia', a.dia_hecho,
                                          'estrellas', a.estrellas)
                  from public.cafe_envios a
                  left join public.profiles p on p.user_id = a.de
                 where a.para = me and a.hecho is not null) u
              order by u.cuando desc
              limit 400) r), '[]'::jsonb),
    'hallazgos', coalesce((select jsonb_agg(distinct x.hallazgo) from public.cafe_encargos x where x.user_id = me and x.hallazgo is not null),
                          '[]'::jsonb));
end;
$$;
revoke all on function public.cafe_libro_taller() from public, anon;
grant execute on function public.cafe_libro_taller() to authenticated;
