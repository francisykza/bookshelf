-- 1.303.0 · Los préstamos y sus nombres nunca pasan por esta tabla.
begin;
create table if not exists public.viajeros_sellos (
  user_id uuid primary key references auth.users(id) on delete cascade,
  propios text[] not null default '{}',
  equipado text not null default 'clasico',
  check (propios <@ array['lua','libo','hotel','puerto']::text[]),
  check (equipado = 'clasico' or equipado = any(propios))
);
alter table public.viajeros_sellos enable row level security;
revoke all on public.viajeros_sellos from public, anon, authenticated;

-- Consulta sin argumentos. Para equipar, precio esperado 0. Solo se compra con precio explícito.
create or replace function public.viajeros_monedero(sello text default null, esperado integer default 0)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := public.piso_yo();
  coste integer;
  saldo integer;
  ficha public.viajeros_sellos%rowtype;
begin
  if me is null then raise insufficient_privilege; end if;
  perform public.piso_inventario_asegurar(me);
  select tickets into strict saldo from public.piso_cuentas where user_id=me for update;
  insert into public.viajeros_sellos(user_id) values(me) on conflict do nothing;
  select * into strict ficha from public.viajeros_sellos where user_id=me for update;
  if sello is not null then
    coste := case sello when 'clasico' then 0 when 'lua' then 40 when 'libo' then 60 when 'hotel' then 100 when 'puerto' then 150 end;
    if coste is null then raise exception 'Sello desconocido'; end if;
    if coste>0 and not (sello=any(ficha.propios)) then
      if esperado is distinct from coste then raise exception 'Confirma el precio del sello'; end if;
      if saldo<coste then raise exception 'Saldo insuficiente'; end if;
      update public.piso_cuentas set tickets=tickets-coste where user_id=me returning tickets into saldo;
      ficha.propios := array_append(ficha.propios,sello);
    end if;
    update public.viajeros_sellos set propios=ficha.propios,equipado=sello where user_id=me returning * into ficha;
  end if;
  return jsonb_build_object('tickets',saldo,'propios',ficha.propios,'equipado',ficha.equipado);
end;
$$;
revoke all on function public.viajeros_monedero(text,integer) from public, anon;
grant execute on function public.viajeros_monedero(text,integer) to authenticated;
commit;
