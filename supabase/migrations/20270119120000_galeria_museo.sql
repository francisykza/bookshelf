-- 1.206 · La galería, un museo de miniaturas, y el sofá de vuelta. Francisco, 4-12-2026: «Que la sala de miniaturas sea más
-- espectacular, que las miniaturas tengan sus expositores y que la habitación venga equipada con espacios preparados para guardar
-- las miniaturas todas separadas por los tipicos cordones de museos»; eligió «Peanas fijas que se llenan solas». Y «deberían salir
-- tambien los sofas como puntos de vista no solo los sillones».
--  · piso_sala_paso_tapado(): en la galería, además del paso del arco, los diez sitios fijos de las miniaturas (los mismos que
--    SITIOS_GALERIA en src/features/edificio/galeriaMuseo.js): ahí no va nada de suelo.
--  · Lo que ya estaba en la galería encima de un sitio, y las miniaturas especiales o únicas que estaban sueltas en ella (ahora
--    tienen su peana y se ven solas en ella), salen de la galería y vuelven a la balda, como al hacer la reforma: la copia sigue
--    siendo de quien la tenía y se puede volver a colocar. Si una era el expositor elegido para una miniatura, la miniatura vuelve a
--    su expositor de siempre (el primero). No se borra nada más.
--  · piso_retirados(): la misma lista que RETIRADOS en src/features/edificio/retirados.js, sin 'sofa' (rehecho, sofa.js). Con eso
--    se vuelve a poder comprar, regalar y cambiar, y quien lo tenía lo vuelve a ver en su piso.
-- Necesita la de la 1.205 (20270118120000_galeria_grande.sql). Re-ejecutable. La aplica Francisco en el SQL Editor. Probada con
-- PGlite (src/features/edificio/__tests__/casa-crece.rls.test.js).

create or replace function public.piso_retirados()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['alfombra', 'alfombra-rayas', 'alfombra-redonda', 'arco-rosas', 'atril', 'banco', 'baraja-naipes', 'barra-posada', 'barril', 'baul', 'brasero', 'buho-estrellas', 'cactus', 'cesto-mantas', 'chimenea', 'comoda', 'cuadro-tormenta', 'dagas-pared', 'esferas', 'espada-pared', 'estufa', 'farol', 'farol-azul', 'farol-bruma', 'gato', 'globo', 'gramola', 'huevo-dragon', 'jarron', 'lampara-gemas', 'lampara-mesa', 'laud', 'libros', 'mascara', 'mecedora', 'mesa-tapete', 'mesilla', 'monedas', 'monstera', 'pecera', 'perchero', 'perrito', 'piano', 'planta-grande', 'planta-pequena', 'puf', 'radio', 'rosa-estrellas', 'rosal', 'silla', 'silla-montar', 'taburete-barra', 'tarro-garbanzos', 'taza', 'telescopio', 'tetera', 'tocadiscos', 'velas', 'ventana-ceniza', 'ventana-estrellas', 'viales'];
$$;
revoke all on function public.piso_retirados() from public, anon, authenticated;

-- Lo de suelo que tapa, dentro de una sala, el paso (la fila de casillas justo detrás) o, en la galería, el sitio de una miniatura.
-- x, y, ancho y fondo en las casillas de la sala.
create or replace function public.piso_sala_paso_tapado(sala text, x integer, y integer, w integer, d integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case sala
    when 'galeria' then (x < 1 and 0 < x + w and y < h + 2 and h < y + d)
      or exists (
        select 1
        from (values (1, 0, 2, 2), (4, 0, 2, 2), (1, 7, 2, 2), (4, 7, 2, 2), (7, 3, 2, 2), (3, 0, 1, 1), (6, 0, 1, 1), (3, 8, 1, 1), (6, 8, 2, 1), (8, 1, 1, 1)) s(sx, sy, sw, sd)
        where x < s.sx + s.sw and s.sx < x + w and y < s.sy + s.sd and s.sy < y + d
      )
    when 'terraza' then x < h + 2 and h < x + w and y < 1 and 0 < y + d
    else false
  end
  from (select public.piso_sala_hueco(sala) as h) t;
$$;
revoke all on function public.piso_sala_paso_tapado(text, integer, integer, integer, integer) from public, anon, authenticated;

-- Lo que pisaba un sitio, de vuelta a la balda (piso a piso, solo los que cambian)
do $$
declare
  p record;
  queda jsonb;
  casa jsonb;
  repartos jsonb;
begin
  for p in select user_id, layout from public.pisos where jsonb_typeof(layout -> 'salas' -> 'galeria') = 'array' loop
    select coalesce(jsonb_agg(e order by o), '[]'::jsonb) into queda
      from jsonb_array_elements(p.layout -> 'salas' -> 'galeria') with ordinality as t(e, o)
      left join public.piso_catalogo k on k.id = e ->> 'id'
     where not ((e ->> 'id') ~ '^(casa-banos|duelo-bruma|arena-laguna|libo-bruma|maestro)-miniatura')
       and not (
         coalesce(k.capa, '') = 'suelo'
         and jsonb_typeof(e -> 'x') = 'number' and jsonb_typeof(e -> 'y') = 'number'
         and public.piso_sala_paso_tapado('galeria', (e ->> 'x')::integer, (e ->> 'y')::integer,
               case when coalesce((e ->> 'rot')::integer, 0) % 2 = 1 then k.d else k.w end,
               case when coalesce((e ->> 'rot')::integer, 0) % 2 = 1 then k.w else k.d end)
       );
    if jsonb_array_length(queda) = jsonb_array_length(p.layout -> 'salas' -> 'galeria') then
      continue;
    end if;
    casa := jsonb_set(p.layout, '{salas,galeria}', queda);
    -- El reparto de las miniaturas, sin los expositores que han salido
    if jsonb_typeof(casa -> 'expositores') = 'object' then
      select coalesce(jsonb_object_agg(ex.key, ex.value), '{}'::jsonb) into repartos
        from jsonb_each(casa -> 'expositores') ex
       where exists (
         select 1
         from (select e from public.piso_colocados(casa) e union all select e from jsonb_array_elements(coalesce(casa -> 'ocultos', '[]'::jsonb)) e) t
         where t.e -> 'uid' = ex.value
       );
      casa := case when repartos = '{}'::jsonb then casa - 'expositores' else casa || jsonb_build_object('expositores', repartos) end;
    end if;
    update public.pisos set layout = casa where user_id = p.user_id;
  end loop;
end;
$$;
