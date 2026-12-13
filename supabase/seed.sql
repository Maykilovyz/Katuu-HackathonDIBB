-- Dados de demonstração: produtores e ofertas em Belém e ilhas.
-- Os horários são relativos ao momento do `supabase db reset`,
-- então a demo sempre começa com ofertas "frescas".

insert into public.produtores (id, nome, telefone, tipo, comunidade, descricao, lat, lng) values
  ('11111111-0000-0000-0000-000000000001', 'Seu Raimundo', '+5591900000001', 'pescador', 'Ver-o-Peso',
   'Pesca no rio Guamá há 30 anos. Desembarca toda madrugada na Pedra do Peixe.', -1.4526, -48.5036),
  ('11111111-0000-0000-0000-000000000002', 'Dona Socorro', '+5591900000002', 'ribeirinho', 'Ilha do Combu',
   'Açaí batido na hora e cacau da ilha. Atravessa de barco até a Praça Princesa Isabel.', -1.4930, -48.4630),
  ('11111111-0000-0000-0000-000000000003', 'Família Pantoja', '+5591900000003', 'agricultor', 'Santa Bárbara do Pará',
   'Horta familiar: tomate, cheiro-verde, jambu e chicória sem agrotóxico.', -1.2240, -48.2940),
  ('11111111-0000-0000-0000-000000000004', 'Zé do Camarão', '+5591900000004', 'pescador', 'Icoaraci',
   'Camarão regional pescado no matapi, na baía do Guajará.', -1.2990, -48.4800),
  ('11111111-0000-0000-0000-000000000005', 'Dona Benedita', '+5591900000005', 'extrativista', 'Outeiro',
   'Farinha d''água e tucupi feitos na casa de farinha da família.', -1.2770, -48.4650);

insert into public.ofertas
  (produtor_id, produto, categoria, unidade, quantidade, quantidade_disponivel,
   preco_inicial, preco_minimo, origem, colhido_em, ponto_retirada, aceita_entrega, criada_em, expira_em)
values
  ('11111111-0000-0000-0000-000000000001', 'Pescada amarela', 'peixe', 'kg', 12, 12,
   28.00, 16.00, 'rio Guamá', now() - interval '5 hours', 'Pedra do Peixe, Ver-o-Peso', true,
   now() - interval '1 hour', now() + interval '3 hours'),
  ('11111111-0000-0000-0000-000000000001', 'Filhote em postas', 'peixe', 'kg', 6, 6,
   45.00, 30.00, 'baía do Guajará', now() - interval '6 hours', 'Pedra do Peixe, Ver-o-Peso', true,
   now() - interval '30 minutes', now() + interval '5 hours'),
  ('11111111-0000-0000-0000-000000000002', 'Açaí médio', 'acai', 'litro', 20, 20,
   18.00, 10.00, 'Ilha do Combu', now() - interval '2 hours', 'Praça Princesa Isabel (porto)', false,
   now() - interval '2 hours', now() + interval '2 hours'),
  ('11111111-0000-0000-0000-000000000003', 'Tomate maduro', 'verduras', 'kg', 15, 15,
   8.00, 4.00, 'Santa Bárbara do Pará', now() - interval '1 day', 'Feira da 25 de Setembro', true,
   now() - interval '3 hours', now() + interval '6 hours'),
  ('11111111-0000-0000-0000-000000000003', 'Maço de jambu', 'verduras', 'maço', 30, 30,
   5.00, 2.50, 'Santa Bárbara do Pará', now() - interval '10 hours', 'Feira da 25 de Setembro', true,
   now() - interval '1 hour', now() + interval '8 hours'),
  ('11111111-0000-0000-0000-000000000004', 'Camarão regional', 'camarao', 'kg', 8, 8,
   35.00, 22.00, 'baía do Guajará', now() - interval '4 hours', 'Trapiche de Icoaraci', false,
   now() - interval '1 hour', now() + interval '90 minutes'),
  ('11111111-0000-0000-0000-000000000005', 'Farinha d''água', 'farinha', 'kg', 25, 25,
   12.00, 9.00, 'Outeiro', now() - interval '2 days', 'Feira de Outeiro', true,
   now() - interval '4 hours', now() + interval '20 hours'),
  ('11111111-0000-0000-0000-000000000005', 'Tucupi', 'outros', 'litro', 10, 10,
   10.00, 6.00, 'Outeiro', now() - interval '1 day', 'Feira de Outeiro', true,
   now() - interval '2 hours', now() + interval '10 hours');
