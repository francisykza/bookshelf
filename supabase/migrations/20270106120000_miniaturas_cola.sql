-- 1.172 · Las miniaturas en cola (docs/qa/miniaturas-cola.md). Francisco, 29-11-2026: «vamos con las otras miniaturas que te
-- dije» (eligió las cuatro recomendadas: en cola con las mismas Plumas, una casa victoriana inspirada en «El tutor» de Robin
-- Schone, un barco en botella inspirado en un anime tipo One Piece, y verlas acabadas antes de partirlas; vista previa
-- aprobada: «Sí, pártelas»).
--
-- · Tres miniaturas de 6 piezas en orden: la librería (1.171), la casa victoriana y el barco en botella. Al acabar una empieza
--   la siguiente, con las mismas Plumas (90 por pieza) y la acabada se queda.
-- · `piso_cuentas.miniatura` pasa a contar todas las piezas (0 a 18): de la 1 a la 6, la librería; de la 7 a la 12, la casa; de
--   la 13 a la 18, el barco. Así nadie pierde lo montado: quien tenga 6 tiene la librería acabada y su próxima pieza es la
--   primera de la casa.
-- · Con la primera pieza de una miniatura nueva no se cambia nada del piso (la acabada de antes se queda donde esté); con las
--   demás, tu copia y la del piso (colocada o aparcada en `ocultos`) pasan a la fase siguiente, como en la 1.171.
--
-- · Las vitrinas de las miniaturas (Francisco, 29-11-2026, tras ver la 1.172: «que las miniaturas tengan un lugar fisico donde
--   poder verse»; eligió «Vitrina que las enseña» y «Uno gratis, más a la venta»): la vitrina de cristal es especial y llega con
--   la primera pieza (también a quien ya tenga alguna, una vez); el aparador y la torre son poco comunes y se compran en el
--   almacén. Enseñan solas las miniaturas de quien vive en el piso: `piso_visita` dice cuántas piezas lleva.
--
-- Necesita la de la 1.171 (20270105120000_miniatura_libreria.sql). Re-ejecutable: quince filas del catálogo, el límite de la
-- columna, cuatro funciones redefinidas con las mismas firmas (`piso_miniatura_id`, `piso_miniatura_avanzar`, `piso_visita` y
-- `piso_talleres`, con los dos expositores en Ebanistería) y la vitrina
-- a quien ya tenga piezas (una vez: no se repite al volver a ejecutarla). No borra datos ni
-- cambia políticas. La aplica Francisco en el SQL Editor. Probada con PGlite (src/features/edificio/__tests__/miniaturas-cola.rls.test.js).

-- ── Las seis fases de cada miniatura nueva y las tres vitrinas, en el catálogo (las mismas que en src/features/edificio/catalog.js) ──
insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('casa-victoriana-miniatura-uno', 'encima', 1, 1, null, 3, 'especial'),
  ('casa-victoriana-miniatura-dos', 'encima', 1, 1, null, 3, 'especial'),
  ('casa-victoriana-miniatura-tres', 'encima', 1, 1, null, 3, 'especial'),
  ('casa-victoriana-miniatura-cuatro', 'encima', 1, 1, null, 3, 'especial'),
  ('casa-victoriana-miniatura-cinco', 'encima', 1, 1, null, 3, 'especial'),
  ('casa-victoriana-miniatura', 'encima', 1, 1, null, 3, 'especial'),
  ('barco-botella-miniatura-uno', 'encima', 1, 1, null, 3, 'especial'),
  ('barco-botella-miniatura-dos', 'encima', 1, 1, null, 3, 'especial'),
  ('barco-botella-miniatura-tres', 'encima', 1, 1, null, 3, 'especial'),
  ('barco-botella-miniatura-cuatro', 'encima', 1, 1, null, 3, 'especial'),
  ('barco-botella-miniatura-cinco', 'encima', 1, 1, null, 3, 'especial'),
  ('barco-botella-miniatura', 'encima', 1, 1, null, 3, 'especial'),
  ('vitrina-miniaturas', 'suelo', 2, 1, null, 3, 'especial'),
  ('aparador-miniaturas', 'suelo', 3, 1, null, 3, 'poco-comun'),
  ('torre-miniaturas', 'suelo', 1, 1, null, 3, 'poco-comun')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── Las piezas de la cola: de 0 a 18 ──
alter table public.piso_cuentas drop constraint if exists piso_cuentas_miniatura_check;
alter table public.piso_cuentas add constraint piso_cuentas_miniatura_check check (miniatura between 0 and 18);

-- El id del catálogo de cada pieza de la cola (1 a 18): la serie y, dentro de ella, la fase (la sexta, sin sufijo)
create or replace function public.piso_miniatura_id(fase integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when fase is null or fase < 1 or fase > 18 then null
    else (array['libreria-miniatura', 'casa-victoriana-miniatura', 'barco-botella-miniatura'])[(fase - 1) / 6 + 1]
      || case when (fase - 1) % 6 = 5 then '' else '-' || (array['uno', 'dos', 'tres', 'cuatro', 'cinco'])[(fase - 1) % 6 + 1] end
  end;
$$;
revoke all on function public.piso_miniatura_id(integer) from public, anon, authenticated;

-- Gasta 90 Plumas en una pieza mientras las haya y queden por montar. Solo desde piso_mision_diaria. Devuelve la pieza nueva
-- (su id) o null. La primera de cada miniatura llega sola; las demás sustituyen a la fase anterior de la misma miniatura.
create or replace function public.piso_miniatura_avanzar(me uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c record;
  viejo text;
  nuevo text := null;
  cambia jsonb;
begin
  select plumas, miniatura into c from public.piso_cuentas where user_id = me for update;
  if not found or c.miniatura >= 18 or c.plumas < 90 then
    return null;
  end if;
  -- Con una miniatura acabada (6, 12), la pieza siguiente empieza otra: la acabada se queda
  viejo := case when c.miniatura % 6 = 0 then null else public.piso_miniatura_id(c.miniatura) end;
  update public.piso_cuentas set plumas = plumas - 90, miniatura = miniatura + 1 where user_id = me;
  nuevo := public.piso_miniatura_id(c.miniatura + 1);
  if viejo is not null then
    update public.piso_inventario v set copias = 0 where v.user_id = me and v.mueble = viejo;
  end if;
  perform public.piso_sumar(me, nuevo, 1);
  -- Con la primera pieza de todas, la vitrina de cristal para enseñarlas (una sola)
  if c.miniatura = 0 and not exists (select 1 from public.piso_inventario v where v.user_id = me and v.mueble = 'vitrina-miniaturas' and v.copias > 0) then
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
                from jsonb_array_elements(p.layout -> 'ocultos') with ordinality as t(e, o))) else '{}'::jsonb end,
           updated_at = now()
     where p.user_id = me
       and (exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p.layout -> 'items') = 'array' then p.layout -> 'items' else '[]'::jsonb end) e where e ->> 'id' = viejo)
         or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p.layout -> 'ocultos') = 'array' then p.layout -> 'ocultos' else '[]'::jsonb end) e where e ->> 'id' = viejo));
  end if;
  return nuevo;
end;
$$;
revoke all on function public.piso_miniatura_avanzar(uuid) from public, anon, authenticated;

-- ── La vitrina a quien ya tiene piezas (de la 1.171), una vez ──
select public.piso_sumar(c.user_id, 'vitrina-miniaturas', 1)
  from public.piso_cuentas c
 where c.miniatura >= 1
   and not exists (select 1 from public.piso_inventario v where v.user_id = c.user_id and v.mueble = 'vitrina-miniaturas');

-- ── La visita (20261119120000_piso_visita.sql), con cuántas piezas lleva quien te recibe: sus vitrinas enseñan las suyas ──
create or replace function public.piso_visita(lector uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  salida jsonb;
begin
  if me is null or lector is null or lector = me then
    return null;
  end if;
  if not public.community_member(me) or not public.community_member(lector) or public.is_blocked_pair(lector) then
    return null;
  end if;
  if not public.mismo_edificio(lector)
     and not exists (select 1 from public.follows f where f.follower = me and f.followed = lector) then
    return null;
  end if;
  select jsonb_build_object('user_id', s.user_id, 'alias', p.alias, 'avatar_id', p.avatar_id, 'puerta', v.puerta, 'layout', s.layout,
                            'miniaturas', coalesce((select k.miniatura from public.piso_cuentas k where k.user_id = s.user_id), 0))
    into salida
    from public.pisos s
    join public.edificio_vecinos v on v.user_id = s.user_id
    join public.profiles p on p.user_id = s.user_id
   where s.user_id = lector;
  return salida;
end;
$$;
revoke all on function public.piso_visita(uuid) from public, anon;
grant execute on function public.piso_visita(uuid) to authenticated;

-- ── Los talleres (20261229120000_almacen_colecciones.sql), con el aparador y la torre en Ebanistería: todo lo que se vende es
--    de un taller (las mismas listas que src/features/edificio/talleres.js) ──
create or replace function public.piso_talleres()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_array(
    jsonb_build_object('id', 'ebanisteria', 'muebles', jsonb_build_array('silla', 'mesa', 'mesa-baja', 'mesilla', 'comoda', 'baul', 'escritorio', 'estanteria', 'piano', 'aparador-miniaturas', 'torre-miniaturas')),
    jsonb_build_object('id', 'tapiceria', 'muebles', jsonb_build_array('sillon', 'banco', 'puf', 'sofa', 'mecedora', 'cama', 'alfombra', 'alfombra-redonda', 'alfombra-rayas', 'cesto-mantas')),
    jsonb_build_object('id', 'faro', 'muebles', jsonb_build_array('lampara-pie', 'lampara-mesa', 'velas', 'estufa', 'farol', 'chimenea', 'guirnalda')),
    jsonb_build_object('id', 'vivero', 'muebles', jsonb_build_array('planta-grande', 'planta-pequena', 'cactus', 'monstera', 'jarron', 'pecera', 'gato')),
    jsonb_build_object('id', 'almoneda', 'muebles', jsonb_build_array('globo', 'telescopio', 'mapa', 'reloj', 'radio', 'tocadiscos', 'tapiz')),
    jsonb_build_object('id', 'menaje', 'muebles', jsonb_build_array('libros', 'tetera', 'taza', 'perchero', 'ventana', 'cuadro', 'estante-pared', 'espejo')),
    jsonb_build_object('id', 'heroes', 'muebles', jsonb_build_array('sillon-capa', 'estanteria-comics', 'foco-heroe', 'maniqui-capa', 'cartel-vinetas', 'neon-rayo')),
    jsonb_build_object('id', 'lumbre', 'muebles', jsonb_build_array('hogar-ladrillo', 'orejero', 'lenero', 'alfombra-escocesa', 'lamina-nevada')),
    jsonb_build_object('id', 'invernadero', 'muebles', jsonb_build_array('banco-forja', 'escalera-macetas', 'limonero', 'lampara-jaula', 'ventanal-invernadero')),
    jsonb_build_object('id', 'octubre', 'muebles', jsonb_build_array('nido-lectura', 'escalera-mantas', 'calabazas', 'lampara-seta', 'guirnalda-hojas')),
    jsonb_build_object('id', 'medianoche', 'muebles', jsonb_build_array('chester-terciopelo', 'biblioteca-escalera', 'candelabro-pie', 'globo-celeste', 'vidriera-luna'))
  );
$$;
