-- Foto de catálogo de cada espécie (foto ilustrativa, não é do lote).
-- Os arquivos ficam em web/public/peixes/ e os créditos em docs/creditos-das-fotos.md.
alter table public.especies add column foto_url text;
