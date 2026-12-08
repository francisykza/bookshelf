-- LiboPremium, fase 1: añade una cuenta de prueba (la ficha sin precios ni pagos). NO es una migración: se ejecuta a mano en el
-- SQL Editor después de aplicar `20270207120000_socio_probadores.sql`. Es re-ejecutable y no toca a nadie más.
-- Antes de ejecutarlo, pon el correo en `correo` y en la consulta de abajo (en el repositorio va sin el correo de verdad).
-- Para quitarlo: delete from public.socio_probadores where user_id = (select id from auth.users where lower(email) = lower('…'));

do $$
declare
  correo constant text := 'TU-CORREO@ejemplo.com';
  uid uuid;
begin
  select u.id into uid from auth.users u where lower(u.email) = lower(correo);
  if uid is null then
    raise exception 'No hay ninguna cuenta con el correo %.', correo;
  end if;
  insert into public.socio_probadores (user_id) values (uid) on conflict (user_id) do nothing;
end;
$$;

select count(*) as probadores from public.socio_probadores;
