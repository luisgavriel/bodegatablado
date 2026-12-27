-- Versión alemana: traducción de la nota de cata y de las notas de cada
-- vino. La rellena la función traducir al guardar. Aplicado el 2026-12-27.
alter table public.vinos add column if not exists cata_de text, add column if not exists notas_de text;
