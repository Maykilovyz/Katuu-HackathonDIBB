import { expect, test, type Browser, type Page } from "@playwright/test";
import { abrir, cartaoDaOferta, Jornada, visivelSemRolar } from "./ajudantes";
import { PREFIXO_TELEFONE_TESTE } from "./supabase-admin";

/** Jornada de quem vende: cadastrar, publicar, entregar e encerrar. */

/** Os dois celulares rodam em paralelo: cada teste usa um nome de produto só dele. */
function unico(nome: string) {
  return `${nome} ${Math.floor(Math.random() * 90000) + 10000}`;
}

function telefoneUnico() {
  return `${PREFIXO_TELEFONE_TESTE.slice(3)}${String(Math.floor(Math.random() * 9000) + 1000)}`;
}

async function cadastrar(page: Page, nome = "Dona Teste") {
  await abrir(page, "/produtor");
  await page.getByLabel("Seu nome").fill(nome);
  await page.getByLabel("Seu WhatsApp").fill(telefoneUnico());
  await page.getByLabel("Onde você vende?").fill("Feira do Guamá");
  await page.getByRole("button", { name: "Criar cadastro" }).click();
  await expect(page.getByRole("link", { name: /Vender o que sobrou/ })).toBeVisible();
}

async function publicar(page: Page, produto: string) {
  await page.getByRole("link", { name: /Vender o que sobrou/ }).click();
  await page.getByLabel("O que é?").fill(produto);
  await page.getByLabel("Quanto tem?").fill("10");
  await page.getByRole("textbox", { name: /^Preço o / }).fill("12");
  await page.getByRole("button", { name: "Colocar à venda" }).click();
  await page.waitForURL(/\/produtor$/);
}

async function compradorPaga(browser: Browser, produto: string) {
  const contexto = await browser.newContext({
    geolocation: { latitude: -1.4558, longitude: -48.4902 },
    permissions: ["geolocation"],
  });
  const page = await contexto.newPage();
  await abrir(page, "/");
  await cartaoDaOferta(page, produto).click();
  await page.getByLabel("Seu nome").fill("Cliente Teste");
  await page.getByRole("button", { name: /^Comprar/ }).click();
  await page.waitForURL(/\/reserva\//);
  await page.getByRole("button", { name: "Já paguei" }).click();
  const codigo = (await page.getByTestId("codigo-retirada").innerText()).replace(/\D/g, "");
  await contexto.close();
  return codigo;
}

test.describe("Tarefa 6 · Começar a vender", () => {
  test("o cadastro pede só 4 coisas e o botão aparece sem precisar procurar", async ({ page }) => {
    await abrir(page, "/produtor");
    const campos = page.locator("main form").locator("input:visible:not([type=radio]), select:visible, textarea:visible");
    await expect(campos).toHaveCount(3); // nome, WhatsApp, onde vende (+ escolha do tipo)
    await expect(page.getByRole("button", { name: "Criar cadastro" })).toBeEnabled();
  });

  test("publicar uma venda: 2 toques e 3 campos digitados", async ({ page }) => {
    await cadastrar(page);
    const j = new Jornada(page);
    await j.toque(page.getByRole("link", { name: /Vender o que sobrou/ }));
    const pescada = unico("Pescada de teste");
    await j.digitar(page.getByLabel("O que é?"), pescada);
    await j.digitar(page.getByLabel("Quanto tem?"), "8");
    await j.digitar(page.getByRole("textbox", { name: /^Preço o / }), "20");
    await page.screenshot({ path: `test-results/telas/${test.info().project.name}/nova-venda.png`, fullPage: true });
    // O tipo do produto é adivinhado pelo nome e o preço mínimo é calculado sozinho
    await expect(page.getByText(/vai baixando até/)).toContainText("R$ 12,00");
    await j.toque(page.getByRole("button", { name: "Colocar à venda" }));
    await page.waitForURL(/\/produtor$/);
    await expect(page.getByRole("listitem").filter({ hasText: pescada })).toBeVisible();
    expect(j.toques).toBe(2);
    expect(j.campos).toBe(3);
  });

  test("o formulário de venda mostra só o essencial; o resto fica em “Mais detalhes”", async ({ page }) => {
    await cadastrar(page);
    await page.getByRole("link", { name: /Vender o que sobrou/ }).click();
    await expect(page.getByLabel("Onde buscar")).toBeHidden();
    await page.getByText("Mais detalhes (opcional)").click();
    await expect(page.getByLabel("Onde buscar")).toBeVisible();
  });
});

test.describe("Tarefa 7 · Entregar", () => {
  test("pedido novo aparece no painel e a entrega é confirmada com o código", async ({ page, browser }) => {
    await cadastrar(page, "Seu Entrega");
    const camarao = unico("Camarão de teste");
    await publicar(page, camarao);
    const codigo = await compradorPaga(browser, camarao);

    await page.reload();
    const pedido = page.getByTestId("pedido").filter({ hasText: "Cliente Teste" });
    await expect(pedido).toBeVisible();

    // Código errado: a mensagem não culpa ninguém e diz o que fazer
    await pedido.getByLabel(/código/).fill(codigo === "0000" ? "1111" : "0000");
    await pedido.getByRole("button", { name: "Entreguei" }).click();
    await expect(pedido.getByRole("alert")).toContainText(/não confere.*peça/i);

    await pedido.getByLabel(/código/).fill(codigo);
    await pedido.getByRole("button", { name: "Entreguei" }).click();
    await expect(pedido).toBeHidden();
  });

  test("“Entreguei” nunca fica travado: sem código, explica o que falta", async ({ page, browser }) => {
    await cadastrar(page, "Seu Codigo");
    const farinha = unico("Farinha de teste");
    await publicar(page, farinha);
    await compradorPaga(browser, farinha);
    await page.reload();
    const pedido = page.getByTestId("pedido").first();
    const botao = pedido.getByRole("button", { name: "Entreguei" });
    await expect(botao).toBeEnabled();
    await botao.click();
    await expect(pedido.getByRole("alert")).toContainText(/4 números/);
  });

  test("com pedido esperando, ele aparece antes de qualquer outra coisa", async ({ page, browser }, info) => {
    await cadastrar(page, "Seu Primeiro");
    const jambu = unico("Jambu de teste");
    await publicar(page, jambu);
    await compradorPaga(browser, jambu);
    await page.reload();
    await visivelSemRolar(page, page.getByRole("heading", { name: /Pedidos para entregar/ }));
    await page.screenshot({ path: `test-results/telas/${info.project.name}/painel-com-pedido.png` });
  });
});

test.describe("Tarefa 8 · Parar de vender", () => {
  test("encerrar a venda pede confirmação com o nome do produto", async ({ page }) => {
    await cadastrar(page, "Seu Encerra");
    const cupuacu = unico("Cupuaçu de teste");
    await publicar(page, cupuacu);
    await page.getByRole("button", { name: /parar de vender/i }).click();
    const dialogo = page.getByRole("dialog");
    await expect(dialogo).toContainText(cupuacu);
    await expect(dialogo.getByRole("button", { name: "Manter à venda" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listitem").filter({ hasText: cupuacu })).toBeVisible();

    await page.getByRole("button", { name: /parar de vender/i }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Parar de vender" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: cupuacu })).toHaveCount(0);
  });
});
