-- 1.204 · La casa crece (docs/qa/casa-crece.md). Francisco, 4-12-2026: «Pensar en otro tipo de reforma más motivante como la
-- cafetería, que añada habitaciones o escaleras a otros pisos»; con la maqueta, «Me gustan las reformas»; «Vamos con la 2»; de dos
-- maneras, «Toda la casa a la vista»; y el requisito de cada reforma, miniaturas acabadas (como las obras).
--
-- · Las reformas, entre las obras: la primera obra, la terracita (1000 Libocoins y una miniatura acabada), la galería de las
--   miniaturas (1500 y dos), la segunda obra… `piso_cuentas.reformas`: las hechas (0 a 2). La segunda y la tercera obra van después
--   de la galería.
-- · El piso guarda cada sala en `layout.salas` ({ terraza: [...], galeria: [...] }), con sus casillas desde su esquina. Que una sala
--   esté ahí quiere decir que la tienes: la pone `piso_reforma` y el guardado no deja una sala sin su reforma. En las salas solo va
--   lo de suelo (nada se cuelga); los `uid` no se repiten en toda la casa; en tu cuarto, nada colgado en el paso a una sala (el arco
--   de la galería en la pared de la derecha, la puerta de cristal de la terracita en la de delante).
-- · Las copias cuentan en toda la casa: lo de las salas está colocado como lo de tu cuarto (para guardar, regalar, la Lonja, el café
--   y las piezas de miniatura, que pasan de fase también si la miniatura está en una sala).
-- · Si un guardado llega sin `salas` (desde una versión anterior de la app) y tu piso las tenía, se conservan.
--
-- Necesita las de la 1.197 (20270112120000_obras.sql), la 1.199 (20270114120000_libo_en_la_bruma.sql) y la 1.201
-- (20270116120000_maestro_y_alumno.sql). Re-ejecutable: una columna (con su límite), funciones nuevas o redefinidas con las mismas
-- firmas. No borra datos ni cambia políticas. La aplica Francisco en el SQL Editor. Probada con PGlite
-- (src/features/edificio/__tests__/casa-crece.rls.test.js).

alter table public.piso_cuentas add column if not exists reformas smallint not null default 0;
alter table public.piso_cuentas drop constraint if exists piso_cuentas_reformas_check;
alter table public.piso_cuentas add constraint piso_cuentas_reformas_check check (reformas between 0 and 2);

-- ── Las salas y las reformas (las mismas que SALAS y REFORMAS en src/features/edificio/salas.js) ──
create or replace function public.piso_sala_ancho(sala text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case sala when 'terraza' then 5 when 'galeria' then 5 end;
$$;
revoke all on function public.piso_sala_ancho(text) from public, anon, authenticated;

create or replace function public.piso_sala_fondo(sala text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case sala when 'terraza' then 3 when 'galeria' then 9 end;
$$;
revoke all on function public.piso_sala_fondo(text) from public, anon, authenticated;

create or replace function public.piso_sala_muebles(sala text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case sala when 'terraza' then 12 when 'galeria' then 20 end;
$$;
revoke all on function public.piso_sala_muebles(text) from public, anon, authenticated;

-- La reforma que trae cada sala (y al revés)
create or replace function public.piso_sala_reforma(sala text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case sala when 'terraza' then 1 when 'galeria' then 2 end;
$$;
revoke all on function public.piso_sala_reforma(text) from public, anon, authenticated;

create or replace function public.piso_reforma_sala(n integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case n when 1 then 'terraza' when 2 then 'galeria' end;
$$;
revoke all on function public.piso_reforma_sala(integer) from public, anon, authenticated;

create or replace function public.piso_reforma_precio(n integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case n when 1 then 1000 when 2 then 1500 end;
$$;
revoke all on function public.piso_reforma_precio(integer) from public, anon, authenticated;

create or replace function public.piso_reforma_acabadas(n integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case n when 1 then 1 when 2 then 2 end;
$$;
revoke all on function public.piso_reforma_acabadas(integer) from public, anon, authenticated;

-- Las obras que tienen que estar hechas antes de cada reforma
create or replace function public.piso_reforma_obras(n integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case n when 1 then 1 when 2 then 1 end;
$$;
revoke all on function public.piso_reforma_obras(integer) from public, anon, authenticated;

-- Las reformas que tienen que estar hechas antes de cada obra
create or replace function public.piso_obra_reformas(n integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case n when 2 then 2 when 3 then 2 else 0 end;
$$;
revoke all on function public.piso_obra_reformas(integer) from public, anon, authenticated;

-- El paso de tu cuarto a una sala: dónde empieza en su pared (tiene dos casillas de largo)
create or replace function public.piso_sala_hueco(sala text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case sala when 'terraza' then 1 when 'galeria' then 3 end;
$$;
revoke all on function public.piso_sala_hueco(text) from public, anon, authenticated;

-- Lo de suelo que tapa, dentro de una sala, la fila de casillas justo detrás de su paso (por ahí se entra): x, y, ancho y fondo
-- en las casillas de la sala. Lo mismo que pasoDeSala en salas.js.
create or replace function public.piso_sala_paso_tapado(sala text, x integer, y integer, w integer, d integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case sala
    when 'galeria' then x < 1 and 0 < x + w and y < h + 2 and h < y + d
    when 'terraza' then x < h + 2 and h < x + w and y < 1 and 0 < y + d
    else false
  end
  from (select public.piso_sala_hueco(sala) as h) t;
$$;
revoke all on function public.piso_sala_paso_tapado(text, integer, integer, integer, integer) from public, anon, authenticated;

-- ── Una lista de muebles en un sitio de `ancho` × `fondo` (la de piso_valido, ahora para tu cuarto y para cada sala) ──
-- `sala`: nada colgado. `hueco_der`, `hueco_frente`: dónde empieza el paso a una sala en esas paredes (o null).
create or replace function public.piso_lista_valida(items jsonb, ancho integer, fondo integer, tope integer, sala boolean, hueco_der integer, hueco_frente integer)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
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
  largo integer;
  hueco integer;
  uids integer[] := '{}';
  capas text[] := '{}';
  paredes text[] := '{}';
  x0 integer[] := '{}';
  y0 integer[] := '{}';
  x1 integer[] := '{}';
  y1 integer[] := '{}';
  sups real[] := '{}';
  apoyado boolean;
begin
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
      if sala then
        return false;
      end if;
      if exists (select 1 from jsonb_object_keys(it) k where k not in ('uid', 'id', 'pared', 'a', 'tono', 'acabado')) then
        return false;
      end if;
      if coalesce(it ->> 'pared', '') not in ('fondo', 'izq', 'der', 'frente') or not public.piso_entero(it -> 'a') then
        return false;
      end if;
      x := (it ->> 'a')::integer;
      largo := case when it ->> 'pared' in ('fondo', 'frente') then ancho else fondo end;
      if x < 0 or x + c.w > largo then
        return false;
      end if;
      hueco := case it ->> 'pared' when 'der' then hueco_der when 'frente' then hueco_frente end;
      if hueco is not null and x < hueco + 2 and hueco < x + c.w then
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
      if x < 0 or y < 0 or x + w > ancho or y + d > fondo then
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
revoke all on function public.piso_lista_valida(jsonb, integer, integer, integer, boolean, integer, integer) from public, anon, authenticated;

-- Todo lo colocado en la casa: tu cuarto y sus salas
create or replace function public.piso_colocados(layout jsonb)
returns setof jsonb
language sql
immutable
set search_path = ''
as $$
  select e from jsonb_array_elements(case when jsonb_typeof(layout -> 'items') = 'array' then layout -> 'items' else '[]'::jsonb end) e
  union all
  select e
    from jsonb_each(case when jsonb_typeof(layout -> 'salas') = 'object' then layout -> 'salas' else '{}'::jsonb end) s,
         jsonb_array_elements(case when jsonb_typeof(s.value) = 'array' then s.value else '[]'::jsonb end) e;
$$;
revoke all on function public.piso_colocados(jsonb) from public, anon, authenticated;

-- ── piso_valido, la de la 1.197 con las salas ──
create or replace function public.piso_valido(layout jsonb)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  it jsonb;
  ex record;
  s record;
  lado integer := 9;
  tope integer := 40;
  hueco_der integer;
  hueco_frente integer;
begin
  if layout is null or jsonb_typeof(layout) <> 'object' then
    return false;
  end if;
  if exists (select 1 from jsonb_object_keys(layout) k where k not in ('v', 'pared', 'suelo', 'items', 'ocultos', 'expositores', 'tam', 'salas')) then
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
  -- 1.204: las salas de la casa, cada una con sus medidas, solo lo de suelo
  if layout ? 'salas' then
    if jsonb_typeof(layout -> 'salas') <> 'object' then
      return false;
    end if;
    for s in select key, value from jsonb_each(layout -> 'salas') loop
      if s.key not in ('terraza', 'galeria') then
        return false;
      end if;
      if not public.piso_lista_valida(s.value, public.piso_sala_ancho(s.key), public.piso_sala_fondo(s.key), public.piso_sala_muebles(s.key), true, null, null) then
        return false;
      end if;
      -- Detrás del paso, nada de suelo (lo de encima va sobre algo de suelo, y lo de pared ya no entra en una sala)
      if exists (
        select 1
        from jsonb_array_elements(s.value) e
        join public.piso_catalogo k on k.id = e ->> 'id'
        where k.capa = 'suelo'
          and public.piso_sala_paso_tapado(s.key, (e ->> 'x')::integer, (e ->> 'y')::integer,
                case when (e ->> 'rot')::integer % 2 = 1 then k.d else k.w end,
                case when (e ->> 'rot')::integer % 2 = 1 then k.w else k.d end)
      ) then
        return false;
      end if;
    end loop;
    if layout -> 'salas' ? 'galeria' then
      hueco_der := public.piso_sala_hueco('galeria');
    end if;
    if layout -> 'salas' ? 'terraza' then
      hueco_frente := public.piso_sala_hueco('terraza');
    end if;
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
  -- 1.192: a qué expositor va cada miniatura, { serie: uid }; cada uid, el de un expositor de la casa (a la vista, en una sala o
  -- aparcado)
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
        from (select e from public.piso_colocados(layout) e union all select e from jsonb_array_elements(coalesce(layout -> 'ocultos', '[]'::jsonb)) e) t
        where t.e ->> 'id' in ('vitrina-miniaturas', 'aparador-miniaturas', 'torre-miniaturas') and t.e -> 'uid' = ex.value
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
  if not public.piso_lista_valida(layout -> 'items', lado, lado, tope, false, hueco_der, hueco_frente) then
    return false;
  end if;
  -- 1.204: un `uid` no se repite en toda la casa
  if exists (select 1 from public.piso_colocados(layout) e group by e -> 'uid' having count(*) > 1) then
    return false;
  end if;
  return true;
end;
$$;
revoke all on function public.piso_valido(jsonb) from public, anon, authenticated;

-- ── El guardado: nunca más grande que tus obras ni con una sala sin su reforma ──
create or replace function public.pisos_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  falta text;
  cuenta record;
begin
  if tg_op = 'UPDATE' and new.user_id <> old.user_id then
    raise exception 'Un piso no cambia de dueño.';
  end if;
  -- 1.204: lo que llega sin las salas, o sin alguna (una versión anterior de la app), no se las lleva por delante: una sala
  -- reformada no se pierde nunca (vaciarla es dejar su lista vacía)
  if tg_op = 'UPDATE' and jsonb_typeof(new.layout) = 'object' and jsonb_typeof(old.layout -> 'salas') = 'object'
     and (not new.layout ? 'salas' or jsonb_typeof(new.layout -> 'salas') = 'object') then
    new.layout := new.layout || jsonb_build_object('salas', (old.layout -> 'salas') || coalesce(new.layout -> 'salas', '{}'::jsonb));
  end if;
  if not public.piso_valido(new.layout) then
    raise exception 'Ese piso no es válido: solo muebles del catálogo, dentro del piso y sin solaparse.';
  end if;
  select coalesce(c.obras, 0) as obras, coalesce(c.reformas, 0) as reformas into cuenta from public.piso_cuentas c where c.user_id = new.user_id;
  if coalesce((new.layout ->> 'tam')::integer, 9) > 9 + coalesce(cuenta.obras, 0) then
    raise exception 'Ese piso es más grande que tus obras.' using errcode = 'P0001';
  end if;
  if new.layout ? 'salas' and exists (select 1 from jsonb_object_keys(new.layout -> 'salas') k where public.piso_sala_reforma(k) > coalesce(cuenta.reformas, 0)) then
    raise exception 'Esa sala aún no es tuya: primero, su reforma.' using errcode = 'P0001';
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

-- ── Las copias, en toda la casa (las de la 1.86 y del café, con las salas) ──
create or replace function public.piso_falta_copia(uid uuid, layout jsonb)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  with todos as (
    select e from public.piso_colocados(layout) e
    union all
    select jsonb_build_object('id', e ->> 'id')
      from public.cafe_locales l, jsonb_array_elements(case when jsonb_typeof(l.plano -> 'items') = 'array' then l.plano -> 'items' else '[]'::jsonb end) e
     where l.user_id = uid and not exists (select 1 from public.cafe_catalogo c where c.id = e ->> 'id')
  ), puestos as (
    select e ->> 'id' as id, e ->> 'acabado' as acabado, count(*)::integer as n
    from todos
    group by 1, 2
  )
  select x.id from (
    select p.id
    from (select id, sum(n) as n from puestos group by id) p
    join public.piso_catalogo k on k.id = p.id and k.saga is null
    left join public.piso_inventario v on v.user_id = uid and v.mueble = p.id
    where p.n > case when p.id in ('sillon', 'estanteria', 'escritorio', 'tablon') then greatest(coalesce(v.copias, 0), coalesce((select sum(a.copias) from public.piso_acabados a where a.user_id = uid and a.mueble = p.id), 0) + 1) else coalesce(v.copias, 0) end
    union all
    select p.id
    from puestos p
    left join public.piso_acabados a on a.user_id = uid and a.mueble = p.id and a.acabado = p.acabado
    where p.acabado is not null and p.n > coalesce(a.copias, 0)
    union all
    select p.id
    from puestos p
    join public.piso_catalogo k on k.id = p.id and k.saga is null
    left join public.piso_inventario v on v.user_id = uid and v.mueble = p.id
    where p.acabado is null
      and p.n > case when p.id in ('sillon', 'estanteria', 'escritorio', 'tablon') then greatest(coalesce(v.copias, 0) - coalesce((select sum(a.copias) from public.piso_acabados a where a.user_id = uid and a.mueble = p.id), 0), 1) else coalesce(v.copias, 0) - coalesce((select sum(a.copias) from public.piso_acabados a where a.user_id = uid and a.mueble = p.id), 0) end
  ) x
  order by x.id
  limit 1;
$$;
revoke all on function public.piso_falta_copia(uuid, jsonb) from public, anon, authenticated;

create or replace function public.piso_libres(uid uuid, cual text, con text default null)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (case when con is null then
            coalesce((select v.copias from public.piso_inventario v where v.user_id = uid and v.mueble = cual), 0)
            - coalesce((select sum(a.copias)::integer from public.piso_acabados a where a.user_id = uid and a.mueble = cual), 0)
          else coalesce((select a.copias from public.piso_acabados a where a.user_id = uid and a.mueble = cual and a.acabado = con), 0) end)
    - (select count(*)::integer
         from public.pisos p, public.piso_colocados(p.layout) e
         where p.user_id = uid and e ->> 'id' = cual and (e ->> 'acabado') is not distinct from con);
$$;

create or replace function public.cafe_falta_de_casa(uid uuid, plano jsonb, layout jsonb)
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  with cafe as (
    select e ->> 'id' as id, count(*)::integer as n
      from jsonb_array_elements(case when jsonb_typeof(plano -> 'items') = 'array' then plano -> 'items' else '[]'::jsonb end) e
     where not exists (select 1 from public.cafe_catalogo c where c.id = e ->> 'id')
     group by 1
  ), piso as (
    select e ->> 'id' as id, count(*)::integer as n
      from public.piso_colocados(layout) e
     group by 1
  )
  select c.id from cafe c
    left join piso p on p.id = c.id
    left join public.piso_inventario v on v.user_id = uid and v.mueble = c.id
   where c.n + coalesce(p.n, 0) > coalesce(v.copias, 0)
   order by c.id
   limit 1;
$$;

-- ── piso_obra, la de la 1.201: la segunda y la tercera, después de la galería ──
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
  select k.tickets, k.obras, k.reformas, k.series into c from public.piso_cuentas k where k.user_id = me for update;
  n := c.obras + 1;
  if n > 3 then
    raise exception 'Tu piso ya tiene todas las obras.' using errcode = 'P0001';
  end if;
  -- 1.204: antes, sus reformas
  if c.reformas < public.piso_obra_reformas(n) then
    raise exception 'Antes de esta obra, la reforma de %.', case public.piso_reforma_sala(c.reformas + 1) when 'terraza' then 'la terracita' else 'la galería' end using errcode = 'P0001';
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

-- ── Hacer la siguiente reforma ──
-- Lo que esté colgado en tu cuarto donde va el paso a la sala vuelve a tu balda (`quitados`: cuántos).
create or replace function public.piso_reforma()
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
  sala text;
  pared text;
  hueco integer;
  casa jsonb;
  antes integer;
  quedan jsonb;
begin
  perform public.piso_inventario_asegurar(me);
  select k.tickets, k.obras, k.reformas, k.series into c from public.piso_cuentas k where k.user_id = me for update;
  n := c.reformas + 1;
  if n > 2 then
    raise exception 'Tu casa ya tiene todas las reformas.' using errcode = 'P0001';
  end if;
  if c.obras < public.piso_reforma_obras(n) then
    raise exception 'Antes de esta reforma, la obra de tu cuarto.' using errcode = 'P0001';
  end if;
  precio := public.piso_reforma_precio(n);
  acabadas := (select count(*) from jsonb_each_text(coalesce(c.series, '{}'::jsonb)) v where v.value ~ '^[0-9]+$' and v.value::integer >= 6);
  if acabadas < public.piso_reforma_acabadas(n) then
    raise exception 'Para esta reforma necesitas % miniaturas acabadas: llevas %.', public.piso_reforma_acabadas(n), acabadas using errcode = 'P0001';
  end if;
  if c.tickets < precio then
    raise exception 'No tienes Libocoins suficientes.' using errcode = 'P0001';
  end if;
  select p.layout into casa from public.pisos p where p.user_id = me for update;
  if casa is null or jsonb_typeof(casa) <> 'object' then
    raise exception 'Antes, entra en tu piso.' using errcode = 'P0001';
  end if;
  sala := public.piso_reforma_sala(n);
  pared := case sala when 'terraza' then 'frente' else 'der' end;
  hueco := public.piso_sala_hueco(sala);
  antes := jsonb_array_length(coalesce(casa -> 'items', '[]'::jsonb));
  select coalesce(jsonb_agg(t.e order by t.o), '[]'::jsonb) into quedan
    from jsonb_array_elements(coalesce(casa -> 'items', '[]'::jsonb)) with ordinality as t(e, o)
   where not (
     coalesce(t.e ->> 'pared', '') = pared
     and public.piso_entero(t.e -> 'a')
     and (t.e ->> 'a')::integer < hueco + 2
     and hueco < (t.e ->> 'a')::integer + coalesce((select k.w from public.piso_catalogo k where k.id = t.e ->> 'id'), 1)
   );
  casa := casa || jsonb_build_object('items', quedan, 'salas', (case when jsonb_typeof(casa -> 'salas') = 'object' then casa -> 'salas' else '{}'::jsonb end) || jsonb_build_object(sala, '[]'::jsonb));
  update public.piso_cuentas set tickets = tickets - precio, reformas = n where user_id = me;
  update public.pisos p set layout = casa where p.user_id = me returning p.layout into casa;
  return jsonb_build_object('reformas', n, 'sala', sala, 'layout', casa, 'quitados', antes - jsonb_array_length(quedan), 'inventario', public.piso_mi_inventario());
end;
$$;
revoke all on function public.piso_reforma() from public, anon;
grant execute on function public.piso_reforma() to authenticated;

-- ── piso_miniatura_una, la de la 1.199: la fase vieja pasa a la nueva también en las salas ──
create or replace function public.piso_miniatura_una(me uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c record;
  serie text;
  precio integer;
  fase integer;
  viejo text;
  nuevo text;
  cambia jsonb;
begin
  select plumas, series, elegida into c from public.piso_cuentas where user_id = me for update;
  if not found then
    return null;
  end if;
  serie := public.piso_miniatura_montando(c.series, c.elegida);
  if serie is null then
    return null;
  end if;
  precio := public.piso_miniatura_precio(serie);
  if c.plumas < precio then
    return null;
  end if;
  fase := coalesce((c.series ->> serie)::integer, 0);
  viejo := public.piso_miniatura_fase_id(serie, fase);
  nuevo := public.piso_miniatura_fase_id(serie, fase + 1);
  update public.piso_cuentas k
     set plumas = k.plumas - precio,
         series = k.series || jsonb_build_object(serie, fase + 1),
         miniatura = least(54, (select coalesce(sum((v.value)::integer), 0) from jsonb_each_text(k.series || jsonb_build_object(serie, fase + 1)) v))
   where k.user_id = me;
  if viejo is not null then
    update public.piso_inventario v set copias = 0 where v.user_id = me and v.mueble = viejo;
  end if;
  perform public.piso_sumar(me, nuevo, 1);
  -- La vitrina de cristal llega con la primera pieza de todas las de vitrina (las especiales traen su expositor)
  if not (serie = any (public.piso_miniaturas_especiales())) and fase = 0
     and (select coalesce(sum((v.value)::integer), 0) from jsonb_each_text(c.series) v where not (v.key = any (public.piso_miniaturas_especiales()))) = 0
     and not exists (select 1 from public.piso_inventario v where v.user_id = me and v.mueble = 'vitrina-miniaturas' and v.copias > 0) then
    perform public.piso_sumar(me, 'vitrina-miniaturas', 1);
  end if;
  -- En tu piso: la fase vieja pasa a la nueva, donde esté (colocada o aparcada)
  if viejo is not null then
    cambia := jsonb_build_object('de', viejo, 'a', nuevo);
    update public.pisos p
       set layout = p.layout
         || case when jsonb_typeof(p.layout -> 'items') = 'array' then jsonb_build_object('items', (
              select coalesce(jsonb_agg(case when e ->> 'id' = cambia ->> 'de' then jsonb_set(e, '{id}', cambia -> 'a') else e end order by o), '[]'::jsonb)
                from jsonb_array_elements(p.layout -> 'items') with ordinality as t(e, o))) else '{}'::jsonb end
         || case when jsonb_typeof(p.layout -> 'ocultos') = 'array' then jsonb_build_object('ocultos', (
              select coalesce(jsonb_agg(case when e ->> 'id' = cambia ->> 'de' then jsonb_set(e, '{id}', cambia -> 'a') else e end order by o), '[]'::jsonb)
                from jsonb_array_elements(p.layout -> 'ocultos') with ordinality as t(e, o))) else '{}'::jsonb end
         -- 1.204: y en las salas de la casa
         || case when jsonb_typeof(p.layout -> 'salas') = 'object' then jsonb_build_object('salas', (
              select coalesce(jsonb_object_agg(s.key, (
                select coalesce(jsonb_agg(case when e ->> 'id' = cambia ->> 'de' then jsonb_set(e, '{id}', cambia -> 'a') else e end order by o), '[]'::jsonb)
                  from jsonb_array_elements(case when jsonb_typeof(s.value) = 'array' then s.value else '[]'::jsonb end) with ordinality as t(e, o))), '{}'::jsonb)
                from jsonb_each(p.layout -> 'salas') s)) else '{}'::jsonb end,
           updated_at = now()
     where p.user_id = me
       and (exists (select 1 from public.piso_colocados(p.layout) e where e ->> 'id' = viejo)
         or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p.layout -> 'ocultos') = 'array' then p.layout -> 'ocultos' else '[]'::jsonb end) e where e ->> 'id' = viejo));
  end if;
  return nuevo;
end;
$$;
revoke all on function public.piso_miniatura_una(uuid) from public, anon, authenticated;
