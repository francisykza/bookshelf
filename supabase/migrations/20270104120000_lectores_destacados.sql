-- 1.168 · Buscador de gente en la Comunidad (docs/qa/comunidad-amigos.md, bloque 3; Francisco, 28-11-2026: «añadas un buscador de
-- gente con reseñas más valoradas o nivel de cafeterías que te salgan»). Decidido el mismo día: «más valoradas» = un «me gusta»
-- nuevo en cada reseña pública (uno por persona); la lista ordena por los recibidos en los últimos 30 días.
--
-- 1. `public_review_likes`: un «me gusta» por persona y reseña. Solo se toca con funciones: nadie la lee ni la escribe directamente.
-- 2. `resena_megusta(resena, dar)`: dar o quitar tu «me gusta» a una reseña publicada que puedes ver (no a la tuya); devuelve
--    { megusta, total }.
-- 3. `resenas_megusta(ids)`: para una lista de reseñas que puedes ver (hasta 100), cuántos «me gusta» tiene cada una y si es tuyo.
-- 4. `lectores_destacados()`: las sugerencias de Lectores, de toda la comunidad (con la comunidad activada y sin bloqueo, nunca tú
--    ni una cuenta borrada), en dos listas de hasta 10: `resenas` (por «me gusta» recibidos en sus reseñas publicadas en los últimos
--    30 días, de quien tiene la comunidad activada) y `cafes` (por nivel y reputación, con el café inaugurado). Solo lo necesario:
--    alias, retrato, sus cifras y si ya le sigues. Nada para el anónimo.

-- ── 1. La tabla ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.public_review_likes (
  review_id  uuid not null references public.public_reviews (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);
create index if not exists public_review_likes_reciente on public.public_review_likes (created_at desc);
create index if not exists public_review_likes_quien on public.public_review_likes (user_id);

alter table public.public_review_likes enable row level security;
revoke all on public.public_review_likes from public, anon, authenticated;

-- ¿Puede `me` ver y valorar esta reseña? Publicada, de alguien con la comunidad activada, sin bloqueo entre los dos
create or replace function public.resena_visible(resena uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select r.user_id
    from public.public_reviews r
   where r.id = resena
     and r.status = 'published'
     and r.user_id is not null
     and public.community_member(r.user_id)
     and not public.is_blocked_pair(r.user_id);
$$;
revoke all on function public.resena_visible(uuid) from public, anon, authenticated;

-- ── 2. Dar o quitar tu «me gusta» ───────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.resena_megusta(resena uuid, dar boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  autor uuid;
begin
  if me is null then
    raise exception 'resena:sesion' using errcode = 'P0001';
  end if;
  if not public.community_member(me) then
    raise exception 'Activa la comunidad en tu perfil para dar «me gusta».' using errcode = 'P0001';
  end if;
  autor := public.resena_visible(resena);
  if autor is null then
    raise exception 'Esta reseña ya no está disponible.' using errcode = 'P0001';
  end if;
  if autor = me then
    raise exception 'No puedes dar «me gusta» a tu propia reseña.' using errcode = 'P0001';
  end if;
  if coalesce(dar, false) then
    insert into public.public_review_likes (review_id, user_id) values (resena, me) on conflict do nothing;
  else
    delete from public.public_review_likes where review_id = resena and user_id = me;
  end if;
  return jsonb_build_object(
    'megusta', exists (select 1 from public.public_review_likes where review_id = resena and user_id = me),
    'total', (select count(*) from public.public_review_likes where review_id = resena));
end;
$$;
revoke all on function public.resena_megusta(uuid, boolean) from public, anon;
grant execute on function public.resena_megusta(uuid, boolean) to authenticated;

-- ── 3. Los «me gusta» de varias reseñas a la vez ────────────────────────────────────────────────────────────────────────────────
create or replace function public.resenas_megusta(ids uuid[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'resena:sesion' using errcode = 'P0001';
  end if;
  if ids is null or cardinality(ids) = 0 then
    return '[]'::jsonb;
  end if;
  if cardinality(ids) > 100 then
    raise exception 'Demasiadas reseñas a la vez.' using errcode = 'P0001';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', r.id,
             'total', (select count(*) from public.public_review_likes l where l.review_id = r.id),
             'mio', exists (select 1 from public.public_review_likes l where l.review_id = r.id and l.user_id = me)))
      from public.public_reviews r
     where r.id = any (ids)
       and (r.user_id = me or public.resena_visible(r.id) is not null)), '[]'::jsonb);
end;
$$;
revoke all on function public.resenas_megusta(uuid[]) from public, anon;
grant execute on function public.resenas_megusta(uuid[]) to authenticated;

-- ── 4. Las sugerencias de Lectores ──────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.lectores_destacados()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  desde timestamptz := now() - interval '30 days';
begin
  if me is null then
    raise exception 'resena:sesion' using errcode = 'P0001';
  end if;
  if not public.community_member(me) then
    return jsonb_build_object('resenas', '[]'::jsonb, 'cafes', '[]'::jsonb);
  end if;
  return jsonb_build_object(
    'resenas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'user_id', t.user_id, 'alias', p.alias, 'avatar_id', p.avatar_id, 'megusta', t.megusta,
               'titulo', (select w.title
                            from public.public_reviews r2
                            join public.works w on w.id = r2.work_id
                           where r2.user_id = t.user_id and r2.status = 'published'
                           order by (select count(*) from public.public_review_likes l2
                                      where l2.review_id = r2.id and l2.created_at >= desde) desc, r2.published_at desc
                           limit 1),
               'sigo', exists (select 1 from public.follows f where f.follower = me and f.followed = t.user_id))
             order by t.megusta desc, t.ultimo desc, t.user_id)
        from (
          select r.user_id, count(*) as megusta, max(l.created_at) as ultimo
            from public.public_review_likes l
            join public.public_reviews r on r.id = l.review_id
           where l.created_at >= desde
             and r.status = 'published'
             and r.user_id is not null
             and r.user_id <> me
             and public.community_member(r.user_id)
             and public.community_member(l.user_id)
             and not public.is_blocked_pair(r.user_id)
           group by r.user_id
           order by count(*) desc, max(l.created_at) desc, r.user_id
           limit 10) t
        join public.profiles p on p.user_id = t.user_id), '[]'::jsonb),
    'cafes', coalesce((
      select jsonb_agg(jsonb_build_object(
               'user_id', c.user_id, 'alias', p.alias, 'avatar_id', p.avatar_id, 'cafe', c.nombre, 'nivel', c.nivel,
               'reputacion', c.reputacion,
               'sigo', exists (select 1 from public.follows f where f.follower = me and f.followed = c.user_id))
             order by c.nivel desc, c.reputacion desc, c.user_id)
        from (
          select l.user_id, l.nombre, l.nivel, l.reputacion
            from public.cafe_locales l
           where l.inaugurado is not null
             and l.user_id <> me
             and public.community_member(l.user_id)
             and not public.is_blocked_pair(l.user_id)
           order by l.nivel desc, l.reputacion desc, l.user_id
           limit 10) c
        join public.profiles p on p.user_id = c.user_id), '[]'::jsonb));
end;
$$;
revoke all on function public.lectores_destacados() from public, anon;
grant execute on function public.lectores_destacados() to authenticated;
