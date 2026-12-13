-- Dados de demonstração da Katuu: só peixe inteiro, in natura, no gelo,
-- com base no Ver-o-Peso (Belém). Pessoas, telefones e valores são
-- FICTÍCIOS. Datas e horários são relativos ao momento do
-- `supabase db reset`, então a demo sempre começa "fresca".

-- ---------------------------------------------------------------------
-- Pescadores e ribeirinhos (ids fixos: a vitrine demo depende deles)
-- ---------------------------------------------------------------------
insert into public.produtores (id, nome, telefone, tipo, comunidade, descricao, lat, lng) values
  ('11111111-0000-0000-0000-000000000001', 'Seu Raimundo', '+5591900000001', 'pescador', 'Ver-o-Peso',
   'Pesca no rio Guamá há 30 anos. Desembarca toda madrugada na Pedra do Peixe.', -1.4526, -48.5036),
  ('11111111-0000-0000-0000-000000000002', 'Dona Socorro', '+5591900000002', 'ribeirinho', 'Ilha do Combu',
   'Pesca de malhadeira no furo do Combu e atravessa de barco até o Ver-o-Peso.', -1.4930, -48.4630),
  ('11111111-0000-0000-0000-000000000003', 'Seu Manoel', '+5591900000003', 'pescador', 'Mosqueiro',
   'Pescador artesanal da baía do Marajó. Traz o peixe inteiro no gelo, na caixa de isopor.', -1.1650, -48.4700),
  ('11111111-0000-0000-0000-000000000004', 'Seu Zeca', '+5591900000004', 'pescador', 'Icoaraci',
   'Pesca de rede na baía do Guajará e desembarca no trapiche de Icoaraci.', -1.2990, -48.4800),
  ('11111111-0000-0000-0000-000000000005', 'Dona Lúcia', '+5591900000005', 'ribeirinho', 'Outeiro',
   'Pesca com a família nos furos de Outeiro. Peixe inteiro, limpo e no gelo.', -1.2770, -48.4650);

-- ---------------------------------------------------------------------
-- Espécies (valores de demonstração, a conferir)
-- Peso = de UM peixe inteiro, estimado.
-- ---------------------------------------------------------------------
insert into public.especies (id, nome, peso_min_kg, peso_max_kg, em_defeso, observacao, ordem, foto_url) values
  ('22222222-0000-0000-0000-000000000001', 'Pescada amarela', 1.50, 3.00, false,
   'Conferir o defeso na portaria vigente antes de abrir reservas.', 1, '/peixes/pescada-amarela.jpg'),
  ('22222222-0000-0000-0000-000000000002', 'Tambaqui', 2.00, 3.00, false,
   'Conferir o defeso na portaria vigente antes de abrir reservas.', 2, '/peixes/tambaqui.jpg'),
  ('22222222-0000-0000-0000-000000000003', 'Dourada', 4.00, 8.00, false,
   'Conferir o defeso na portaria vigente antes de abrir reservas.', 3, '/peixes/dourada.jpg');

-- ---------------------------------------------------------------------
-- Rota de entrega (taxa_entrega: valor de teste)
-- ---------------------------------------------------------------------
insert into public.rotas (id, nome, bairros, janela_entrega, taxa_entrega, ativa) values
  ('33333333-0000-0000-0000-000000000001', 'Rota Centro',
   array['Cidade Velha', 'Campina', 'Reduto', 'Umarizal', 'Nazaré'], '8h às 11h', 8.00, true);

-- ---------------------------------------------------------------------
-- Peixe agendado: 5 para amanhã e 2 para depois de amanhã (hora de Belém).
-- Preço/kg = o que o pescador recebe (valores de demonstração).
-- ---------------------------------------------------------------------
insert into public.agendamentos
  (id, produtor_id, especie_id, dia_coleta, coleta_inicio, coleta_fim,
   quantidade_prevista_kg, preco_kg, origem, aceita_entrega, rota_id)
values
  -- amanhã
  ('44444444-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001',
   (now() at time zone 'America/Belem')::date + 1, '06:00', '09:00',
   40, 13.00, 'rio Guamá', true, '33333333-0000-0000-0000-000000000001'),
  ('44444444-0000-0000-0000-000000000002', '11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000002',
   (now() at time zone 'America/Belem')::date + 1, '06:00', '09:00',
   30, 16.00, 'furo do Combu', false, null),
  ('44444444-0000-0000-0000-000000000003', '11111111-0000-0000-0000-000000000004', '22222222-0000-0000-0000-000000000003',
   (now() at time zone 'America/Belem')::date + 1, '06:00', '09:00',
   50, 20.00, 'baía do Guajará', true, '33333333-0000-0000-0000-000000000001'),
  ('44444444-0000-0000-0000-000000000004', '11111111-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000001',
   (now() at time zone 'America/Belem')::date + 1, '06:00', '09:00',
   25, 13.00, 'baía do Marajó', false, null),
  ('44444444-0000-0000-0000-000000000005', '11111111-0000-0000-0000-000000000005', '22222222-0000-0000-0000-000000000002',
   (now() at time zone 'America/Belem')::date + 1, '06:00', '09:00',
   20, 16.00, 'rio Maguari', true, '33333333-0000-0000-0000-000000000001'),
  -- depois de amanhã
  ('44444444-0000-0000-0000-000000000006', '11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000003',
   (now() at time zone 'America/Belem')::date + 2, '06:00', '09:00',
   60, 20.00, 'rio Guamá', true, '33333333-0000-0000-0000-000000000001'),
  ('44444444-0000-0000-0000-000000000007', '11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000001',
   (now() at time zone 'America/Belem')::date + 2, '06:00', '09:00',
   35, 13.00, 'furo do Combu', false, null);

-- ---------------------------------------------------------------------
-- Fecha o Dia (resgate): sobra de peixe inteiro com preço caindo.
-- Vencem entre 1h30 e 6h depois do reset.
-- ---------------------------------------------------------------------
insert into public.ofertas
  (produtor_id, produto, categoria, unidade, quantidade, quantidade_disponivel,
   preco_inicial, preco_minimo, origem, colhido_em, ponto_retirada, aceita_entrega, criada_em, expira_em)
values
  ('11111111-0000-0000-0000-000000000001', 'Pescada amarela inteira', 'peixe', 'kg', 12, 12,
   18.00, 11.00, 'rio Guamá', now() - interval '5 hours', 'Pedra do Peixe, Ver-o-Peso', true,
   now() - interval '1 hour', now() + interval '3 hours'),
  ('11111111-0000-0000-0000-000000000002', 'Pratiqueira', 'peixe', 'kg', 8, 8,
   12.00, 7.00, 'furo do Combu', now() - interval '4 hours', 'Pedra do Peixe, Ver-o-Peso', false,
   now() - interval '2 hours', now() + interval '2 hours'),
  ('11111111-0000-0000-0000-000000000004', 'Dourada inteira', 'peixe', 'kg', 15, 15,
   28.00, 18.00, 'baía do Guajará', now() - interval '6 hours', 'Pedra do Peixe, Ver-o-Peso', true,
   now() - interval '1 hour', now() + interval '90 minutes'),
  ('11111111-0000-0000-0000-000000000003', 'Pescada amarela inteira', 'peixe', 'kg', 10, 10,
   18.00, 11.00, 'baía do Marajó', now() - interval '5 hours', 'Pedra do Peixe, Ver-o-Peso', false,
   now() - interval '30 minutes', now() + interval '4 hours'),
  ('11111111-0000-0000-0000-000000000005', 'Tambaqui inteiro', 'peixe', 'kg', 10, 10,
   22.00, 14.00, 'rio Maguari', now() - interval '3 hours', 'Pedra do Peixe, Ver-o-Peso', true,
   now() - interval '3 hours', now() + interval '6 hours');

-- Fotos ilustrativas do catálogo nas ofertas de demonstração (créditos em docs/creditos-das-fotos.md)
update public.ofertas set foto_url = case
    when produto ilike 'pescada%' then '/peixes/pescada-amarela.jpg'
    when produto ilike 'tambaqui%' then '/peixes/tambaqui.jpg'
    when produto ilike 'dourada%' then '/peixes/dourada.jpg'
    when produto ilike 'pratiqueira%' then '/peixes/pratiqueira.jpg'
  end
 where produtor_id::text like '11111111-0000-0000-0000-%';

-- ---------------------------------------------------------------------
-- Área do pescador (demonstração): histórico do Seu Raimundo
-- Espelha as telas do app do pescador: 1 pedido para amanhã (20 kg a
-- R$ 13/kg = R$ 260 a receber) e 3 entregas pagas no mês (R$ 412).
-- Compradores fictícios, só no banco local. O e-mail usa o domínio
-- reservado .invalid, para nunca chegar a ninguém.
-- ---------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at,
                        raw_app_meta_data, raw_user_meta_data)
values
  ('55555555-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'comprador-demo-1@katuu.invalid', now(), now(),
   '{"provider":"email","providers":["email"]}', '{}');

-- Viagens já feitas (fechadas: a renovação da agenda demo não mexe nelas)
insert into public.agendamentos
  (id, produtor_id, especie_id, dia_coleta, coleta_inicio, coleta_fim,
   quantidade_prevista_kg, quantidade_reservada_kg, preco_kg, origem, aceita_entrega, rota_id, status)
values
  ('44444444-0000-0000-0000-000000000101', '11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001',
   (now() at time zone 'America/Belem')::date - 16, '06:00', '09:00', 30, 12, 13.00, 'rio Guamá', false, null, 'fechado'),
  ('44444444-0000-0000-0000-000000000102', '11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000002',
   (now() at time zone 'America/Belem')::date - 9, '06:00', '09:00', 20, 8, 16.00, 'rio Guamá', false, null, 'fechado'),
  ('44444444-0000-0000-0000-000000000103', '11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000002',
   (now() at time zone 'America/Belem')::date - 2, '06:00', '09:00', 20, 8, 16.00, 'rio Guamá', false, null, 'fechado');

insert into public.reservas_agendadas
  (id, agendamento_id, cliente_id, cliente_nome, cliente_telefone, quantidade_kg, preco_kg,
   total_estimado, peso_real_kg, valor_produto, valor_taxa, total, status, criada_em, conferida_em, paga_em)
values
  ('66666666-0000-0000-0000-000000000101', '44444444-0000-0000-0000-000000000101', '55555555-0000-0000-0000-000000000001',
   'Restaurante Exemplo', '91900000001', 12, 13.00, 171.60, 12, 156.00, 15.60, 171.60, 'retirada',
   now() - interval '17 days', now() - interval '16 days', now() - interval '16 days'),
  ('66666666-0000-0000-0000-000000000102', '44444444-0000-0000-0000-000000000102', '55555555-0000-0000-0000-000000000001',
   'Restaurante Exemplo', '91900000001', 8, 16.00, 140.80, 8, 128.00, 12.80, 140.80, 'retirada',
   now() - interval '10 days', now() - interval '9 days', now() - interval '9 days'),
  ('66666666-0000-0000-0000-000000000103', '44444444-0000-0000-0000-000000000103', '55555555-0000-0000-0000-000000000001',
   'Restaurante Exemplo', '91900000001', 8, 16.00, 140.80, 8, 128.00, 12.80, 140.80, 'retirada',
   now() - interval '3 days', now() - interval '2 days', now() - interval '2 days');

-- Pedido de amanhã: 20 kg de pescada amarela do agendamento aberto do Seu Raimundo
insert into public.reservas_agendadas
  (id, agendamento_id, cliente_id, cliente_nome, cliente_telefone, quantidade_kg, preco_kg, total_estimado, status)
values
  ('66666666-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000001', '55555555-0000-0000-0000-000000000001',
   'Restaurante Exemplo', '91900000001', 20, 13.00, 286.00, 'reservada');
update public.agendamentos set quantidade_reservada_kg = quantidade_reservada_kg + 20
 where id = '44444444-0000-0000-0000-000000000001';
