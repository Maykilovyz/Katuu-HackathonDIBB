# Guia técnico da Katuu

Para quem vai rodar, mudar ou publicar o código. A apresentação do projeto está no
[README](../README.md).

## Stack

| Camada | Ferramenta |
|---|---|
| App | Next.js 16 (App Router) + TypeScript + Tailwind 4, como PWA |
| Backend | Supabase: Postgres + PostGIS, Auth anônima, Storage, Realtime, pg_cron |
| Mapa | Leaflet + OpenStreetMap |
| Pix | BR Code gerado localmente (simulado). Depois: Mercado Pago/Asaas |
| Bot | Webhook Twilio WhatsApp em `/api/whatsapp` |
| Testes | Playwright + axe-core (usabilidade e acessibilidade) |

## Rodando localmente

Pré-requisitos: Node 20+ e Docker.

```bash
cd web
npm install
npx supabase start        # sobe o Supabase local (1ª vez baixa as imagens)
cp .env.example .env.local # preencha com as chaves que o comando acima mostra
npm run dev               # http://localhost:3000
```

- Painel do banco (Supabase Studio): http://127.0.0.1:54323
- Recriar banco + dados de demo: `npx supabase db reset` (rodar dentro de `web/`).
  As datas da demo são relativas ao momento do reset: peixe agendado para amanhã e depois de amanhã, e ofertas do Fecha o Dia que vencem entre 1h30 e 6h depois.
- **Perto da apresentação**, rode `npx supabase db reset` para começar com os quilos cheios e as datas certas. Depois, limpe os dados do site no navegador da demo (ou abra uma janela anônima nova): a sessão anônima antiga aponta para um usuário que o reset apagou, e a reserva pode falhar até essa sessão expirar. Passo a passo da demo: [pitch/demo.md](pitch/demo.md).

## Publicação (Vercel + Supabase na nuvem)

- Site: https://cirfra.vercel.app (projeto Vercel `hackaton-tjpa/cirfra`, pasta `web/`).
- Banco: projeto Supabase `cirfra` (ref `dcfmzcetaqwgmqfxjwsl`, São Paulo).
- Variáveis na Vercel (Production e Preview): `NEXT_PUBLIC_SUPABASE_URL` e
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. O `.env.local` continua apontando para o banco local.
- Publicar de novo: `cd web && npx vercel deploy --prod`.
- Migração nova: aplicar também no banco da nuvem (`npx supabase db push` com o projeto ligado,
  ou pelo painel SQL).
- A vitrine da demo se renova sozinha: um job `pg_cron` (`renovar-vitrine-demo`, a cada 30 min)
  estica o prazo e repõe o estoque **só** das ofertas dos produtores de demonstração.
- O mesmo job também renova a **agenda de demonstração**: `renovar_vitrine_demo()` chama `renovar_agendamentos_demo()`. Quando o agendamento demo aberto mais próximo fica para antes de amanhã (hora de Belém), todos os agendamentos demo abertos andam o mesmo número de dias: o mais próximo vira amanhã e o espaçamento se mantém. Só mexe nos agendamentos dos produtores de demonstração (ids `11111111-…`). **Não devolve quilos reservados nem mexe em reservas:** no site publicado, cada ensaio da demo gasta quilos. Reserva de ensaio que não foi paga pode ser cancelada em Meus pedidos, e os quilos voltam.
- **Nuvem (13/12/2026):** as migrações `peixe_agendado`, `renovar_agendamentos_demo`, `foto_especies` e `area_pescador` já foram aplicadas no projeto Supabase `cirfra`. Os dados de demonstração da nuvem foram trocados por **UPDATE/INSERT**, sem apagar nada (o conector bloqueia comandos que apagam): os 5 vendedores `11111111-…` viraram pescadores, as 8 ofertas antigas viraram peixe inteiro com foto, e entraram as 3 espécies, a Rota Centro e os 7 agendamentos. Por isso a nuvem tem 8 ofertas no Fecha o Dia, e o `seed.sql` local tem 5. Para refazer do zero numa nuvem nova, use o `seed.sql` (ele não roda sozinho com `db push`).
- O `db push` aplica só as migrações, não o `seed.sql`. Para a demo funcionar na nuvem, o banco publicado precisa também dos dados de demonstração do peixe agendado (espécies, Rota Centro e agendamentos) e dos produtores de demonstração atualizados (só pescadores e ribeirinhos). Se o banco da nuvem ainda tiver as ofertas do seed antigo (açaí, camarão, verduras, farinha), elas continuam sendo renovadas pelo job até serem apagadas. Rodar o `seed.sql` inteiro na nuvem falha, porque os produtores de id `11111111-…` já existem: é preciso um SQL próprio para isso.
- Precisa estar ligado no painel: Authentication → Sign In / Providers →
  **Allow anonymous sign-ins** (sem isso, comprar e cadastrar produtor falham).
- O bot do WhatsApp na nuvem precisa também de `SUPABASE_SECRET_KEY` na Vercel.

## Estrutura

```
supabase/
  migrations/…_schema_inicial.sql            tabelas, RLS, preço dinâmico, busca, reserva atômica
  migrations/…_codigo_numerico.sql           código de retirada de 4 números
  migrations/…_vitrine_demo.sql              renovação automática das ofertas de demonstração
  migrations/…_peixe_agendado.sql            espécies, rotas, agendamentos e reservas agendadas
  migrations/…_renovar_agendamentos_demo.sql agenda de demonstração sempre no futuro
  migrations/…_foto_especies.sql      foto de catálogo da espécie (ilustrativa; arquivos em web/public/peixes)
  migrations/…_lote_publico.sql       lote_publico(reserva): ficha do peixe e andamento, sem dados pessoais
  migrations/…_area_pescador.sql      app do pescador: painel, confirmar pedido, avisar que não sai, adiantamento simulado
  seed.sql                                   só peixe: 5 pescadores e ribeirinhos, 3 espécies, 1 rota,
                                             7 agendamentos e 5 ofertas do Fecha o Dia
docs/
  fontes.md                         fonte e status de cada número do pitch
  teste-de-usabilidade.md           metas medidas e roteiro de teste com pessoas
  imagens/                          capa e telas usadas no README
  pitch/                            deck, roteiro, demo, vídeo de 15 s e capturas
web/tests/usabilidade/             testes de usabilidade (Playwright + axe)
web/src/
  app/
    page.tsx                        início: peixe de amanhã (VitrineAgendados) + Fecha o Dia
    agendar/                        peixe agendado, filtrado por espécie (?especie=)
    agendar/[id]/                   tela da reserva: peso estimado, preço com os 10%, coleta, retirada ou entrega
    pedido/[id]/                    linha do tempo, conferência (demo), Pix de teste com a divisão, código e QR
    FeedOfertas.tsx                 Fecha o Dia (lista/mapa, tempo real)
    oferta/[id]/                    Fecha o Dia: detalhe + comprar
    reserva/[id]/                   Fecha o Dia: Pix, código de retirada, avaliação
    reservas/                       meus pedidos (agendados e Fecha o Dia, com o código na lista)
    reservas/lote/[id]/             detalhes do peixe + QR do lote (público, função lote_publico)
    produtor/                       cadastro + painel do Fecha o Dia (pedidos ao vivo)
    produtor/nova-oferta/           "Que peixe sobrou hoje?": só peixe inteiro
    produtor/[id]/                  perfil público, o que está à venda, avaliações
    page.tsx                        Início de quem compra; antes dele, a tela de escolha (components/EscolhaPerfil)
    pescador/                       app do pescador (demonstração): escolha do pescador + Início
      layout.tsx, componentes.tsx   barra de baixo própria (Início, Pedidos, Conta, Viagem) e peças comuns
      dados.ts, usePescadorDemo.ts  chamadas às funções demo_* e pescador escolhido (guardado no aparelho)
      pedidos/, pedidos/[id]/       lista e detalhe: checagens, comprador, Adiantar, Confirmar, Avisar que não vai sair
      conta/                        saldo disponível / a receber, entradas de 30 dias, atalhos (vários "Em breve")
      viagem/, regras/              tempo até a coleta, etapas da viagem, nota da última entrega; defeso e Adepará
    api/whatsapp/route.ts           bot do Fecha o Dia: "pescada 10 kg 18 2h"
  components/
    VitrineAgendados.tsx            início: botões por espécie e "Para amanhã"
    CartaoAgendamento.tsx           cartão do peixe agendado
    FileiraEspecies.tsx             botões de espécie (link no início, filtro em /agendar)
    LinhaDoTempo.tsx                Reservado → Lote conferido → Pago → Retirado
    PixDeTeste.tsx                  Pix copia e cola de teste (nada é cobrado)
    StatusPedido.tsx                etiqueta de status do peixe agendado
    agendados.ts                    consultas e hooks do peixe agendado
    Confirmar, CartaoOferta, Mapa, Navegacao…
  lib/
    agendamento.ts                  contas do peixe agendado (mesmo arredondamento do SQL), datas de Belém
    preco.ts                        preço dinâmico do Fecha o Dia (mesma regra do SQL), distância
    whatsapp.ts                     interpretador das mensagens do bot (recusa o que não é peixe inteiro)
    pix.ts                          gerador de Pix copia e cola
    imagem.ts                       comprime foto antes do upload (sinal fraco)
    nomes.ts                        primeiro nome mantendo "Seu", "Dona"…
```

## Regras de negócio no banco

### Peixe agendado (venda principal)

Migração `20261214000000_peixe_agendado.sql`. O pescador agenda o peixe inteiro, no gelo, para a coleta de um dia na Pedra do Peixe (Ver-o-Peso). O comprador reserva com peso e preço estimados e só paga depois que o lote é conferido na coleta.

| Tabela | O que guarda |
|---|---|
| `especies` | nome, peso estimado de um peixe inteiro (`peso_min_kg`, `peso_max_kg`), `em_defeso` (bloqueia reservas novas), ordem de exibição |
| `rotas` | rota de entrega com bairros, janela e `taxa_entrega`. Fora da rota, só retirada |
| `agendamentos` | pescador, espécie, `dia_coleta`, janela da coleta (padrão 6h às 9h), quilos previstos e reservados, `preco_kg` (o que o pescador recebe), origem, ponto de retirada, se aceita entrega e a rota. Status `aberto`, `fechado` ou `cancelado` |
| `reservas_agendadas` | comprador, quilos e preço travados, `taxa_pct` (10%), forma de entrega, `total_estimado`; depois da conferência, `peso_real_kg`, `valor_produto` (pescador), `valor_taxa` (Katuu) e `total`. Status `reservada` → `conferida` → `paga` → `retirada`, ou `cancelada`. Código de retirada de 4 números |

Funções (todas `security definer`, chamadas pelo app com usuário anônimo logado):

- `reservar_agendado(agendamento, kg, nome, telefone, entrega, endereço)`: trava o agendamento, confere status, dia da coleta, defeso, quilos disponíveis, nome, telefone e rota, calcula produto + 10% + taxa de entrega e soma os quilos reservados. Duas pessoas nunca reservam o mesmo último quilo.
- `demo_conferir_lote(reserva)`: **só para demonstração.** O próprio comprador simula a conferência, e o peso real sai 5% menor que o reservado, para mostrar que o valor final muda. Na operação real, quem pesa e confere é o agente de campo (tela ainda não existe).
- `confirmar_pagamento_agendado(reserva)`: Pix de teste. Só abre depois da conferência.
- `cancelar_reserva_agendada(reserva)`: antes de pagar, cancela e devolve os quilos ao agendamento.
- RLS: espécies, rotas e agendamentos são públicos para leitura; reservas agendadas só se criam e mudam pelas funções, e são visíveis ao comprador e ao pescador dono do agendamento.
- Realtime: `agendamentos` e `reservas_agendadas` atualizam a tela ao vivo.
- A mesma conta de dinheiro está em `web/src/lib/agendamento.ts` (`valoresEstimados`, `divisaoPix`), com o arredondamento do Postgres.

Migração `20261214010000_renovar_agendamentos_demo.sql`: cria `renovar_agendamentos_demo()` e faz o `renovar_vitrine_demo()` chamá-la, no mesmo job `renovar-vitrine-demo` (ver "Publicação").

### Detalhes do peixe e QR do lote

Migração `20261214040000_lote_publico.sql`, tela `web/src/app/reservas/lote/[id]/` (dentro de Meus pedidos).

- `lote_publico(reserva)`: `security definer`, liberada para `anon`, devolve status, forma de entrega, quilos reservados e conferidos, datas de conferência e pagamento, dia/janela da coleta, origem, ponto, espécie (nome, foto, peso de cada peixe, defeso), pescador (nome e comunidade) e rota. **Não devolve** nome, telefone, endereço, código de retirada nem valores de quem comprou. O id da reserva é um uuid aleatório: só quem tem o QR chega nele.
- Em Meus pedidos, cada pedido agendado (não cancelado) tem "Ver detalhes do peixe". O QR do pedido pago (`/pedido/[id]`) e o QR da página do lote contêm o endereço `/reservas/lote/<id>`: qualquer câmera de celular abre a ficha. O código de 4 números continua só na tela de quem comprou.
- Em Meus pedidos, no topo à esquerda, o botão **"Ler QR do peixe"** (`components/LerQrLote.tsx`) abre a câmera traseira (`getUserMedia`) e lê o QR com a biblioteca `jsqr` (funciona também no iPhone). Lendo um QR de lote (`…/reservas/lote/<id>` ou o antigo `KATUU-<código>-<id>`), abre os detalhes e o status do peixe. QR de outra coisa mostra um aviso. Sem câmera ou sem permissão, dá para "Escolher foto do QR". A câmera só funciona em HTTPS (site publicado) ou em localhost.
- A página recarrega o andamento a cada 20 s (quem lê o QR não tem login, então não usa Realtime).

### App do pescador (demonstração)

Migração `20261214030000_area_pescador.sql`, telas em `web/src/app/pescador/` (baseadas no PDF "Katuu – telas do app do pescador"). Os pescadores de demonstração não têm login: a pessoa escolhe um deles em `/pescador` e a escolha fica no aparelho (`localStorage`).

- Colunas novas (opcionais) em `reservas_agendadas`: `confirmada_pescador_em`, `adiantamento_valor` (máx. R$ 100) e `adiantamento_em`.
- Funções `security definer`, liberadas para `anon` e `authenticated`, que **recusam qualquer produtor fora dos ids de demonstração** `11111111-…`:
  - `demo_painel_pescador(produtor)`: devolve um JSON com nome, pedidos de amanhã, reservas dos agendamentos dele, saldo disponível (pagas/retiradas) e a receber (reservadas/conferidas), as entradas por dia dos últimos 30 dias e o próximo agendamento. Os valores são os do pescador, **sem** os 10% da Katuu. Como o painel é público, só o comprador de demonstração (`55555555-…`) aparece pelo nome; os visitantes reais do site aparecem como "Comprador do site".
  - `demo_confirmar_pedido(produtor, reserva)`: marca que o pescador confirmou o lote.
  - `demo_avisar_lote_nao_sai(produtor, reserva)`: cancela a reserva e devolve os quilos ao agendamento (como `cancelar_reserva_agendada`).
  - `demo_adiantar(produtor, reserva, valor)`: adiantamento **simulado** para gelo e combustível, até R$ 100, uma vez por pedido. Nenhum dinheiro se move.
- Dados de demonstração (no `seed.sql` e já inseridos na nuvem): o comprador fictício "Restaurante Exemplo" (`auth.users` `55555555-…0001`, e-mail no domínio reservado `.invalid`), 3 viagens fechadas do Seu Raimundo com entregas pagas (R$ 156 + R$ 128 + R$ 128 = R$ 412 disponível) e a reserva `66666666-…0001`: 20 kg de pescada para amanhã, R$ 260 a receber. A reserva de amanhã anda junto com a renovação da agenda demo; as viagens fechadas não andam, então o gráfico de 30 dias vai esvaziando com o tempo.
- Textos que mudaram em relação ao PDF, para seguir as regras do pitch: "Restaurante já pagou a reserva" virou "Comprador confirmou a reserva · Ele paga depois da conferência do lote"; "[associação]" virou o selo "Dados de demonstração"; o parceiro do adiantamento ficou "a definir"; o Crédito Pronaf é só informativo ("Em breve").
- O que é simulado e só fica no aparelho: etapa da viagem (Saída → Pesca → Desembarque → Pix) e a nota da última entrega.

### Fecha o Dia (complemento)

- `preco_atual()`: cai linearmente de `preco_inicial` a `preco_minimo` até `expira_em`.
- `ofertas_proximas(lat, lng, raio, categoria)`: só ofertas ativas, ordenadas pelo prazo mais próximo do fim.
- `reservar()`: trava a linha, confere estoque, prazo e entrega, e congela o preço. Não vende acima do estoque.
- `confirmar_pagamento()`, `cancelar_reserva()` (devolve o estoque) e `confirmar_retirada()` (produtor confere o código).
- RLS: vitrine pública; o produtor só mexe nas próprias ofertas; o cliente só vê as próprias reservas.

## Testes de usabilidade

```bash
cd web
npm run test:usabilidade            # 310 verificações em 2 celulares simulados
npm run test:usabilidade:relatorio
```

Os testes pulam a primeira tela ("Olá! Quem é você?") com `storageState: tests/usabilidade/estado-inicial.json`
(localStorage `katuu_pular_escolha`); ela tem testes próprios em `escolha-perfil.spec.ts`.

Metas medidas (toques por tarefa, botão principal sem rolar, tamanhos, contraste) e o roteiro
para testar com pessoas de verdade: [teste-de-usabilidade.md](teste-de-usabilidade.md).

## Testando o bot sem Twilio

```bash
curl -X POST localhost:3000/api/whatsapp \
  --data-urlencode "From=whatsapp:+5591900000001" \
  --data-urlencode "Body=pescada 10 kg 18 2h"
```

Comandos aceitos: `oi`/`ajuda`, `<peixe> <qtd><unidade> <preço> [até HH:MM | N horas]` e `encerrar`.
O bot publica no Fecha o Dia ("Publicado no Fecha o Dia") e aceita só peixe inteiro: posta, filé, camarão, açaí e outros produtos recebem uma resposta curta e educada.
Para usar com WhatsApp de verdade: Twilio Sandbox → webhook "When a message comes in"
apontando para `https://<seu-dominio>/api/whatsapp`. Para validar a assinatura do Twilio,
configure `TWILIO_AUTH_TOKEN` e `TWILIO_WEBHOOK_URL`.

## Identidade visual

Segue o guia de marca Katuu (apresentação da logo), aplicado em `web/src/app/globals.css`,
`web/src/components/Logo.tsx` e nos arquivos de `web/src/assets/` e `web/src/app/icon.png`.

| Cor | Hex | Uso no app |
|---|---|---|
| Azul Katuu de fundo | `#003372` | base: barra de navegação, blocos escuros (código de retirada, total vendido) |
| Azul rio | `#0F5CB2` | ação principal (botões, letra branca 6,6:1), números, links, foco |
| Azul do meio · Turquesa · Verde rio | `#0097AF` · `#00B29F` · `#2FB97A` | só no degradê (logo e faixas) e em fundos claros de categoria |
| Verde folha | `#51C257` | destaque sobre o azul Katuu (5,4:1): código, total do dia, categoria ativa |
| Miriti | `#C96F3B` | acento pontual (estrelas). Texto e urgência usam o miriti forte `#9C5226` (5,3:1) |
| Tinta | `#06304F` | títulos e texto, sobre o fundo `#F3F6F7` e cartões brancos |

- **Degradê** do azul rio ao verde folha, sempre da esquerda para a direita. Turquesa e verdes
  não passam no contraste para letra pequena sobre fundo claro: ficam em logo, faixas
  (`faixa-katuu`, `traco-katuu`) e ícones. O bloco de preço usa `degrade-forte`
  (azul rio → turquesa fechado), onde a letra branca fica legível do começo ao fim.
- **Tipografia:** Archivo. Títulos em 800, texto em 400.
- **Logo:** degradê sobre fundo claro, negativa branca sobre o azul Katuu. Tamanho mínimo
  na tela: 120 px. Não distorcer, não trocar as cores do degradê, não aplicar sobre foto movimentada.
- **Ícone do app:** o "k" com o peixe (`web/src/app/icon.png`, `apple-icon.png` e `public/icone-*.png`).
- O repositório no GitHub agora se chama `Katuu` (https://github.com/Maykilovyz/Katuu; o endereço antigo `Maykilovyz/cirfra` redireciona). O projeto da Vercel e o do Supabase continuam com o nome técnico `cirfra`, e o site continua em cirfra.vercel.app.
