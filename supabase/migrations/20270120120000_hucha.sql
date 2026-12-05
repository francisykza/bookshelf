-- 1.208 · La hucha de las obras. Francisco, 5-12-2026: «no veo la opción de las reformas, estaría bien tener como una hucha y que
-- tu metas las monedas y tenga una animación divertida 3D de la hucha progresando hasta el siguiente objetivo»; eligió «Hucha en
-- tu cuarto».
--  · piso_cuentas.hucha: los Libocoins que has echado en la hucha. Salen de tu saldo al echarlos y solo sirven para la siguiente
--    obra o reforma de tu casa (la misma escalera que la app, ObrasPiso.jsx / obras.js): nunca pasa de su precio.
--  · piso_hucha(): lo que hay en la hucha, tu saldo y la siguiente meta ({ tipo, n, precio, acabadas }, o null con todo hecho).
--  · piso_hucha_echar(cuantos): echa hasta `cuantos` (1 a 1000) de tu saldo, sin pasar del precio de la meta.
--  · piso_hucha_romper(): con la hucha y tu saldo llegando al precio, la hucha vuelve a tu saldo y se hace la obra o la reforma
--    con su función de siempre (piso_obra / piso_reforma): sus reglas no cambian. Si algo falla (te faltan miniaturas acabadas,
--    por ejemplo), no se hace nada y la hucha sigue como estaba.
-- Necesita la de la 1.204 (20270117120000_casa_crece.sql). Re-ejecutable. La aplica Francisco en el SQL Editor. Probada con
-- PGlite (src/features/edificio/__tests__/hucha.rls.test.js).

alter table public.piso_cuentas add column if not exists hucha integer not null default 0;
alter table public.piso_cuentas drop constraint if exists piso_cuentas_hucha_check;
alter table public.piso_cuentas add constraint piso_cuentas_hucha_check check (hucha between 0 and 100000);

-- La siguiente obra o reforma de una cuenta, en el orden de la app: primero la reforma que ya se puede hacer; si no, la obra.
create or replace function public.piso_hucha_meta(obras integer, reformas integer)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
begin
  if reformas < 2 and obras >= public.piso_reforma_obras(reformas + 1) then
    return jsonb_build_object('tipo', 'reforma', 'n', reformas + 1, 'precio', public.piso_reforma_precio(reformas + 1), 'acabadas', public.piso_reforma_acabadas(reformas + 1));
  end if;
  if obras < 3 and reformas >= public.piso_obra_reformas(obras + 1) then
    return jsonb_build_object('tipo', 'obra', 'n', obras + 1, 'precio', public.piso_obra_precio(obras + 1), 'acabadas', public.piso_obra_acabadas(obras + 1));
  end if;
  return null;
end;
$$;
revoke all on function public.piso_hucha_meta(integer, integer) from public, anon, authenticated;

create or replace function public.piso_hucha()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  c record;
begin
  perform public.piso_inventario_asegurar(me);
  select k.tickets, k.hucha, k.obras, k.reformas into c from public.piso_cuentas k where k.user_id = me;
  return jsonb_build_object('hucha', c.hucha, 'tickets', c.tickets, 'meta', public.piso_hucha_meta(c.obras, c.reformas));
end;
$$;
revoke all on function public.piso_hucha() from public, anon;
grant execute on function public.piso_hucha() to authenticated;

create or replace function public.piso_hucha_echar(cuantos integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  c record;
  meta jsonb;
  van integer;
begin
  if cuantos is null or cuantos < 1 or cuantos > 1000 then
    raise exception 'Eso no se puede echar en la hucha.' using errcode = 'P0001';
  end if;
  perform public.piso_inventario_asegurar(me);
  select k.tickets, k.hucha, k.obras, k.reformas into c from public.piso_cuentas k where k.user_id = me for update;
  meta := public.piso_hucha_meta(c.obras, c.reformas);
  if meta is null then
    raise exception 'Tu casa ya tiene todas las obras y reformas.' using errcode = 'P0001';
  end if;
  van := least(cuantos, c.tickets, (meta ->> 'precio')::integer - c.hucha);
  if van <= 0 then
    if c.hucha >= (meta ->> 'precio')::integer then
      raise exception 'La hucha ya está llena.' using errcode = 'P0001';
    end if;
    raise exception 'No tienes Libocoins suficientes.' using errcode = 'P0001';
  end if;
  update public.piso_cuentas set tickets = tickets - van, hucha = hucha + van where user_id = me;
  return public.piso_hucha() || jsonb_build_object('echados', van);
end;
$$;
revoke all on function public.piso_hucha_echar(integer) from public, anon;
grant execute on function public.piso_hucha_echar(integer) to authenticated;

create or replace function public.piso_hucha_romper()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  c record;
  meta jsonb;
  r jsonb;
begin
  perform public.piso_inventario_asegurar(me);
  select k.tickets, k.hucha, k.obras, k.reformas into c from public.piso_cuentas k where k.user_id = me for update;
  meta := public.piso_hucha_meta(c.obras, c.reformas);
  if meta is null then
    raise exception 'Tu casa ya tiene todas las obras y reformas.' using errcode = 'P0001';
  end if;
  if c.hucha + c.tickets < (meta ->> 'precio')::integer then
    raise exception 'Aún no llega: faltan % Libocoins.', (meta ->> 'precio')::integer - c.hucha - c.tickets using errcode = 'P0001';
  end if;
  -- Lo de la hucha, de vuelta a tu saldo, y la obra o la reforma con su función de siempre (que cobra el precio de tu saldo)
  update public.piso_cuentas set tickets = tickets + hucha, hucha = 0 where user_id = me;
  if meta ->> 'tipo' = 'reforma' then
    r := public.piso_reforma();
  else
    r := public.piso_obra();
  end if;
  return r || jsonb_build_object('tipo', meta ->> 'tipo', 'hucha', public.piso_hucha());
end;
$$;
revoke all on function public.piso_hucha_romper() from public, anon;
grant execute on function public.piso_hucha_romper() to authenticated;
