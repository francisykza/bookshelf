-- 1.218 · Una economía que reconforte, bloque 2: las paredes (docs/qa/economia-reconfortante.md §C1). Francisco, 7-12-2026: «Sí,
-- las paredes»; eligió revestimiento × color, los regalos a mitad de camino de la hucha (terciopelo y mural entre ellos), que
-- quien ya los haya pasado los reciba al entrar, y comprarlas «En el almacén». Aprobó el dibujo («Sí, sigue»).
--  · piso_paredes: las paredes que tienes (revestimientos y los dos colores nuevos). Las de compra se pagan una vez y son tuyas
--    para siempre; las de regalo llegan envueltas (`envuelta`) junto a la puerta de tu piso hasta que las abres.
--  · Precios (los mismos que catalog.js): rayas 60, ramitos 90, friso 120, ladrillo 150, azulejo 150; terracota y verde botella,
--    30 cada uno. Liso y los cuatro colores de siempre, de todo el mundo.
--  · Los regalos de la hucha: uno por paso de la escalera (obra 1, terracita, galería, obra 2, obra 3), al llegar la hucha a la
--    mitad del precio de ese paso: mapas antiguos, paneles de biblioteca, estrellas, terciopelo y el mural del puerto. Un paso ya
--    hecho cuenta como pasado (así llegan también a quien ya lo había hecho antes de esta versión). Se entregan al mirar tus
--    paredes (piso_mis_paredes), al entrar en tu piso y después de echar en la hucha. No se venden.
--  · El piso guarda `revest` (si no es liso) y acepta los colores nuevos; al guardar, solo con lo que tienes (y ya abierto).
-- Necesita la de la 1.204 (casa_crece) y la de la hucha (1.208). Re-ejecutable. La aplica Francisco en el SQL Editor. Probada con
-- PGlite (src/features/edificio/__tests__/paredes.rls.test.js).

create table if not exists public.piso_paredes (
  user_id  uuid not null references auth.users (id) on delete cascade,
  id       text not null check (id in ('rayas', 'ramitos', 'friso', 'ladrillo', 'azulejo', 'mapas', 'biblioteca', 'estrellas', 'terciopelo', 'mural', 'terracota', 'botella')),
  origen   text not null check (origen in ('compra', 'hito')),
  envuelta boolean not null default false,
  creado   timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.piso_paredes enable row level security;
revoke all on table public.piso_paredes from anon, authenticated;

-- Qué es cada una: 'revest' o 'color'; null si no existe (liso y los cuatro colores de siempre no hacen falta comprarlos)
create or replace function public.piso_pared_es(cual text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when cual in ('rayas', 'ramitos', 'friso', 'ladrillo', 'azulejo', 'mapas', 'biblioteca', 'estrellas', 'terciopelo', 'mural') then 'revest'
    when cual in ('terracota', 'botella') then 'color'
  end;
$$;
revoke all on function public.piso_pared_es(text) from public, anon, authenticated;

-- Lo que cuesta en el almacén; null si no se vende (las de regalo)
create or replace function public.piso_pared_precio(cual text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case cual
    when 'rayas' then 60 when 'ramitos' then 90 when 'friso' then 120 when 'ladrillo' then 150 when 'azulejo' then 150
    when 'terracota' then 30 when 'botella' then 30
  end;
$$;
revoke all on function public.piso_pared_precio(text) from public, anon, authenticated;

-- El regalo de cada paso de la escalera (1 a 5)
create or replace function public.piso_pared_hito(n integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select (array['mapas', 'biblioteca', 'estrellas', 'terciopelo', 'mural'])[n];
$$;
revoke all on function public.piso_pared_hito(integer) from public, anon, authenticated;

-- Entrega los regalos que te tocan: los pasos ya hechos y, si la hucha ya va por la mitad del siguiente, ese también
create or replace function public.piso_paredes_regalar(me uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c record;
  meta jsonb;
  pasados integer;
begin
  select coalesce(k.obras, 0) as obras, coalesce(k.reformas, 0) as reformas, coalesce(k.hucha, 0) as hucha into c from public.piso_cuentas k where k.user_id = me;
  if not found then
    return;
  end if;
  meta := public.piso_hucha_meta(c.obras, c.reformas);
  pasados := c.obras + c.reformas + case when meta is not null and c.hucha * 2 >= (meta ->> 'precio')::integer then 1 else 0 end;
  insert into public.piso_paredes (user_id, id, origen, envuelta)
  select me, public.piso_pared_hito(n), 'hito', true
  from generate_series(1, least(pasados, 5)) n
  on conflict (user_id, id) do nothing;
end;
$$;
revoke all on function public.piso_paredes_regalar(uuid) from public, anon, authenticated;

-- Tus paredes: las abiertas, las que esperan envueltas junto a la puerta y tu saldo
create or replace function public.piso_mis_paredes()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
begin
  perform public.piso_inventario_asegurar(me);
  perform public.piso_paredes_regalar(me);
  return jsonb_build_object(
    'paredes', coalesce((select jsonb_agg(p.id order by p.creado, array_position(array['rayas', 'ramitos', 'friso', 'ladrillo', 'azulejo', 'mapas', 'biblioteca', 'estrellas', 'terciopelo', 'mural', 'terracota', 'botella'], p.id)) from public.piso_paredes p where p.user_id = me and not p.envuelta), '[]'::jsonb),
    'envueltas', coalesce((select jsonb_agg(p.id order by p.creado, array_position(array['rayas', 'ramitos', 'friso', 'ladrillo', 'azulejo', 'mapas', 'biblioteca', 'estrellas', 'terciopelo', 'mural', 'terracota', 'botella'], p.id)) from public.piso_paredes p where p.user_id = me and p.envuelta), '[]'::jsonb),
    'tickets', (select k.tickets from public.piso_cuentas k where k.user_id = me)
  );
end;
$$;
revoke all on function public.piso_mis_paredes() from public, anon;
grant execute on function public.piso_mis_paredes() to authenticated;

-- Comprar una en el almacén: una vez, con tu saldo
create or replace function public.piso_comprar_pared(cual text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  precio integer := public.piso_pared_precio(cual);
  saldo integer;
begin
  if precio is null then
    raise exception 'Esa pared no está a la venta.' using errcode = 'P0001';
  end if;
  perform public.piso_inventario_asegurar(me);
  select k.tickets into saldo from public.piso_cuentas k where k.user_id = me for update;
  if exists (select 1 from public.piso_paredes p where p.user_id = me and p.id = cual) then
    raise exception 'Esa pared ya es tuya.' using errcode = 'P0001';
  end if;
  if saldo < precio then
    raise exception 'No tienes Libocoins suficientes.' using errcode = 'P0001';
  end if;
  update public.piso_cuentas set tickets = tickets - precio where user_id = me;
  insert into public.piso_paredes (user_id, id, origen) values (me, cual, 'compra');
  return public.piso_mis_paredes() || jsonb_build_object('comprada', cual, 'precio', precio);
end;
$$;
revoke all on function public.piso_comprar_pared(text) from public, anon;
grant execute on function public.piso_comprar_pared(text) to authenticated;

-- Abrir un regalo de la puerta: desde ese momento se puede poner
create or replace function public.piso_abrir_pared(cual text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
begin
  update public.piso_paredes set envuelta = false where user_id = me and id = cual and envuelta;
  if not found then
    raise exception 'No hay ningún regalo así en tu puerta.' using errcode = 'P0001';
  end if;
  return public.piso_mis_paredes() || jsonb_build_object('abierta', cual);
end;
$$;
revoke all on function public.piso_abrir_pared(text) from public, anon;
grant execute on function public.piso_abrir_pared(text) to authenticated;

-- ── El piso: acepta los colores nuevos y el revestimiento (como la 1.204, con esas dos cosas más) ──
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
  if exists (select 1 from jsonb_object_keys(layout) k where k not in ('v', 'pared', 'suelo', 'revest', 'items', 'ocultos', 'expositores', 'tam', 'salas')) then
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
  -- 1.218: dos colores más (terracota y verde botella) y el revestimiento, uno de la lista (sin él, liso)
  if coalesce(layout ->> 'pared', '') not in ('yeso', 'salvia', 'rosa', 'noche', 'terracota', 'botella') or coalesce(layout ->> 'suelo', '') not in ('tablas', 'damero', 'barro') then
    return false;
  end if;
  if layout ? 'revest' and (jsonb_typeof(layout -> 'revest') is distinct from 'string' or public.piso_pared_es(layout ->> 'revest') is distinct from 'revest') then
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

-- ── Al guardar, solo con las paredes que tienes (y ya abiertas) ──
create or replace function public.pisos_paredes_tuyas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cual text;
begin
  foreach cual in array array[new.layout ->> 'pared', new.layout ->> 'revest'] loop
    if public.piso_pared_es(cual) is not null
       and not exists (select 1 from public.piso_paredes p where p.user_id = new.user_id and p.id = cual and not p.envuelta) then
      raise exception 'Esa pared aún no es tuya: se consigue en el almacén.' using errcode = 'P0001';
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function public.pisos_paredes_tuyas() from public, anon, authenticated;
drop trigger if exists pisos_paredes_tuyas on public.pisos;
create trigger pisos_paredes_tuyas before insert or update of layout on public.pisos for each row execute function public.pisos_paredes_tuyas();
