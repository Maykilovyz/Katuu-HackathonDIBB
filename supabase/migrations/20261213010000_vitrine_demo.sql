-- =====================================================================
-- Vitrine de demonstração sempre viva (site público / apresentação)
-- As ofertas dos produtores de exemplo (ids 11111111-…) vencem em horas.
-- A cada 30 min, as que estão vencendo ou quase esgotadas voltam com o
-- mesmo prazo de antes, recomeçando agora. Ofertas reais não são tocadas.
-- =====================================================================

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
  return v_total;
end;
$$;

-- Só o agendador (postgres) chama; o app não precisa.
revoke execute on function public.renovar_vitrine_demo() from public, anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule('renovar-vitrine-demo', '*/30 * * * *', 'select public.renovar_vitrine_demo()');
