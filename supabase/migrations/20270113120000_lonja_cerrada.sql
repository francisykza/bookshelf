-- 1.198 · La Lonja, cerrada por ahora (Francisco, 4-12-2026: «Prefiero quitarla por ahora, pero deja anotado por si en el futuro
-- queremos rescatarla»). El mercadillo del muelle del almacén (los puestos, tu puesto, «La estiba» con su pared de premios, las
-- placas de los talleres y el tablón «Se busca») deja de verse en la app; aquí se cierra también en el servidor.
--
-- · Cada puesto abierto se retira como si lo hubiera retirado su dueño: el mueble (con su acabado, si lo lleva) vuelve a su
--   inventario y la oferta queda «retirada». No se borra ninguna fila: ofertas, sellos, premios y placas siguen guardados.
-- · Las funciones de la Lonja dejan de poder llamarse desde la app (se quita el permiso a `authenticated`; las funciones y sus
--   datos se quedan). Retirar un puesto sigue permitido, por si alguno quedara.
--
-- Para rescatarla: volver a dar los permisos (los `grant` de abajo, al final, comentados) y poner `LONJA_ABIERTA = true` en
-- src/features/edificio/hotel/lonjaCerrada.js. Las pruebas de la Lonja cargan todo menos esta migración (`LONJA_CERRADA`).
--
-- Re-ejecutable. No borra datos ni cambia políticas. La aplica Francisco en el SQL Editor. Probada con PGlite
-- (src/features/edificio/__tests__/lonja-cerrada.rls.test.js).

-- ── Los puestos abiertos, de vuelta a sus dueños ──
do $$
declare
  o record;
begin
  for o in
    update public.piso_lonja_ofertas x set estado = 'retirada', cerrada = now()
     where x.estado = 'abierta'
     returning x.user_id, x.da, x.da_acabado
  loop
    perform public.piso_sumar(o.user_id, o.da, 1);
    if o.da_acabado is not null then
      perform public.piso_acabado_sumar(o.user_id, o.da, o.da_acabado, 1);
    end if;
  end loop;
end;
$$;

-- ── Cerrada: sin permiso para lo demás (las que existan) ──
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.piso_lonja()',
    'public.piso_lonja_poner(text, text, integer, text, text)',
    'public.piso_lonja_aceptar(uuid, text)',
    'public.piso_lonja_buscar(text, boolean)',
    'public.piso_lonja_canjear(text)',
    'public.piso_lonja_toldo(text)',
    'public.piso_lonja_pesar(integer[], integer[])',
    'public.piso_lonja_senalar(integer)',
    'public.piso_estiba_zarpar(jsonb)',
    'public.piso_taller_recoger(text)'
  ] loop
    if to_regprocedure(f) is not null then
      execute format('revoke all on function %s from public, anon, authenticated', f);
    end if;
  end loop;
end;
$$;

-- Para reabrirla (no se ejecuta):
-- grant execute on function public.piso_lonja() to authenticated;
-- grant execute on function public.piso_lonja_poner(text, text, integer, text, text) to authenticated;
-- grant execute on function public.piso_lonja_aceptar(uuid, text) to authenticated;
-- grant execute on function public.piso_lonja_buscar(text, boolean) to authenticated;
-- grant execute on function public.piso_lonja_canjear(text) to authenticated;
-- grant execute on function public.piso_lonja_toldo(text) to authenticated;
-- grant execute on function public.piso_estiba_zarpar(jsonb) to authenticated;
-- grant execute on function public.piso_taller_recoger(text) to authenticated;
