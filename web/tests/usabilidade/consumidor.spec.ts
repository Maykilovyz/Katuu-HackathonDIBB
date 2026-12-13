import { expect, test, type Page } from "@playwright/test";
import { abrir, cartaoDaOferta, Jornada, navegacao, tela, visivelSemRolar } from "./ajudantes";
import { PEIXE, PEIXE_2, PRODUTOR_TESTE } from "./dados-de-teste";

/**
 * Fecha o Dia (complemento): o peixe que sobrou hoje, com o preço baixando.
 * Fica no início, embaixo do peixe agendado. Jornada medida em toques.
 * Cada teste é uma tarefa do roteiro de teste com pessoas (docs/teste-de-usabilidade.md).
 */

/** A seção do Fecha o Dia no início. */
function fechaODia(page: Page) {
  return tela(page).getByRole("region", { name: "Fecha o Dia" });
}

async function comprar(page: Page, produto: string, nome = "Ana") {
  await abrir(page, "/");
  await cartaoDaOferta(page, produto).click();
  const campoNome = tela(page).getByRole("textbox", { name: "Seu nome" });
  if ((await campoNome.inputValue()) === "") await campoNome.fill(nome);
  await tela(page).getByRole("button", { name: /^Comprar/ }).click();
  await page.waitForURL(/\/reserva\//);
  await expect(tela(page).getByRole("heading", { level: 1 })).toBeVisible();
}

test.describe("Fecha o Dia · Achar a sobra de hoje", () => {
  test("fica no início, embaixo do peixe de amanhã, com “Ver no mapa”", async ({ page }) => {
    await abrir(page, "/");
    const amanha = tela(page).getByRole("region", { name: /^Para / });
    const secao = fechaODia(page);
    await expect(secao).toBeVisible();
    const [a, f] = [await amanha.boundingBox(), await secao.boundingBox()];
    expect(f!.y, "o Fecha o Dia vem depois do peixe agendado").toBeGreaterThan(a!.y);
    await expect(secao.getByRole("button", { name: "Ver no mapa" })).toBeVisible();
    await expect(secao).toContainText("Peixe de hoje");
    await expect(secao.getByRole("link", { name: new RegExp(PEIXE) })).toBeVisible();
  });

  test("o cartão responde: o que é, quanto custa, quanto baixou, de quem, quão longe e até quando", async ({ page }) => {
    await abrir(page, "/");
    const cartao = fechaODia(page).getByRole("link", { name: new RegExp(PEIXE) });
    await expect(cartao).toContainText(PEIXE);
    await expect(cartao).toContainText(/R\$\s?\d+,\d{2} o kg/);
    await expect(cartao).toContainText(/de R\$\s?30,00/); // preço de antes, riscado
    await expect(cartao).toContainText(PRODUTOR_TESTE);
    await expect(cartao).toContainText(/Distância: \d+(,\d)? (km|m)/);
    await expect(cartao).toContainText(/acaba em/);
  });

  test("“Ver no mapa” é 1 toque e “Ver lista” volta", async ({ page }) => {
    await abrir(page, "/");
    const j = new Jornada(page);
    await j.toque(fechaODia(page).getByRole("button", { name: "Ver no mapa" }));
    await expect(fechaODia(page).locator(".leaflet-container")).toBeVisible();
    expect(j.toques).toBe(1);
    await fechaODia(page).getByRole("button", { name: "Ver lista" }).click();
    await expect(fechaODia(page).getByRole("link", { name: new RegExp(PEIXE) })).toBeVisible();
  });

  test("sem internet, avisa e oferece “Tentar de novo” (sem carregar para sempre)", async ({ page }) => {
    await page.route("**/rest/v1/rpc/ofertas_proximas", (rota) => rota.abort("internetdisconnected"));
    await page.goto("/");
    const tentar = fechaODia(page).getByRole("button", { name: "Tentar de novo" });
    await expect(tentar).toBeVisible();
    await expect(fechaODia(page).locator(".animate-pulse")).toHaveCount(0);
    await page.unroute("**/rest/v1/rpc/ofertas_proximas");
    await tentar.click();
    await expect(cartaoDaOferta(page, PEIXE)).toBeVisible();
  });
});

test.describe("Fecha o Dia · Comprar", () => {
  test("o botão de comprar aparece sem rolar a tela do produto", async ({ page }) => {
    await abrir(page, "/");
    await cartaoDaOferta(page, PEIXE).click();
    await visivelSemRolar(page, tela(page).getByRole("button", { name: /^Comprar/ }));
  });

  test("o total no botão acompanha a quantidade", async ({ page }) => {
    await abrir(page, "/");
    await cartaoDaOferta(page, PEIXE).click();
    const botao = tela(page).getByRole("button", { name: /^Comprar/ });
    const antes = await botao.innerText();
    await tela(page).getByRole("button", { name: "Mais" }).click();
    await expect(botao).not.toHaveText(antes);
  });

  test("comprar leva no máximo 2 toques e 1 campo (o nome) a partir do início", async ({ page }) => {
    await abrir(page, "/");
    const j = new Jornada(page);
    await j.toque(cartaoDaOferta(page, PEIXE));
    await j.digitar(tela(page).getByRole("textbox", { name: "Seu nome" }), "Ana");
    await j.toque(tela(page).getByRole("button", { name: /^Comprar/ }));
    await page.waitForURL(/\/reserva\//);
    expect(j.toques).toBeLessThanOrEqual(2);
    expect(j.campos).toBeLessThanOrEqual(1);
  });

  test("sem nome, o botão explica o que falta (não fica travado)", async ({ page }) => {
    await abrir(page, "/");
    await cartaoDaOferta(page, PEIXE).click();
    const nome = tela(page).getByRole("textbox", { name: "Seu nome" });
    await nome.fill("");
    await tela(page).getByRole("button", { name: /^Comprar/ }).click();
    await expect(tela(page).getByText(/escreva seu nome/i)).toBeVisible();
    await expect(nome).toBeFocused();
  });

  test("na segunda compra o nome já vem preenchido: 2 toques e nenhum campo", async ({ page }) => {
    await comprar(page, PEIXE_2, "Ana");
    await abrir(page, "/");
    const j = new Jornada(page);
    await j.toque(cartaoDaOferta(page, PEIXE));
    await expect(tela(page).getByRole("textbox", { name: "Seu nome" })).toHaveValue("Ana");
    await j.toque(tela(page).getByRole("button", { name: /^Comprar/ }));
    await page.waitForURL(/\/reserva\//);
    expect(j.toques).toBe(2);
  });
});

test.describe("Fecha o Dia · Pagar", () => {
  test("no celular, copiar o código do Pix é a primeira ação e aparece sem rolar", async ({ page }) => {
    await comprar(page, PEIXE);
    await abrir(page, page.url());
    const copiar = tela(page).getByRole("button", { name: "Copiar código do Pix" });
    await visivelSemRolar(page, copiar);
    await expect(tela(page).getByText(/cole no app do seu banco/i)).toBeVisible();
  });

  test("o código de retirada só aparece depois de pagar", async ({ page }) => {
    await comprar(page, PEIXE);
    await expect(tela(page).getByText("Seu código", { exact: true })).toHaveCount(0);
    await tela(page).getByRole("button", { name: "Já paguei" }).click();
    await expect(tela(page).getByText("Seu código", { exact: true })).toBeVisible();
  });

  test("passo pago aparece como “Pago”, sem texto riscado", async ({ page }) => {
    await comprar(page, PEIXE);
    await tela(page).getByRole("button", { name: "Já paguei" }).click();
    await expect(tela(page).getByRole("heading", { name: /Pago/ })).toBeVisible();
    const riscados = await tela(page)
      .locator("*")
      .evaluateAll((els) => els.filter((e) => getComputedStyle(e).textDecorationLine.includes("line-through") && (e as HTMLElement).innerText.includes("Pix")).length);
    expect(riscados).toBe(0);
  });
});

test.describe("Fecha o Dia · Buscar", () => {
  test("depois de pagar, o código aparece sem rolar", async ({ page }) => {
    await comprar(page, PEIXE);
    await tela(page).getByRole("button", { name: "Já paguei" }).click();
    await expect(tela(page).getByText("Seu código", { exact: true })).toBeVisible();
    await abrir(page, page.url());
    await visivelSemRolar(page, tela(page).getByText("Seu código", { exact: true }));
  });

  test("o código está a 1 toque, direto na lista de Meus pedidos", async ({ page }) => {
    await comprar(page, PEIXE);
    await tela(page).getByRole("button", { name: "Já paguei" }).click();
    const codigo = (await tela(page).getByTestId("codigo-retirada").innerText()).replace(/\D/g, "");
    await abrir(page, "/");
    const j = new Jornada(page);
    await j.toque(navegacao(page).getByRole("link", { name: "Meus pedidos" }));
    await page.waitForURL(/\/reservas$/);
    const cartao = tela(page).getByRole("link", { name: new RegExp(PEIXE) });
    await expect(cartao).toContainText(codigo);
    expect(j.toques).toBe(1);
  });

  test("peixe: o lembrete do isopor aparece na hora de buscar", async ({ page }) => {
    await comprar(page, PEIXE);
    await tela(page).getByRole("button", { name: "Já paguei" }).click();
    await expect(tela(page).getByText(/isopor/i)).toBeVisible();
  });
});

test.describe("Fecha o Dia · Desistir", () => {
  test("cancelar pede confirmação dizendo qual pedido, e dá para voltar atrás", async ({ page }, info) => {
    await comprar(page, PEIXE);
    await tela(page).getByRole("button", { name: "Cancelar pedido" }).click();
    const dialogo = page.getByRole("dialog");
    await expect(dialogo).toContainText(PEIXE);
    await page.screenshot({ path: `test-results/telas/${info.project.name}/confirmar-cancelar.png` });
    await expect(dialogo.getByRole("button", { name: "Manter pedido" })).toBeFocused();
    await dialogo.getByRole("button", { name: "Manter pedido" }).click();
    await expect(dialogo).toBeHidden();
    await expect(tela(page).getByText("Falta pagar")).toBeVisible();

    await tela(page).getByRole("button", { name: "Cancelar pedido" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Sim, cancelar" }).click();
    await expect(tela(page).getByText("Cancelado")).toBeVisible();
  });
});
