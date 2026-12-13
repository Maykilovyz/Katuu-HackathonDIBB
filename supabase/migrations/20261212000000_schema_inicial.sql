-- =====================================================================
-- Marketplace de excedente — schema inicial
-- Produtores anunciam excedente com prazo curto; o preço cai até o fim
-- do prazo; clientes reservam e pagam via Pix.
-- =====================================================================

create extension if not exists postgis with schema extensions;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.tipo_produtor as enum ('pescador', 'agricultor', 'ribeirinho', 'extrativista');
create type public.categoria as enum ('peixe', 'camarao', 'acai', 'frutas', 'verduras', 'farinha', 'outros');
create type public.status_reserva as enum ('pendente', 'paga', 'retirada', 'cancelada');
create type public.forma_entrega as enum ('retirada', 'entrega');

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------
create table public.produtores (
  id          uuid primary key default gen_random_uuid(),
  -- null quando o produtor opera só pelo WhatsApp (sem login no app)
  user_id     uuid unique references auth.users (id) on delete set null,
  nome        text not null check (char_length(nome) between 2 and 80),
  telefone    text unique,                 -- formato E.164, ex: +5591999990000
  tipo        public.tipo_produtor not null,
  comunidade  text,                        -- ex: "Ilha do Combu", "Icoaraci"
  descricao   text,
  foto_url    text,
  lat         double precision not null check (lat between -90 and 90),
  lng         double precision not null check (lng between -180 and 180),
  criado_em   timestamptz not null default now()
);

create table public.ofertas (
  id                     uuid primary key default gen_random_uuid(),
  produtor_id            uuid not null references public.produtores (id) on delete cascade,
  produto                text not null check (char_length(produto) between 2 and 80),
  categoria              public.categoria not null default 'outros',
  foto_url               text,
  unidade                text not null default 'kg',
  quantidade             numeric(10, 2) not null check (quantidade > 0),
  quantidade_disponivel  numeric(10, 2) not null check (quantidade_disponivel >= 0),
  preco_inicial          numeric(10, 2) not null check (preco_inicial > 0),
  preco_minimo           numeric(10, 2) not null check (preco_minimo > 0),
  origem                 text,             -- selo de origem: "rio Guamá"
  colhido_em             timestamptz,      -- hora da pesca/colheita
  ponto_retirada         text,             -- ex: "Ver-o-Peso, banca 12"
  aceita_entrega         boolean not null default false,
  criada_em              timestamptz not null default now(),
  expira_em              timestamptz not null,
  constraint preco_minimo_ate_inicial check (preco_minimo <= preco_inicial),
  constraint expira_depois_de_criar check (expira_em > criada_em),
  constraint disponivel_ate_total check (quantidade_disponivel <= quantidade)
);
create index ofertas_ativas_idx on public.ofertas (expira_em) where quantidade_disponivel > 0;
create index ofertas_produtor_idx on public.ofertas (produtor_id);

create table public.reservas (
  id                uuid primary key default gen_random_uuid(),
  oferta_id         uuid not null references public.ofertas (id) on delete cascade,
  cliente_id        uuid not null references auth.users (id) on delete cascade,
  cliente_nome      text not null,
  cliente_telefone  text,
  quantidade        numeric(10, 2) not null check (quantidade > 0),
  preco_unitario    numeric(10, 2) not null,
  total             numeric(10, 2) not null,
  entrega           public.forma_entrega not null default 'retirada',
  endereco_entrega  text,
  status            public.status_reserva not null default 'pendente',
  codigo_retirada   text not null default upper(substr(md5(random()::text), 1, 6)),
  criada_em         timestamptz not null default now(),
  paga_em           timestamptz
);
create index reservas_oferta_idx on public.reservas (oferta_id);
create index reservas_cliente_idx on public.reservas (cliente_id);

create table public.avaliacoes (
  id           uuid primary key default gen_random_uuid(),
  reserva_id   uuid not null unique references public.reservas (id) on delete cascade,
  produtor_id  uuid not null references public.produtores (id) on delete cascade,
  cliente_id   uuid not null references auth.users (id) on delete cascade default auth.uid(),
  nota         smallint not null check (nota between 1 and 5),
  comentario   text,
  criada_em    timestamptz not null default now()
);
create index avaliacoes_produtor_idx on public.avaliacoes (produtor_id);

create table public.seguidores (
  cliente_id   uuid not null references auth.users (id) on delete cascade default auth.uid(),
  produtor_id  uuid not null references public.produtores (id) on delete cascade,
  criado_em    timestamptz not null default now(),
  primary key (cliente_id, produtor_id)
);

-- ---------------------------------------------------------------------
-- Preço dinâmico: cai linearmente do inicial ao mínimo até expirar.
-- Mesma regra em web/src/lib/preco.ts (para o contador ao vivo).
-- ---------------------------------------------------------------------
create or replace function public.preco_atual(
  p_inicial numeric, p_minimo numeric, p_criada timestamptz, p_expira timestamptz, p_agora timestamptz default now()
) returns numeric
language sql immutable
set search_path = ''
as $$
  select round(
    p_inicial - (p_inicial - p_minimo) * least(1, greatest(0,
      extract(epoch from (p_agora - p_criada)) / nullif(extract(epoch from (p_expira - p_criada)), 0)
    )),
  2);
$$;

-- ---------------------------------------------------------------------
-- View com reputação do produtor
-- ---------------------------------------------------------------------
create or replace view public.produtores_com_nota
with (security_invoker = true) as
select p.*,
       coalesce(round(avg(a.nota)::numeric, 1), 0) as nota_media,
       count(a.id)::int                              as total_avaliacoes
from public.produtores p
left join public.avaliacoes a on a.produtor_id = p.id
group by p.id;

-- ---------------------------------------------------------------------
-- Busca: ofertas ativas perto de um ponto, com preço atual e distância
-- ---------------------------------------------------------------------
create or replace function public.ofertas_proximas(
  p_lat double precision,
  p_lng double precision,
  p_raio_km double precision default 50,
  p_categoria public.categoria default null
) returns table (
  id uuid, produtor_id uuid, produto text, categoria public.categoria, foto_url text,
  unidade text, quantidade numeric, quantidade_disponivel numeric,
  preco_inicial numeric, preco_minimo numeric, preco_atual numeric,
  origem text, colhido_em timestamptz, ponto_retirada text, aceita_entrega boolean,
  criada_em timestamptz, expira_em timestamptz,
  produtor_nome text, produtor_tipo public.tipo_produtor, produtor_comunidade text,
  produtor_foto_url text, produtor_nota numeric, produtor_avaliacoes int,
  lat double precision, lng double precision, distancia_km double precision
)
language sql stable
set search_path = ''
as $$
  select o.id, o.produtor_id, o.produto, o.categoria, o.foto_url,
         o.unidade, o.quantidade, o.quantidade_disponivel,
         o.preco_inicial, o.preco_minimo,
         public.preco_atual(o.preco_inicial, o.preco_minimo, o.criada_em, o.expira_em),
         o.origem, o.colhido_em, o.ponto_retirada, o.aceita_entrega,
         o.criada_em, o.expira_em,
         p.nome, p.tipo, p.comunidade, p.foto_url, p.nota_media, p.total_avaliacoes,
         p.lat, p.lng, d.km
  from public.ofertas o
  join public.produtores_com_nota p on p.id = o.produtor_id
  cross join lateral (
    select extensions.st_distance(
      extensions.st_setsrid(extensions.st_makepoint(p.lng, p.lat), 4326)::extensions.geography,
      extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography
    ) / 1000.0 as km
  ) d
  where o.expira_em > now()
    and o.quantidade_disponivel > 0
    and (p_categoria is null or o.categoria = p_categoria)
    and d.km <= p_raio_km
  order by o.expira_em asc, d.km asc;
$$;

-- ---------------------------------------------------------------------
-- Reserva atômica: trava a oferta, confere estoque e prazo, fixa o preço
-- ---------------------------------------------------------------------
create or replace function public.reservar(
  p_oferta_id uuid,
  p_quantidade numeric,
  p_nome text,
  p_telefone text default null,
  p_entrega public.forma_entrega default 'retirada',
  p_endereco text default null
) returns public.reservas
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_oferta public.ofertas;
  v_preco  numeric;
  v_res    public.reservas;
begin
  if auth.uid() is null then
    raise exception 'É preciso entrar no app para reservar';
  end if;
  if p_quantidade is null or p_quantidade <= 0 then
    raise exception 'Quantidade inválida';
  end if;
  if coalesce(trim(p_nome), '') = '' then
    raise exception 'Informe seu nome';
  end if;

  select * into v_oferta from public.ofertas where id = p_oferta_id for update;
  if not found then
    raise exception 'Oferta não encontrada';
  end if;
  if v_oferta.expira_em <= now() then
    raise exception 'Esta oferta já encerrou';
  end if;
  if v_oferta.quantidade_disponivel < p_quantidade then
    raise exception 'Só restam % % disponíveis', trim_scale(v_oferta.quantidade_disponivel), v_oferta.unidade;
  end if;
  if p_entrega = 'entrega' and not v_oferta.aceita_entrega then
    raise exception 'Este produtor não faz entrega, só retirada';
  end if;

  v_preco := public.preco_atual(v_oferta.preco_inicial, v_oferta.preco_minimo, v_oferta.criada_em, v_oferta.expira_em);

  update public.ofertas
     set quantidade_disponivel = quantidade_disponivel - p_quantidade
   where id = p_oferta_id;

  insert into public.reservas (oferta_id, cliente_id, cliente_nome, cliente_telefone,
                               quantidade, preco_unitario, total, entrega, endereco_entrega)
  values (p_oferta_id, auth.uid(), trim(p_nome), p_telefone,
          p_quantidade, v_preco, round(v_preco * p_quantidade, 2), p_entrega, p_endereco)
  returning * into v_res;

  return v_res;
end;
$$;

-- Pix simulado no protótipo: o cliente confirma o pagamento.
-- Na versão real, quem chama isso é o webhook do Mercado Pago.
create or replace function public.confirmar_pagamento(p_reserva_id uuid)
returns public.reservas
language plpgsql
security definer
set search_path = ''
as $$
declare v_res public.reservas;
begin
  update public.reservas
     set status = 'paga', paga_em = now()
   where id = p_reserva_id and cliente_id = auth.uid() and status = 'pendente'
  returning * into v_res;
  if not found then
    raise exception 'Reserva não encontrada ou já paga';
  end if;
  return v_res;
end;
$$;

-- Cancelamento devolve a quantidade para a oferta.
create or replace function public.cancelar_reserva(p_reserva_id uuid)
returns public.reservas
language plpgsql
security definer
set search_path = ''
as $$
declare v_res public.reservas;
begin
  update public.reservas r
     set status = 'cancelada'
   where r.id = p_reserva_id
     and r.status in ('pendente', 'paga')
     and (r.cliente_id = auth.uid()
          or exists (select 1 from public.ofertas o join public.produtores p on p.id = o.produtor_id
                     where o.id = r.oferta_id and p.user_id = auth.uid()))
  returning * into v_res;
  if not found then
    raise exception 'Não foi possível cancelar esta reserva';
  end if;
  update public.ofertas set quantidade_disponivel = quantidade_disponivel + v_res.quantidade
   where id = v_res.oferta_id;
  return v_res;
end;
$$;

-- Produtor confirma que o cliente retirou (confere o código).
create or replace function public.confirmar_retirada(p_reserva_id uuid, p_codigo text)
returns public.reservas
language plpgsql
security definer
set search_path = ''
as $$
declare v_res public.reservas;
begin
  update public.reservas r
     set status = 'retirada'
   where r.id = p_reserva_id
     and r.status in ('pendente', 'paga')
     and upper(trim(p_codigo)) = r.codigo_retirada
     and exists (select 1 from public.ofertas o join public.produtores p on p.id = o.produtor_id
                 where o.id = r.oferta_id and p.user_id = auth.uid())
  returning * into v_res;
  if not found then
    raise exception 'Código incorreto ou reserva inválida';
  end if;
  return v_res;
end;
$$;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.produtores enable row level security;
alter table public.ofertas    enable row level security;
alter table public.reservas   enable row level security;
alter table public.avaliacoes enable row level security;
alter table public.seguidores enable row level security;

-- Produtores: vitrine pública; cada um edita o próprio perfil
create policy "produtores visíveis a todos" on public.produtores
  for select using (true);
create policy "usuário cria o próprio perfil de produtor" on public.produtores
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "produtor edita o próprio perfil" on public.produtores
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Ofertas: vitrine pública; produtor gerencia as suas
create policy "ofertas visíveis a todos" on public.ofertas
  for select using (true);
create policy "produtor publica ofertas" on public.ofertas
  for insert to authenticated with check (
    exists (select 1 from public.produtores p where p.id = produtor_id and p.user_id = (select auth.uid())));
create policy "produtor edita as suas ofertas" on public.ofertas
  for update to authenticated using (
    exists (select 1 from public.produtores p where p.id = produtor_id and p.user_id = (select auth.uid())));
create policy "produtor remove as suas ofertas" on public.ofertas
  for delete to authenticated using (
    exists (select 1 from public.produtores p where p.id = produtor_id and p.user_id = (select auth.uid())));

-- Reservas: criadas só pela função reservar(); visíveis ao cliente e ao produtor
create policy "cliente vê as suas reservas" on public.reservas
  for select to authenticated using (cliente_id = (select auth.uid()));
create policy "produtor vê reservas das suas ofertas" on public.reservas
  for select to authenticated using (
    exists (select 1 from public.ofertas o join public.produtores p on p.id = o.produtor_id
            where o.id = oferta_id and p.user_id = (select auth.uid())));

-- Avaliações: públicas; só quem pagou/retirou avalia, uma vez por reserva
create policy "avaliações visíveis a todos" on public.avaliacoes
  for select using (true);
create policy "cliente avalia compra concluída" on public.avaliacoes
  for insert to authenticated with check (
    cliente_id = (select auth.uid())
    and exists (select 1 from public.reservas r join public.ofertas o on o.id = r.oferta_id
                where r.id = reserva_id and r.cliente_id = (select auth.uid())
                  and r.status in ('paga', 'retirada') and o.produtor_id = avaliacoes.produtor_id));

-- Seguidores
create policy "cliente vê quem segue" on public.seguidores
  for select to authenticated using (cliente_id = (select auth.uid()));
create policy "cliente segue produtor" on public.seguidores
  for insert to authenticated with check (cliente_id = (select auth.uid()));
create policy "cliente deixa de seguir" on public.seguidores
  for delete to authenticated using (cliente_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Permissões das funções
-- ---------------------------------------------------------------------
revoke execute on function public.reservar, public.confirmar_pagamento,
  public.cancelar_reserva, public.confirmar_retirada from public, anon;
grant execute on function public.reservar, public.confirmar_pagamento,
  public.cancelar_reserva, public.confirmar_retirada to authenticated;

-- ---------------------------------------------------------------------
-- Storage: fotos públicas; usuário logado envia para a própria pasta
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "fotos públicas" on storage.objects
  for select using (bucket_id = 'fotos');
create policy "usuário envia fotos na própria pasta" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------
-- Realtime: feed e painel do produtor atualizam ao vivo
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.ofertas, public.reservas;
