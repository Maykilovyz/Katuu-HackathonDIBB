# Teste de usabilidade da Katuu

Duas camadas, que se completam:

1. **Testes automáticos** (Playwright): medem o que dá para medir sem gente, a cada mudança no código.
   Exemplos: quantos toques leva para comprar, se o botão principal aparece sem rolar, tamanho de letra e de botão, contraste.
2. **Teste com pessoas** (este roteiro): mostra o que nenhum robô vê, como dúvidas, palavras que confundem e caminhos inesperados.

---

## 1. Testes automáticos

### Como rodar

```bash
cd web
npx supabase start            # banco local (Docker), com o seed carregado
npm run dev                   # o app em http://localhost:3000 (se não estiver no ar, o teste sobe sozinho)
npm run test:usabilidade      # roda tudo em 2 celulares simulados
npm run test:usabilidade:relatorio   # abre o relatório, com a foto e o passo a passo de cada falha
```

- Os dois celulares são o **`celular-pequeno`** (375 × 667, como um Android de entrada) e o **`celular`** (Pixel 7).
- Para rodar um só: `npx playwright test --project=celular-pequeno`. Para um arquivo só: `npx playwright test agendado.spec.ts`.
- As fotos de todas as telas ficam em `web/test-results/telas/<celular>/` para a revisão visual.

### Dados de teste

Antes de começar, `tests/usabilidade/preparar.ts` cria um pescador de teste (**Seu Teste**) com dados **só de peixe inteiro**:

- **Peixe agendado para amanhã:** um com 500 kg a R$ 15,00 o kg para o pescador (coleta às 4h, então é o primeiro cartão do início, com entrega na rota) e um com só 2,5 kg (para testar o limite do botão **+**).
- **Fecha o Dia:** "Tambaqui de teste" e "Pescada de teste", com prazo longo.

As espécies e a rota de entrega vêm do seed. No fim, `limpar.ts` apaga o pescador de teste, e com ele saem as ofertas, os pedidos, o peixe agendado e as reservas.
Os telefones de teste são sempre `+55 91 9999` seguidos de 4 números. A limpeza apaga só esse formato e não toca em cadastros reais.

### Quantos testes existem

São **155 testes em cada celular**, ou seja, **310 no total**.

| Arquivo | O que testa | Testes por celular |
|---|---|---|
| `agendado.spec.ts` | peixe agendado, a venda principal | 23 |
| `consumidor.spec.ts` | Fecha o Dia, o complemento (comprar a sobra de hoje) | 16 |
| `produtor.spec.ts` | quem vende no Fecha o Dia, pelo app e pelo WhatsApp | 10 |
| `todas-as-telas.spec.ts` | 5 regras em cada uma das 19 telas | 95 |

### O que cada grupo mede

**Peixe agendado** (`agendado.spec.ts`)

| Tarefa | Meta |
|---|---|
| 1 · Achar o peixe de amanhã | o 1º cartão de "Para amanhã" aparece inteiro **sem rolar**; o cartão mostra o preço por kg **"já com a taxa"**, o dia e a hora da coleta e quem pesca; **todas as espécies** ficam à vista sem arrastar para o lado (no início e na lista); escolher a espécie é **1 toque** e a lista mostra só ela; "Tudo" volta a mostrar todas; sem internet aparece "Tentar de novo" |
| 2 · Reservar | do início ao detalhe é **1 toque**; reservar são **2 toques + 2 campos** (nome e WhatsApp); o **−** não desce de 1 kg e o **+** não passa do que resta; o resumo bate com a conta (**peixe + 10% da Katuu + entrega**) e com o total da barra de baixo; o aviso "Você só paga depois que o lote for confirmado na coleta" aparece sem ficar escondido; o botão **Reservar** aparece sem rolar e tem **pelo menos 56 px** de altura |
| 2 · Erros que ajudam | WhatsApp incompleto mostra o erro **ao sair do campo**, e o erro **some ao digitar**; campo vazio não reclama só por passar por ele; entrega sem endereço leva o **foco ao campo**; as mensagens começam com "Escreva…", dão exemplo e **não culpam a pessoa** |
| 3 · Acompanhar e pagar | a linha do tempo marca o **passo atual** (Reservado → Lote conferido → Pago); antes da conferência **não aparece Pix** nem "Já paguei"; "Simular conferência" leva a **"Falta pagar" com o peso real**; a divisão do Pix (**pescador + Katuu**) soma o total; com entrega, a taxa entra no resumo e aparece **"Entregador"** na divisão; "Já paguei" mostra **"Seu código" com 4 números** e o QR |
| 4 · Buscar | Meus pedidos lista o pedido agendado, que abre em **1 toque**; depois de pagar, o código aparece direto na lista |
| 5 · Desistir | cancelar pede confirmação **dizendo qual pedido** (quilos e peixe); o foco começa em **"Manter pedido"**; no fim o pedido aparece como **cancelado** e "Nada foi cobrado" |

**Fecha o Dia** (`consumidor.spec.ts`)

| Tarefa | Meta |
|---|---|
| Achar a sobra de hoje | fica no início, **embaixo** do peixe de amanhã; o cartão mostra o que é, preço, "de R$ X por", de quem, distância e até quando; "Ver no mapa" é **1 toque** e "Ver lista" volta; sem internet aparece "Tentar de novo" |
| Comprar | botão Comprar visível sem rolar; o total acompanha a quantidade; **2 toques + 1 campo** a partir do início; na 2ª compra, **2 toques e nenhum campo**; sem nome, o botão explica o que falta |
| Pagar | "Copiar código do Pix" aparece sem rolar; o código de retirada só aparece depois de pagar; o passo pago não fica riscado |
| Buscar | código na tela sem rolar; código a **1 toque** (direto em Meus pedidos); lembrete do isopor |
| Desistir | cancelar pede confirmação com o nome do peixe; o foco começa em "Manter pedido" |

**Quem vende** (`produtor.spec.ts`)

| Tarefa | Meta |
|---|---|
| 6 · Começar a vender | cadastro com 3 campos e a escolha entre **pescador e ribeirinho**; publicar = **2 toques + 3 campos**; o formulário diz **"Só peixe inteiro"**, não pede o tipo do produto e o que entra fica como **peixe**; o resto fica em "Mais detalhes" |
| 7 · Entregar | pedido esperando aparece no topo; código errado não culpa ninguém; "Entreguei" nunca fica travado |
| 8 · Parar de vender | pede confirmação com o nome do peixe; Esc desiste |
| 9 · Vender pelo WhatsApp | açaí, camarão, filé e caranguejo recebem uma **resposta curta e educada** ("só peixe inteiro") e não entram na vitrine; peixe inteiro é publicado no Fecha o Dia como peixe |

**Toda tela** (`todas-as-telas.spec.ts`)

Em cada tela: nada rola para o lado (no celular e no computador, 1280 px); tudo que se toca tem **pelo menos 44 × 44 px**; nenhum texto menor que **14 px**; nenhum problema **grave ou crítico** de acessibilidade no axe (WCAG 2.1 AA: contraste, nomes de botões, rótulos); botões com verbo (nada de "OK" ou "Enviar").

As 19 telas: início, Fecha o Dia no mapa, `/agendar`, detalhe do peixe agendado (retirada, entrega e com os erros na tela), pedido agendado (reservado, conferido, conferido com entrega e pago), oferta do Fecha o Dia, pedido do Fecha o Dia (a pagar e pago), Meus pedidos (cheio e vazio), cadastro de vendedor, painel do vendedor, nova venda e perfil do pescador.

### Cuidado ao escrever testes novos

O Next guarda até 3 páginas já visitadas **escondidas** na tela. Um seletor solto, como `main ul li` ou `getByText`, pode achar um elemento da página escondida. Procure **pelo papel e pelo nome** (`getByRole`) dentro de `tela(page)`, que é o `<main>` visível. A barra de navegação fica fora do `<main>`: use `navegacao(page)`.

---

## 2. Teste com pessoas

### Quem chamar

- **5 compradores**: pelo menos 3 com mais de 50 anos ou pouca prática com aplicativos.
- **3 vendedores**: pescadores ou ribeirinhos que vendem no Ver-o-Peso.

Cinco pessoas por perfil já revelam a maior parte dos problemas. Depois de corrigir, teste de novo com outras 5.

### Preparação

- Um celular Android comum, com fonte do sistema no tamanho padrão, e o app aberto na tela inicial.
- Banco limpo com os dados de exemplo: `npx supabase db reset`. Repita entre participantes, porque as ofertas do Fecha o Dia vencem em poucas horas.
- Se der, internet lenta (3G) para simular a realidade das ilhas.
- Duas pessoas da equipe: **quem conduz** (lê as tarefas, não ajuda) e **quem anota** (preenche a folha).
- De 20 a 30 minutos por participante. Peça autorização verbal e grave só a tela, nunca o rosto.

### Regras para quem conduz

1. Diga: *"Estamos testando o aplicativo, não você. Não existe resposta errada."*
2. Leia a tarefa em voz alta e entregue o celular. Peça para a pessoa **falar o que está pensando**.
3. **Não ajude e não aponte.** Se a pessoa perguntar, devolva: *"O que você acha?"*
4. Se ela travar por mais de 2 minutos, marque **não conseguiu** e passe para a próxima tarefa.
5. Depois de cada tarefa, pergunte: *"Foi fácil ou difícil?"* e mostre as carinhas 😣 🙁 😐 🙂 😄 (nota de 1 a 5).

### Tarefas de quem compra

Peixe agendado (a venda principal):

| # | O que dizer | Deu certo quando… | Meta | O que observar |
|---|---|---|---|---|
| C1 | "Você quer peixe para amanhã. Ache uma pescada amarela para reservar." | abre a tela da pescada | ≤ 2 toques, < 1 min | Usa a fileira de peixes? Toca no cartão ou procura um botão? |
| C2 | "Quanto custa o quilo? Esse valor já inclui tudo?" | fala o preço por kg e entende "já com a taxa" | resposta certa | Confunde com o total? Entende que o peso é estimado? |
| C3 | "Reserve 3 kg para buscar no Ver-o-Peso." | chega à tela do pedido | ≤ 4 toques + nome e WhatsApp | Acha o **+**? Lê o aviso de que só paga depois? |
| C4 | "Quando você vai pagar? Quanto?" | diz que paga depois da conferência, pelo peso real | resposta certa | Procura um botão de pagar antes da hora? |
| C5 | Quem conduz toca em **Simular conferência** e diz: "O peixe foi pesado. Agora pague." | toca em **Copiar código do Pix**, diz o que faria no banco e toca **Já paguei** | sem ajuda | Entende por que o valor mudou? Entende a divisão do Pix? |
| C6 | "Você chegou ao Ver-o-Peso. Mostre ao agente o que ele precisa ver." | mostra o código de 4 números ou o QR | ≤ 1 toque a partir do início | Vai em **Meus pedidos**? Lembra do isopor? |
| C7 | "Você mudou de ideia. Cancele o pedido." | cancela e confirma | sem ajuda | Lê a janela de confirmação ou toca direto? |

Fecha o Dia (o complemento):

| # | O que dizer | Deu certo quando… | Meta | O que observar |
|---|---|---|---|---|
| C8 | "Sobrou peixe hoje, mais barato. Compre 1 kg." | chega à tela do pedido | ≤ 3 toques + nome | Acha a seção embaixo do peixe de amanhã? Entende o "de … por" riscado? |
| C9 | "O preço vai mudar mais tarde? Para mais ou para menos?" | entende que baixa, mas que pode acabar | resposta certa | A regra do preço ficou clara? |

### Tarefas de quem vende

| # | O que dizer | Deu certo quando… | Meta | O que observar |
|---|---|---|---|---|
| P1 | "Faça seu cadastro para vender." | vê o painel com "Olá" | < 2 min | Entende o pedido de localização? |
| P2 | "Sobraram 10 kg de tambaqui inteiro. Quer vender a 15 reais o quilo até as 18h." | a venda aparece em "À venda agora" | 2 toques + 3 campos, < 1,5 min | Põe o preço do kg ou do total? Entende o "vai baixando até"? |
| P3 | Quem conduz compra de outro celular e diz: "Chegou um cliente com este código. Entregue." | toca em **Entreguei** com o código certo | sem ajuda | Acha o pedido? Entende o campo do código? |
| P4 | "Acabou o tambaqui. Tire da vitrine." | a venda some da lista | sem ajuda | Entende que quem já comprou continua com o pedido? |
| P5 (opcional) | "Anuncie mandando mensagem pelo WhatsApp." | manda a frase no formato do exemplo | sem ajuda | Copia o exemplo? Inventa outro formato? |

### Perguntas finais (de 1 a 5, com carinhas)

1. "Este aplicativo faz o que eu preciso."
2. "Este aplicativo é fácil de usar."
3. "Eu usaria de novo." (compradores) ou "Eu colocaria meu peixe aqui." (vendedores)
4. Pergunta aberta: *"O que foi mais difícil?"*
5. Pergunta aberta: *"O que você mudaria?"*

### Folha de anotação (uma por pessoa)

```
Participante: P__   Perfil: comprador / produtor   Idade: __   Usa WhatsApp? sim/não   Usa banco no celular? sim/não

Tarefa | Conseguiu? (sim / com ajuda / não) | Tempo | Toques | Nota 1-5 | O que disse / onde travou
C1     |                                     |       |        |          |
C2     |                                     |       |        |          |
...
```

### Como classificar cada problema

| Gravidade | Quando | O que fazer |
|---|---|---|
| **Bloqueia** | a pessoa não conseguiu terminar | corrigir antes da demonstração |
| **Atrapalha** | conseguiu, mas com erro, demora ou pedido de ajuda | corrigir nesta rodada |
| **Incomoda** | só comentou ou hesitou | anotar para depois |

### Sucesso da rodada

- ≥ 80% de sucesso sem ajuda em cada tarefa.
- Nota média ≥ 4 nas perguntas 1 e 2.
- Nenhum problema do tipo **Bloqueia** em C3, C5, C6, P2 e P3.

Cada problema que se repetir em 2 ou mais pessoas vira um teste automático novo em `web/tests/usabilidade/`, para não voltar a acontecer.
