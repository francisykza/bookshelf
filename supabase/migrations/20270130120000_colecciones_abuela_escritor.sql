-- Las colecciones nuevas del almacén, C2 (1.222, SPEC §222). Francisco, 7-12-2026: eligió «Rincón de la abuela» y «Estudio del
-- escritor», «Alargar el ala» (dos habitaciones nuevas al fondo del ala nueva) y «40 y 80» (el doble, nunca rebajados); vio los diez
-- muebles en dibujo y dijo «Si» a montarlas.
--  · Diez muebles en dos talleres nuevos, uno por habitación: «El rincón de la abuela» (mecedora de rejilla, costurero, radio de
--    válvulas, aparador con puntilla y reloj de cuco) y el «Estudio del escritor» (secreter de persiana, máquina de escribir, lámpara
--    de banquero, corcho de ideas y papelera de mimbre). Las mismas listas que src/features/edificio/talleres.js (una prueba lo
--    comprueba). Completar uno da su placa y los 30 sellos de siempre.
--  · La mecedora y la radio vuelven rehechas (furnitureColecciones2.js): salen de la reforma (piso_retirados, sin las dos) y pasan
--    de Tapicerías La Bahía y la Almoneda del Capitán a la abuela, con el mismo id. Quien las tenía las vuelve a ver en su piso y
--    las puede comprar, regalar y cambiar. Esos dos talleres piden un mueble menos; quien ya tenía su placa la conserva.
--  · Las dos son habitaciones especiales, como las del ala nueva: lo común cuesta 40 y lo poco común 80, en el almacén y en la
--    tienda, y nunca se rebajan (ni ofertas ni albarán) ni salen en sobres.
-- No se borra ni se cambia ningún dato guardado: filas nuevas del catálogo y funciones. Necesita la de las variantes de lectura
-- (20270129120000_variantes_lectura.sql). Re-ejecutable. La aplica Francisco en el SQL Editor. Probada con PGlite
-- (src/features/edificio/__tests__/colecciones2.rls.test.js).

insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  -- El rincón de la abuela (la mecedora y la radio ya estaban: no cambian)
  ('costurero', 'suelo', 1, 1, null, 3, 'comun'),
  ('aparador-puntillas', 'suelo', 2, 1, 1.4, 3, 'poco-comun'),
  ('reloj-cuco', 'pared', 1, null, null, 3, 'comun'),
  -- Estudio del escritor
  ('secreter-persiana', 'suelo', 2, 1, 1.22, 3, 'poco-comun'),
  ('maquina-escribir', 'encima', 1, 1, null, 3, 'poco-comun'),
  ('lampara-banquero', 'encima', 1, 1, null, 3, 'comun'),
  ('corcho-ideas', 'pared', 2, null, null, 3, 'comun'),
  ('papelera-mimbre', 'suelo', 1, 1, null, 3, 'comun'),
  -- Sus placas: premios, como las de los otros talleres (no se venden, no salen en sobres, no se regalan ni se reciclan)
  ('placa-abuela', 'pared', 1, null, null, 1, 'especial'),
  ('placa-escritor', 'pared', 1, null, null, 1, 'especial')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── Los talleres (20270106120000_miniaturas_cola.sql), sin la mecedora ni la radio en los suyos y con los dos nuevos ──
create or replace function public.piso_talleres()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_array(
    jsonb_build_object('id', 'ebanisteria', 'muebles', jsonb_build_array('silla', 'mesa', 'mesa-baja', 'mesilla', 'comoda', 'baul', 'escritorio', 'estanteria', 'piano', 'aparador-miniaturas', 'torre-miniaturas')),
    jsonb_build_object('id', 'tapiceria', 'muebles', jsonb_build_array('sillon', 'banco', 'puf', 'sofa', 'cama', 'alfombra', 'alfombra-redonda', 'alfombra-rayas', 'cesto-mantas')),
    jsonb_build_object('id', 'faro', 'muebles', jsonb_build_array('lampara-pie', 'lampara-mesa', 'velas', 'estufa', 'farol', 'chimenea', 'guirnalda')),
    jsonb_build_object('id', 'vivero', 'muebles', jsonb_build_array('planta-grande', 'planta-pequena', 'cactus', 'monstera', 'jarron', 'pecera', 'gato')),
    jsonb_build_object('id', 'almoneda', 'muebles', jsonb_build_array('globo', 'telescopio', 'mapa', 'reloj', 'tocadiscos', 'tapiz')),
    jsonb_build_object('id', 'menaje', 'muebles', jsonb_build_array('libros', 'tetera', 'taza', 'perchero', 'ventana', 'cuadro', 'estante-pared', 'espejo')),
    jsonb_build_object('id', 'heroes', 'muebles', jsonb_build_array('sillon-capa', 'estanteria-comics', 'foco-heroe', 'maniqui-capa', 'cartel-vinetas', 'neon-rayo')),
    jsonb_build_object('id', 'lumbre', 'muebles', jsonb_build_array('hogar-ladrillo', 'orejero', 'lenero', 'alfombra-escocesa', 'lamina-nevada')),
    jsonb_build_object('id', 'invernadero', 'muebles', jsonb_build_array('banco-forja', 'escalera-macetas', 'limonero', 'lampara-jaula', 'ventanal-invernadero')),
    jsonb_build_object('id', 'octubre', 'muebles', jsonb_build_array('nido-lectura', 'escalera-mantas', 'calabazas', 'lampara-seta', 'guirnalda-hojas')),
    jsonb_build_object('id', 'medianoche', 'muebles', jsonb_build_array('chester-terciopelo', 'biblioteca-escalera', 'candelabro-pie', 'globo-celeste', 'vidriera-luna')),
    jsonb_build_object('id', 'abuela', 'muebles', jsonb_build_array('mecedora', 'costurero', 'radio', 'aparador-puntillas', 'reloj-cuco')),
    jsonb_build_object('id', 'escritor', 'muebles', jsonb_build_array('secreter-persiana', 'maquina-escribir', 'lampara-banquero', 'corcho-ideas', 'papelera-mimbre'))
  );
$$;
revoke all on function public.piso_talleres() from public, anon, authenticated;

-- ── Lo que nunca se rebaja ni sale en sobres (20270129120000_variantes_lectura.sql), con las dos habitaciones nuevas ──
create or replace function public.piso_de_habitacion_especial(mueble text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    mueble in ('velador-marmol', 'mesita-costura', 'libreria-nogal', 'estanteria-arco', 'kotatsu', 'estanteria-santuario', 'mesa-raices', 'libreria-bosque')
    or mueble = any (array(
      select jsonb_array_elements_text(t -> 'muebles')
        from jsonb_array_elements(public.piso_talleres()) t
       where t ->> 'id' in ('heroes', 'lumbre', 'invernadero', 'octubre', 'medianoche', 'abuela', 'escritor')
    )), false);
$$;
revoke all on function public.piso_de_habitacion_especial(text) from public, anon;
grant execute on function public.piso_de_habitacion_especial(text) to authenticated;

-- ── Lo que está en la reforma (20270119120000_galeria_museo.sql), sin la mecedora ni la radio ──
create or replace function public.piso_retirados()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['alfombra', 'alfombra-rayas', 'alfombra-redonda', 'arco-rosas', 'atril', 'banco', 'baraja-naipes', 'barra-posada', 'barril', 'baul', 'brasero', 'buho-estrellas', 'cactus', 'cesto-mantas', 'chimenea', 'comoda', 'cuadro-tormenta', 'dagas-pared', 'esferas', 'espada-pared', 'estufa', 'farol', 'farol-azul', 'farol-bruma', 'gato', 'globo', 'gramola', 'huevo-dragon', 'jarron', 'lampara-gemas', 'lampara-mesa', 'laud', 'libros', 'mascara', 'mesa-tapete', 'mesilla', 'monedas', 'monstera', 'pecera', 'perchero', 'perrito', 'piano', 'planta-grande', 'planta-pequena', 'puf', 'rosa-estrellas', 'rosal', 'silla', 'silla-montar', 'taburete-barra', 'tarro-garbanzos', 'taza', 'telescopio', 'tetera', 'tocadiscos', 'velas', 'ventana-ceniza', 'ventana-estrellas', 'viales'];
$$;
revoke all on function public.piso_retirados() from public, anon, authenticated;
