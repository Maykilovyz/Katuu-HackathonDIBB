# Teste de usabilidade do CirFra

Duas camadas, que se completam:

1. **Testes automáticos** (Playwright): medem o que dá para medir sem gente, a cada mudança no código.
   Exemplos: quantos toques leva para comprar, se o botão principal aparece sem rolar, tamanho de letra e de botão, contraste.
2. **Teste com pessoas** (este roteiro): mostra o que nenhum robô vê, como dúvidas, palavras que confundem e caminhos inesperados.

---

## 1. Testes automáticos

```bash
cd web
npx supabase start            # banco local
npm run test:usabilidade      # roda em 2 celulares simulados: 375×667 e Pixel 7
npm run test:usabilidade:relatorio   # abre o relatório com fotos de cada falha
```

As fotos de todas as telas ficam em `web/test-results/telas/<celular>/` para a revisão visual.

### Metas que os testes cobram

| Tarefa | Meta | Arquivo |
|---|---|---|
| Achar algo | 1ª oferta inteira na tela sem rolar; as 8 categorias à vista sem arrastar para o lado; filtrar = 1 toque | `consumidor.spec.ts` Tarefa 1 |
| Ler o cartão | mostra o que é, preço, "de R$ X por", de quem, distância e até quando | Tarefa 1 |
| Sem internet | aparece "Tentar de novo"; a tela não fica carregando para sempre | Tarefa 1 |
| Comprar | botão Comprar visível sem rolar; **2 toques + 1 campo** a partir do início; na 2ª compra, **2 toques e nenhum campo**; sem nome, o botão explica o que falta | Tarefa 2 |
| Pagar | "Copiar código do Pix" é a 1ª ação e aparece sem rolar; o código de retirada só aparece depois de pagar; passo pago sem texto riscado | Tarefa 3 |
| Buscar | código na tela sem rolar; código a **1 toque** (direto na lista de Meus pedidos); lembrete do isopor para peixe e camarão | Tarefa 4 |
| Desistir | cancelar pede confirmação com o nome do produto; o foco começa em "Manter pedido" | Tarefa 5 |
| Começar a vender | cadastro com 3 campos e a escolha do tipo | `produtor.spec.ts` Tarefa 6 |
| Publicar | **2 toques + 3 campos**; categoria e preço mínimo preenchidos sozinhos; o resto fica em "Mais detalhes" | Tarefa 6 |
| Entregar | pedido esperando aparece no topo; código errado não culpa ninguém; "Entreguei" nunca fica travado | Tarefa 7 |
| Parar de vender | pede confirmação com o nome do produto; Esc ou o botão Voltar desistem | Tarefa 8 |
| Toda tela | nada rola para o lado (celular e computador); alvo de toque ≥ 44 px; texto ≥ 14 px; sem erro grave de acessibilidade (axe, WCAG 2.1 AA); botões com verbo | `todas-as-telas.spec.ts` |

---

## 2. Teste com pessoas

### Quem chamar

- **5 compradores**: pelo menos 3 com mais de 50 anos ou pouca prática com aplicativos.
- **3 produtores**: um pescador, um agricultor e um ribeirinho, se possível.

Cinco pessoas por perfil já revelam a maior parte dos problemas. Depois de corrigir, teste de novo com outras 5.

### Preparação

- Um celular Android comum, com fonte do sistema no tamanho padrão, e o app aberto na tela inicial.
- Banco limpo com os dados de exemplo: `npx supabase db reset`. Repita entre participantes, porque as ofertas do exemplo vencem em poucas horas.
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

| # | O que dizer | Deu certo quando… | Meta | O que observar |
|---|---|---|---|---|
| C1 | "Você quer peixe para o almoço. Ache um peixe à venda perto de você." | abre a tela de um peixe | ≤ 2 toques, < 1 min | Usa as categorias? Toca no cartão ou procura um botão? |
| C2 | "Quanto está custando? Estava mais caro antes?" | fala o preço atual e entende o "de … por" riscado | resposta certa | Entende "o kg"? Confunde com o total? |
| C3 | "Compre 2 kg." | chega à tela do pedido | ≤ 4 toques + nome | Acha o **+**? Percebe que o valor do botão muda? |
| C4 | "Agora pague." | toca em **Copiar código do Pix**, diz o que faria no banco e toca **Já paguei** | sem ajuda | Tenta escanear o QR no próprio celular? |
| C5 | "Você chegou ao Ver-o-Peso. Mostre ao vendedor o que ele precisa ver." | mostra o código de 4 números | ≤ 1 toque a partir do início | Vai em **Meus pedidos**? Lembra do isopor? |
| C6 | "O preço vai mudar mais tarde? Para mais ou para menos?" | entende que baixa, mas que pode acabar | resposta certa | A regra do preço ficou clara? |
| C7 | "Você mudou de ideia. Cancele o pedido." | cancela e confirma | sem ajuda | Lê a janela de confirmação ou toca direto? |

### Tarefas de quem vende

| # | O que dizer | Deu certo quando… | Meta | O que observar |
|---|---|---|---|---|
| P1 | "Faça seu cadastro para vender." | vê o painel com "Olá" | < 2 min | Entende o pedido de localização? |
| P2 | "Sobraram 10 kg de tambaqui. Quer vender a 15 reais o quilo até as 18h." | a venda aparece em "À venda agora" | 2 toques + 3 campos, < 1,5 min | Põe o preço do kg ou do total? Entende o "vai baixando até"? |
| P3 | Quem conduz compra de outro celular e diz: "Chegou um cliente com este código. Entregue." | toca em **Entreguei** com o código certo | sem ajuda | Acha o pedido? Entende o campo do código? |
| P4 | "Acabou o tambaqui. Tire da vitrine." | a venda some da lista | sem ajuda | Entende que quem já comprou continua com o pedido? |
| P5 (opcional) | "Anuncie mandando mensagem pelo WhatsApp." | manda a frase no formato do exemplo | sem ajuda | Copia o exemplo? Inventa outro formato? |

### Perguntas finais (de 1 a 5, com carinhas)

1. "Este aplicativo faz o que eu preciso."
2. "Este aplicativo é fácil de usar."
3. "Eu usaria de novo." (compradores) ou "Eu colocaria meu excedente aqui." (produtores)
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
- Nenhum problema do tipo **Bloqueia** em C3, C4, C5, P2 e P3.

Cada problema que se repetir em 2 ou mais pessoas vira um teste automático novo em `web/tests/usabilidade/`, para não voltar a acontecer.
