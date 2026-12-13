-- 1.248.0 · «Mejoras del local» (Francisco, 13-12-2026, «Sí, constrúyelo como lo propones»; SPEC §248): cuatro piezas de la barra que
-- se mejoran con granos, tres niveles cada una y para siempre. Cifras aprobadas:
-- - Tetera de Cobre (60 / 120 / 220): infusionar y agitar cuesta un 15 % menos por nivel. Solo en la app.
-- - Espumador de Latón (55 / 85 / 180): la Zona Dorada, un 20 % más ancha por nivel. Solo en la app.
-- - Sello de Lacre Real (70 / 130 / 240): +2 granos por nivel si el cliente se lleva uno de tus leídos (los del catálogo, no).
-- - Molinillo Artesanal (60 / 110 / 200): +2 granos por nivel en cada taza servida.
-- El sello y el molinillo los paga el servidor en `cafe_despachar`, aparte de la base: «Buena mano» no los multiplica. Ni reputación,
-- ni estrellas, ni tickets. El influencer va aparte (`cafe_influencer_entregar` no cambia). Nada se borra.

alter table public.cafe_locales add column if not exists tetera_cobre smallint not null default 0 check (tetera_cobre between 0 and 3);
alter table public.cafe_locales add column if not exists espumador_laton smallint not null default 0 check (espumador_laton between 0 and 3);
alter table public.cafe_locales add column if not exists sello_lacre smallint not null default 0 check (sello_lacre between 0 and 3);
alter table public.cafe_locales add column if not exists molinillo_artesanal smallint not null default 0 check (molinillo_artesanal between 0 and 3);
-- Lo que sumaron el sello y el molinillo en cada servicio (6 + 6 como mucho)
alter table public.cafe_servicios add column if not exists equipo smallint not null default 0 check (equipo between 0 and 12);

-- Lo que cuesta cada nivel (null: no existe)
create or replace function public.cafe_equipo_precio(mejora text, nivel integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case mejora
           when 'tetera_cobre' then case nivel when 1 then 60 when 2 then 120 when 3 then 220 end
           when 'espumador_laton' then case nivel when 1 then 55 when 2 then 85 when 3 then 180 end
           when 'sello_lacre' then case nivel when 1 then 70 when 2 then 130 when 3 then 240 end
           when 'molinillo_artesanal' then case nivel when 1 then 60 when 2 then 110 when 3 then 200 end
         end;
$$;
revoke all on function public.cafe_equipo_precio(text, integer) from public, anon, authenticated;

-- El café, para la app (de 20261224120000_cafe_pilar.sql), con los niveles de las cuatro piezas
create or replace function public.cafe_json(uid uuid)
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'nombre', l.nombre, 'nivel', l.nivel, 'reputacion', l.reputacion, 'granos', l.granos, 'plano', l.plano,
    'inaugurado', l.inaugurado is not null, 'escaparate', l.escaparate,
    'tostadero', jsonb_build_object('tazas', l.tazas, 'saco_dia', l.saco_dia),
    'espera', l.reputacion_espera,
    'fotos', coalesce((select jsonb_agg(i.nivel order by i.nivel) from public.cafe_influencers i where i.user_id = uid and i.viral), '[]'::jsonb),
    'dominio', coalesce((
      select jsonb_object_agg(t.k, t.n)
        from (select v.k, count(*)::integer as n
                from public.cafe_servicios s
               cross join lateral (values (s.receta[1]),
                                          (case when s.receta[2] = 'casa' then 'grano:casa' end),
                                          (case when s.receta[4] in ('nata', 'vainilla', 'brulee') then 'toque:' || s.receta[4] end)) v(k)
               where s.user_id = uid and s.estrellas >= 2 and v.k is not null
               group by v.k) t), '{}'::jsonb),
    'inventario', coalesce((select jsonb_object_agg(v.mueble, v.copias) from public.cafe_inventario v where v.user_id = uid and v.copias > 0), '{}'::jsonb),
    'pilar', public.cafe_pilar_json(uid),
    'equipo', jsonb_build_object('tetera_cobre', l.tetera_cobre, 'espumador_laton', l.espumador_laton,
                                 'sello_lacre', l.sello_lacre, 'molinillo_artesanal', l.molinillo_artesanal))
  from public.cafe_locales l where l.user_id = uid;
$$;
revoke all on function public.cafe_json(uuid) from public, anon, authenticated;

-- Comprar el nivel siguiente de una pieza. `nivel` es el que se espera alcanzar: un doble toque (o dos pantallas) no compra dos
create or replace function public.cafe_equipo_mejorar(mejora text, nivel integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  l public.cafe_locales;
  ahora integer;
  precio integer;
begin
  select * into l from public.cafe_locales x where x.user_id = me for update;
  if l.user_id is null or l.inaugurado is null then
    raise exception 'cafe:cerrado' using errcode = 'P0001';
  end if;
  ahora := case mejora when 'tetera_cobre' then l.tetera_cobre when 'espumador_laton' then l.espumador_laton
                       when 'sello_lacre' then l.sello_lacre when 'molinillo_artesanal' then l.molinillo_artesanal end;
  precio := public.cafe_equipo_precio(mejora, nivel);
  if ahora is null or precio is null or nivel <> ahora + 1 then
    raise exception 'cafe:equipo' using errcode = 'P0001';
  end if;
  if l.granos < precio then
    raise exception 'cafe:granos' using errcode = 'P0001';
  end if;
  update public.cafe_locales x
     set granos = x.granos - precio, actualizado = now(),
         tetera_cobre = x.tetera_cobre + (mejora = 'tetera_cobre')::integer,
         espumador_laton = x.espumador_laton + (mejora = 'espumador_laton')::integer,
         sello_lacre = x.sello_lacre + (mejora = 'sello_lacre')::integer,
         molinillo_artesanal = x.molinillo_artesanal + (mejora = 'molinillo_artesanal')::integer
   where x.user_id = me;
  return jsonb_build_object('cafe', public.cafe_json(me));
end;
$$;
revoke all on function public.cafe_equipo_mejorar(text, integer) from public, anon;
grant execute on function public.cafe_equipo_mejorar(text, integer) to authenticated;

-- Servir (de 20270213120000_cafe_ritmo.sql), con lo que suman el sello y el molinillo
create or replace function public.cafe_despachar(dia date, cliente integer, receta text[], libro text default null, libro_ok boolean[] default null, al_punto integer default 0)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := public.piso_yo();
  l public.cafe_locales;
  r jsonb;
  dado jsonb;
  base integer;
  racha integer;
  extra_punto integer := 2 * least(2, greatest(0, coalesce(al_punto, 0)));
  mano integer := 0;
  por_molinillo integer := 0;
  por_sello integer := 0;
  suma integer;
begin
  r := public.cafe_entregar(dia, cliente, receta, libro, libro_ok);
  dado := r -> 'dado';
  select * into l from public.cafe_locales x where x.user_id = me;
  -- La base: lo que paga la taza, sin el libro ni el tueste
  base := (dado ->> 'granos')::integer - (dado ->> 'extra')::integer - (dado ->> 'bono_granos')::integer;
  racha := public.cafe_racha(me, dia);
  if racha >= 3 then
    mano := ceil(base * 0.5)::integer;
  end if;
  por_molinillo := 2 * l.molinillo_artesanal;
  if coalesce((dado ->> 'llevado')::boolean, false) and libro not like 'cat:%' then
    por_sello := 2 * l.sello_lacre;
  end if;
  suma := extra_punto + mano + por_molinillo + por_sello;
  if suma > 0 then
    update public.cafe_servicios s
       set granos = s.granos + suma, propina = extra_punto, buena_mano = mano, equipo = por_molinillo + por_sello
     where s.user_id = me and s.dia = cafe_despachar.dia and s.cliente = cafe_despachar.cliente;
    update public.cafe_locales x set granos = least(100000, x.granos + suma), actualizado = now() where x.user_id = me;
  end if;
  return r || jsonb_build_object('cafe', public.cafe_json(me),
    'dado', dado || jsonb_build_object('granos', (dado ->> 'granos')::integer + suma, 'base', base, 'propina', extra_punto, 'buena_mano', mano, 'racha', racha,
      'molinillo', por_molinillo, 'sello', por_sello));
end;
$$;
revoke all on function public.cafe_despachar(date, integer, text[], text, boolean[], integer) from public, anon;
grant execute on function public.cafe_despachar(date, integer, text[], text, boolean[], integer) to authenticated;
