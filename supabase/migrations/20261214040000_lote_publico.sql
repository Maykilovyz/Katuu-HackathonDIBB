-- =====================================================================
-- Detalhes públicos do lote (página /lote/[id], aberta pelo QR do pedido)
-- Quem lê o QR (entregador, agente de campo, cozinha do restaurante) vê
-- tudo sobre o PEIXE e o andamento, sem dados pessoais de quem comprou:
-- nada de nome, telefone, endereço, código de retirada ou valores.
-- O id da reserva é um uuid aleatório: só quem tem o QR chega até ele.
-- =====================================================================

create or replace function public.lote_publico(p_reserva_id uuid)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v json;
begin
  select json_build_object(
    'id', r.id,
    'status', r.status,
    'entrega', r.entrega,
    'quantidade_kg', r.quantidade_kg,
    'peso_real_kg', r.peso_real_kg,
    'criada_em', r.criada_em,
    'conferida_em', r.conferida_em,
    'paga_em', r.paga_em,
    'dia_coleta', a.dia_coleta::text,
    'coleta_inicio', a.coleta_inicio::text,
    'coleta_fim', a.coleta_fim::text,
    'origem', a.origem,
    'ponto_retirada', a.ponto_retirada,
    'especie', json_build_object(
      'nome', e.nome,
      'foto_url', e.foto_url,
      'peso_min_kg', e.peso_min_kg,
      'peso_max_kg', e.peso_max_kg,
      'em_defeso', e.em_defeso
    ),
    'pescador', json_build_object(
      'id', p.id,
      'nome', p.nome,
      'comunidade', p.comunidade
    ),
    'rota', case when r.entrega = 'entrega' and ro.id is not null
                 then json_build_object('nome', ro.nome, 'janela_entrega', ro.janela_entrega)
            end
  )
    into v
    from public.reservas_agendadas r
    join public.agendamentos a on a.id = r.agendamento_id
    join public.especies e on e.id = a.especie_id
    join public.produtores p on p.id = a.produtor_id
    left join public.rotas ro on ro.id = coalesce(r.rota_id, a.rota_id)
   where r.id = p_reserva_id;

  return v; -- null quando o lote não existe
end;
$$;

revoke execute on function public.lote_publico(uuid) from public;
grant execute on function public.lote_publico(uuid) to anon, authenticated;
