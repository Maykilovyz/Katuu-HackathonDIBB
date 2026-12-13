# Demo da Katuu no palco

A banca vê o **peixe agendado funcionando**: reservar → conferência → Pix de teste → código. A demo cabe no bloco "Solução" do [roteiro](roteiro.md) (slide 4, de 0:45 a 1:10) e leva **até 25 segundos**.

**Quem faz o quê:** uma pessoa fala; outra segura o celular espelhado no projetor (ou usa o navegador do notebook em modo celular, 375 × 667). Quem fala não toca na tela.

**Onde roda:**

- **Site publicado** (cirfra.vercel.app): só depois que as 2 migrações novas e os dados de demonstração do peixe agendado estiverem na nuvem e o site for publicado de novo (ver [guia técnico](../desenvolvimento.md#publicação-vercel--supabase-na-nuvem)). Hoje o site publicado ainda mostra a versão anterior.
- **Local** (http://localhost:3000 no notebook): funciona hoje. Precisa de Docker, do Supabase local e do `npm run dev` rodando.

## Clique a clique (até 25 s)

Os dados de demonstração usam a **pescada amarela**: R$ 13,00 para o pescador + 10% = **R$ 14,30/kg**, o mesmo exemplo do slide 7. O celular já lembra o nome **Ana** e o WhatsApp **(91) 98888-7777**, ambos fictícios (ver o checklist).

| Tempo | Na tela | Toque | Fala (do roteiro) |
|---|---|---|---|
| 0:00 | Início: "Reserve o peixe de amanhã" | nenhum | "A Katuu inverte a ordem: primeiro o pedido, depois a pesca." |
| 0:04 | Início, seção "Para amanhã" | **1.** Toque no primeiro cartão **Pescada amarela** (R$ 14,30) | "A Ana escolhe a pescada de amanhã:" |
| 0:06 | Reserva para amanhã: in natura, peixe inteiro, no gelo, R$ 14,30, coleta amanhã, 6h às 9h | nenhum (deixe 2 s na tela) | "R$ 14,30 o quilo, já com a taxa." |
| 0:09 | Mesma tela | **2.** Toque em **Reservar** (barra de baixo) | "Reserva sem pagar." |
| 0:11 | Pedido: "Aguardando a conferência na coleta" | Role um pouco e toque **3.** em **Simular conferência (demonstração)** | "Na coleta, o lote é pesado e conferido; aqui, simulado." |
| 0:16 | "Lote conferido": peso real e total a pagar | Role até **Como o seu Pix se divide** (Pescador e Katuu) | "Ela paga o Pix de teste, que já sai dividido," |
| 0:20 | Mesma tela | **4.** Toque em **Já paguei** | |
| 0:22 | Código de 4 números e QR, linha do tempo em "Pago" | nenhum | "e recebe o código." |

São 4 toques e 2 rolagens. Não toque em "Copiar código do Pix" (gasta tempo e não muda a tela).

**Se sobrar tempo** (só em ensaio, não no pitch de 3 minutos): reserve uma pescada com **Receber em casa: Rota Centro**. A divisão do Pix ganha a terceira parte, o entregador (taxa de teste). A captura pronta está em `telas/05-divisao-com-entrega.png`.

## Plano B: o vídeo

- Arquivo: [`docs/pitch/demo.webm`](demo.webm), **15,4 s**, 374 × 666, sem som, cerca de 360 KB. Mostra o mesmo fluxo: início → pescada amarela → Reservar → Simular conferência → divisão do Pix → Já paguei → código. Um círculo verde marca cada toque.
- Quando usar: se a demo não carregar em 5 segundos, ou se a internet cair. Quem está no notebook troca para o vídeo **sem comentar o problema**; quem fala segue a mesma fala do bloco "Solução".
- Como tocar: deixe o vídeo **baixado no notebook** e aberto numa aba do Chrome ou do Firefox, em tela cheia, ou já colocado no slide 4. Se a ferramenta de slides não aceitar `.webm`, converta antes: `ffmpeg -i demo.webm -c:v libx264 -pix_fmt yuv420p demo.mp4`.
- O vídeo foi gravado com Playwright no app local, com dados de demonstração fictícios (Ana, telefone fictício).

## Plano C: as capturas

Se nem o vídeo tocar, use o apêndice **A1** do [deck](deck.md), com as 4 capturas nítidas (1125 × 2001), e fale a mesma coisa apontando para cada tela:

1. `telas/01-inicio.png`: início, "Reserve o peixe de amanhã", pescada amarela a R$ 14,30.
2. `telas/02-reservar.png`: reserva para amanhã, chips, peso estimado, preço com os 10%, coleta e o botão Reservar.
3. `telas/03-conferido-pix.png`: total pelo peso real, Pix de teste e "Como o seu Pix se divide".
4. `telas/04-codigo.png`: linha do tempo em "Pago", código de 4 números e QR.

Extra para perguntas sobre o modelo: `telas/05-divisao-com-entrega.png` (pescador, entregador e Katuu).

## Checklist antes de subir ao palco

**Na véspera**

- [ ] Decidir onde roda a demo: site publicado (só se o deploy com o peixe agendado já tiver sido aprovado e feito) ou local.
- [ ] Ensaiar a fala do bloco "Solução" junto com os toques, com cronômetro: até 25 s.
- [ ] Baixar `demo.webm` e as capturas no notebook da apresentação. Conferir se o vídeo toca sem internet.
- [ ] Colocar as capturas no apêndice A1 do deck.

**Até 1 hora antes**

- [ ] **Local:** dentro de `web/`, rodar `npx supabase db reset` (datas de "amanhã" certas, quilos cheios, Fecha o Dia com prazo). Depois, **limpar os dados do site no navegador da demo** (ou abrir uma janela anônima nova): a sessão antiga aponta para um usuário que o reset apagou, e o "Reservar" pode dar erro.
- [ ] **Site publicado:** a agenda de demonstração anda sozinha para "amanhã" (a cada 30 min), mas os quilos reservados **não voltam**. Conferir "Restam X kg" no cartão da pescada amarela. Reserva de ensaio que não foi paga pode ser cancelada em Meus pedidos, e os quilos voltam.
- [ ] Fazer **uma reserva de ensaio** no aparelho da demo, digitando "Ana" e "91988887777", e depois cancelar em Meus pedidos. Assim o aparelho lembra o nome e o WhatsApp, e o "Reservar" vai direto no palco.
- [ ] Conferir que o primeiro cartão de "Para amanhã" é uma pescada amarela com quilos sobrando.
- [ ] Deixar o site aberto na tela inicial, no topo da página.

**Na hora**

- [ ] Internet: testar o Wi-Fi do evento e deixar o 4G do celular pronto como roteador.
- [ ] Celular: bateria acima de 50%, modo não perturbe, brilho no máximo, bloqueio automático da tela desligado.
- [ ] Espelhamento ou cabo do notebook testado no projetor.
- [ ] Vídeo do plano B aberto numa aba, pausado no começo.
- [ ] Combinar o sinal entre quem fala e quem toca: "vamos ao vídeo".
- [ ] Dizer em voz alta que a conferência é simulada e o Pix é de teste (já está na fala).
