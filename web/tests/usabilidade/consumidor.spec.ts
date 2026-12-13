import { expect, test, type Page } from "@playwright/test";
import { abrir, cartaoDaOferta, Jornada, visivelSemRolar } from "./ajudantes";

/**
 * Jornada de quem compra, medida em toques.
 * Cada teste é uma tarefa do roteiro de teste com pessoas (docs/teste-de-usabilidade.md).
 */

const PEIXE = "Tambaqui de teste";
const ACAI = "Açaí de teste";

async function comprar(page: Page, produto: string, nome = "Ana") {
  await abrir(page, "/");
  await cartaoDaOferta(page, produto).click();
  const campoNome = page.getByLabel("Seu nome");
  if ((await campoNome.inputValue()) === "") await campoNome.fill(nome);
  await page.getByRole("button", { name: /^Comprar/ }).click();
  await page.waitForURL(/\/reserva\//);
}

test.describe("Tarefa 1 · Achar algo para comprar", () => {
  test("a primeira oferta aparece inteira, sem rolar a tela", async ({ page }) => {
    await abrir(page, "/");
    await visivelSemRolar(page, page.locator("main ul li a").first());
  });

  test("todas as categorias aparecem sem arrastar para o lado", async ({ page }) => {
    await abrir(page, "/");
    const categorias = page.getByRole("group", { name: "Escolha o que procura" }).getByRole("button");
    await expect(categorias).toHaveCount(8);
    for (const c of await categorias.all()) await visivelSemRolar(page, c);
  });

  test("o cartão responde: o que é, quanto custa, quanto baixou, de quem, quão longe e até quando", async ({ page }) => {
    await abrir(page, "/");
    const cartao = cartaoDaOferta(page, PEIXE);
    await expect(cartao).toContainText(PEIXE);
    await expect(cartao).toContainText(/R\$\s?\d+,\d{2} o kg/);
    await expect(cartao).toContainText(/de R\$\s?30,00/); // preço de antes, riscado
    await expect(cartao).toContainText("Seu Teste");
    await expect(cartao).toContainText(/Distância: \d+(,\d)? (km|m)/);
    await expect(cartao).toContainText(/acaba em/);
  });

  test("sem internet, avisa e oferece “Tentar de novo” (sem carregar para sempre)", async ({ page }) => {
    await page.route("**/rest/v1/rpc/ofertas_proximas", (rota) => rota.abort("internetdisconnected"));
    await page.goto("/");
    const tentar = page.getByRole("button", { name: "Tentar de novo" });
    await expect(tentar).toBeVisible();
    await expect(page.locator(".animate-pulse:visible")).toHaveCount(0);
    await page.unroute("**/rest/v1/rpc/ofertas_proximas");
    await tentar.click();
    await expect(cartaoDaOferta(page, PEIXE)).toBeVisible();
  });

  test("filtrar por categoria é 1 toque", async ({ page }) => {
    await abrir(page, "/");
    const j = new Jornada(page);
    await j.toque(page.getByRole("button", { name: "Peixe", exact: true }));
    await expect(cartaoDaOferta(page, PEIXE)).toBeVisible();
    await expect(page.getByText(ACAI)).toHaveCount(0);
    expect(j.toques).toBe(1);
  });
});

test.describe("Tarefa 2 · Comprar", () => {
  test("o botão de comprar aparece sem rolar a tela do produto", async ({ page }) => {
    await abrir(page, "/");
    await cartaoDaOferta(page, PEIXE).click();
    await visivelSemRolar(page, page.getByRole("button", { name: /^Comprar/ }));
  });

  test("o total no botão acompanha a quantidade", async ({ page }) => {
    await abrir(page, "/");
    await cartaoDaOferta(page, PEIXE).click();
    const botao = page.getByRole("button", { name: /^Comprar/ });
    const antes = await botao.innerText();
    await page.getByRole("button", { name: "Mais" }).click();
    await expect(botao).not.toHaveText(antes);
  });

  test("comprar leva no máximo 2 toques e 1 campo (o nome) a partir do início", async ({ page }) => {
    await abrir(page, "/");
    const j = new Jornada(page);
    await j.toque(cartaoDaOferta(page, PEIXE));
    await j.digitar(page.getByLabel("Seu nome"), "Ana");
    await j.toque(page.getByRole("button", { name: /^Comprar/ }));
    await page.waitForURL(/\/reserva\//);
    expect(j.toques).toBeLessThanOrEqual(2);
    expect(j.campos).toBeLessThanOrEqual(1);
  });

  test("sem nome, o botão explica o que falta (não fica travado)", async ({ page }) => {
    await abrir(page, "/");
    await cartaoDaOferta(page, PEIXE).click();
    await page.getByLabel("Seu nome").fill("");
    await page.getByRole("button", { name: /^Comprar/ }).click();
    await expect(page.getByText(/escreva seu nome/i)).toBeVisible();
    await expect(page.getByLabel("Seu nome")).toBeFocused();
  });

  test("na segunda compra o nome já vem preenchido: 2 toques e nenhum campo", async ({ page }) => {
    await comprar(page, ACAI, "Ana");
    await abrir(page, "/");
    const j = new Jornada(page);
    await j.toque(cartaoDaOferta(page, PEIXE));
    await expect(page.getByLabel("Seu nome")).toHaveValue("Ana");
    await j.toque(page.getByRole("button", { name: /^Comprar/ }));
    await page.waitForURL(/\/reserva\//);
    expect(j.toques).toBe(2);
  });
});

test.describe("Tarefa 3 · Pagar", () => {
  test("no celular, copiar o código do Pix é a primeira ação e aparece sem rolar", async ({ page }) => {
    await comprar(page, PEIXE);
    await abrir(page, page.url());
    const copiar = page.getByRole("button", { name: "Copiar código do Pix" });
    await visivelSemRolar(page, copiar);
    await expect(page.getByText(/cole no app do seu banco/i)).toBeVisible();
  });

  test("o código de retirada só aparece depois de pagar", async ({ page }) => {
    await comprar(page, PEIXE);
    await expect(page.getByText("Seu código")).toHaveCount(0);
    await page.getByRole("button", { name: "Já paguei" }).click();
    await expect(page.getByText("Seu código")).toBeVisible();
  });

  test("passo pago aparece como “Pago”, sem texto riscado", async ({ page }) => {
    await comprar(page, PEIXE);
    await page.getByRole("button", { name: "Já paguei" }).click();
    await expect(page.getByRole("heading", { name: /Pago/ })).toBeVisible();
    const riscados = await page.locator("main *").evaluateAll((els) => els.filter((e) => getComputedStyle(e).textDecorationLine.includes("line-through") && (e as HTMLElement).innerText.includes("Pix")).length);
    expect(riscados).toBe(0);
  });
});

test.describe("Tarefa 4 · Buscar", () => {
  test("depois de pagar, o código aparece sem rolar", async ({ page }) => {
    await comprar(page, PEIXE);
    await page.getByRole("button", { name: "Já paguei" }).click();
    await abrir(page, page.url());
    await visivelSemRolar(page, page.getByText("Seu código"));
  });

  test("o código está a 1 toque, direto na lista de Meus pedidos", async ({ page }) => {
    await comprar(page, PEIXE);
    await page.getByRole("button", { name: "Já paguei" }).click();
    const codigo = (await page.getByTestId("codigo-retirada").innerText()).replace(/\D/g, "");
    await abrir(page, "/");
    const j = new Jornada(page);
    await j.toque(page.getByRole("link", { name: "Meus pedidos" }));
    await expect(page.locator("main ul li").first()).toContainText(codigo);
    expect(j.toques).toBe(1);
  });

  test("peixe: o lembrete do isopor aparece na hora de buscar", async ({ page }) => {
    await comprar(page, PEIXE);
    await page.getByRole("button", { name: "Já paguei" }).click();
    await expect(page.getByText(/isopor/i)).toBeVisible();
  });
});

test.describe("Tarefa 5 · Desistir", () => {
  test("cancelar pede confirmação dizendo qual pedido, e dá para voltar atrás", async ({ page }, info) => {
    await comprar(page, PEIXE);
    await page.getByRole("button", { name: "Cancelar pedido" }).click();
    const dialogo = page.getByRole("dialog");
    await expect(dialogo).toContainText(PEIXE);
    await page.screenshot({ path: `test-results/telas/${info.project.name}/confirmar-cancelar.png` });
    await expect(dialogo.getByRole("button", { name: "Manter pedido" })).toBeFocused();
    await dialogo.getByRole("button", { name: "Manter pedido" }).click();
    await expect(dialogo).toBeHidden();
    await expect(page.getByText("Falta pagar")).toBeVisible();

    await page.getByRole("button", { name: "Cancelar pedido" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Sim, cancelar" }).click();
    await expect(page.getByText("Cancelado")).toBeVisible();
  });
});
