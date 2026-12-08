-- 1.224 · Los suelos nuevos (Francisco, 8-12-2026: «suelos nuevos para acompañar las paredes nuevas que hicimos»): eligió maderas y
-- baldosas, solo en el almacén, con dos o tres tonos cada uno y a precio de pared; aprobó el dibujo («Sí, sigue»).
--  · Seis suelos que se compran una vez en el muestrario del almacén y son tuyos para siempre, con todos sus tonos: tablas encaladas
--    60, tarima de nogal 90, barro hexagonal 100, parquet en espiga 120, terrazo 120 y mosaico hidráulico 150 (los mismos que
--    catalog.js). Los tres de siempre (tablas, damero y barro) siguen siendo de todo el mundo.
--  · Se guardan en la misma tabla que las paredes (piso_paredes, origen 'compra'), con las mismas funciones: piso_mis_paredes los
--    devuelve con las paredes y piso_comprar_pared los vende. No hay suelos de regalo.
--  · El piso acepta los seis y `sueloTono` (1 o 2; el primer tono no se guarda), solo en ellos; al guardar, solo con los tuyos.
-- No se borra ni se cambia ningún dato guardado. Necesita la de las paredes (1.218). Re-ejecutable. La aplica Francisco en el SQL
-- Editor. Probada con PGlite (src/features/edificio/__tests__/suelos.rls.test.js).

alter table public.piso_paredes drop constraint if exists piso_paredes_id_check;
alter table public.piso_paredes add constraint piso_paredes_id_check check (id in ('rayas', 'ramitos', 'friso', 'ladrillo', 'azulejo', 'mapas', 'biblioteca', 'estrellas', 'terciopelo', 'mural', 'terracota', 'botella', 'encalada', 'nogal', 'hexagonal', 'espiga', 'terrazo', 'hidraulico'));

-- Qué es cada una: 'revest', 'color' o 'suelo'; null si no existe (lo de siempre no hace falta comprarlo)
create or replace function public.piso_pared_es(cual text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when cual in ('rayas', 'ramitos', 'friso', 'ladrillo', 'azulejo', 'mapas', 'biblioteca', 'estrellas', 'terciopelo', 'mural') then 'revest'
    when cual in ('terracota', 'botella') then 'color'
    when cual in ('encalada', 'nogal', 'hexagonal', 'espiga', 'terrazo', 'hidraulico') then 'suelo'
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
    when 'encalada' then 60 when 'nogal' then 90 when 'hexagonal' then 100 when 'espiga' then 120 when 'terrazo' then 120 when 'hidraulico' then 150
  end;
$$;
revoke all on function public.piso_pared_precio(text) from public, anon, authenticated;

-- Tus paredes y suelos: los abiertos, los que esperan envueltos junto a la puerta y tu saldo (como la 1.218, con los suelos)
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
    'paredes', coalesce((select jsonb_agg(p.id order by p.creado, array_position(array['rayas', 'ramitos', 'friso', 'ladrillo', 'azulejo', 'mapas', 'biblioteca', 'estrellas', 'terciopelo', 'mural', 'terracota', 'botella', 'encalada', 'nogal', 'hexagonal', 'espiga', 'terrazo', 'hidraulico'], p.id)) from public.piso_paredes p where p.user_id = me and not p.envuelta), '[]'::jsonb),
    'envueltas', coalesce((select jsonb_agg(p.id order by p.creado, array_position(array['rayas', 'ramitos', 'friso', 'ladrillo', 'azulejo', 'mapas', 'biblioteca', 'estrellas', 'terciopelo', 'mural', 'terracota', 'botella', 'encalada', 'nogal', 'hexagonal', 'espiga', 'terrazo', 'hidraulico'], p.id)) from public.piso_paredes p where p.user_id = me and p.envuelta), '[]'::jsonb),
    'tickets', (select k.tickets from public.piso_cuentas k where k.user_id = me)
  );
end;
$$;
revoke all on function public.piso_mis_paredes() from public, anon;
grant execute on function public.piso_mis_paredes() to authenticated;

-- ── El piso: acepta los suelos nuevos y su tono (como la 1.218, con esas dos cosas más) ──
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
  if exists (select 1 from jsonb_object_keys(layout) k where k not in ('v', 'pared', 'suelo', 'sueloTono', 'revest', 'items', 'ocultos', 'expositores', 'tam', 'salas')) then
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
  -- 1.224: seis suelos más y, en ellos, su tono (1 o 2; sin él, el primero)
  if coalesce(layout ->> 'pared', '') not in ('yeso', 'salvia', 'rosa', 'noche', 'terracota', 'botella') or coalesce(layout ->> 'suelo', '') not in ('tablas', 'damero', 'barro', 'encalada', 'nogal', 'hexagonal', 'espiga', 'terrazo', 'hidraulico') then
    return false;
  end if;
  if layout ? 'sueloTono' and (public.piso_pared_es(layout ->> 'suelo') is distinct from 'suelo' or not public.piso_entero(layout -> 'sueloTono') or (layout ->> 'sueloTono')::integer not between 1 and 2) then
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

-- ── Al guardar, solo con las paredes y los suelos que tienes (y ya abiertos) ──
create or replace function public.pisos_paredes_tuyas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cual text;
begin
  foreach cual in array array[new.layout ->> 'pared', new.layout ->> 'revest', new.layout ->> 'suelo'] loop
    if public.piso_pared_es(cual) is not null
       and not exists (select 1 from public.piso_paredes p where p.user_id = new.user_id and p.id = cual and not p.envuelta) then
      raise exception '%', case when public.piso_pared_es(cual) = 'suelo' then 'Ese suelo aún no es tuyo: se consigue en el almacén.' else 'Esa pared aún no es tuya: se consigue en el almacén.' end using errcode = 'P0001';
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function public.pisos_paredes_tuyas() from public, anon, authenticated;
drop trigger if exists pisos_paredes_tuyas on public.pisos;
create trigger pisos_paredes_tuyas before insert or update of layout on public.pisos for each row execute function public.pisos_paredes_tuyas();
