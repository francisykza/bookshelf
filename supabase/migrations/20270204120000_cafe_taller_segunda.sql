-- 1.228 (§228) · El café-librería del bajo: el taller de la trastienda, segunda tanda, entrega 3a (Francisco, 8-12-2026,
-- «Sí, así»; plan en docs/qa/cafe-libreria.md §16.8). Requiere `20261220120000_cafe_taller.sql` (ya aplicada). No borra nada:
-- amplía una comprobación de la tabla, añade una columna y redefine cuatro funciones del taller.
-- - Tres daños nuevos, en el orden en que se trabajan: el desgarro (papel japonés y engrudo), el cuadernillo suelto (aguja
--   curva e hilo de lino) y las esquinas rotas (piel nueva). Ocho en total.
-- - Hasta 6 daños por libro desde el nivel 7 (4, 5 o 6); del 3 al 6, como antes.
-- - Los hallazgos: 12 fijos (los de `HALLAZGOS` en cafeTaller.js). Al terminar un encargo, más o menos uno de cada tres trae uno
--   (el primero, el de don Celestino, siempre). No se repite ninguno hasta tenerlos todos. Lo sortea el servidor y no paga nada.
-- - El libro del taller: lo que se ha restaurado (fecha, libro, de quién era, estrellas y hallazgo), para hojearlo.
-- Las cifras y las listas, las mismas que en src/features/edificio/cafe/cafeTaller.js (las pruebas lo comprueban). Todo por
-- funciones `security definer`; la tabla sigue con RLS y sin permisos directos. Re-ejecutable.

-- ── Los daños nuevos y el hallazgo de cada encargo ──
alter table public.cafe_encargos drop constraint if exists cafe_encargos_danos_check;
alter table public.cafe_encargos add constraint cafe_encargos_danos_check
  check (cardinality(danos) between 1 and 6
         and danos <@ array['polvo', 'manchas', 'arrugas', 'desgarro', 'cuadernillo', 'lomo', 'esquinas', 'dorado']);
alter table public.cafe_encargos add column if not exists hallazgo smallint check (hallazgo is null or hallazgo between 0 and 11);

-- Los daños, en el orden en que se trabajan (con el libro abierto y luego cerrado)
create or replace function public.cafe_danos_taller()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['polvo', 'manchas', 'arrugas', 'desgarro', 'cuadernillo', 'lomo', 'esquinas', 'dorado'];
$$;
revoke all on function public.cafe_danos_taller() from public, anon, authenticated;

-- Cuántos daños trae un libro: 2 o 3 en los niveles 3 y 4, 3 o 4 en el 5 y el 6, y de 4 a 6 desde el 7
create or replace function public.cafe_taller_cuantos(nivel integer, semilla integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case when nivel >= 7 then 4 + semilla % 3
              else 2 + (greatest(3, nivel) - 3) / 2 + semilla % 2 end;
$$;
revoke all on function public.cafe_taller_cuantos(integer, integer) from public, anon, authenticated;

-- Cuántos hallazgos hay (la lista cerrada de la app)
create or replace function public.cafe_hallazgos_taller()
returns integer
language sql
immutable
set search_path = ''
as $$
  select 12;
$$;
revoke all on function public.cafe_hallazgos_taller() from public, anon, authenticated;

-- El hallazgo de un encargo al terminarlo (o null): el primero, siempre; los demás, uno de cada tres más o menos. Sale uno que
-- aún no esté en la ronda (los últimos `hechos % 12` hallazgos): no se repite ninguno hasta tenerlos todos.
create or replace function public.cafe_hallazgo_de(uid uuid, dia date, n integer)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_hechos integer;
  v_libres integer[];
begin
  if n <> 1 and public.cafe_semilla(uid, dia, 'th' || n) % 3 <> 0 then
    return null;
  end if;
  select count(*) into v_hechos from public.cafe_encargos x where x.user_id = uid and x.hallazgo is not null;
  select array_agg(k order by k) into v_libres
    from generate_series(0, public.cafe_hallazgos_taller() - 1) k
   where k not in (select x.hallazgo from public.cafe_encargos x
                    where x.user_id = uid and x.hallazgo is not null
                    order by x.n desc limit v_hechos % public.cafe_hallazgos_taller());
  return v_libres[1 + public.cafe_semilla(uid, dia, 'tH' || n) % cardinality(v_libres)];
end;
$$;
revoke all on function public.cafe_hallazgo_de(uuid, date, integer) from public, anon, authenticated;

-- Terminar un encargo (como en la 1.133) y, a veces, lo que había entre sus páginas
create or replace function public.cafe_restaurar(dia date, n integer, mimo smallint[])
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  l public.cafe_locales;
  e public.cafe_encargos;
  v_estrellas integer;
  v_hallazgo integer;
  premio integer[];
  progreso jsonb;
begin
  perform public.cafe_abrir_dia(me, dia);
  select * into l from public.cafe_locales x where x.user_id = me for update;
  if l.nivel < public.cafe_taller_nivel() then
    raise exception 'cafe:taller' using errcode = 'P0001';
  end if;
  select * into e from public.cafe_encargos x where x.user_id = me and x.n = cafe_restaurar.n for update;
  if e.user_id is null or e.hecho is not null then
    raise exception 'cafe:encargo' using errcode = 'P0001';
  end if;
  if mimo is null or cardinality(mimo) <> cardinality(e.danos) or exists (select 1 from unnest(mimo) m where m is null or m not between 1 and 2) then
    raise exception 'cafe:mimo' using errcode = 'P0001';
  end if;
  v_estrellas := public.cafe_estrellas_taller(mimo);
  premio := public.cafe_premio_taller(v_estrellas);
  v_hallazgo := public.cafe_hallazgo_de(me, cafe_restaurar.dia, cafe_restaurar.n);
  update public.cafe_locales x
     set granos = least(100000, x.granos + premio[1]), reputacion = least(1000000, x.reputacion + premio[2]), actualizado = now()
   where x.user_id = me;
  update public.cafe_encargos x
     set hecho = now(), dia_hecho = cafe_restaurar.dia, estrellas = v_estrellas, mimo = cafe_restaurar.mimo, granos = premio[1],
         reputacion = premio[2], hallazgo = v_hallazgo
   where x.user_id = me and x.n = cafe_restaurar.n;
  progreso := public.cafe_progreso(me, cafe_restaurar.dia);
  return jsonb_build_object('cafe', public.cafe_json(me), 'dia', public.cafe_dia_json(me, cafe_restaurar.dia), 'libros', public.cafe_libros_json(me),
    'taller', public.cafe_taller_de(me, cafe_restaurar.dia),
    'dado', jsonb_build_object('granos', premio[1], 'reputacion', premio[2], 'estrellas', v_estrellas, 'mimo', to_jsonb(cafe_restaurar.mimo),
                               'hallazgo', v_hallazgo),
    'progreso', progreso);
end;
$$;
revoke all on function public.cafe_restaurar(date, integer, smallint[]) from public, anon;
grant execute on function public.cafe_restaurar(date, integer, smallint[]) to authenticated;

-- El libro del taller: lo restaurado, del último al primero (hasta 400), y los hallazgos distintos que se tienen
create or replace function public.cafe_libro_taller()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
begin
  return jsonb_build_object(
    'registro', coalesce((select jsonb_agg(jsonb_build_object('n', t.n, 'libro', t.libro, 'quien', t.quien, 'dia', t.dia_hecho,
                                                              'estrellas', t.estrellas, 'hallazgo', t.hallazgo) order by t.n desc)
                            from (select * from public.cafe_encargos x where x.user_id = me and x.hecho is not null order by x.n desc limit 400) t),
                         '[]'::jsonb),
    'hallazgos', coalesce((select jsonb_agg(distinct x.hallazgo) from public.cafe_encargos x where x.user_id = me and x.hallazgo is not null),
                          '[]'::jsonb));
end;
$$;
revoke all on function public.cafe_libro_taller() from public, anon;
grant execute on function public.cafe_libro_taller() to authenticated;
