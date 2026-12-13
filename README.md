<p align="center">
  <img src="docs/imagens/capa.png" alt="Katuu: pescar melhor, vender antes, perder menos. Três telas do app: o início com o peixe de amanhã, a reserva de uma pescada amarela e o código de retirada de um pedido pago." width="100%">
</p>

<p align="center">
  <a href="https://cirfra.vercel.app"><b>Abrir o app</b></a> ·
  <a href="#como-funciona">Como funciona</a> ·
  <a href="#como-a-katuu-ganha">Como a Katuu ganha</a> ·
  <a href="#o-que-já-funciona">O que já funciona</a> ·
  <a href="docs/desenvolvimento.md">Guia técnico</a>
</p>

# Katuu

**Certeza no rio.** A Katuu organiza a venda de **peixe agendado** a partir do Ver-o-Peso, em Belém. Quem compra reserva hoje o peixe de amanhã, com peso e preço estimados, e **só paga depois que o lote é conferido na coleta**. O pescador sai para pescar sabendo que já tem comprador.

Protótipo criado para o **Hackathon DIB**, em Belém do Pará. Estágio: o modelo está desenhado e debatido; a validação de campo e o piloto ainda vão acontecer. Cada número deste texto traz a fonte ou o rótulo (estimativa, hipótese ou meta). A checagem completa está em [docs/fontes.md](docs/fontes.md).

## O problema

Hoje, a incerteza pesa dos dois lados do balcão.

| Quem vende: pescador e produtor | Quem compra: restaurante, mercadinho e família |
|---|---|
| Vai ter comprador hoje? | Vai ter peixe? Chega a tempo? |
| Por quanto vão pagar? | Está fresco? De onde veio? |
| Quando eu recebo? | Quando eu pago? |

Sem nada combinado antes, cada um se vira na hora. E o caminho também é incerto: chuva da tarde, alagamento, trânsito e maré.

Cerca de **40% do pescado do Pará é desperdiçado**, segundo estimativa do Ministério da Pesca (2014) citada em estudo sobre o Ver-o-Peso (Souza et al., 2019). E quem pesca fica com pouco: **42% do preço da feira ficava com o pescador**, R$ 10,50 de R$ 25/kg da pescada amarela (Ver-o-Peso, abril de 2019). Peixe não falta no Pará. Falta previsibilidade.

## A ideia

**1. Combinar antes.** Quem compra escolhe a espécie, a quantidade e a janela de coleta. O pescador confirma o que consegue entregar. Preço e quantidade ficam registrados.

**2. Pagar depois da conferência.** A reserva é uma intenção de compra. Na coleta, de manhã e com gelo, o lote é pesado e conferido. Só então o comprador paga, pelo peso real. Se o peixe não vier, ninguém paga nada.

**3. Uma rota concentrada.** A base é o Ver-o-Peso. Quem compra busca sem frete ou recebe numa rota com várias entregas no mesmo trajeto, com taxa.

**Só peixe inteiro, in natura, no gelo.** Filé e posta são pescado beneficiado e, em geral, exigem estabelecimento registrado e inspeção, então ficam fora. Espécie em defeso não abre reserva.

No piloto, o pedido começa pelo WhatsApp e pelo agente de campo. O app mostra como o fluxo fica para quem compra.

## Como funciona

```mermaid
flowchart LR
  A["Pescador agenda o peixe<br/>com o agente de campo"] --> B["Comprador reserva<br/>peso e preço estimados"]
  B --> C["Lote pesado e conferido<br/>na coleta da manhã"]
  C --> D["Comprador paga o Pix<br/>pelo peso real"]
  D --> E["Retira com o código<br/>ou recebe na rota"]
  classDef marinho fill:#003372,stroke:#003372,color:#FFFFFF
  classDef azul fill:#0F5CB2,stroke:#0F5CB2,color:#FFFFFF
  class A,B,D,E marinho
  class C azul
```

### Para quem compra

<table>
  <tr>
    <td align="center" valign="top" width="25%">
      <img src="docs/imagens/inicio.png" alt="Tela inicial: Reserve o peixe de amanhã, botões por espécie e a pescada amarela para amanhã a R$ 14,30 o quilo" width="190"><br>
      <b>Escolhe o peixe de amanhã</b><br>
      Um botão por espécie. O preço por kg já vem com a taxa.
    </td>
    <td align="center" valign="top" width="25%">
      <img src="docs/imagens/oferta.png" alt="Reserva para amanhã de pescada amarela: in natura, peixe inteiro, no gelo, peso estimado, preço por kg, origem, pescador, coleta das 6h às 9h e o botão Reservar" width="190"><br>
      <b>Reserva sem pagar</b><br>
      Peso estimado, origem, pescador e janela de coleta. Retirada sem frete ou entrega na rota, com taxa.
    </td>
    <td align="center" valign="top" width="25%">
      <img src="docs/imagens/pagar.png" alt="Lote conferido: total a pagar, botão Copiar código do Pix e o quadro Como o seu Pix se divide entre pescador e Katuu" width="190"><br>
      <b>Paga depois da conferência</b><br>
      O valor segue o peso real. A tela mostra como o Pix se divide.
    </td>
    <td align="center" valign="top" width="25%">
      <img src="docs/imagens/codigo.png" alt="Pedido pago: linha do tempo Reservado, Lote conferido, Pago, e o código de 4 números com QR" width="190"><br>
      <b>Busca com o código</b><br>
      Quatro números e um QR para mostrar na retirada.
    </td>
  </tr>
</table>

No protótipo, a conferência é simulada por um botão de demonstração (na operação, quem pesa e confere é o agente de campo) e o Pix é de teste: nenhum dinheiro é cobrado.

## Como a Katuu ganha

**10% por pedido, pagos por quem compra**, sobre o preço combinado com o pescador. O pescador recebe o preço combinado inteiro. Exemplo com pescada amarela:

| | Por quilo | Rótulo |
|---|---|---|
| Pescador recebe | R$ 13,00 | hipótese (hoje recebe R$ 10,50 do atravessador, abril de 2019) |
| Katuu (10%) | R$ 1,30 | hipótese: paga rota, gelo e agente de campo |
| Comprador paga | R$ 14,30 | hipótese (hoje o feirante paga R$ 18 ao atravessador, abril de 2019) |

- **Retirada sem frete.** Entrega só com taxa, paga por quem compra.
- **Pix dividido depois da conferência**, entre pescador, entregador e Katuu. No protótipo, é Pix de teste.
- Para comparar: no Ver-o-Peso, o balanceiro cobra cerca de 6% do valor da venda, pago por quem vende o peixe (dado de 2014).
- A pergunta do piloto: os 10% cobrem caixa, gelo, rota e agente de campo? Se não cobrirem, o modelo muda antes de crescer.

Fontes e contas: linhas 3, 3b, 4, 8 e 9 de [docs/fontes.md](docs/fontes.md).

## Fecha o Dia: o complemento

O centro da Katuu é o peixe agendado. O **Fecha o Dia** é um complemento de resgate no fim da tarde: o peixe inteiro que sobrou entra com preço baixando sozinho até a hora marcada, e quem está perto compra, paga o Pix de teste e busca com um código. Aparece no início do app, depois do peixe de amanhã.

<table>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="docs/imagens/vender.png" alt="Formulário Que peixe sobrou hoje? com foto, o que é, quanto tem e preço" width="190"><br>
      <b>Anuncia em poucas perguntas</b><br>
      Que peixe é, quanto tem, o preço e até que horas vende. Só peixe inteiro.
    </td>
    <td align="center" valign="top" width="33%">
      <img src="docs/imagens/painel.png" alt="Painel da vendedora com um pedido pago para entregar e o total vendido no dia" width="190"><br>
      <b>Entrega e confere</b><br>
      O pedido novo aparece no topo, ao vivo. Na entrega, digita o código e toca <i>Entreguei</i>.
    </td>
    <td valign="top" width="33%">
      <b>Ou manda pelo WhatsApp</b><br><br>
      Sem abrir o app, numa mensagem só, com foto se quiser:
      <br><br>
      <code>pescada 10 kg 18 2h</code>
      <br><br>
      A Katuu responde "Publicado no Fecha o Dia", com o preço e a hora em que o anúncio sai do ar. Só aceita peixe inteiro: posta, filé, camarão e açaí recebem uma resposta educada. Mandou <code>encerrar</code>, o anúncio sai na hora.
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/imagens/mapa.png" alt="Fecha o Dia no mapa de Belém e das ilhas, com o peixe de hoje marcado" width="230"><br>
  <sub>O Fecha o Dia também aparece no mapa, com o botão "Ver no mapa".</sub>
</p>

## Feito para quem tem pouca intimidade com celular

Boa parte de quem vende e de quem compra na feira usa pouco o celular. Por isso:

- **Três abas com nome escrito:** Comprar, Meus pedidos, Vender.
- **Uma ação principal por tela**, com o botão sempre à vista, sem precisar rolar.
- **Palavras do dia a dia:** "Reservar", "Lote conferido", "Já paguei", "Pago · pode buscar".
- **Letra grande e botões grandes**, com contraste para ler no sol.
- **Nada some sem perguntar:** cancelar um pedido ou parar de vender pede confirmação.
- **Internet fraca não trava a tela:** o app avisa o que aconteceu e o que fazer.

Isso é medido, não só prometido: **310 verificações automáticas** em dois tamanhos de celular contam os toques de cada tarefa, conferem se o botão principal aparece sem rolar, o tamanho da letra e do toque e a acessibilidade. Também há um [roteiro para testar com pessoas de verdade](docs/teste-de-usabilidade.md).

## Por que é diferente

Com quem a Katuu disputa o pedido (leitura da equipe, a validar em campo):

| Alternativa | O que faz bem | Onde a Katuu entra |
|---|---|---|
| Peixarias | Peixe na hora, perto de casa | Pedido combinado antes e origem do lote |
| Feiras e Ver-o-Peso | Variedade, preço negociado, costume | Hora marcada, sem ir à feira |
| Grupos de WhatsApp | Custo zero e confiança pessoal | O mesmo WhatsApp, com o lote registrado |
| Regatões e atravessadores | Buscam na porta, pagam à vista, financiam | Canal a mais, sem exclusividade |
| Food To Save | App de sacolas com excedentes de lojas; atua em Belém (36 parceiros em dez/2026, nenhum de peixe) | Só peixe, agendado antes |

Nenhuma das alternativas é parceira da Katuu. O que precisamos provar: pedido combinado antes, lote conferido e pagamento no prazo valem a troca para quem já compra de outro jeito.

## O que não prometemos

- **Perda zero.** A meta é perder menos, medida por lote no piloto.
- **Acabar com o atravessador.** Ele paga à vista e busca na porta. A Katuu é um canal a mais.
- **Preço fixo.** Peixe é sazonal: o preço se combina a cada pedido.
- **Horário exato de entrega.** Chuva, trânsito e maré pedem uma janela honesta.
- **Selo, parceria ou resultado** que ainda não existem. O nome Katuu também ainda não foi checado em marca, domínio e redes.

## Impacto e próximos passos

Três Objetivos de Desenvolvimento Sustentável da ONU, ligados a ações concretas (ações previstas, indicadores a definir no piloto; não é selo nem certificação):

- **ODS 2, Fome zero e agricultura sustentável:** venda combinada e pagamento certo para o pequeno produtor; comida fresca com origem conhecida.
- **ODS 12, Consumo e produção responsáveis:** pedido agendado para reduzir a perda de pescado; registro da origem e do lote.
- **ODS 14, Vida na água:** respeito ao defeso; lote sem origem legal não entra.

**Piloto proposto de 8 semanas, em uma rota:** nas semanas 1 e 2, ouvir pescadores, restaurantes, mercadinhos e entregadores e abrir conversa com a Adepará e a vigilância sanitária; nas semanas 3 a 5, os primeiros pedidos; nas semanas 6 a 8, medir pedidos repetidos, entregas na janela, perda por lote, prazo de pagamento ao pescador e o custo de gelo, caixa e combustível por rota.

## O que já funciona

Protótipo em **[cirfra.vercel.app](https://cirfra.vercel.app)**. O peixe de demonstração se renova sozinho. Pescadores, preços e pedidos de exemplo são fictícios.

- [x] Início "Reserve o peixe de amanhã", com botões por espécie, a seção "Para amanhã" e, mais abaixo, o Fecha o Dia
- [x] Lista do peixe agendado por espécie
- [x] Tela da reserva: in natura, peixe inteiro, no gelo, peso estimado, preço por kg com os 10%, origem, pescador e coleta "amanhã, 6h às 9h"
- [x] Retirada sem frete no Ver-o-Peso ou entrega na Rota Centro, com taxa de teste
- [x] Reserva com peso e preço estimados, sem cobrar nada, e trava para duas pessoas não reservarem o mesmo último quilo
- [x] Espécie em defeso bloqueia a reserva
- [x] Linha do tempo do pedido: Reservado → Lote conferido → Pago → Retirado
- [x] Conferência do lote simulada por um botão de demonstração, com o valor final pelo peso real
- [x] Pix de teste depois da conferência, com a divisão entre pescador, entregador e Katuu
- [x] Código de 4 números com QR para a retirada, também na lista de Meus pedidos
- [x] Detalhes do peixe em Meus pedidos: QR do lote que, lido por qualquer celular, mostra o andamento e a ficha do peixe (espécie, peso, defeso, origem, pescador, coleta e entrega), sem dados de quem comprou; o botão "Ler QR do peixe" em Meus pedidos lê o QR pela câmera
- [x] Fecha o Dia: o vendedor anuncia peixe inteiro pelo app ou pelo WhatsApp, o preço baixa até a hora marcada e a entrega é conferida com o código
- [x] Perfil público do pescador
- [x] App do pescador (demonstração, em `/pescador`): pedido de amanhã, confirmar ou avisar que o lote não sai, saldo disponível e a receber, adiantamento simulado de até R$ 100 para gelo e combustível, viagem do dia e regras do defeso
- [x] Instala no celular como app, sem passar pela loja

## O que ainda não está pronto

- [ ] QR por caixa e etiqueta impressa em PLA
- [ ] Tela do agente de campo (pesar, fotografar e conferir o lote)
- [ ] Tela da rota e do entregador
- [ ] Impressora de etiquetas
- [ ] Cadastro do peixe agendado pelo pescador no app (hoje entra pelos dados de demonstração; no piloto, pelo agente de campo)
- [ ] Pix de verdade (hoje é Pix de teste e nada é cobrado)
- [ ] Entrar com o número do telefone
- [ ] Funcionar sem internet e sincronizar depois
- [ ] Fotos do lote de verdade (hoje são fotos ilustrativas da espécie, com créditos em [docs/creditos-das-fotos.md](docs/creditos-das-fotos.md))

## Tecnologia

App web que instala no celular (PWA) feito em **Next.js**, com **Supabase** (Postgres com PostGIS, atualização ao vivo e tarefas agendadas), mapa do **OpenStreetMap** e bot pelo **Twilio**. As regras de reserva, conferência, pagamento e estoque ficam no banco de dados, então duas pessoas nunca reservam o mesmo último quilo.

Como rodar, publicar e testar: **[guia técnico](docs/desenvolvimento.md)**. Material do pitch: [deck](docs/pitch/deck.md), [roteiro](docs/pitch/roteiro.md) e [demo](docs/pitch/demo.md).

---

<p align="center">
  <sub>Feito para o Hackathon DIB · Belém do Pará · 2026</sub><br>
  <b>Pescar melhor. Vender antes. Perder menos.</b>
</p>
