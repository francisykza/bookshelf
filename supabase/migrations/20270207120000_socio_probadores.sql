-- 1.231 · LiboPremium, fase 1 (Francisco, 8-12-2026, «Sí, el bloque 1»; decisiones en docs/qa/libopremium.md §4): la ficha de
-- LiboPremium y LiboPremium+ solo la ven las cuentas de prueba, sin precios ni pagos.
--
-- Quien está en `socio_probadores` (se añade a mano con `supabase/scripts/socio_probador.sql`, fuera de la app; los correos
-- nunca van al repositorio) ve el aviso, la entrada del Menú y la ficha. Nadie puede añadirse ni leer la lista desde la app.
-- No toca `piso_es_suscriptor()`: sigue diciendo que no a todo el mundo, y ningún precio cambia.

create table if not exists public.socio_probadores (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  creado   timestamptz not null default now()
);
alter table public.socio_probadores enable row level security;
revoke all on table public.socio_probadores from anon, authenticated;

-- ¿Prueba LiboPremium quien llama?
create or replace function public.socio_soy_probador()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.socio_probadores p where p.user_id = auth.uid());
$$;
revoke all on function public.socio_soy_probador() from public, anon;
grant execute on function public.socio_soy_probador() to authenticated;
