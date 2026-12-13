-- Código de retirada com 4 números: mais fácil de ler em voz alta e digitar
-- para quem tem pouca familiaridade com o celular (antes: 6 letras/números).
alter table public.reservas
  alter column codigo_retirada set default lpad((floor(random() * 10000))::int::text, 4, '0');
