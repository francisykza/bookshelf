-- 1.200 · La cama, rehecha (Francisco, 4-12-2026: «añadas una cama»). Estaba retirada desde la reestructuración de muebles
-- (20261123120000_muebles_reforma.sql) porque era de cuatro cajas; vuelve con un modelo a la altura de los de la casa
-- (src/features/edificio/cama.js) y con el mismo id, así que quien la tenía la conserva y se vuelve a ver en su piso.
--  · piso_retirados(): la misma lista que RETIRADOS en src/features/edificio/retirados.js, sin 'cama' (una prueba lo comprueba).
--    Con eso se vuelve a poder comprar (en el almacén, a su precio de poco común), regalar y cambiar como cualquier mueble.
-- No se borra ni se cambia ningún dato. Re-ejecutable.

create or replace function public.piso_retirados()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['alfombra', 'alfombra-rayas', 'alfombra-redonda', 'arco-rosas', 'atril', 'banco', 'baraja-naipes', 'barra-posada', 'barril', 'baul', 'brasero', 'buho-estrellas', 'cactus', 'cesto-mantas', 'chimenea', 'comoda', 'cuadro-tormenta', 'dagas-pared', 'esferas', 'espada-pared', 'estufa', 'farol', 'farol-azul', 'farol-bruma', 'gato', 'globo', 'gramola', 'huevo-dragon', 'jarron', 'lampara-gemas', 'lampara-mesa', 'laud', 'libros', 'mascara', 'mecedora', 'mesa-tapete', 'mesilla', 'monedas', 'monstera', 'pecera', 'perchero', 'perrito', 'piano', 'planta-grande', 'planta-pequena', 'puf', 'radio', 'rosa-estrellas', 'rosal', 'silla', 'silla-montar', 'sofa', 'taburete-barra', 'tarro-garbanzos', 'taza', 'telescopio', 'tetera', 'tocadiscos', 'velas', 'ventana-ceniza', 'ventana-estrellas', 'viales'];
$$;
revoke all on function public.piso_retirados() from public, anon, authenticated;
