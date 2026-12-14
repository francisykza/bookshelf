-- Arreglo del taller de restauración (1.250, 14-12-2026). La aplica Francisco en el SQL Editor, después de
-- 20270215120000_cafe_cierre.sql.
--
-- Estas cuatro funciones de la 1.229 se declararon `stable`, y PostgREST ejecuta las funciones `stable` en una transacción de solo
-- lectura. Pero llaman a piso_yo(), que asegura la fila del inventario con un `insert`: pueden fallar («cannot execute INSERT in a
-- read-only transaction»), como pasó con la ruleta del casino (20261205120000_casino_ruleta_volatil.sql).
-- Solo cambia su volatilidad; no toca su código, sus permisos ni ningún dato. Re-ejecutable.

alter function public.cafe_libro_taller() volatile;
alter function public.cafe_por_restaurar() volatile;
alter function public.cafe_restaurados() volatile;
alter function public.cafe_taller_amigos(date) volatile;
