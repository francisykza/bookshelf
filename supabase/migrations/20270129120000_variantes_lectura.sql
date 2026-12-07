-- 1.219 · Una economía que reconforte, bloque 3: otras mesitas y otras estanterías para tu rincón de lectura
-- (docs/qa/economia-reconfortante.md §C3). Francisco, 7-12-2026: «Vamos con las variantes de la mesita y la estanteria»; al verlas en
-- dibujo, «Me encantan», pidió una pareja de anime y otra de fantasía, y aprobó las doce con sus precios e hitos: «Sí, constrúyelas».
--  · Doce muebles nuevos, los mismos que FICHAS_LECTURA (src/features/edificio/variantesLectura.js; una prueba lo comprueba). No son
--    de ningún taller: los talleres y sus placas no cambian.
--  · Ocho se venden en el almacén, cada uno a su precio (velador 300, costura 450, kotatsu 500, raíces 500, nogal 600, arco 900,
--    santuario 1000 y bosque 1000). Como lo premium, nunca se rebajan (ni ofertas ni albarán) ni salen en sobres.
--  · Cuatro no se venden, las regalan las obras: el baúl de viaje (primera obra), la librería de cristal emplomado (segunda, además
--    de El maestro y el alumno), La gran librería (tercera) y la mesa de atril (la galería). Llegan envueltas junto a la puerta de tu
--    piso, también a quien ya había hecho esa obra, y entran en tu inventario al abrirlas. Una vez cada una.
-- No cambia ningún dato guardado, ni lo que cuestan o piden las obras, ni los sobres. Necesita la de las colecciones (1.149) y la de
-- la casa que crece (1.204). Re-ejecutable. La aplica Francisco en el SQL Editor. Probada con PGlite
-- (src/features/edificio/__tests__/variantesLectura.rls.test.js).

insert into public.piso_catalogo (id, capa, w, d, sup, tonos, rareza) values
  ('velador-marmol', 'suelo', 2, 1, 0.7, 3, 'raro'),
  ('mesita-costura', 'suelo', 2, 1, 0.7, 3, 'raro'),
  ('baul-viaje', 'suelo', 2, 1, 0.72, 3, 'especial'),
  ('mesa-atril', 'suelo', 2, 1, 0.7, 3, 'especial'),
  ('libreria-nogal', 'suelo', 2, 1, 3.6, 3, 'raro'),
  ('estanteria-arco', 'suelo', 2, 1, 3.4, 3, 'raro'),
  ('libreria-emplomada', 'suelo', 2, 1, 3.42, 3, 'especial'),
  ('gran-libreria', 'suelo', 3, 1, 3.4, 3, 'especial'),
  ('kotatsu', 'suelo', 2, 1, 0.7, 3, 'raro'),
  ('estanteria-santuario', 'suelo', 2, 1, 3.41, 3, 'raro'),
  ('mesa-raices', 'suelo', 2, 1, 0.7, 3, 'raro'),
  ('libreria-bosque', 'suelo', 2, 1, 3.41, 3, 'raro')
on conflict (id) do update set capa = excluded.capa, w = excluded.w, d = excluded.d, sup = excluded.sup, tonos = excluded.tonos, rareza = excluded.rareza;

-- ── Lo que se vende ──

-- Los precios propios: los de la colección premium, como estaban, y las ocho piezas (PIEZAS_LECTURA). Para ellas no se ha decidido
-- ningún precio de suscriptor: es el mismo.
create or replace function public.piso_premium()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_array(
    jsonb_build_object('id', 'chester-terciopelo', 'precio', 600, 'socio', 240),
    jsonb_build_object('id', 'biblioteca-escalera', 'precio', 550, 'socio', 220),
    jsonb_build_object('id', 'candelabro-pie', 'precio', 300, 'socio', 120),
    jsonb_build_object('id', 'globo-celeste', 'precio', 350, 'socio', 140),
    jsonb_build_object('id', 'vidriera-luna', 'precio', 400, 'socio', 160),
    jsonb_build_object('id', 'velador-marmol', 'precio', 300, 'socio', 300),
    jsonb_build_object('id', 'mesita-costura', 'precio', 450, 'socio', 450),
    jsonb_build_object('id', 'libreria-nogal', 'precio', 600, 'socio', 600),
    jsonb_build_object('id', 'estanteria-arco', 'precio', 900, 'socio', 900),
    jsonb_build_object('id', 'kotatsu', 'precio', 500, 'socio', 500),
    jsonb_build_object('id', 'estanteria-santuario', 'precio', 1000, 'socio', 1000),
    jsonb_build_object('id', 'mesa-raices', 'precio', 500, 'socio', 500),
    jsonb_build_object('id', 'libreria-bosque', 'precio', 1000, 'socio', 1000)
  );
$$;
revoke all on function public.piso_premium() from public, anon;
grant execute on function public.piso_premium() to authenticated;

-- Lo que nunca se rebaja ni sale en sobres: los muebles de las habitaciones especiales, como antes, y las ocho piezas (`sinRebajas`
-- en economy.js). Es la función que miran las ofertas, el albarán, los deseados y el sorteo de los sobres.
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
       where t ->> 'id' in ('heroes', 'lumbre', 'invernadero', 'octubre', 'medianoche')
    )), false);
$$;
revoke all on function public.piso_de_habitacion_especial(text) from public, anon;
grant execute on function public.piso_de_habitacion_especial(text) to authenticated;

-- ── Los regalos de las obras ──

create table if not exists public.piso_regalos_obra (
  user_id  uuid not null references auth.users (id) on delete cascade,
  id       text not null check (id in ('baul-viaje', 'mesa-atril', 'libreria-emplomada', 'gran-libreria')),
  envuelto boolean not null default true,
  creado   timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.piso_regalos_obra enable row level security;
revoke all on table public.piso_regalos_obra from anon, authenticated;

-- Tus regalos de las obras: los que esperan envueltos junto a la puerta y los ya abiertos. Al mirar, se entregan los que te tocan
-- por lo que tienes hecho (HITOS_LECTURA), también lo de antes de esta versión.
create or replace function public.piso_mis_regalos_obra()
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
  insert into public.piso_regalos_obra (user_id, id)
  select me, h.id
    from public.piso_cuentas c,
         (values ('baul-viaje', 1, 0), ('mesa-atril', 0, 2), ('libreria-emplomada', 2, 0), ('gran-libreria', 3, 0)) h (id, obras, reformas)
   where c.user_id = me and coalesce(c.obras, 0) >= h.obras and coalesce(c.reformas, 0) >= h.reformas
  on conflict (user_id, id) do nothing;
  return jsonb_build_object(
    'envueltos', coalesce((select jsonb_agg(r.id order by r.creado, array_position(array['baul-viaje', 'mesa-atril', 'libreria-emplomada', 'gran-libreria'], r.id)) from public.piso_regalos_obra r where r.user_id = me and r.envuelto), '[]'::jsonb),
    'abiertos', coalesce((select jsonb_agg(r.id order by r.creado, array_position(array['baul-viaje', 'mesa-atril', 'libreria-emplomada', 'gran-libreria'], r.id)) from public.piso_regalos_obra r where r.user_id = me and not r.envuelto), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.piso_mis_regalos_obra() from public, anon;
grant execute on function public.piso_mis_regalos_obra() to authenticated;

-- Abrir uno: entra en tu inventario (una vez: el paso de envuelto a abierto) y ya se puede colocar
create or replace function public.piso_abrir_regalo_obra(cual text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
begin
  update public.piso_regalos_obra set envuelto = false where user_id = me and id = cual and envuelto;
  if not found then
    raise exception 'No hay ningún regalo así en tu puerta.' using errcode = 'P0001';
  end if;
  perform public.piso_sumar(me, cual, 1);
  return public.piso_mis_regalos_obra() || jsonb_build_object('abierto', cual, 'inventario', public.piso_mi_inventario());
end;
$$;
revoke all on function public.piso_abrir_regalo_obra(text) from public, anon;
grant execute on function public.piso_abrir_regalo_obra(text) to authenticated;
