-- 1.226 · Girar las miniaturas en su peana de la galería. Francisco, 8-12-2026: «poder girar facilmente las miniaturas, ya que hay
-- varias colocadas de manera que no se realzan del todo».
--
-- · El piso guarda `giros` = { serie: 1 | 2 | 3 }: los cuartos de vuelta de cada miniatura sobre el `rot` de su sitio en la galería
--   (los mismos sitios que SITIOS_GALERIA en src/features/edificio/galeriaMuseo.js; 0 no se guarda). En los sitios cuadrados,
--   cualquiera; en el alargado de la torre del dragón (2 × 1), solo media vuelta. No mueve nada ni ocupa casillas: se gira en su peana.
-- · `piso_valido`, el de la 1.224 (20270201120000_suelos.sql) con esa clave más. Ninguna migración posterior lo redefine.
--
-- Re-ejecutable: una función redefinida con la misma firma. No borra datos ni cambia políticas. La aplica Francisco en el SQL
-- Editor. Probada con PGlite (src/features/edificio/__tests__/giros-galeria.rls.test.js).

-- ── El piso: acepta también los giros de la galería ──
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
  gi record;
  s record;
  lado integer := 9;
  tope integer := 40;
  hueco_der integer;
  hueco_frente integer;
begin
  if layout is null or jsonb_typeof(layout) <> 'object' then
    return false;
  end if;
  if exists (select 1 from jsonb_object_keys(layout) k where k not in ('v', 'pared', 'suelo', 'sueloTono', 'revest', 'items', 'ocultos', 'expositores', 'giros', 'tam', 'salas')) then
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
  -- 1.226: cómo va girada cada miniatura en su peana de la galería, { serie: 1 | 2 | 3 } (cuartos de vuelta sobre su sitio); en el
  -- sitio alargado de la torre del dragón, solo media vuelta (2)
  if layout ? 'giros' then
    if jsonb_typeof(layout -> 'giros') <> 'object' then
      return false;
    end if;
    for gi in select key, value from jsonb_each(layout -> 'giros') loop
      if gi.key not in ('banos', 'bruma', 'arena', 'libo', 'maestro', 'bosque', 'botica', 'libreria', 'victoriana', 'barco', 'dragon', 'bar')
         or not public.piso_entero(gi.value) then
        return false;
      end if;
      if (gi.value #>> '{}')::integer not between 1 and 3 or (gi.key = 'dragon' and (gi.value #>> '{}')::integer <> 2) then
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
