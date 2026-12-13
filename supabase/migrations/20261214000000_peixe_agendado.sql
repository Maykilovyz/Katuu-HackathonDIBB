-- =====================================================================
-- Peixe agendado (venda principal da Katuu)
-- O pescador agenda o peixe inteiro, no gelo, para a coleta de amanhã
-- na Pedra do Peixe (Ver-o-Peso). O comprador reserva com peso e preço
-- ESTIMADOS e só paga depois que o lote é conferido na coleta (peso real).
-- Comissão Katuu: 10% paga por quem compra, por cima do preço combinado
-- com o pescador. Entrega só numa rota, com taxa; no começo, retirada.
-- O "Fecha o Dia" (tabela ofertas) continua como função de resgate.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.status_agendamento as enum ('aberto', 'fechado', 'cancelado');
create type public.status_reserva_agendada as enum ('reservada', 'conferida', 'paga', 'retirada', 'cancelada');

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------

-- Espécies vendidas inteiras. O peso é o de UM peixe inteiro (estimado),
-- para o comprador ter noção de quantos peixes vêm num lote.
create table public.especies (
  id           uuid primary key default gen_random_uuid(),
  nome         text not null unique check (char_length(nome) between 2 and 60),
  peso_min_kg  numeric(6, 2) check (peso_min_kg > 0),
  peso_max_kg  numeric(6, 2) check (peso_max_kg > 0),
  em_defeso    boolean not null default false,   -- true bloqueia novas reservas
  observacao   text,
  ordem        smallint not null default 0,      -- ordem de exibição
  constraint peso_min_ate_max check (peso_min_kg is null or peso_max_kg is null or peso_min_kg <= peso_max_kg)
);

-- Rotas de entrega (com taxa). Fora da rota, só retirada.
create table public.rotas (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null,
  bairros         text[] not null,
  janela_entrega  text not null,                 -- ex: "8h às 11h"
  taxa_entrega    numeric(10, 2) not null check (taxa_entrega >= 0),
  ativa           boolean not null default true
);

-- Peixe agendado pelo pescador para um dia de coleta.
create table public.agendamentos (
  id                       uuid primary key default gen_random_uuid(),
  produtor_id              uuid not null references public.produtores (id) on delete cascade,
  especie_id               uuid not null references public.especies (id),
  dia_coleta               date not null,
  coleta_inicio            time not null default '06:00',
  coleta_fim               time not null default '09:00',
  quantidade_prevista_kg   numeric(10, 2) not null check (quantidade_prevista_kg > 0),
  quantidade_reservada_kg  numeric(10, 2) not null default 0,
  preco_kg                 numeric(10, 2) not null check (preco_kg > 0),  -- o que o pescador recebe por kg
  origem                   text,                                          -- ex: "rio Guamá"
  ponto_retirada           text not null default 'Pedra do Peixe, Ver-o-Peso',
  aceita_entrega           boolean not null default false,
  rota_id                  uuid references public.rotas (id),
  status                   public.status_agendamento not null default 'aberto',
  criado_em                timestamptz not null default now(),
  constraint reservada_ate_prevista check (quantidade_reservada_kg >= 0 and quantidade_reservada_kg <= quantidade_prevista_kg),
  constraint coleta_fim_depois_do_inicio check (coleta_fim > coleta_inicio)
);
create index agendamentos_status_dia_idx on public.agendamentos (status, dia_coleta);
create index agendamentos_produtor_idx on public.agendamentos (produtor_id);

-- Reserva de peixe agendado. Criada e alterada só pelas funções abaixo.
create table public.reservas_agendadas (
  id                uuid primary key default gen_random_uuid(),
  agendamento_id    uuid not null references public.agendamentos (id) on delete cascade,
  cliente_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cliente_nome      text not null,
  cliente_telefone  text not null,
  quantidade_kg     numeric(10, 2) not null check (quantidade_kg > 0),   -- peso estimado reservado
  preco_kg          numeric(10, 2) not null,                             -- travado na hora da reserva
  taxa_pct          numeric(4, 3) not null default 0.10 check (taxa_pct >= 0 and taxa_pct < 1),
  entrega           public.forma_entrega not null default 'retirada',
  endereco_entrega  text,
  rota_id           uuid references public.rotas (id),
  taxa_entrega      numeric(10, 2) not null default 0,
  total_estimado    numeric(10, 2) not null,
  -- preenchidos na conferência do lote (peso real)
  peso_real_kg      numeric(10, 2),
  valor_produto     numeric(10, 2),   -- vai para o pescador
  valor_taxa        numeric(10, 2),   -- comissão Katuu
  total             numeric(10, 2),   -- o que o comprador paga no Pix
  status            public.status_reserva_agendada not null default 'reservada',
  codigo_retirada   text not null default lpad((floor(random() * 10000))::int::text, 4, '0'),
  criada_em         timestamptz not null default now(),
  conferida_em      timestamptz,
  paga_em           timestamptz
);
create index reservas_agendadas_agendamento_idx on public.reservas_agendadas (agendamento_id);
create index reservas_agendadas_cliente_idx on public.reservas_agendadas (cliente_id);

-- ---------------------------------------------------------------------
-- Reserva atômica: trava o agendamento, confere tudo e soma o reservado.
-- Mesma conta de web/src/lib/agendamento.ts (valoresEstimados).
-- ---------------------------------------------------------------------
create or replace function public.reservar_agendado(
  p_agendamento_id uuid,
  p_quantidade_kg numeric,
  p_nome text,
  p_telefone text,
  p_entrega public.forma_entrega default 'retirada',
  p_endereco text default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ag          public.agendamentos;
  v_forma       public.forma_entrega := coalesce(p_entrega, 'retirada');
  v_especie     public.especies;
  v_rota        public.rotas;
  v_qtd         numeric;
  v_disponivel  numeric;
  v_taxa_pct    numeric := 0.10;
  v_produto     numeric;
  v_taxa        numeric;
  v_entrega     numeric := 0;
  v_rota_id     uuid := null;
  v_endereco    text := null;
  v_id          uuid;
begin
  if auth.uid() is null then
    raise exception 'É preciso entrar no app para reservar';
  end if;

  select * into v_ag from public.agendamentos where id = p_agendamento_id for update;
  if not found then
    raise exception 'Esse peixe não está mais na lista';
  end if;
  if v_ag.status <> 'aberto' then
    raise exception 'As reservas para esse peixe já fecharam';
  end if;
  if v_ag.dia_coleta < (now() at time zone 'America/Belem')::date then
    raise exception 'O dia da coleta já passou';
  end if;

  select * into v_especie from public.especies where id = v_ag.especie_id;
  if v_especie.em_defeso then
    raise exception 'Essa espécie está no defeso. A reserva fica bloqueada.';
  end if;

  v_qtd := round(p_quantidade_kg, 2);
  if v_qtd is null or v_qtd <= 0 then
    raise exception 'Informe quantos quilos quer reservar';
  end if;
  v_disponivel := v_ag.quantidade_prevista_kg - v_ag.quantidade_reservada_kg;
  if v_disponivel <= 0 then
    raise exception 'Esse peixe já foi todo reservado';
  end if;
  if v_qtd > v_disponivel then
    raise exception 'Só restam % kg para reservar', replace(trim_scale(v_disponivel)::text, '.', ',');
  end if;

  if char_length(regexp_replace(coalesce(p_nome, ''), '[^[:alpha:]]', '', 'g')) < 2 then
    raise exception 'Informe seu nome';
  end if;
  if char_length(regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g')) < 10 then
    raise exception 'Informe seu telefone com DDD';
  end if;

  if v_forma = 'entrega' then
    if not v_ag.aceita_entrega then
      raise exception 'Esse pescador não faz entrega. Escolha retirar.';
    end if;
    select * into v_rota from public.rotas where id = v_ag.rota_id;
    if not found or not v_rota.ativa then
      raise exception 'A entrega não está funcionando agora. Escolha retirar.';
    end if;
    if coalesce(trim(p_endereco), '') = '' then
      raise exception 'Informe o endereço da entrega';
    end if;
    v_entrega  := v_rota.taxa_entrega;
    v_rota_id  := v_rota.id;
    v_endereco := trim(p_endereco);
  end if;

  v_produto := round(v_qtd * v_ag.preco_kg, 2);
  v_taxa    := round(v_produto * v_taxa_pct, 2);

  insert into public.reservas_agendadas (
    agendamento_id, cliente_id, cliente_nome, cliente_telefone, quantidade_kg, preco_kg,
    taxa_pct, entrega, endereco_entrega, rota_id, taxa_entrega, total_estimado)
  values (
    v_ag.id, auth.uid(), trim(p_nome), trim(p_telefone), v_qtd, v_ag.preco_kg,
    v_taxa_pct, v_forma, v_endereco, v_rota_id, v_entrega, v_produto + v_taxa + v_entrega)
  returning id into v_id;

  update public.agendamentos
     set quantidade_reservada_kg = quantidade_reservada_kg + v_qtd
   where id = v_ag.id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- SÓ PARA DEMONSTRAÇÃO. Na operação real quem confere o lote é o agente
-- de campo, na coleta (tela futura /agente), pesando o peixe de verdade.
-- Aqui o próprio comprador "simula" a conferência: o peso real sai 5%
-- menor que o reservado, para mostrar que o valor final muda.
-- ---------------------------------------------------------------------
create or replace function public.demo_conferir_lote(p_reserva_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_res      public.reservas_agendadas;
  v_peso     numeric;
  v_produto  numeric;
  v_taxa     numeric;
begin
  select * into v_res from public.reservas_agendadas
   where id = p_reserva_id and cliente_id = auth.uid()
   for update;
  if not found then
    raise exception 'Reserva não encontrada';
  end if;
  if v_res.status = 'cancelada' then
    raise exception 'Essa reserva foi cancelada';
  end if;
  if v_res.status <> 'reservada' then
    raise exception 'Esse lote já foi conferido';
  end if;

  v_peso    := round(v_res.quantidade_kg * 0.95, 2);
  v_produto := round(v_peso * v_res.preco_kg, 2);
  v_taxa    := round(v_produto * v_res.taxa_pct, 2);

  update public.reservas_agendadas
     set peso_real_kg  = v_peso,
         valor_produto = v_produto,
         valor_taxa    = v_taxa,
         total         = v_produto + v_taxa + v_res.taxa_entrega,
         status        = 'conferida',
         conferida_em  = now()
   where id = v_res.id;
end;
$$;

-- Pix simulado no protótipo: o comprador confirma o pagamento.
-- O pagamento só abre depois da conferência (valor já com o peso real).
create or replace function public.confirmar_pagamento_agendado(p_reserva_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_res public.reservas_agendadas;
begin
  select * into v_res from public.reservas_agendadas
   where id = p_reserva_id and cliente_id = auth.uid()
   for update;
  if not found then
    raise exception 'Reserva não encontrada';
  end if;
  if v_res.status in ('paga', 'retirada') then
    raise exception 'Essa reserva já está paga';
  end if;
  if v_res.status = 'cancelada' then
    raise exception 'Essa reserva foi cancelada';
  end if;
  if v_res.status <> 'conferida' then
    raise exception 'O pagamento só abre depois que o lote é conferido.';
  end if;

  update public.reservas_agendadas
     set status = 'paga', paga_em = now()
   where id = v_res.id;
end;
$$;

-- Cancelamento (antes de pagar) devolve os quilos ao agendamento.
create or replace function public.cancelar_reserva_agendada(p_reserva_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_res public.reservas_agendadas;
begin
  select * into v_res from public.reservas_agendadas
   where id = p_reserva_id and cliente_id = auth.uid()
   for update;
  if not found then
    raise exception 'Reserva não encontrada';
  end if;
  if v_res.status not in ('reservada', 'conferida') then
    raise exception 'Essa reserva não pode mais ser cancelada';
  end if;

  update public.reservas_agendadas
     set status = 'cancelada'
   where id = v_res.id;

  update public.agendamentos
     set quantidade_reservada_kg = greatest(0, quantidade_reservada_kg - v_res.quantidade_kg)
   where id = v_res.agendamento_id;
end;
$$;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.especies           enable row level security;
alter table public.rotas              enable row level security;
alter table public.agendamentos       enable row level security;
alter table public.reservas_agendadas enable row level security;

create policy "espécies visíveis a todos" on public.especies
  for select using (true);
create policy "rotas visíveis a todas" on public.rotas
  for select using (true);
create policy "agendamentos visíveis a todos" on public.agendamentos
  for select using (true);

-- Reservas agendadas: sem insert/update direto (só pelas funções);
-- visíveis ao comprador e ao pescador dono do agendamento.
create policy "cliente vê as suas reservas agendadas" on public.reservas_agendadas
  for select to authenticated using (cliente_id = (select auth.uid()));
create policy "produtor vê reservas dos seus agendamentos" on public.reservas_agendadas
  for select to authenticated using (
    exists (select 1 from public.agendamentos a join public.produtores p on p.id = a.produtor_id
            where a.id = agendamento_id and p.user_id = (select auth.uid())));

-- ---------------------------------------------------------------------
-- Permissões das funções
-- ---------------------------------------------------------------------
revoke execute on function public.reservar_agendado, public.demo_conferir_lote,
  public.confirmar_pagamento_agendado, public.cancelar_reserva_agendada from public, anon;
grant execute on function public.reservar_agendado, public.demo_conferir_lote,
  public.confirmar_pagamento_agendado, public.cancelar_reserva_agendada to authenticated;

-- ---------------------------------------------------------------------
-- Realtime: lista de agendados e reservas atualizam ao vivo
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.agendamentos, public.reservas_agendadas;
