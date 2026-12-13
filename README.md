<p align="center">
  <img src="docs/imagens/capa.png" alt="CirFra: quem produz merece mais. Três telas do app: ofertas perto de você, uma pescada amarela com preço baixando e o código de retirada de um pedido pago." width="100%">
</p>

<p align="center">
  <a href="https://cirfra.vercel.app"><b>Abrir o app</b></a> ·
  <a href="#como-funciona">Como funciona</a> ·
  <a href="#por-que-é-diferente">Por que é diferente</a> ·
  <a href="#o-que-já-funciona">O que já funciona</a> ·
  <a href="docs/desenvolvimento.md">Guia técnico</a>
</p>

# CirFra

**Direto de quem produz.** O CirFra é um marketplace para pescadores, ribeirinhos e agricultores familiares da Amazônia venderem o que sobrou do dia antes que se perca. O anúncio tem hora para acabar, o preço baixa sozinho até lá, e quem mora perto compra, paga por Pix e busca com um código.

Protótipo criado para o **Hackathon DIB**, em Belém do Pará.

## O problema

Na Amazônia, muito do que se pesca e se planta não chega a quem compraria. A estrada é ruim, a distância é grande, o transporte é de barco e falta um intermediário de confiança. O que não vende rápido, como peixe e tomate, se perde.

Os apps contra o desperdício que já existem no Brasil, como Too Good To Go e Food To Save, foram feitos para restaurantes, padarias e mercados, e vendem sacolas surpresa. Quem pesca ou planta e vende direto, muitas vezes sem loja e sem CNPJ, ficou de fora.

## A ideia

**1. O anúncio tem hora para acabar.** O produtor diz até que horas vai vender. Depois disso, o anúncio some sozinho. Ninguém compra algo que já não existe.

**2. O preço baixa sozinho.** Quanto mais perto do fim, mais barato. Assim, quem tem pressa paga o preço cheio, e o que sobraria ainda vira dinheiro. Exemplo de um tambaqui anunciado às 9h, até as 18h:

| Hora | 9h | 12h | 15h | 18h |
|---|---|---|---|---|
| **Preço do kg** | R$ 30,00 | R$ 26,00 | R$ 22,00 | R$ 18,00 |

O piso sugerido é 60% do preço, e o produtor pode mudar. Na hora da compra, o preço fica travado: o cliente paga o que viu.

**3. Quem compra sabe de quem e de onde vem.** Nada de sacola surpresa. Cada oferta mostra o produto, a quantidade, quem vende e a origem: *Pescada amarela · Seu Raimundo · Ver-o-Peso · pescado há 5 h no rio Guamá.*

## Como funciona

```mermaid
flowchart LR
  A["Produtor anuncia<br/>pelo app ou WhatsApp"] --> B["Preço baixa<br/>até a hora marcada"]
  B --> C["Cliente perto<br/>compra e paga Pix"]
  C --> D["Recebe um código<br/>de 4 números"]
  D --> E["Busca na feira<br/>ou recebe em casa"]
  classDef mata fill:#173F2C,stroke:#173F2C,color:#FDF8EC
  classDef terracota fill:#C65D3B,stroke:#C65D3B,color:#FDF8EC
  class A,B,D,E mata
  class C terracota
```

### Para quem compra

<table>
  <tr>
    <td align="center" valign="top" width="25%">
      <img src="docs/imagens/inicio.png" alt="Tela inicial com categorias e ofertas perto de você" width="190"><br>
      <b>Vê o que tem perto</b><br>
      Categorias à vista, distância, quanto baixou e quanto tempo falta.
    </td>
    <td align="center" valign="top" width="25%">
      <img src="docs/imagens/oferta.png" alt="Tela do produto com preço baixando e botão Comprar fixo embaixo" width="190"><br>
      <b>Compra em 2 toques</b><br>
      Só pede o nome. Quantidade e botão <i>Comprar</i> ficam sempre embaixo.
    </td>
    <td align="center" valign="top" width="25%">
      <img src="docs/imagens/pagar.png" alt="Tela de pagamento com o botão Copiar código do Pix" width="190"><br>
      <b>Paga com Pix</b><br>
      Um botão copia o código para colar no app do banco.
    </td>
    <td align="center" valign="top" width="25%">
      <img src="docs/imagens/codigo.png" alt="Pedido pago mostrando o código de retirada 2815" width="190"><br>
      <b>Busca com o código</b><br>
      Mostra os 4 números para quem vende. Peixe vem com aviso de levar gelo.
    </td>
  </tr>
</table>

### Para quem vende

<table>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="docs/imagens/vender.png" alt="Formulário O que sobrou hoje com as perguntas o que é, quanto tem, preço e até que horas" width="190"><br>
      <b>Anuncia em 4 perguntas</b><br>
      O que é, quanto tem, preço e até que horas. O tipo do produto e o piso do preço vêm sozinhos.
    </td>
    <td align="center" valign="top" width="33%">
      <img src="docs/imagens/painel.png" alt="Painel da produtora com um pedido pago para entregar e o total vendido no dia" width="190"><br>
      <b>Entrega e confere</b><br>
      Pedido novo aparece no topo, ao vivo. Na entrega, digita o código e toca <i>Entreguei</i>.
    </td>
    <td valign="top" width="33%">
      <b>Ou manda pelo WhatsApp</b><br><br>
      Sem abrir o app, numa mensagem só, com foto se quiser:
      <br><br>
      <code>tambaqui 10kg 15 reais até 18h</code>
      <br><br>
      E o CirFra responde:
      <br><br>
      ✅ Publicado: <b>Tambaqui</b>, 10 kg<br>
      Preço: R$ 15,00 baixando até R$ 9,00<br>
      No ar até 18:00.
      <br><br>
      Mandou <code>encerrar</code>, o anúncio sai do ar.
    </td>
  </tr>
</table>

## Feito para quem não tem intimidade com celular

Boa parte de quem vende e de quem compra na feira usa pouco o celular. Por isso:

- **Três abas com nome escrito:** Comprar, Meus pedidos, Vender.
- **Uma ação principal por tela**, com o botão sempre à vista, sem precisar rolar.
- **Palavras do dia a dia:** "Falta pagar", "Pago · pode buscar", "Entreguei", "Acabou, parar de vender".
- **Letra grande e botões grandes**, com contraste para ler no sol.
- **Nada some sem perguntar:** cancelar um pedido ou parar de vender pede confirmação.
- **Internet fraca não trava a tela:** o app avisa o que aconteceu e o que fazer.

Isso é medido, não só prometido: **138 verificações automáticas** em dois tamanhos de celular contam os toques de cada tarefa, conferem se o botão principal aparece sem rolar, o tamanho da letra e do toque e a acessibilidade. Também há um [roteiro para testar com pessoas de verdade](docs/teste-de-usabilidade.md) (5 compradores e 3 produtores).

## Por que é diferente

| | Apps contra desperdício que já existem | CirFra |
|---|---|---|
| **Quem vende** | Restaurantes, padarias e mercados | Pescador, ribeirinho e agricultor, sem loja nem CNPJ |
| **O que se compra** | Sacola surpresa | Produto com nome, quantidade, foto e origem |
| **Preço** | Fixo | Baixa sozinho até o fim do prazo |
| **Como anuncia** | Painel da loja | 4 perguntas no app ou uma mensagem no WhatsApp |

Na pesquisa feita para o projeto, não apareceu nenhum app voltado ao produtor primário da Amazônia que vende direto.

## Os desafios da região

| Desafio | Como o CirFra responde |
|---|---|
| **Sinal fraco** no interior e nas ilhas | Anúncio por WhatsApp, telas leves, foto comprimida antes de enviar e aviso claro quando a internet cai |
| **Quem leva o produto** do barco ou do sítio | Ponto de retirada em feiras e portos (Ver-o-Peso, Feira da 25, Icoaraci) ou entrega, quando o produtor aceita. O código de 4 números confirma que chegou na mão certa |
| **Peixe estraga rápido** | Hora da pesca ou da colheita e origem em cada oferta, prazo sempre visível e aviso de levar isopor com gelo |
| **Confiança** entre desconhecidos | Perfil público do produtor com avaliações, conversa direta pelo WhatsApp e pagamento antes da retirada |
| **Pagamento** | Pix copia e cola, que funciona em qualquer banco. No protótipo, o Pix é de teste e nada é cobrado |

<p align="center">
  <img src="docs/imagens/mapa.png" alt="Mapa de Belém e das ilhas com as ofertas marcadas" width="230"><br>
  <sub>Primeiro polo: Belém e as ilhas, com as ofertas também no mapa.</sub>
</p>

## Como se sustenta

Duas propostas em estudo: uma **comissão pequena por venda**, ou o CirFra **gratuito para o produtor**, cobrando de restaurantes e mercados que compram em volume.

## Como medir o impacto

O próximo passo é validar na rua antes de crescer: juntar de 5 a 10 produtores de uma feira perto de Belém e acompanhar:

- **quilos de alimento** que deixaram de ir para o lixo;
- **quanto cada produtor ganhou a mais** com o que sobraria;
- **em quanto tempo** o excedente foi vendido.

## O que já funciona

Teste agora em **[cirfra.vercel.app](https://cirfra.vercel.app)**. As ofertas de demonstração se renovam sozinhas.

- [x] Cadastro do produtor com nome, WhatsApp, local e tipo
- [x] Anúncio com foto, quantidade, preço e horário limite
- [x] Preço que baixa sozinho e anúncio que some no fim do prazo
- [x] Busca por distância e categoria, em lista ou no mapa
- [x] Compra com Pix (de teste) e código de retirada
- [x] Retirada no local ou entrega
- [x] Avaliação de quem vende
- [x] Selo de origem ("pescado há 5 h no rio Guamá")
- [x] Bot de WhatsApp para anunciar e encerrar
- [x] Instala no celular como app, sem passar pela loja
- [ ] Aviso para quem segue um produtor quando ele anuncia
- [ ] Pix de verdade (Mercado Pago ou Asaas)
- [ ] Funcionar sem internet e sincronizar depois
- [ ] Entrar com o número do telefone

## Tecnologia

App web que instala no celular (PWA) feito em **Next.js**, com **Supabase** (Postgres com PostGIS para buscar por distância, e atualização ao vivo), mapa do **OpenStreetMap** e bot pelo **Twilio**. As regras de preço e de estoque ficam no banco de dados, então duas pessoas nunca compram o mesmo último quilo.

Como rodar, publicar e testar: **[guia técnico](docs/desenvolvimento.md)**.

---

<p align="center">
  <sub>Feito para o Hackathon DIB · Belém do Pará · 2026</sub><br>
  <b>Quem produz merece mais.</b>
</p>

