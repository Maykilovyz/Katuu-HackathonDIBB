-- =====================================================================
-- Verificação de entrega por QR Code (Peixe Agendado)
-- Aditiva: mantém codigo_retirada e funções existentes intactos.
-- =====================================================================

-- 1. Colunas novas em reservas_agendadas
alter table public.reservas_agendadas
  add column if not exists qr_token text not null unique
    default replace(gen_random_uuid()::text, '-', ''),
  add column if not exists retirada_em timestamptz;

-- 2. Segredo de entrega separado (só o comprador consulta via RPC;
--    nunca legível diretamente por anon ou authenticated)
create table if not exists public.entregas_segredo (
  reserva_id  uuid primary key references public.reservas_agendadas (id) on delete cascade,
  codigo      text not null check (codigo ~ '^[0-9]{4}$'),
  tentativas  smallint not null default 0 check (tentativas >= 0),
  criado_em   timestamptz not null default now()
);

alter table public.entregas_segredo enable row level security;
revoke all on table public.entregas_segredo from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Código de 4 dígitos do comprador (dono da reserva).
-- Cria o código se ainda não existir.
-- ---------------------------------------------------------------------
create or replace function public.meu_codigo_entrega(p_reserva uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reserva_id uuid;
  v_codigo     text;
  v_novo       text;
begin
  if auth.uid() is null then
    raise exception 'É preciso entrar no app para ver o código';
  end if;

  select id into v_reserva_id
    from public.reservas_agendadas
   where id = p_reserva
     and cliente_id = auth.uid();

  if not found then
    raise exception 'Reserva não encontrada';
  end if;

  select codigo into v_codigo
    from public.entregas_segredo
   where reserva_id = p_reserva;

  if not found then
    v_novo := lpad((('x' || substr(md5(gen_random_uuid()::text), 1, 7))::bit(28)::int % 10000)::text, 4, '0');
    insert into public.entregas_segredo (reserva_id, codigo)
    values (p_reserva, v_novo)
    on conflict (reserva_id) do nothing;

    select codigo into v_codigo
      from public.entregas_segredo
     where reserva_id = p_reserva;
  end if;

  return v_codigo;
end;
$$;

-- ---------------------------------------------------------------------
-- Consulta pública pelo token do QR Code.
-- Devolve apenas campos seguros: sem telefone, endereço, nome do
-- comprador nem código de entrega.
-- ---------------------------------------------------------------------
create or replace function public.obter_verificacao_qr(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text := trim(coalesce(p_token, ''));
  v_res   jsonb;
begin
  if v_token = '' then
    return jsonb_build_object('encontrado', false);
  end if;

  select jsonb_build_object(
    'encontrado', true,
    'status', r.status,
    'especie_nome', e.nome,
    'especie_foto_url', e.foto_url,
    'quantidade_kg', r.quantidade_kg,
    'peso_real_kg', r.peso_real_kg,
    'total_estimado', r.total_estimado,
    'total', r.total,
    'pescador_primeiro_nome', split_part(trim(p.nome), ' ', 1),
    'comunidade', p.comunidade,
    'entrega', r.entrega,
    'ponto_retirada', case when r.entrega = 'retirada' then a.ponto_retirada else null end,
    'rota_nome', case when r.entrega = 'entrega' then rt.nome else null end,
    'janela_entrega', case when r.entrega = 'entrega' then rt.janela_entrega else null end,
    'dia_coleta', a.dia_coleta::text,
    'coleta_inicio', a.coleta_inicio::text,
    'coleta_fim', a.coleta_fim::text,
    'criada_em', r.criada_em,
    'conferida_em', r.conferida_em,
    'paga_em', r.paga_em,
    'retirada_em', r.retirada_em,
    'tentativas_restantes', greatest(0, 5 - coalesce(es.tentativas, 0)),
    'bloqueado', coalesce(es.tentativas, 0) >= 5
  )
    into v_res
    from public.reservas_agendadas r
    join public.agendamentos a on a.id = r.agendamento_id
    join public.especies e on e.id = a.especie_id
    join public.produtores p on p.id = a.produtor_id
    left join public.rotas rt on rt.id = coalesce(r.rota_id, a.rota_id)
    left join public.entregas_segredo es on es.reserva_id = r.id
   where r.qr_token = v_token;

  if v_res is null then
    return jsonb_build_object('encontrado', false);
  end if;

  return v_res;
end;
$$;

-- ---------------------------------------------------------------------
-- Confirmação única da entrega pelo token do QR + código de 4 dígitos.
-- Nunca lança exceção em código errado para que o incremento de
-- tentativas não sofra rollback.
-- ---------------------------------------------------------------------
create or replace function public.confirmar_entrega_qr(
  p_token text,
  p_codigo text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token       text := trim(coalesce(p_token, ''));
  v_codigo      text := regexp_replace(coalesce(p_codigo, ''), '[^0-9]', '', 'g');
  v_res         public.reservas_agendadas;
  v_seg         public.entregas_segredo;
  v_tentativas  smallint;
  v_retirada_em timestamptz;
begin
  if v_token = '' then
    return jsonb_build_object(
      'ok', false,
      'motivo', 'nao_encontrado',
      'mensagem', 'Pedido não encontrado.'
    );
  end if;

  select * into v_res
    from public.reservas_agendadas
   where qr_token = v_token
   for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'motivo', 'nao_encontrado',
      'mensagem', 'Pedido não encontrado.'
    );
  end if;

  if v_res.status = 'retirada' then
    return jsonb_build_object(
      'ok', false,
      'motivo', 'ja_entregue',
      'retirada_em', v_res.retirada_em,
      'mensagem', 'Este pedido já foi entregue.'
    );
  end if;

  if v_res.status <> 'paga' then
    return jsonb_build_object(
      'ok', false,
      'motivo', 'nao_pago',
      'status', v_res.status,
      'mensagem', 'Só é possível confirmar a entrega de pedidos pagos.'
    );
  end if;

  select * into v_seg
    from public.entregas_segredo
   where reserva_id = v_res.id
   for update;

  if not found then
    insert into public.entregas_segredo (reserva_id, codigo)
    values (
      v_res.id,
      lpad((('x' || substr(md5(gen_random_uuid()::text), 1, 7))::bit(28)::int % 10000)::text, 4, '0')
    )
    on conflict (reserva_id) do nothing;

    select * into v_seg
      from public.entregas_segredo
     where reserva_id = v_res.id
     for update;
  end if;

  if v_seg.tentativas >= 5 then
    return jsonb_build_object(
      'ok', false,
      'motivo', 'bloqueado',
      'tentativas_restantes', 0,
      'mensagem', 'Baixa bloqueada após 5 tentativas incorretas.'
    );
  end if;

  if v_codigo <> v_seg.codigo then
    update public.entregas_segredo
       set tentativas = tentativas + 1
     where reserva_id = v_res.id
    returning tentativas into v_tentativas;

    return jsonb_build_object(
      'ok', false,
      'motivo', case when v_tentativas >= 5 then 'bloqueado' else 'codigo_incorreto' end,
      'tentativas_restantes', greatest(0, 5 - v_tentativas),
      'mensagem', case
        when v_tentativas >= 5 then 'Código incorreto. Baixa bloqueada após 5 tentativas.'
        else 'Código incorreto. Confira com o comprador e tente novamente.'
      end
    );
  end if;

  update public.reservas_agendadas
     set status = 'retirada',
         retirada_em = now()
   where id = v_res.id
     and status = 'paga'
  returning retirada_em into v_retirada_em;

  return jsonb_build_object(
    'ok', true,
    'motivo', 'confirmado',
    'retirada_em', v_retirada_em,
    'mensagem', 'Entrega confirmada!'
  );
end;
$$;

-- ---------------------------------------------------------------------
-- Permissões explícitas das funções
-- ---------------------------------------------------------------------
revoke execute on function public.meu_codigo_entrega(uuid) from public, anon;
grant execute on function public.meu_codigo_entrega(uuid) to authenticated;

revoke execute on function public.obter_verificacao_qr(text), public.confirmar_entrega_qr(text, text) from public;
grant execute on function public.obter_verificacao_qr(text), public.confirmar_entrega_qr(text, text) to anon, authenticated;
