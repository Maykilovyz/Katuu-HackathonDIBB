-- =====================================================================
-- Área do pescador (demonstração)
-- Funções security definer executáveis por anon e authenticated,
-- restritas aos produtores de demonstração (id 11111111-0000-0000-0000-%).
-- =====================================================================

-- Novas colunas opcionais para confirmação do pescador e adiantamento simulado
alter table public.reservas_agendadas
  add column if not exists confirmada_pescador_em timestamptz,
  add column if not exists adiantamento_valor numeric(10, 2)
    check (adiantamento_valor is null or (adiantamento_valor > 0 and adiantamento_valor <= 100)),
  add column if not exists adiantamento_em timestamptz;

-- ---------------------------------------------------------------------
-- Painel do pescador de demonstração:
-- nome, pedidos de amanhã, reservas dos seus agendamentos,
-- saldo disponível e a receber (sem taxa da Katuu), entradas 30 dias
-- e próximo agendamento.
-- ---------------------------------------------------------------------
create or replace function public.demo_painel_pescador(p_produtor_id uuid)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_produtor          public.produtores;
  v_hoje              date := (now() at time zone 'America/Belem')::date;
  v_amanha            date := v_hoje + 1;
  v_pedidos_amanha    integer := 0;
  v_saldo_disponivel  numeric(10, 2) := 0;
  v_saldo_a_receber   numeric(10, 2) := 0;
  v_reservas          json := '[]'::json;
  v_entradas          json := '[]'::json;
  v_proximo           json := null;
begin
  if p_produtor_id is null or p_produtor_id::text not like '11111111-0000-0000-0000-%' then
    raise exception 'Acesso permitido apenas para pescadores de demonstração';
  end if;

  select * into v_produtor
    from public.produtores
   where id = p_produtor_id;

  if not found then
    raise exception 'Pescador de demonstração não encontrado';
  end if;

  -- Contagem de pedidos para amanhã e saldos (valor do pescador, sem taxa Katuu)
  select
    count(*) filter (where a.dia_coleta = v_amanha and r.status <> 'cancelada')::int,
    coalesce(sum(coalesce(r.valor_produto, round(r.quantidade_kg * r.preco_kg, 2)))
      filter (where r.status in ('paga', 'retirada')), 0)::numeric(10, 2),
    coalesce(sum(coalesce(r.valor_produto, round(r.quantidade_kg * r.preco_kg, 2)))
      filter (where r.status in ('reservada', 'conferida')), 0)::numeric(10, 2)
    into v_pedidos_amanha, v_saldo_disponivel, v_saldo_a_receber
    from public.reservas_agendadas r
    join public.agendamentos a on a.id = r.agendamento_id
   where a.produtor_id = p_produtor_id;

  -- Reservas agendadas nos agendamentos deste pescador
  select coalesce(
    json_agg(
      json_build_object(
        'id', t.id,
        'agendamento_id', t.agendamento_id,
        'cliente_nome', t.cliente_nome,
        'pedidos_do_comprador', t.pedidos_do_comprador,
        'especie_id', t.especie_id,
        'especie_nome', t.especie_nome,
        'especie_foto_url', t.especie_foto_url,
        'em_defeso', t.em_defeso,
        'dia_coleta', t.dia_coleta::text,
        'coleta_inicio', t.coleta_inicio::text,
        'coleta_fim', t.coleta_fim::text,
        'origem', t.origem,
        'ponto_retirada', t.ponto_retirada,
        'quantidade_kg', t.quantidade_kg,
        'peso_real_kg', t.peso_real_kg,
        'preco_kg', t.preco_kg,
        'valor_pescador', t.valor_pescador,
        'entrega', t.entrega,
        'status', t.status,
        'criada_em', t.criada_em,
        'conferida_em', t.conferida_em,
        'paga_em', t.paga_em,
        'confirmada_pescador_em', t.confirmada_pescador_em,
        'adiantamento_valor', t.adiantamento_valor,
        'adiantamento_em', t.adiantamento_em
      )
      order by t.dia_coleta asc, t.coleta_inicio asc, t.criada_em desc
    ),
    '[]'::json
  )
    into v_reservas
    from (
      select
        r.id,
        r.agendamento_id,
        -- Só o comprador de demonstração (55555555-…) aparece pelo nome; o
        -- painel é público (anon), então nomes de visitantes reais ficam ocultos.
        case when r.cliente_id::text like '55555555-0000-0000-0000-%'
             then r.cliente_nome else 'Comprador do site' end as cliente_nome,
        (
          select count(*)::int
            from public.reservas_agendadas r2
            join public.agendamentos a2 on a2.id = r2.agendamento_id
           where a2.produtor_id = p_produtor_id
             and r2.cliente_id = r.cliente_id
             and r2.status <> 'cancelada'
        ) as pedidos_do_comprador,
        e.id as especie_id,
        e.nome as especie_nome,
        e.foto_url as especie_foto_url,
        e.em_defeso,
        a.dia_coleta,
        a.coleta_inicio,
        a.coleta_fim,
        a.origem,
        a.ponto_retirada,
        r.quantidade_kg,
        r.peso_real_kg,
        r.preco_kg,
        coalesce(r.valor_produto, round(r.quantidade_kg * r.preco_kg, 2))::numeric(10, 2) as valor_pescador,
        r.entrega,
        r.status,
        r.criada_em,
        r.conferida_em,
        r.paga_em,
        r.confirmada_pescador_em,
        r.adiantamento_valor,
        r.adiantamento_em
      from public.reservas_agendadas r
      join public.agendamentos a on a.id = r.agendamento_id
      join public.especies e on e.id = a.especie_id
     where a.produtor_id = p_produtor_id
    ) t;

  -- Entradas diárias dos últimos 30 dias (fuso America/Belem)
  with dias as (
    select (v_hoje - offset_dia) as dia
      from generate_series(29, 0, -1) as offset_dia
  ),
  pagas as (
    select
      (coalesce(r.paga_em, r.criada_em) at time zone 'America/Belem')::date as dia,
      sum(coalesce(r.valor_produto, round(r.quantidade_kg * r.preco_kg, 2)))::numeric(10, 2) as total
      from public.reservas_agendadas r
      join public.agendamentos a on a.id = r.agendamento_id
     where a.produtor_id = p_produtor_id
       and r.status in ('paga', 'retirada')
       and (coalesce(r.paga_em, r.criada_em) at time zone 'America/Belem')::date >= v_hoje - 29
     group by 1
  )
  select coalesce(
    json_agg(
      json_build_object(
        'dia', d.dia::text,
        'total', coalesce(p.total, 0)
      )
      order by d.dia
    ),
    '[]'::json
  )
    into v_entradas
    from dias d
    left join pagas p on p.dia = d.dia;

  -- Próximo agendamento aberto (hoje em diante em Belém)
  select json_build_object(
    'id', a.id,
    'especie_id', e.id,
    'especie_nome', e.nome,
    'especie_foto_url', e.foto_url,
    'em_defeso', e.em_defeso,
    'dia_coleta', a.dia_coleta::text,
    'coleta_inicio', a.coleta_inicio::text,
    'coleta_fim', a.coleta_fim::text,
    'quantidade_prevista_kg', a.quantidade_prevista_kg,
    'quantidade_reservada_kg', a.quantidade_reservada_kg,
    'preco_kg', a.preco_kg,
    'origem', a.origem,
    'ponto_retirada', a.ponto_retirada
  )
    into v_proximo
    from public.agendamentos a
    join public.especies e on e.id = a.especie_id
   where a.produtor_id = p_produtor_id
     and a.status = 'aberto'
     and a.dia_coleta >= v_hoje
   order by a.dia_coleta asc, a.coleta_inicio asc
   limit 1;

  return json_build_object(
    'produtor', json_build_object(
      'id', v_produtor.id,
      'nome', v_produtor.nome,
      'tipo', v_produtor.tipo,
      'comunidade', v_produtor.comunidade
    ),
    'hoje_belem', v_hoje::text,
    'amanha_belem', v_amanha::text,
    'pedidos_amanha', v_pedidos_amanha,
    'saldo_disponivel', v_saldo_disponivel,
    'saldo_a_receber', v_saldo_a_receber,
    'reservas', v_reservas,
    'entradas_30_dias', v_entradas,
    'proximo_agendamento', v_proximo
  );
end;
$$;

-- ---------------------------------------------------------------------
-- Pescador confirma que consegue entregar o lote reservado (demo)
-- ---------------------------------------------------------------------
create or replace function public.demo_confirmar_pedido(
  p_produtor_id uuid,
  p_reserva_id uuid
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_res public.reservas_agendadas;
begin
  if p_produtor_id is null or p_produtor_id::text not like '11111111-0000-0000-0000-%' then
    raise exception 'Acesso permitido apenas para pescadores de demonstração';
  end if;

  select r.* into v_res
    from public.reservas_agendadas r
    join public.agendamentos a on a.id = r.agendamento_id
   where r.id = p_reserva_id
     and a.produtor_id = p_produtor_id
   for update of r;

  if not found then
    raise exception 'Pedido não encontrado';
  end if;
  if v_res.status = 'cancelada' then
    raise exception 'Esse pedido foi cancelado';
  end if;

  update public.reservas_agendadas
     set confirmada_pescador_em = coalesce(confirmada_pescador_em, now())
   where id = v_res.id;
end;
$$;

-- ---------------------------------------------------------------------
-- Pescador avisa que o lote não vai sair: cancela e devolve os kg
-- ao agendamento, como cancelar_reserva_agendada (demo)
-- ---------------------------------------------------------------------
create or replace function public.demo_avisar_lote_nao_sai(
  p_produtor_id uuid,
  p_reserva_id uuid
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_res public.reservas_agendadas;
begin
  if p_produtor_id is null or p_produtor_id::text not like '11111111-0000-0000-0000-%' then
    raise exception 'Acesso permitido apenas para pescadores de demonstração';
  end if;

  select r.* into v_res
    from public.reservas_agendadas r
    join public.agendamentos a on a.id = r.agendamento_id
   where r.id = p_reserva_id
     and a.produtor_id = p_produtor_id
   for update of r;

  if not found then
    raise exception 'Pedido não encontrado';
  end if;
  if v_res.status not in ('reservada', 'conferida') then
    raise exception 'Esse pedido não pode mais ser cancelado';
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
-- Adiantamento simulado para gelo e combustível (máx. R$ 100)
-- ---------------------------------------------------------------------
create or replace function public.demo_adiantar(
  p_produtor_id uuid,
  p_reserva_id uuid,
  p_valor numeric
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_res   public.reservas_agendadas;
  v_valor numeric;
begin
  if p_produtor_id is null or p_produtor_id::text not like '11111111-0000-0000-0000-%' then
    raise exception 'Acesso permitido apenas para pescadores de demonstração';
  end if;

  v_valor := round(p_valor, 2);
  if v_valor is null or v_valor <= 0 then
    raise exception 'Informe um valor maior que zero';
  end if;
  if v_valor > 100 then
    raise exception 'O adiantamento máximo é de R$ 100,00';
  end if;

  select r.* into v_res
    from public.reservas_agendadas r
    join public.agendamentos a on a.id = r.agendamento_id
   where r.id = p_reserva_id
     and a.produtor_id = p_produtor_id
   for update of r;

  if not found then
    raise exception 'Pedido não encontrado';
  end if;
  if v_res.status = 'cancelada' then
    raise exception 'Esse pedido foi cancelado';
  end if;
  if v_res.status in ('paga', 'retirada') then
    raise exception 'Esse pedido já foi pago';
  end if;
  if v_res.adiantamento_em is not null then
    raise exception 'O adiantamento desse pedido já foi registrado';
  end if;

  update public.reservas_agendadas
     set adiantamento_valor = v_valor,
         adiantamento_em = now()
   where id = v_res.id;
end;
$$;

-- ---------------------------------------------------------------------
-- Permissões (executáveis por anon e authenticated)
-- ---------------------------------------------------------------------
revoke execute on function
  public.demo_painel_pescador(uuid),
  public.demo_confirmar_pedido(uuid, uuid),
  public.demo_avisar_lote_nao_sai(uuid, uuid),
  public.demo_adiantar(uuid, uuid, numeric)
from public;

grant execute on function
  public.demo_painel_pescador(uuid),
  public.demo_confirmar_pedido(uuid, uuid),
  public.demo_avisar_lote_nao_sai(uuid, uuid),
  public.demo_adiantar(uuid, uuid, numeric)
to anon, authenticated;
