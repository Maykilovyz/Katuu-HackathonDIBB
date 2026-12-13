-- =====================================================================
-- Agenda de demonstração sempre no futuro (site público / apresentação)
-- O seed agenda o peixe dos produtores de exemplo (ids 11111111-…) para
-- amanhã e depois de amanhã. Com o passar dos dias essas datas ficariam
-- no passado. Quando o agendamento demo aberto mais próximo for de antes
-- de amanhã (hora de Belém), todos os agendamentos demo abertos andam o
-- mesmo número de dias: o mais próximo vira amanhã e o espaçamento entre
-- eles se mantém. Quilos reservados e reservas não são tocados.
-- Agendamentos reais não são tocados.
-- =====================================================================

create or replace function public.renovar_agendamentos_demo()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_amanha   date := (now() at time zone 'America/Belem')::date + 1;
  v_proximo  date;
  v_total    integer;
begin
  select min(a.dia_coleta) into v_proximo
    from public.agendamentos a
   where a.produtor_id::text like '11111111-0000-0000-0000-%'
     and a.status = 'aberto';

  if v_proximo is null or v_proximo >= v_amanha then
    return 0;
  end if;

  update public.agendamentos a
     set dia_coleta = a.dia_coleta + (v_amanha - v_proximo)
   where a.produtor_id::text like '11111111-0000-0000-0000-%'
     and a.status = 'aberto';
  get diagnostics v_total = row_count;
  return v_total;
end;
$$;

-- Só o agendador (postgres) chama; o app não precisa.
revoke execute on function public.renovar_agendamentos_demo() from public, anon, authenticated;

-- Mesmo comportamento de antes para as ofertas (20261213010000_vitrine_demo)
-- + a renovação da agenda demo. O cron de 30 min continua chamando só esta.
-- O retorno continua sendo o número de ofertas renovadas.
create or replace function public.renovar_vitrine_demo()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
begin
  update public.ofertas o
     set criada_em = now(),
         expira_em = now() + greatest(o.expira_em - o.criada_em, interval '2 hours'),
         colhido_em = now() - interval '2 hours',
         quantidade_disponivel = o.quantidade
   where o.produtor_id::text like '11111111-0000-0000-0000-%'
     and (o.expira_em < now() + interval '40 minutes'
          or o.quantidade_disponivel < o.quantidade * 0.3);
  get diagnostics v_total = row_count;

  perform public.renovar_agendamentos_demo();

  return v_total;
end;
$$;

-- create or replace mantém as permissões; reforçado aqui por clareza.
revoke execute on function public.renovar_vitrine_demo() from public, anon, authenticated;
