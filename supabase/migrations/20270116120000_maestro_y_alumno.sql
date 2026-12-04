-- 1.201 · «El maestro y el alumno», la primera miniatura única (src/features/edificio/miniaturaMaestro.js). Francisco, 4-12-2026:
-- «otra estatua esta vez con Celestino como el maestro [...] musculoso y libo como [...] también muy musculoso, que sea una estatua
-- única que solo se pueda conseguir al llegar al nivel intermedio de las reformas, las miniaturas únicas serán recompensas como de
-- hitos de reformas»; de cuatro poses, «La C» (los dos de cara, sacando bíceps), y el hito, «La segunda obra».
--
-- · Una miniatura única no se monta con Plumas ni se elige en el selector: se gana con un hito de las obras. Esta, con la
--   segunda (de 10 × 10 a 11 × 11), entera, sobre su peana de piedra, 2 × 2 y en el suelo. Es un premio (rareza `especial`): no se
--   compra, no se recicla ni se regala.
-- · piso_obra(): la de la 1.197, que al hacer una obra con premio lo deja en tu inventario (una vez) y lo devuelve en `premio`.
-- · Quien ya tuviera la segunda obra hecha antes de esta migración, recibe la estatua ahora (si no la tiene ya).
--
-- Necesita la de la 1.197 (20270112120000_obras.sql). Re-ejecutable: una fila del catálogo, una función nueva y otra redefinida con
-- la misma firma, y lo de quien ya tenía la obra (solo añade, una vez). No borra datos ni cambia políticas. La aplica Francisco en
-- el SQL Editor. Probada con PGlite (src/features/edificio/__tests__/obras.rls.test.js).

-- ── La estatua, en el catálogo (la misma que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('maestro-miniatura', 'suelo', 2, 2, null, 1, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── El premio de cada obra (el mismo que `premio` en OBRAS de src/features/edificio/room.js), o null ──
create or replace function public.piso_obra_premio(n integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case n when 2 then 'maestro-miniatura' end;
$$;
revoke all on function public.piso_obra_premio(integer) from public, anon, authenticated;

-- ── piso_obra, la de la 1.197 con su premio ──
create or replace function public.piso_obra()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  c record;
  n integer;
  precio integer;
  acabadas integer;
  layout jsonb;
  premio text;
begin
  perform public.piso_inventario_asegurar(me);
  select k.tickets, k.obras, k.series into c from public.piso_cuentas k where k.user_id = me for update;
  n := c.obras + 1;
  if n > 3 then
    raise exception 'Tu piso ya tiene todas las obras.' using errcode = 'P0001';
  end if;
  precio := public.piso_obra_precio(n);
  acabadas := (select count(*) from jsonb_each_text(coalesce(c.series, '{}'::jsonb)) v where v.value ~ '^[0-9]+$' and v.value::integer >= 6);
  if acabadas < public.piso_obra_acabadas(n) then
    raise exception 'Para esta obra necesitas % miniaturas acabadas: llevas %.', public.piso_obra_acabadas(n), acabadas using errcode = 'P0001';
  end if;
  if c.tickets < precio then
    raise exception 'No tienes Libocoins suficientes.' using errcode = 'P0001';
  end if;
  update public.piso_cuentas set tickets = tickets - precio, obras = n where user_id = me;
  update public.pisos p set layout = p.layout || jsonb_build_object('tam', 9 + n) where p.user_id = me returning p.layout into layout;
  -- 1.201: la miniatura única de esta obra, si la tiene (y una sola vez)
  premio := public.piso_obra_premio(n);
  if premio is not null and not exists (select 1 from public.piso_inventario v where v.user_id = me and v.mueble = premio and v.copias > 0) then
    perform public.piso_sumar(me, premio, 1);
  else
    premio := null;
  end if;
  return jsonb_build_object('obras', n, 'layout', layout, 'inventario', public.piso_mi_inventario(), 'premio', premio);
end;
$$;
revoke all on function public.piso_obra() from public, anon;
grant execute on function public.piso_obra() to authenticated;

-- ── Quien ya hizo la segunda obra, recibe ahora su estatua ──
do $$
declare
  u uuid;
begin
  for u in
    select k.user_id from public.piso_cuentas k
     where k.obras >= 2
       and not exists (select 1 from public.piso_inventario v where v.user_id = k.user_id and v.mueble = 'maestro-miniatura' and v.copias > 0)
  loop
    perform public.piso_sumar(u, 'maestro-miniatura', 1);
  end loop;
end;
$$;
