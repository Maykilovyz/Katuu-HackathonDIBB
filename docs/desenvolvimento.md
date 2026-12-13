# Guia técnico do CirFra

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
  As ofertas da demo são criadas com horários relativos ao momento do reset.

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
- Precisa estar ligado no painel: Authentication → Sign In / Providers →
  **Allow anonymous sign-ins** (sem isso, comprar e cadastrar produtor falham).
- O bot do WhatsApp na nuvem precisa também de `SUPABASE_SECRET_KEY` na Vercel.

## Estrutura

```
supabase/
  migrations/…_schema_inicial.sql  tabelas, RLS, preço dinâmico, busca, reserva atômica
  migrations/…_vitrine_demo.sql    renovação automática das ofertas de demonstração
  seed.sql                          5 produtores e 8 ofertas em Belém e ilhas
docs/
  teste-de-usabilidade.md           metas medidas e roteiro de teste com pessoas
  imagens/                          capa e telas usadas no README
web/tests/usabilidade/             testes de usabilidade (Playwright + axe)
web/src/
  app/
    page.tsx, FeedOfertas.tsx       feed (lista/mapa, filtros, tempo real)
    oferta/[id]/                    detalhe + comprar
    reserva/[id]/                   Pix, código de retirada, avaliação
    reservas/                       meus pedidos (código de retirada na lista)
    produtor/                       cadastro + painel (pedidos ao vivo)
    produtor/nova-oferta/           publicar excedente em ~30s
    produtor/[id]/                  perfil público, o que está à venda, avaliações
    api/whatsapp/route.ts           bot: "tambaqui 10kg 15 reais até 18h"
  components/                       Confirmar (diálogo), CartaoOferta, Mapa, Navegacao…
  lib/
    preco.ts                        preço dinâmico (mesma regra do SQL), distância
    whatsapp.ts                     interpretador das mensagens do bot
    pix.ts                          gerador de Pix copia e cola
    imagem.ts                       comprime foto antes do upload (sinal fraco)
    nomes.ts                        primeiro nome mantendo "Seu", "Dona"…
```

## Regras de negócio no banco

- `preco_atual()`: cai linearmente de `preco_inicial` a `preco_minimo` até `expira_em`.
- `ofertas_proximas(lat, lng, raio, categoria)`: só ofertas ativas, ordenadas pelo prazo mais próximo do fim.
- `reservar()`: trava a linha, confere estoque, prazo e entrega, e congela o preço. Não vende acima do estoque.
- `confirmar_pagamento()`, `cancelar_reserva()` (devolve o estoque) e `confirmar_retirada()` (produtor confere o código).
- RLS: vitrine pública; o produtor só mexe nas próprias ofertas; o cliente só vê as próprias reservas.

## Testes de usabilidade

```bash
cd web
npm run test:usabilidade            # 138 verificações em 2 celulares simulados
npm run test:usabilidade:relatorio
```

Metas medidas (toques por tarefa, botão principal sem rolar, tamanhos, contraste) e o roteiro
para testar com pessoas de verdade: [teste-de-usabilidade.md](teste-de-usabilidade.md).

## Testando o bot sem Twilio

```bash
curl -X POST localhost:3000/api/whatsapp \
  --data-urlencode "From=whatsapp:+5591900000001" \
  --data-urlencode "Body=tambaqui 10kg 15 reais até 18h"
```

Comandos aceitos: `oi`/`ajuda`, `<produto> <qtd><unidade> <preço> [até HH:MM | N horas]` e `encerrar`.
Para usar com WhatsApp de verdade: Twilio Sandbox → webhook "When a message comes in"
apontando para `https://<seu-dominio>/api/whatsapp`. Para validar a assinatura do Twilio,
configure `TWILIO_AUTH_TOKEN` e `TWILIO_WEBHOOK_URL`.

## Identidade visual

Segue o guia de marca CirFra, aplicado em `web/src/app/globals.css` e
`web/src/components/Logo.tsx`:

| Cor | Hex | Uso no app |
|---|---|---|
| Mata fechada | `#173F2C` | base: navegação, títulos, blocos de resumo |
| Rio profundo | `#155E75` | dados e preço justo: descontos, origem, números |
| Terracota | `#C65D3B` | chamadas: botões de ação, urgência (texto pequeno usa `#B4512F`, contraste AA) |
| Açafrão | `#E3A72F` | energia: cartão de preço, destaques grandes (nunca texto pequeno em açafrão) |
| Areia de rio | `#F2E6CF` | fundo do app |
| Açaí escuro | `#3B2436` | texto |

- Títulos e assinatura: **Bricolage Grotesque** 700–800. Interface: **Manrope**.
- Grafismo: curvas do rio com nós, tom sobre tom (`padrao-rio`, `padrao-rio-claro`).
- Logo: arco aberto + ponte açafrão + dois nós. Não distorcer, não girar, não recolorir fora da paleta, sem sombra.
