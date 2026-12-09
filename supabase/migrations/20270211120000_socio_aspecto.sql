-- 1.236 · LiboPremium, fase 1, bloque 5 (Francisco, 8-12-2026, «Sí, el bloque 5»; docs/qa/libopremium.md §1 y §4): los avatares y
-- marcos exclusivos de LiboPremium+, solo de aspecto. Decidido el mismo día: los avatares son **retratos de gala** sacados de sus
-- dibujos (Libo con corona, Libo de rey, Olmo y don Celestino de gala) en lugar del busto del personaje, y los marcos; se eligen en
-- la ficha (y desde tu perfil) y **se guardan al dejar el plan** («En la ficha; se guardan»). Después, con los recursos que pasó él
-- («Tus 8 marcos; 12 retratos»): sus **8 avatares de fantasía** se suman a los 4 de gala y sus **8 marcos de fantasía y anime**
-- sustituyen a los de colores: mientras no tengas LiboPremium+, los demás ven tu busto de siempre, y al volver, tu elección sigue.
--  · socio_aspecto: lo elegido por cada cuenta (RLS, sin permisos directos). No se borra al dejar el plan.
--  · socio_elegir_aspecto(retrato, marco): solo con LiboPremium+; null es «el de siempre» / «sin marco».
--  · socio_mi_aspecto(): lo que tienes guardado (con o sin plan), para la ficha.
--  · socio_aspectos(ids): el retrato y el marco de quien los tiene y tiene LiboPremium+, con las mismas reglas que
--    comunidad_personajes (tú siempre; los demás, con la comunidad activada y sin bloqueo). Hasta 60 a la vez.
-- Probada con PGlite (src/features/premium/__tests__/socio-aspecto.rls.test.js). No borra ni cambia ningún dato guardado.

create table if not exists public.socio_aspecto (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  retrato  text check (retrato in ('libo-corona', 'libo-rey', 'olmo', 'celestino', 'bruja', 'elfa', 'dragoncito', 'zorro', 'caballera', 'inventor', 'hechicera', 'druida')),
  marco    text check (marco in ('bosque', 'grimorio', 'sakura', 'dragon', 'kitsune', 'alquimia', 'noche', 'caballero')),
  cambiado timestamptz not null default now()
);
alter table public.socio_aspecto enable row level security;
revoke all on table public.socio_aspecto from anon, authenticated;

create or replace function public.socio_mi_aspecto()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select jsonb_build_object('retrato', a.retrato, 'marco', a.marco) from public.socio_aspecto a where a.user_id = (select auth.uid())),
    jsonb_build_object('retrato', null, 'marco', null)
  );
$$;
revoke all on function public.socio_mi_aspecto() from public, anon;
grant execute on function public.socio_mi_aspecto() to authenticated;

create or replace function public.socio_elegir_aspecto(retrato text default null, marco text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'socio:plus' using errcode = 'P0001';
  end if;
  if public.socio_plan_de(me) is distinct from 'plus' then
    raise exception 'socio:plus' using errcode = 'P0001';
  end if;
  if socio_elegir_aspecto.retrato is not null and socio_elegir_aspecto.retrato not in ('libo-corona', 'libo-rey', 'olmo', 'celestino', 'bruja', 'elfa', 'dragoncito', 'zorro', 'caballera', 'inventor', 'hechicera', 'druida') then
    raise exception 'socio:retrato' using errcode = 'P0001';
  end if;
  if socio_elegir_aspecto.marco is not null and socio_elegir_aspecto.marco not in ('bosque', 'grimorio', 'sakura', 'dragon', 'kitsune', 'alquimia', 'noche', 'caballero') then
    raise exception 'socio:marco' using errcode = 'P0001';
  end if;
  insert into public.socio_aspecto (user_id, retrato, marco, cambiado)
  values (me, socio_elegir_aspecto.retrato, socio_elegir_aspecto.marco, now())
  on conflict (user_id) do update set retrato = excluded.retrato, marco = excluded.marco, cambiado = now();
  return public.socio_mi_aspecto();
end;
$$;
revoke all on function public.socio_elegir_aspecto(text, text) from public, anon;
grant execute on function public.socio_elegir_aspecto(text, text) to authenticated;

create or replace function public.socio_aspectos(ids uuid[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  filas jsonb;
begin
  if me is null or ids is null then
    return '[]'::jsonb;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('user_id', a.user_id, 'retrato', a.retrato, 'marco', a.marco)), '[]'::jsonb)
    into filas
    from public.socio_aspecto a
    where a.user_id = any (ids[1:60])
      and (a.retrato is not null or a.marco is not null)
      and public.socio_plan_de(a.user_id) = 'plus'
      and (a.user_id = me or (public.community_member(me) and public.community_member(a.user_id) and not public.is_blocked_pair(a.user_id)));
  return filas;
end;
$$;
revoke all on function public.socio_aspectos(uuid[]) from public, anon;
grant execute on function public.socio_aspectos(uuid[]) to authenticated;
