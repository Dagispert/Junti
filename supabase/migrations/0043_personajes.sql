-- Junti · 0043 · El personaje de cada persona
--
-- Solo las elecciones (peinado, ropa, colores…), unos cientos de bytes: el
-- modelo 3D lo construye el móvil. Lo ve quien ya puede ver el perfil y solo
-- lo cambia su dueño (políticas de profiles, sin cambios).
alter table public.profiles
  add column if not exists personaje jsonb
  check (personaje is null or (jsonb_typeof(personaje) = 'object' and length(personaje::text) < 1500));
