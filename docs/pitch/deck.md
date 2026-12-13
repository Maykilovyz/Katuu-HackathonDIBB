# Deck do pitch da Katuu

Versão para o Hackathon DIB: **12 slides no corpo**, para o pitch de 3 minutos, e um **apêndice** com o resto do pitch original ("Katuu pitch", versão de trabalho, 33 slides), para as perguntas da banca. A fala de cada slide está no [roteiro](roteiro.md), e a demo, em [demo.md](demo.md).

**Regras usadas aqui:**

- O pitch original vence em caso de conflito.
- Todo número leva um rótulo: fonte + ano, "estimativa da equipe", "hipótese" ou "meta". O rótulo aparece na tela, em letra pequena, perto do número.
- Cada número aponta para a sua linha em [docs/fontes.md](../fontes.md) (ex.: "fontes nº 5a").
- Foto que não é da Katuu leva o selo "IMAGEM ILUSTRATIVA". Tela do app leva "Tela do protótipo · dados de demonstração fictícios".
- Campos que a equipe ainda precisa preencher aparecem entre colchetes, como `[NOME — função]`.

**Estilo:** fundo azul Katuu `#003372` ou claro `#F3F6F7`, títulos em Archivo 800, o degradê da marca (azul rio → verde folha) em faixas finas, pouco texto e um número grande por slide. No rodapé de todo slide: "Certeza no rio · NN / 12".

**Critérios da banca, onde estão:**

| Critério | Slides |
|---|---|
| Viabilidade financeira e de execução | 7 (modelo de negócio), 11 (próximos passos), apêndice A6 e A8 |
| ESG/ODS | 9 (ODS), 2 (perda) |
| Apresentação | todos; demo ao vivo no 4 |
| Alinhamento com o desafio | 1 e 2 (`[trilha oficial do desafio]`) |
| Engajamento | 4 (demo), 12 (convite ao piloto e link do app) |

---

## Corpo (12 slides)

### Slide 1 · Capa

**Na tela:**

> **Katuu**
> Peixe agendado. Do Ver-o-Peso, em Belém.
> **Certeza no rio.**
> Pescar melhor. Vender antes. Perder menos.
> `[trilha oficial do desafio]` · Hackathon DIB · `[data]`

Rodapé pequeno: "Estágio: modelo desenhado e debatido; validação de campo e piloto ainda por fazer. Todo número deste pitch está rotulado."

**Visual:** logo Katuu negativa sobre o azul Katuu. À direita, a capa do README (`docs/imagens/capa.png`, só a parte dos três celulares) ou a foto do slide 1 do pitch original, com o selo "IMAGEM ILUSTRATIVA".

**Números:** nenhum.

---

### Slide 2 · Problema

**Título:** Hoje, a incerteza pesa dos dois lados do balcão.

**Na tela:**

| Quem vende | Quem compra |
|---|---|
| Vai ter comprador? | Vai ter peixe? |
| Por quanto? | De onde veio? |
| Quando eu recebo? | Quando eu pago? |

Número grande: **~40%** — "do pescado do Pará é desperdiçado".

Linha de baixo (redação do pitch, mantida por decisão da equipe): "E o acesso não é garantido: em 2023, o Pará teve a maior proporção de domicílios em insegurança alimentar do país."

**Visual:** duas colunas com ícones de linha (pescador / balcão). Ilustração discreta: "de cada 10 kg, 4 se perdem" (10 caixas, 4 apagadas).

**Números e fontes:**

| Número | Rótulo na tela | Fonte |
|---|---|---|
| ~40% | "Estimativa do Ministério da Pesca (2014), citada em estudo sobre o Ver-o-Peso (Souza et al., 2019)" | fontes nº 1 |
| de cada 10 kg, 4 se perdem | "Ilustração da estimativa acima" | fontes nº 12 |
| 2023, maior proporção de domicílios em insegurança alimentar | "Dado de 2023 citado pelo Brasil de Fato (jun/2025)" | fontes nº 2 (os números do IBGE ficam só nas respostas à banca, no roteiro) |

---

### Slide 3 · Validação

**Título:** O que os estudos já mostram, e o que falta provar.

**Na tela:**

- Número grande: **42%** — "do preço da feira ficava com o pescador: R$ 10,50 de R$ 25/kg da pescada amarela".
- **R$ 107** por viagem na safra, para 3 pescadores · **R$ 3,60** na entressafra — "lucro médio da canoa".
- "O combustível é 54% dos custos variáveis da viagem."
- Faixa embaixo: **"Falta validar em campo:** entrevistas com pescadores, restaurantes e entregadores nas semanas 1 e 2 do piloto."

**Visual:** à esquerda, uma barra de R$ 25 com a fatia de R$ 10,50 destacada (42%). À direita, duas canoas: safra e entressafra. Etiqueta "[ Hoje · dados de estudos ]".

**Números e fontes:**

| Número | Rótulo na tela | Fonte |
|---|---|---|
| 42%, R$ 10,50, R$ 25/kg | "Ver-o-Peso, abril de 2019 (Rosa e Lobato, 2021)" | fontes nº 3 |
| R$ 107 (safra), 3 pescadores, R$ 3,60 (entressafra) | "Canoas de Cuiarana, Salinópolis, valores de 2016" | fontes nº 5a |
| 54% dos custos variáveis | "Mesmo estudo, 2016" | fontes nº 5b |

---

### Slide 4 · Solução (com a demo)

**Título:** Peixe agendado: combinado antes, pago depois da conferência.

**Na tela:** quatro passos curtos, um sob cada tela.

1. **Escolhe** o peixe de amanhã.
2. **Reserva** sem pagar: peso e preço estimados.
3. **Lote conferido** na coleta: paga o Pix pelo peso real.
4. **Retira** com o código, ou recebe na rota.

Linha de baixo: "Só peixe inteiro, in natura, no gelo. Espécie em defeso não abre reserva. No piloto, o pedido começa pelo WhatsApp e pelo agente de campo."

**Visual:** quatro celulares lado a lado com as capturas do protótipo:

- `docs/pitch/telas/01-inicio.png`
- `docs/pitch/telas/02-reservar.png`
- `docs/pitch/telas/03-conferido-pix.png`
- `docs/pitch/telas/04-codigo.png`

Selo: "Tela do protótipo · dados de demonstração fictícios · conferência simulada e Pix de teste". **É aqui que entra a demo ao vivo** ([demo.md](demo.md)); se ela travar, o vídeo `docs/pitch/demo.webm` toca neste mesmo slide.

**Números e fontes:**

| Número | Rótulo na tela | Fonte |
|---|---|---|
| R$ 14,30/kg e R$ 13,00 para o pescador + 10% (dentro da tela) | "hipótese" | fontes nº 9 |
| Coleta amanhã, 6h às 9h (dentro da tela) | "exemplo de tela" | fontes nº 14 |
| Demais valores das telas (peso, totais, código) | "dados de demonstração fictícios" | dados do `supabase/seed.sql`, não são afirmação do pitch |

---

### Slide 5 · Mercado

**Título:** Grande Belém: onde a Katuu começa a olhar.

**Na tela:**

- Número grande: **R$ 474 mi** — "Grande Belém".
- "O piloto é bem menor: 1 rota concentrada."

**Visual:** dois círculos concêntricos fora de escala (Grande Belém → piloto, 1 rota), com a nota "Ilustração fora de escala". O teto de R$ 1,75 bi fica no apêndice (A13), porque a abrangência ainda não foi confirmada.

**Números e fontes:**

| Número | Rótulo na tela | Fonte |
|---|---|---|
| R$ 474 mi | "Estimativa da equipe (método a documentar)" | fontes nº 6 |
| 1 rota | proposta do piloto | fontes nº 14 |

---

### Slide 6 · Concorrentes

**Título:** Com quem disputamos o pedido.

**Na tela:**

| Alternativa | O que faz bem | Onde a Katuu entra |
|---|---|---|
| Peixarias | Peixe na hora, perto de casa | Combinado antes, origem do lote |
| Feiras e Ver-o-Peso | Variedade, preço negociado, costume | Hora marcada, sem ir à feira |
| Grupos de WhatsApp | Custo zero, confiança pessoal | O mesmo WhatsApp, com lote registrado |
| Regatões e atravessadores | Buscam na porta, pagam à vista, financiam | Canal a mais, sem exclusividade |
| Food To Save | App de sacolas com excedentes de lojas; atua em Belém, sem peixe | Só peixe, agendado antes |

Rodapé: "Leitura da equipe, a validar em campo. Nenhuma das alternativas é parceira da Katuu."

**Visual:** tabela limpa, com a coluna "Onde a Katuu entra" no azul rio.

**Números e fontes:**

| Número | Rótulo na tela | Fonte |
|---|---|---|
| Food To Save em Belém: 36 parceiros, nenhum de peixe (no rodapé) | "Página oficial de Belém, consultada em dez/2026" | fontes nº 11 |

---

### Slide 7 · Modelo de negócio

**Título:** Como a Katuu ganha: 10% por pedido, pagos por quem compra.

**Na tela:** três blocos.

| Quem compra paga | Katuu | Pescador recebe |
|---|---|---|
| **R$ 14,30/kg** | **R$ 1,30/kg** | **R$ 13/kg** |
| R$ 13 combinados + 10%. Hoje o feirante paga R$ 18/kg ao atravessador. | Para pagar rota, gelo e agente de campo. Com 300 kg por rota, seriam R$ 390. | O preço combinado inteiro: +24%. Hoje recebe R$ 10,50/kg do atravessador. |

Linhas de baixo:

- "Retirada sem frete. Entrega só com taxa, paga por quem compra."
- "O Pix se divide depois da conferência: pescador, entregador e Katuu."
- "A pergunta do piloto: os 10% cobrem caixa, gelo, rota e agente de campo?"
- Nota pequena: "No Ver-o-Peso, o balanceiro cobra cerca de 6% do valor da venda, pago por quem vende o peixe (dado de 2014)."

**Visual:** os três blocos com setas. Ao lado, o celular com `docs/pitch/telas/05-divisao-com-entrega.png` (divisão em três partes, taxa de entrega de teste). Etiqueta "[ Hipótese ]".

**Números e fontes:**

| Número | Rótulo na tela | Fonte |
|---|---|---|
| 10%, R$ 14,30, R$ 1,30, 300 kg, R$ 390 | "Hipótese" ("10% sobre o preço combinado") | fontes nº 9 |
| R$ 13 e +24% | "Hipótese" | fontes nº 4 |
| R$ 10,50 | "Abril de 2019 (estudo da cadeia em Belém)" | fontes nº 3 |
| R$ 18/kg | "Preço do atravessador ao feirante, abril de 2019" | fontes nº 3b |
| 6% do balanceiro | "Dado de 2014, pago por quem vende" | fontes nº 8 |

---

### Slide 8 · Diferenciais

**Título:** Por que a Katuu é diferente.

**Na tela:** cinco linhas, uma palavra forte cada.

1. **Antes:** pedido combinado antes da saída ou da coleta.
2. **Conferido:** o comprador só paga depois que o lote é pesado e conferido. Se o peixe não vier, ninguém paga.
3. **Inteiro:** só peixe inteiro, in natura, no gelo. Filé e posta ficam fora.
4. **Honesto:** janela de entrega, não horário exato. Preço combinado a cada pedido.
5. **A mais:** canal a mais para o pescador, sem exclusividade. O atravessador segue como opção.

**Visual:** cinco ícones de linha (calendário, balança, peixe, relógio, barco), sem foto.

**Números:** nenhum.

---

### Slide 9 · ODS

**Título:** Três ODS, ligados a ações concretas.

**Na tela:**

| ODS 2 · Fome zero e agricultura sustentável | ODS 12 · Consumo e produção responsáveis | ODS 14 · Vida na água |
|---|---|---|
| Venda combinada e pagamento certo para o pequeno produtor. Comida fresca com origem conhecida. | Pedido agendado para reduzir a perda de pescado. Registro da origem e do lote. | Respeito ao defeso. Lote sem origem legal não entra. |

Rodapé: "Ações previstas; indicadores a definir no piloto. Não é certificação nem selo. Referência: Objetivos de Desenvolvimento Sustentável da ONU."

**Visual:** os três ícones oficiais dos ODS 2, 12 e 14 (cores da ONU), com o texto embaixo.

**Números e fontes:**

| Número | Rótulo na tela | Fonte |
|---|---|---|
| ODS 2, 12 e 14 e os nomes | "ONU Brasil" | fontes nº 13 |

---

### Slide 10 · Time

**Título:** Quem faz a Katuu.

**Na tela:** quatro cartões.

- `[NOME — função]` · `[experiência com pesca, logística, vendas ou tecnologia]`
- `[NOME — função]` · `[experiência relevante]`
- `[NOME — função]` · `[experiência relevante]`
- `[NOME — função]` · `[experiência relevante]`

Linha de baixo: "Procuramos: um pescador ou produtor parceiro e alguém da área sanitária para o piloto."

**Visual:** fotos reais da equipe (a preencher), em círculos. Não usar foto de banco de imagens como se fosse a equipe.

**Números:** nenhum.

---

### Slide 11 · Próximos passos

**Título:** Começar pequeno: uma rota, oito semanas.

**Na tela:**

| Semanas 1 e 2 · Conversar | Semanas 3 a 5 · Primeiros pedidos | Semanas 6 a 8 · Medir |
|---|---|---|
| Ouvir pescadores, restaurantes, mercadinhos e entregadores. Abrir conversa com a Adepará e a vigilância sanitária. Checar o nome Katuu. | Poucos clientes em uma rota concentrada, por WhatsApp e agente de campo. Famílias: retirada sem frete. | Pedidos repetidos, entregas na janela, perda por lote, prazo de pagamento ao pescador, custo de gelo, caixa e combustível. |

Faixa embaixo: **Meta: 50 clientes · R$ 4,68 mi** — "Meta da equipe (base a definir). Nossa meta, não o nosso resultado."

**Visual:** linha do tempo horizontal com os três trechos. Etiqueta "[ Proposta · cronograma a ajustar ]".

**Números e fontes:**

| Número | Rótulo na tela | Fonte |
|---|---|---|
| 8 semanas (1 e 2, 3 a 5, 6 a 8), 1 rota | "Proposta" | fontes nº 14 |
| 50 clientes, R$ 4,68 mi | "Meta da equipe (base a definir)" | fontes nº 10 |

---

### Slide 12 · Fechamento

**Título:** Vamos testar juntos, em uma rota.

**Na tela:**

> Procuramos quem queira entrar no piloto: pescadores e produtores, restaurantes e mercadinhos, entregadores e quem apoie a regularização.
>
> **Pescar melhor. Vender antes. Perder menos.**
>
> Teste o protótipo: cirfra.vercel.app
> Contato: `[nome]` · `[WhatsApp]` · `[e-mail]`

Rodapé: "Fecha o Dia: complemento de resgate no fim da tarde, fora do centro do modelo."

**Visual:** QR Code grande para o app (gerar só depois que o site publicado tiver a versão nova). Foto do slide 17 do pitch original, com o selo "IMAGEM ILUSTRATIVA".

**Números:** nenhum.

---

## Apêndice (slides de reserva para perguntas)

Ficam depois do slide 12, numerados A1, A2… Só aparecem se a banca perguntar.

### A1 · Demo em capturas (plano C)

**Na tela:** "Reserve → conferência → Pix de teste → código." **Visual:** as quatro capturas de `docs/pitch/telas/01-inicio.png` a `04-codigo.png`, grandes, com setas entre elas. Selo "Tela do protótipo · dados de demonstração fictícios". **Números:** só os de dentro das telas (fontes nº 9 e 14, mais dados fictícios do seed).

### A2 · Na tela do app (slide 6 do original)

**Na tela:** "Na vitrine: peixe inteiro, in natura." Peixe inteiro, fresco e no gelo. Filé e posta são pescado beneficiado e, em geral, exigem estabelecimento registrado e inspeção. Espécie em defeso não aparece. Preço e peso são estimados na reserva e fechados no lote conferido. Rodapé: "Exigências de inspeção a confirmar com a Adepará e a vigilância sanitária." **Visual:** `docs/pitch/telas/02-reservar.png`. **Números:** tambaqui de 2 a 3 kg e coleta das 6h às 9h, "tela ilustrativa" (fontes nº 14).

### A3 · A virada e como funciona (slides 4 e 5 do original)

**Na tela:** "De venda avulsa e entrega dispersa para peixe agendado." Quatro passos: pedido, confirmação, coleta e rota, entrega e pagamento. "[ Fluxo a validar ] Primeiro WhatsApp e agente de campo. App simples só depois que o fluxo funcionar." Canal adicional ao atravessador, não substituto. **Números:** nenhum.

### A4 · Para quem: uma promessa para cada lado (slides 7 e 26 a 29 do original)

**Na tela:** Pescador: pedido combinado antes da saída, pagamento certo no prazo. Restaurante: hora marcada e origem do lote. Família: pedido simples, até por WhatsApp, retirada sem frete no começo. Entregador: várias entregas no mesmo trajeto, valor por rota combinado antes. Rodapé: "Compromissos de operação a provar no piloto." **Visual:** quatro fotos com o selo "IMAGEM ILUSTRATIVA". **Números:** nenhum.

### A5 · Quanto sobra para o pescador (slide 8 do original)

**Na tela:** 42% do preço da feira com o pescador (R$ 10,50 de R$ 25/kg) → com a Katuu, +24% por quilo (R$ 13 em vez de R$ 10,50). Lucro da canoa: R$ 107 por viagem na safra, para 3 pescadores; R$ 3,60 na entressafra. O combustível é 54% dos custos variáveis da viagem. Custo extra de levar o peixe à coleta: a medir no piloto. **Números e fontes:** 42%, R$ 10,50, R$ 25, abril de 2019 (nº 3); +24%, R$ 13, hipótese (nº 4); R$ 107, R$ 3,60, 3 pescadores, valores de 2016 (nº 5a); 54% dos custos variáveis, 2016 (nº 5b); R$ 18, abril de 2019 (nº 3b).

### A6 · Quem paga a operação (slide 11 do original)

**Na tela:** Caixa térmica: da Katuu, emprestada ao produtor da rota. Gelo: o pescador segue levando o da pesca; da coleta à entrega, é da Katuu, dentro da taxa. Entregador: pago por rota, saindo da taxa; entrega em casa só com taxa paga por quem compra. "A pergunta do piloto: os 10% cobrem caixa, gelo, rota e agente de campo? Se não cobrirem, o modelo muda antes de crescer." Etiqueta "[ Hipótese · a medir no piloto ]". **Números:** 10% (hipótese, nº 9).

### A7 · Perguntas difíceis (slide 13 do original)

**Na tela:** E se o peixe não vier? O comprador não paga. O pescador é livre para vender? Pode não ser; começamos por quem já vende livre. O QR garante segurança? Não: é declaração do vendedor, conferida na coleta. E a inspeção sanitária? Só peixe inteiro, in natura; inspeção e defeso com a Adepará e a vigilância antes de crescer. **Números:** nenhum.

### A8 · Meta inicial (slide 14 do original)

**Na tela:** 50 clientes · R$ 4,68 mi. Conta ilustrativa: R$ 4,68 mi ÷ 50 = R$ 93,6 mil por cliente no período, ou R$ 7,8 mil por mês se forem 12 meses. "Nossa meta, não o nosso resultado. Nenhum cliente está declarado neste pitch." Rodapé: "Meta da equipe (base a definir): horizonte e base (valor dos pedidos ou receita) ainda a confirmar." **Números e fontes:** 50, R$ 4,68 mi, R$ 93,6 mil, R$ 7,8 mil, 12 meses, meta (nº 10).

### A9 · Atravessador e crédito (slide 19 do original)

**Na tela:** "O atravessador também é banco." Em muitas comunidades, ele adianta gelo, combustível e rancho e compra a produção. Como a Katuu lida: começar por quem já vende livre; comprar só a parte livre da produção; canal a mais, sem exclusividade; não prometer crédito agora. Etiqueta "[ Pergunta de campo · a confirmar ]". **Números:** nenhum.

### A10 · Risco da pré-venda (slide 20 do original)

**Na tela:** "Se o peixe não vier, o comprador não paga." Pescou menos ou nada: pedido cancelado, sem custo. Chegou o defeso: a espécie sai da vitrine e a reserva é cancelada sem custo. Peixe fora do combinado: o comprador recusa na conferência e não paga. "Quem assume o risco: Katuu e pescador perdem a venda; o comprador não perde dinheiro." Etiqueta "[ Regra proposta · a validar ]". **Números:** nenhum.

### A11 · QR e confiança no lote (slide 21 do original)

**Na tela:** "O QR é uma declaração, não um certificado." Quem declara espécie, hora e local é o pescador; o agente de campo confere na coleta, com foto, pesagem, avaliação do comprador e suspensão de quem mentir. "[ Hipótese ] Etiquetas com QR impressas em 3D (PLA), fora do contato direto com o peixe. Custo e higiene a validar; não existe ainda." Etiqueta "[ Plano · ainda não implementado ]". **Números:** nenhum.

### A12 · Conformidade (slide 22 do original)

**Na tela:** "Regularizar antes de crescer." Inspeção sanitária (SIM, SIE ou SIF, conforme o alcance da venda), defeso e origem legal, rastreio e cadeia do frio. "Isto é um plano. Não há parceria fechada nem selo obtido." **Números:** nenhum.

### A13 · Mercado: o teto (slide 23 do original)

**Na tela:** **R$ 1,75 bi** — "o teto recente estimado do mercado que a Katuu observa. Isto é o teto, não a nossa receita." Rodapé: "Estimativa da equipe (método a documentar). Abrangência a confirmar: pode ser o Pará inteiro." **Números e fontes:** R$ 1,75 bi e R$ 474 mi, estimativa da equipe (nº 6).

### A14 · De onde vem o peixe (slide 24 do original)

**Na tela:** **25.950 t** — "de peixe de cultivo no Pará em 2025 (Anuário Peixe BR 2026)". "Não inclui a pesca de captura, que é o peixe do Ver-o-Peso; este pitch não traz número desse volume. Não somar nem confundir. O defeso se aplica à pesca de captura." **Números e fontes:** 25.950 t, 2025, Anuário Peixe BR 2026 (nº 7).

### A15 · Conta aberta (slide 25 do original)

**Na tela:** "Prazo para o restaurante, sem quebrar o caixa." Limite por cliente, começando pequeno; prazo curto, registrado a cada entrega; aceite na entrega; novo pedido só com o anterior em dia; teto de exposição definido pelo caixa da Katuu; origem do capital de giro a definir. "Nada aqui é oferta já fechada." **Números:** nenhum.

### A16 · O que não vamos prometer (slide 31 do original)

**Na tela:** Perda zero → a meta é perder menos, medida por lote. Eliminar o atravessador → ele paga à vista e busca na porta. Preço fixo → em produto sazonal, o preço se combina a cada pedido. Horário exato de entrega → chuva, trânsito e maré pedem janela honesta. Peixe sem origem legal ou no defeso → não entra. Conta aberta para todos → é condição por cliente, com limite. Selo, parceria ou resultado → que ainda não existem. "Prometer só o que dá para cumprir." **Números:** nenhum.

### A17 · Estágio e pendências (slide 32 do original)

**Na tela:** O que temos: modelo desenhado e debatido; recorte (peixe agendado, Ver-o-Peso, rota concentrada); identidade da marca; hipóteses e metas rotuladas; **protótipo funcionando: reservar → conferência simulada → Pix de teste → código**. O que falta: validação com pescadores, restaurantes e entregadores; quem financia a saída; piloto; inspeção e defeso; equipe `[a preencher]`; custo e higiene das etiquetas em PLA. Alerta: "O nome Katuu ainda não foi checado em marca, domínio, redes sociais e possíveis conflitos. Não afirmamos que está livre." **Números:** nenhum.

### A18 · O que o chão do Pará nos ensinou (slide 33 do original)

**Na tela:** Começar estreito. Confiança é pessoal. Produtor quer receber certo e rápido. Restaurante compra fiado. Atravessador paga à vista. Família quer conferir. O tempo manda. WhatsApp antes de app. Sem preço fixo. **Números:** nenhum.

### A19 · O que o protótipo já faz e o que não faz

**Na tela:** Já faz: reserva com peso e preço estimados, trava de estoque, defeso bloqueando a reserva, linha do tempo, valor final pelo peso real, divisão do Pix, código e QR, Fecha o Dia com preço caindo e bot de WhatsApp só para peixe inteiro. Ainda não faz: QR por caixa, etiqueta em PLA, tela do agente de campo, tela da rota e do entregador, impressora, cadastro do agendamento pelo pescador no app, Pix real, login por telefone, modo sem internet, fotos do lote de verdade (hoje: fotos ilustrativas da espécie). **Visual:** `docs/pitch/telas/05-divisao-com-entrega.png`. **Números:** nenhum além dos de dentro da tela (dados fictícios).

---

## De onde veio cada slide do pitch original

| Original | Onde ficou |
|---|---|
| 1 Capa | Slide 1 |
| 2 O problema hoje | Slide 2 |
| 3 O tamanho da perda | Slide 2 |
| 4 A virada | Slide 4 (frase) e A3 |
| 5 Como funciona | Slide 4 e A3 |
| 6 Na tela do app | Slide 4 (as telas reais) e A2 |
| 7 Para quem | A4 |
| 8 Quanto sobra para o pescador | Slide 3 e A5 |
| 9 Mercado | Slide 5 |
| 10 Modelo de receita | Slide 7 |
| 11 Quem paga a operação | A6 |
| 12 Concorrência | Slide 6 |
| 13 Perguntas difíceis | A7 |
| 14 Meta inicial | Slide 11 (faixa) e A8 |
| 15 Plano de entrada | Slide 11 |
| 16 Equipe | Slide 10 |
| 17 Convite ao piloto | Slide 12 |
| 18 Apêndice (índice) | este apêndice |
| 19 Atravessador e crédito | A9 |
| 20 Risco da pré-venda | A10 |
| 21 Confiança no lote | A11 |
| 22 Conformidade | A12 |
| 23 Mercado (teto) | A13 |
| 24 De onde vem o peixe | A14 |
| 25 Conta aberta | A15 |
| 26 a 29 Promessas | A4 |
| 30 Impacto e ODS | Slide 9 |
| 31 Honestidade | A16 |
| 32 Estágio e pendências | A17 |
| 33 Aprendizados | A18 |
