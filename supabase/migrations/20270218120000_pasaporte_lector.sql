-- Solo se comparte una instantánea de los seis sellos. Sin fila, el pasaporte es privado.
begin;
create table public.pasaportes_lectores (
  user_id uuid primary key default auth.uid() references public.profiles(user_id) on delete cascade,
  sellos smallint not null check (sellos between 1 and 63)
);
alter table public.pasaportes_lectores enable row level security;
revoke all on public.pasaportes_lectores from public, anon, authenticated;
grant select, insert, update, delete on public.pasaportes_lectores to authenticated;

create policy "leer sellos compartidos" on public.pasaportes_lectores for select to authenticated using (
  user_id = (select auth.uid()) or (
    public.community_member((select auth.uid())) and public.community_member(user_id)
    and not public.is_blocked_pair(user_id)
  )
);
create policy "publicar mis sellos" on public.pasaportes_lectores for insert to authenticated
  with check (user_id = (select auth.uid()) and public.community_member(user_id));
create policy "actualizar mis sellos" on public.pasaportes_lectores for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.community_member(user_id));
create policy "retirar mis sellos" on public.pasaportes_lectores for delete to authenticated
  using (user_id = (select auth.uid()));
commit;
