-- 1.197 · Las obras de tu piso (docs/qa/obras-piso.md). Francisco, 3-12-2026: «Y como las miniaturas ocupan más espacio quiero que
-- pensemos en el sistema de ampliación de habitaciones para que tenga algo de progresión»; decidido («Si me parece todo bien»): la
-- habitación crece por obras, en tres pasos de 10 × 10 a 12 × 12, y cada obra cuesta Libocoins y pide un logro. En la segunda
-- vuelta, «La obra debería ser más cara y tener una interfaz más sofisticada sin perder nuestro diseño»; con la maqueta del plano de
-- obra, «Sí, adelante»: 1200, 2800 y 6000 Libocoins, y una, tres y cinco miniaturas acabadas.
--
-- · piso_cuentas.obras: las obras hechas (0 a 3). Sin esperas ni cuentas atrás: la obra se hace al momento.
-- · El piso guarda su lado en `layout.tam` (10, 11 o 12; sin él, 9). piso_valido mide con él (y caben 46, 52 o 60 muebles) y el
--   guardado no deja un piso más grande que tus obras. Las paredes de delante y de la derecha se corren: lo que ya está no se mueve.
-- · piso_obra(): la siguiente obra, si tienes el logro y los Libocoins (por dentro, `tickets`). Devuelve tu inventario (con el
--   saldo nuevo), las obras hechas y tu piso con su lado nuevo.
--
-- Necesita las de la 1.192 (expositores) y la 1.195 (las piezas por miniatura, `series`). Re-ejecutable: una columna (con su
-- límite), seis funciones nuevas o redefinidas con las mismas firmas. No borra datos ni cambia políticas. La aplica Francisco en el
-- SQL Editor. Probada con PGlite (src/features/edificio/__tests__/obras.rls.test.js).

alter table public.piso_cuentas add column if not exists obras smallint not null default 0;
alter table public.piso_cuentas drop constraint if exists piso_cuentas_obras_check;
alter table public.piso_cuentas add constraint piso_cuentas_obras_check check (obras between 0 and 3);

-- ── Las tres obras (las mismas que OBRAS en src/features/edificio/room.js) ──
create or replace function public.piso_muebles_de(lado integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case lado when 10 then 46 when 11 then 52 when 12 then 60 else 40 end;
$$;
revoke all on function public.piso_muebles_de(integer) from public, anon, authenticated;

create or replace function public.piso_obra_precio(n integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case n when 1 then 1200 when 2 then 2800 when 3 then 6000 end;
$$;
revoke all on function public.piso_obra_precio(integer) from public, anon, authenticated;

-- Las miniaturas acabadas que pide cada obra
create or replace function public.piso_obra_acabadas(n integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case n when 1 then 1 when 2 then 3 when 3 then 5 end;
$$;
revoke all on function public.piso_obra_acabadas(integer) from public, anon, authenticated;

-- ── piso_valido, la de la 1.192 con el lado del piso ──
create or replace function public.piso_valido(layout jsonb)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  items jsonb;
  it jsonb;
  c record;
  n integer;
  i integer;
  j integer;
  w integer;
  d integer;
  x integer;
  y integer;
  rot integer;
  uids integer[] := '{}';
  capas text[] := '{}';
  paredes text[] := '{}';
  x0 integer[] := '{}';
  y0 integer[] := '{}';
  x1 integer[] := '{}';
  y1 integer[] := '{}';
  sups real[] := '{}';
  apoyado boolean;
  ex record;
  lado integer := 9;
  tope integer := 40;
begin
  if layout is null or jsonb_typeof(layout) <> 'object' then
    return false;
  end if;
  if exists (select 1 from jsonb_object_keys(layout) k where k not in ('v', 'pared', 'suelo', 'items', 'ocultos', 'expositores', 'tam')) then
    return false;
  end if;
  -- 1.197: con obras, el lado del piso (10, 11 o 12) y los muebles que caben (46, 52 o 60); sin `tam`, 9 × 9 y 40
  if layout ? 'tam' then
    if not public.piso_entero(layout -> 'tam') or (layout ->> 'tam')::integer not between 9 and 12 then
      return false;
    end if;
    lado := (layout ->> 'tam')::integer;
    tope := public.piso_muebles_de(lado);
  end if;
  -- 1.89: lo retirado que ya no cabe en su sitio se aparca aquí, sin dibujarse ni ocupar sitio; volverá a pasar por todas las
  -- comprobaciones (también la de copias) cuando regrese a items
  if layout ? 'ocultos' then
    if jsonb_typeof(layout -> 'ocultos') <> 'array' or jsonb_array_length(layout -> 'ocultos') > tope then
      return false;
    end if;
    for it in select e from jsonb_array_elements(layout -> 'ocultos') e loop
      if jsonb_typeof(it) <> 'object' or jsonb_typeof(it -> 'id') is distinct from 'string' or not public.piso_entero(it -> 'uid') or (it ->> 'uid')::integer < 1 then
        return false;
      end if;
      if exists (select 1 from jsonb_object_keys(it) k where k not in ('uid', 'id', 'x', 'y', 'rot', 'pared', 'a', 'tono', 'acabado')) then
        return false;
      end if;
      if not exists (select 1 from public.piso_catalogo k where k.id = it ->> 'id') then
        return false;
      end if;
    end loop;
  end if;
  -- 1.192: a qué expositor va cada miniatura, { serie: uid }; cada uid, el de un expositor del piso (a la vista o aparcado)
  if layout ? 'expositores' then
    if jsonb_typeof(layout -> 'expositores') <> 'object' then
      return false;
    end if;
    for ex in select key, value from jsonb_each(layout -> 'expositores') loop
      if ex.key not in ('libreria', 'victoriana', 'barco', 'dragon', 'bar') or not public.piso_entero(ex.value) then
        return false;
      end if;
      if not exists (
        select 1
        from jsonb_array_elements(coalesce(layout -> 'items', '[]'::jsonb) || coalesce(layout -> 'ocultos', '[]'::jsonb)) e
        where e ->> 'id' in ('vitrina-miniaturas', 'aparador-miniaturas', 'torre-miniaturas') and e -> 'uid' = ex.value
      ) then
        return false;
      end if;
    end loop;
  end if;
  if not public.piso_entero(layout -> 'v') or (layout ->> 'v')::integer <> 1 then
    return false;
  end if;
  if coalesce(layout ->> 'pared', '') not in ('yeso', 'salvia', 'rosa', 'noche') or coalesce(layout ->> 'suelo', '') not in ('tablas', 'damero', 'barro') then
    return false;
  end if;
  items := layout -> 'items';
  if items is null or jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > tope then
    return false;
  end if;
  n := jsonb_array_length(items);
  for i in 0 .. n - 1 loop
    it := items -> i;
    if jsonb_typeof(it) <> 'object' or jsonb_typeof(it -> 'id') is distinct from 'string' then
      return false;
    end if;
    if not public.piso_entero(it -> 'uid') or (it ->> 'uid')::integer < 1 or (it ->> 'uid')::integer = any (uids) then
      return false;
    end if;
    uids := uids || (it ->> 'uid')::integer;
    select * into c from public.piso_catalogo k where k.id = it ->> 'id';
    if not found then
      return false;
    end if;
    if not public.piso_entero(it -> 'tono') or (it ->> 'tono')::integer < 0 or (it ->> 'tono')::integer >= c.tonos then
      return false;
    end if;
    if c.capa = 'pared' then
      if exists (select 1 from jsonb_object_keys(it) k where k not in ('uid', 'id', 'pared', 'a', 'tono', 'acabado')) then
        return false;
      end if;
      if coalesce(it ->> 'pared', '') not in ('fondo', 'izq', 'der', 'frente') or not public.piso_entero(it -> 'a') then
        return false;
      end if;
      x := (it ->> 'a')::integer;
      if x < 0 or x + c.w > lado then
        return false;
      end if;
      capas := capas || 'pared'::text;
      paredes := paredes || (it ->> 'pared');
      x0 := x0 || x;
      x1 := x1 || (x + c.w);
      y0 := y0 || 0;
      y1 := y1 || 1;
      sups := sups || 0::real;
    else
      if exists (select 1 from jsonb_object_keys(it) k where k not in ('uid', 'id', 'x', 'y', 'rot', 'tono', 'acabado')) then
        return false;
      end if;
      if not (public.piso_entero(it -> 'x') and public.piso_entero(it -> 'y') and public.piso_entero(it -> 'rot')) then
        return false;
      end if;
      rot := (it ->> 'rot')::integer;
      if rot < 0 or rot > 3 then
        return false;
      end if;
      if rot % 2 = 1 then
        w := c.d;
        d := c.w;
      else
        w := c.w;
        d := c.d;
      end if;
      x := (it ->> 'x')::integer;
      y := (it ->> 'y')::integer;
      if x < 0 or y < 0 or x + w > lado or y + d > lado then
        return false;
      end if;
      capas := capas || c.capa;
      paredes := paredes || ''::text;
      x0 := x0 || x;
      x1 := x1 || (x + w);
      y0 := y0 || y;
      y1 := y1 || (y + d);
      sups := sups || coalesce(c.sup, 0)::real;
    end if;
  end loop;
  for i in 1 .. n loop
    for j in i + 1 .. n loop
      if capas[i] = capas[j] and paredes[i] = paredes[j] and x0[i] < x1[j] and x0[j] < x1[i] and y0[i] < y1[j] and y0[j] < y1[i] then
        return false;
      end if;
    end loop;
    if capas[i] = 'encima' then
      apoyado := false;
      for j in 1 .. n loop
        if capas[j] = 'suelo' and sups[j] > 0 and x0[i] >= x0[j] and x1[i] <= x1[j] and y0[i] >= y0[j] and y1[i] <= y1[j] then
          apoyado := true;
        end if;
      end loop;
      if not apoyado then
        return false;
      end if;
    end if;
  end loop;
  return true;
end;
$$;
revoke all on function public.piso_valido(jsonb) from public, anon, authenticated;

-- ── El guardado: además, nunca más grande que tus obras ──
create or replace function public.pisos_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  falta text;
begin
  if tg_op = 'UPDATE' and new.user_id <> old.user_id then
    raise exception 'Un piso no cambia de dueño.';
  end if;
  if not public.piso_valido(new.layout) then
    raise exception 'Ese piso no es válido: solo muebles del catálogo, dentro del piso y sin solaparse.';
  end if;
  if coalesce((new.layout ->> 'tam')::integer, 9) > 9 + coalesce((select c.obras from public.piso_cuentas c where c.user_id = new.user_id), 0) then
    raise exception 'Ese piso es más grande que tus obras.' using errcode = 'P0001';
  end if;
  perform public.piso_inventario_asegurar(new.user_id);
  falta := public.piso_falta_copia(new.user_id, new.layout);
  if falta is not null then
    raise exception 'No tienes copias suficientes de «%» para ese piso.', falta using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.pisos_validate() from public, anon, authenticated;

-- ── Hacer la siguiente obra ──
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
  return jsonb_build_object('obras', n, 'layout', layout, 'inventario', public.piso_mi_inventario());
end;
$$;
revoke all on function public.piso_obra() from public, anon;
grant execute on function public.piso_obra() to authenticated;

