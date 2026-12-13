import { expect, test, type Page } from "@playwright/test";
import {
  abrir,
  centavos,
  emReais,
  escolherEntrega,
  Jornada,
  kg,
  linhaDoTempo,
  META,
  navegacao,
  pagarAgendado,
  reais,
  reservarAgendado,
  simularConferencia,
  tela,
  valorDaLinha,
  visivelSemRolar,
} from "./ajudantes";
import { AGENDADO, PRODUTOR_TESTE, TAXA_KATUU, dado } from "./dados-de-teste";

/**
 * Peixe agendado (venda principal): reservar hoje o peixe de amanhã
 * e pagar só depois que o lote é conferido na coleta.
 * Cada grupo é uma tarefa do roteiro de teste com pessoas (docs/teste-de-usabilidade.md).
 */

/** O que a pessoa paga por kg: preço do pescador + 10% da Katuu. */
const PRECO_KG_COMPRADOR = centavos(AGENDADO.precoKg * (1 + TAXA_KATUU));

/** Primeiro cartão da seção “Para amanhã” do início (o de teste, coleta às 4h). */
function primeiroDeAmanha(page: Page) {
  return tela(page).getByRole("region", { name: /^Para / }).getByRole("link").first();
}

/** Quilos escolhidos na tela do peixe (o número entre o − e o +). */
async function quilosEscolhidos(page: Page) {
  const texto = await tela(page).getByRole("region", { name: "Quantos quilos?" }).locator("[aria-live]").innerText();
  return Number(texto.replace(/[^\d,]/g, "").replace(",", "."));
}

test.describe("Tarefa 1 · Achar o peixe de amanhã", () => {
  test("o peixe de amanhã aparece inteiro, sem rolar a tela", async ({ page }) => {
    await abrir(page, "/");
    await expect(tela(page).getByRole("heading", { name: "Para amanhã" })).toBeVisible();
    await visivelSemRolar(page, primeiroDeAmanha(page));
  });

  test("o cartão mostra o preço por kg já com a taxa, quando chega e de quem é", async ({ page }) => {
    await abrir(page, "/");
    const cartao = primeiroDeAmanha(page);
    await expect(cartao).toContainText(dado("ESPECIE_NOME"));
    await expect(cartao).toContainText(new RegExp(`R\\$\\s?${emReais(PRECO_KG_COMPRADOR)}`));
    await expect(cartao).toContainText("por kg, já com a taxa");
    await expect(cartao).toContainText(/amanhã, 4h às 7h/);
    await expect(cartao).toContainText(PRODUTOR_TESTE);
    await expect(cartao).toContainText(/Restam \d+(,\d+)? kg/);
  });

  test("todas as espécies aparecem sem arrastar para o lado", async ({ page }) => {
    const total = Number(dado("TOTAL_ESPECIES")) + 1; // + “Tudo”
    await abrir(page, "/");
    const noInicio = tela(page).getByRole("navigation", { name: "Escolha o peixe" }).getByRole("link");
    await expect(noInicio).toHaveCount(total);
    for (const especie of await noInicio.all()) await visivelSemRolar(page, especie);

    await abrir(page, "/agendar");
    const naLista = tela(page).getByRole("group", { name: "Escolha o peixe" }).getByRole("button");
    await expect(naLista).toHaveCount(total);
    for (const especie of await naLista.all()) await visivelSemRolar(page, especie);
  });

  test("escolher a espécie é 1 toque e a lista mostra só ela", async ({ page }) => {
    const especie = dado("ESPECIE_NOME");
    await abrir(page, "/");
    const j = new Jornada(page);
    await j.toque(tela(page).getByRole("navigation", { name: "Escolha o peixe" }).getByRole("link", { name: especie, exact: true }));
    await page.waitForURL(new RegExp(`/agendar\\?especie=${dado("ESPECIE_ID")}`));
    expect(j.toques).toBe(1);

    await expect(tela(page).getByRole("button", { name: especie, exact: true })).toHaveAttribute("aria-pressed", "true");
    const nomes = tela(page).getByRole("listitem").getByRole("heading", { level: 3 });
    await expect(nomes.first()).toBeVisible();
    expect(new Set(await nomes.allInnerTexts())).toEqual(new Set([especie]));
  });

  test("na lista, trocar de peixe é 1 toque e “Tudo” mostra todos de novo", async ({ page }) => {
    const outra = dado("OUTRA_ESPECIE_NOME");
    await abrir(page, `/agendar?especie=${dado("ESPECIE_ID")}`);
    const nomes = tela(page).getByRole("listitem").getByRole("heading", { level: 3 });
    await expect(nomes.first()).toBeVisible();

    await tela(page).getByRole("button", { name: outra, exact: true }).click();
    await page.waitForURL(new RegExp(`especie=${dado("OUTRA_ESPECIE_ID")}`));
    await expect(nomes.first()).toHaveText(outra);
    expect(new Set(await nomes.allInnerTexts())).toEqual(new Set([outra]));

    await tela(page).getByRole("button", { name: "Tudo", exact: true }).click();
    await page.waitForURL(/\/agendar$/);
    await expect(tela(page).getByRole("button", { name: "Tudo", exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(new Set(await nomes.allInnerTexts()).size).toBeGreaterThan(1);
  });

  test("sem internet, avisa e oferece “Tentar de novo” (sem carregar para sempre)", async ({ page }) => {
    await page.route("**/rest/v1/agendamentos*", (rota) => rota.abort("internetdisconnected"));
    await page.goto("/");
    const regiao = tela(page).getByRole("region", { name: /^Para / });
    const tentar = regiao.getByRole("button", { name: "Tentar de novo" });
    await expect(tentar).toBeVisible();
    await expect(regiao.locator(".animate-pulse")).toHaveCount(0);
    await page.unroute("**/rest/v1/agendamentos*");
    await tentar.click();
    await expect(primeiroDeAmanha(page)).toBeVisible();
  });
});

test.describe("Tarefa 2 · Reservar", () => {
  test("do início ao detalhe é 1 toque; reservar são 2 toques e 2 campos", async ({ page }) => {
    await abrir(page, "/");
    const j = new Jornada(page);
    await j.toque(primeiroDeAmanha(page));
    await page.waitForURL(new RegExp(`/agendar/${dado("AGENDADO_ID")}`));
    expect(j.toques, "toques até o detalhe").toBe(1);

    await j.digitar(tela(page).getByRole("textbox", { name: "Seu nome" }), "Ana");
    await j.digitar(tela(page).getByRole("textbox", { name: "Seu WhatsApp" }), "(91) 98888-7777");
    await j.toque(tela(page).getByRole("button", { name: "Reservar", exact: true }));
    await page.waitForURL(/\/pedido\//);
    await expect(linhaDoTempo(page)).toBeVisible();
    expect(j.toques).toBeLessThanOrEqual(2);
    expect(j.campos).toBeLessThanOrEqual(2);
  });

  test("o botão “Reservar” aparece sem rolar e tem pelo menos 56 px de altura", async ({ page }) => {
    await abrir(page, `/agendar/${dado("AGENDADO_ID")}`);
    const reservar = tela(page).getByRole("button", { name: "Reservar", exact: true });
    await visivelSemRolar(page, reservar);
    const caixa = await reservar.boundingBox();
    expect(caixa!.height).toBeGreaterThanOrEqual(META.botaoPrincipal);
  });

  test("os botões − e + respeitam o mínimo (1 kg) e o que resta (2,5 kg)", async ({ page }) => {
    await abrir(page, `/agendar/${dado("AGENDADO_POUCO_ID")}`);
    const menos = tela(page).getByRole("button", { name: "Menos 1 kg" });
    const mais = tela(page).getByRole("button", { name: "Mais 1 kg" });

    while (await mais.isEnabled()) await mais.click();
    expect(await quilosEscolhidos(page)).toBe(2.5);
    await expect(mais).toBeDisabled();

    while (await menos.isEnabled()) await menos.click();
    expect(await quilosEscolhidos(page)).toBe(1);
    await expect(menos).toBeDisabled();
    await expect(mais).toBeEnabled();
  });

  test("o resumo bate com a conta: peixe + 10% da Katuu (+ entrega)", async ({ page }) => {
    await abrir(page, `/agendar/${dado("AGENDADO_ID")}`);
    await tela(page).getByRole("button", { name: "Mais 1 kg" }).click();
    const resumo = tela(page).getByRole("region", { name: "Resumo" });
    const barra = tela(page).getByRole("button", { name: "Reservar", exact: true }).locator("xpath=..");

    const confere = async (entrega: number) => {
      const qtd = await quilosEscolhidos(page);
      const produto = centavos(qtd * AGENDADO.precoKg);
      const taxa = centavos(produto * TAXA_KATUU);
      await expect(resumo).toContainText(`${kg(qtd)} kg ×`);
      expect(await valorDaLinha(resumo, /^Peixe \(estimado\)/)).toBe(produto);
      expect(await valorDaLinha(resumo, /^Taxa Katuu \(10%\)/)).toBe(taxa);
      const total = await valorDaLinha(resumo, /^Total estimado/);
      expect(total).toBe(centavos(produto + taxa + entrega));
      // O total da barra fixa (ao lado do Reservar) é o mesmo do resumo
      expect(reais(await barra.innerText())).toBe(total);
    };

    await confere(0);
    await expect(resumo.locator("dt").filter({ hasText: /^Entrega/ })).toHaveCount(0);

    await escolherEntrega(page);
    const taxaEntrega = Number(dado("TAXA_ENTREGA"));
    expect(await valorDaLinha(resumo, /^Entrega/)).toBe(taxaEntrega);
    await confere(taxaEntrega);
  });

  test("o aviso “você só paga depois da conferência” aparece antes do Reservar", async ({ page }) => {
    await abrir(page, `/agendar/${dado("AGENDADO_ID")}`);
    const aviso = tela(page).getByText("Você só paga depois que o lote for confirmado na coleta", { exact: false });
    await expect(aviso).toBeVisible();
    // O aviso não pode ficar escondido atrás da barra fixa do Reservar
    await aviso.scrollIntoViewIfNeeded();
    const coberto = await aviso.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const topo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !topo || !(el === topo || el.contains(topo) || topo.contains(el));
    });
    expect(coberto, "o aviso fica coberto pela barra do Reservar").toBe(false);
  });
});

test.describe("Tarefa 2 · Reservar: erros que ajudam", () => {
  test("WhatsApp incompleto: o erro aparece ao sair do campo e some ao digitar", async ({ page }) => {
    await abrir(page, `/agendar/${dado("AGENDADO_ID")}`);
    const whatsapp = tela(page).getByRole("textbox", { name: "Seu WhatsApp" });

    // Campo vazio não reclama só por passar por ele
    await whatsapp.focus();
    await whatsapp.blur();
    await expect(whatsapp).not.toHaveAttribute("aria-invalid", "true");

    await whatsapp.fill("9198");
    await whatsapp.blur();
    await expect(whatsapp).toHaveAttribute("aria-invalid", "true");
    await expect(whatsapp).toHaveAccessibleDescription(/WhatsApp com DDD/);
    await expect(tela(page).getByText(/Escreva o WhatsApp com DDD/)).toBeVisible();

    await whatsapp.pressSequentially("8");
    await expect(whatsapp).toHaveAttribute("aria-invalid", "false");
    await expect(tela(page).getByText(/Escreva o WhatsApp com DDD/)).toHaveCount(0);
  });

  test("entrega sem endereço: o Reservar leva o foco ao campo e diz o que falta", async ({ page }) => {
    await abrir(page, `/agendar/${dado("AGENDADO_ID")}`);
    await escolherEntrega(page);
    await tela(page).getByRole("textbox", { name: "Seu nome" }).fill("Ana");
    await tela(page).getByRole("textbox", { name: "Seu WhatsApp" }).fill("(91) 98888-7777");
    await tela(page).getByRole("button", { name: "Reservar", exact: true }).click();

    const primeiroBairro = tela(page).getByRole("group", { name: "Bairro" }).getByRole("radio").first();
    await expect(primeiroBairro).toBeFocused();
    await expect(primeiroBairro).toHaveAccessibleDescription(/Escolha o bairro da entrega/);
    await expect(page).toHaveURL(/\/agendar\//);
  });

  test("os erros não culpam a pessoa: dizem o que escrever, com exemplo", async ({ page }) => {
    await abrir(page, `/agendar/${dado("AGENDADO_ID")}`);
    await escolherEntrega(page);
    await tela(page).getByRole("button", { name: "Reservar", exact: true }).click();

    const campos = ["Rua e número", "Seu nome", "Seu WhatsApp"];
    const mensagens: string[] = [];
    for (const nome of campos) {
      const campo = tela(page).getByRole("textbox", { name: nome });
      await expect(campo).toHaveAttribute("aria-invalid", "true");
      const id = await campo.getAttribute("aria-describedby");
      mensagens.push(await page.locator(`[id="${id}"]`).innerText());
    }
    for (const m of mensagens) {
      expect(m, "a mensagem começa dizendo o que fazer").toMatch(/^Escreva /);
      expect(m, "a mensagem não culpa a pessoa").not.toMatch(/inválid|incorret|errad|você errou|não pode|falhou|erro/i);
    }
    // O bairro também começa dizendo o que fazer, e é o primeiro a receber o foco
    await expect(tela(page).getByText("Escolha o bairro da entrega.")).toBeVisible();
    await expect(tela(page).getByRole("group", { name: "Bairro" }).getByRole("radio").first()).toBeFocused();
  });
});

test.describe("Tarefa 3 · Acompanhar e pagar", () => {
  test("a linha do tempo mostra o passo atual a cada etapa", async ({ page }) => {
    await reservarAgendado(page);
    const atual = linhaDoTempo(page).locator('[aria-current="step"]');
    await expect(atual).toHaveCount(1);
    await expect(atual).toContainText("Reservado");
    await expect(atual).toContainText("passo atual");

    await simularConferencia(page);
    await expect(atual).toContainText("Lote conferido");

    await pagarAgendado(page);
    await expect(atual).toContainText("Pago");
  });

  test("antes da conferência não aparece Pix nem “Já paguei”", async ({ page }) => {
    await reservarAgendado(page);
    await expect(tela(page).getByText("Aguardando conferência", { exact: true })).toBeVisible();
    await expect(tela(page).getByText(/Você só paga depois que o lote for confirmado/)).toBeVisible();
    await expect(tela(page).getByRole("button", { name: "Copiar código do Pix" })).toHaveCount(0);
    await expect(tela(page).getByRole("button", { name: "Já paguei" })).toHaveCount(0);
  });

  test("“Simular conferência” leva a “Falta pagar” com o peso real", async ({ page }) => {
    await reservarAgendado(page);
    const cabecalho = tela(page).getByRole("heading", { level: 1 }).locator("xpath=..");
    const reservado = Number((await cabecalho.innerText()).match(/([\d,]+) kg estimados/)![1].replace(",", "."));

    await simularConferencia(page);
    // Demonstração: o peso real sai 5% menor que o reservado
    const pesoReal = centavos(reservado * 0.95);
    await expect(cabecalho).toContainText(`${kg(pesoReal)} kg (peso real)`);
    const conferido = tela(page).getByRole("heading", { name: "Lote conferido" }).locator("xpath=..");
    await expect(conferido).toContainText(`você reservou ${kg(reservado)} kg estimados`);
    const total = await valorDaLinha(conferido, /^Total a pagar/);
    const produto = centavos(pesoReal * AGENDADO.precoKg);
    expect(total).toBe(centavos(produto + centavos(produto * TAXA_KATUU)));
    await expect(tela(page).getByRole("button", { name: "Copiar código do Pix" })).toBeVisible();
  });

  test("a divisão do Pix (pescador + Katuu) soma o total a pagar", async ({ page }) => {
    await reservarAgendado(page);
    await simularConferencia(page);
    const conferido = tela(page).getByRole("heading", { name: "Lote conferido" }).locator("xpath=..");
    const total = await valorDaLinha(conferido, /^Total a pagar/);

    const divisao = tela(page).getByRole("region", { name: "Como o seu Pix se divide" });
    await expect(divisao.locator("dt")).toHaveText(["Pescador", "Katuu"]);
    const pescador = await valorDaLinha(divisao, /^Pescador$/);
    const katuu = await valorDaLinha(divisao, /^Katuu$/);
    expect(pescador).toBe(await valorDaLinha(conferido, /^Peixe/));
    expect(centavos(pescador + katuu)).toBe(total);
  });

  test("“Já paguei” mostra “Seu código” com 4 números e o QR", async ({ page }) => {
    await reservarAgendado(page);
    await simularConferencia(page);
    await pagarAgendado(page);
    await expect(tela(page).getByText("Seu código", { exact: true })).toBeVisible();
    await expect(tela(page).getByTestId("codigo-retirada")).toHaveText(/^\d{4}$/);
    await expect(tela(page).getByRole("img", { name: /QR Code do pedido, código \d{4}/ })).toBeVisible();
    await expect(tela(page).getByText("Leve caixa de isopor com gelo.")).toBeVisible();
  });

  test("com entrega, a taxa entra no resumo e o “Entregador” aparece na divisão do Pix", async ({ page }) => {
    const taxaEntrega = Number(dado("TAXA_ENTREGA"));
    await reservarAgendado(page, { entrega: true });
    const aguardando = tela(page).getByRole("heading", { name: /Aguardando a conferência/ }).locator("xpath=..");
    expect(await valorDaLinha(aguardando, /^Entrega/)).toBe(taxaEntrega);
    const estimado = await valorDaLinha(aguardando, /^Total estimado/);
    const somaEstimada = centavos(
      (await valorDaLinha(aguardando, /^Peixe \(estimado\)/)) + (await valorDaLinha(aguardando, /^Taxa Katuu/)) + taxaEntrega,
    );
    expect(estimado).toBe(somaEstimada);
    await expect(linhaDoTempo(page)).toContainText("Entregue");

    await simularConferencia(page);
    const conferido = tela(page).getByRole("heading", { name: "Lote conferido" }).locator("xpath=..");
    expect(await valorDaLinha(conferido, /^Entrega/)).toBe(taxaEntrega);
    const divisao = tela(page).getByRole("region", { name: "Como o seu Pix se divide" });
    await expect(divisao.locator("dt")).toHaveText(["Pescador", "Entregador", "Katuu"]);
    expect(await valorDaLinha(divisao, /^Entregador$/)).toBe(taxaEntrega);
    const soma = centavos(
      (await valorDaLinha(divisao, /^Pescador$/)) + (await valorDaLinha(divisao, /^Entregador$/)) + (await valorDaLinha(divisao, /^Katuu$/)),
    );
    expect(soma).toBe(await valorDaLinha(conferido, /^Total a pagar/));

    await pagarAgendado(page);
    await expect(tela(page).getByText(/Mostre o código ou o QR para quem entregar/)).toBeVisible();
  });
});

test.describe("Tarefa 4 · Buscar (Meus pedidos)", () => {
  test("Meus pedidos lista o pedido agendado, que abre em 1 toque", async ({ page }) => {
    await reservarAgendado(page);
    const pedido = new URL(page.url()).pathname;
    await abrir(page, "/");
    await navegacao(page).getByRole("link", { name: "Meus pedidos" }).click();
    await page.waitForURL(/\/reservas$/);

    const cartao = tela(page).getByRole("link", { name: new RegExp(dado("ESPECIE_NOME")) }).filter({ hasText: "Agendado" });
    await expect(cartao).toHaveCount(1);
    await expect(cartao).toContainText("Aguardando conferência");
    await expect(cartao).toContainText(/estimado/);

    const j = new Jornada(page);
    await j.toque(cartao);
    await page.waitForURL(new RegExp(`${pedido}$`));
    await expect(linhaDoTempo(page)).toBeVisible();
    expect(j.toques).toBe(1);
  });

  test("depois de pagar, o código aparece direto na lista de Meus pedidos", async ({ page }) => {
    await reservarAgendado(page);
    await simularConferencia(page);
    await pagarAgendado(page);
    const codigo = (await tela(page).getByTestId("codigo-retirada").innerText()).trim();

    await abrir(page, "/");
    const j = new Jornada(page);
    await j.toque(navegacao(page).getByRole("link", { name: "Meus pedidos" }));
    const cartao = tela(page).getByRole("link").filter({ hasText: "Seu código" });
    await expect(cartao).toContainText(codigo);
    await expect(cartao).toContainText(/Pago/);
    expect(j.toques).toBe(1);
  });
});

test.describe("Tarefa 5 · Desistir", () => {
  test("cancelar pede confirmação dizendo qual pedido; o foco começa em “Manter pedido”", async ({ page }, info) => {
    await reservarAgendado(page);
    const especie = dado("ESPECIE_NOME");
    const cancelar = tela(page).getByRole("button", { name: "Cancelar pedido" });

    await cancelar.click();
    const dialogo = page.getByRole("dialog");
    await expect(dialogo).toContainText(new RegExp(`Cancelar a reserva de [\\d,]+ kg de ${especie}\\?`));
    await page.screenshot({ path: `test-results/telas/${info.project.name}/confirmar-cancelar-agendado.png` });
    await expect(dialogo.getByRole("button", { name: "Manter pedido" })).toBeFocused();
    await dialogo.getByRole("button", { name: "Manter pedido" }).click();
    await expect(dialogo).toBeHidden();
    await expect(tela(page).getByText("Aguardando conferência", { exact: true })).toBeVisible();

    await cancelar.click();
    await page.getByRole("dialog").getByRole("button", { name: "Sim, cancelar" }).click();
    await expect(tela(page).getByText("Pedido cancelado")).toBeVisible();
    await expect(tela(page).getByText("Cancelado", { exact: true })).toBeVisible();
    await expect(tela(page).getByText("Nada foi cobrado.")).toBeVisible();
    await expect(tela(page).getByRole("button", { name: "Cancelar pedido" })).toHaveCount(0);
  });
});
