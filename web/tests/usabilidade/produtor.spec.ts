import { expect, test, type Browser, type Page } from "@playwright/test";
import { abrir, cartaoDaOferta, Jornada, tela, visivelSemRolar } from "./ajudantes";
import { dado } from "./dados-de-teste";
import { PREFIXO_TELEFONE_TESTE, supabaseAdmin } from "./supabase-admin";

/** Jornada de quem vende no Fecha o Dia (só peixe inteiro): cadastrar, publicar, entregar e encerrar. */

/** Os dois celulares rodam em paralelo: cada teste usa um nome de peixe só dele. */
function unico(nome: string) {
  return `${nome} ${Math.floor(Math.random() * 90000) + 10000}`;
}

function telefoneUnico() {
  return `${PREFIXO_TELEFONE_TESTE.slice(3)}${String(Math.floor(Math.random() * 9000) + 1000)}`;
}

async function cadastrar(page: Page, nome = "Dona Teste") {
  await abrir(page, "/produtor");
  await tela(page).getByRole("textbox", { name: "Seu nome" }).fill(nome);
  await tela(page).getByRole("textbox", { name: "Seu WhatsApp" }).fill(telefoneUnico());
  await tela(page).getByRole("textbox", { name: "Onde você vende?" }).fill("Ver-o-Peso");
  await tela(page).getByRole("button", { name: "Criar cadastro" }).click();
  await expect(tela(page).getByRole("link", { name: /Vender o que sobrou/ })).toBeVisible();
}

async function publicar(page: Page, peixe: string) {
  await tela(page).getByRole("link", { name: /Vender o que sobrou/ }).click();
  await tela(page).getByRole("textbox", { name: "O que é?" }).fill(peixe);
  await tela(page).getByRole("textbox", { name: "Quanto tem?" }).fill("10");
  await tela(page).getByRole("textbox", { name: /^Preço o / }).fill("12");
  await tela(page).getByRole("button", { name: "Colocar à venda" }).click();
  await page.waitForURL(/\/produtor$/);
  await expect(tela(page).getByRole("listitem").filter({ hasText: peixe })).toBeVisible();
}

async function compradorPaga(browser: Browser, peixe: string) {
  const contexto = await browser.newContext({
    geolocation: { latitude: -1.4558, longitude: -48.4902 },
    permissions: ["geolocation"],
  });
  const page = await contexto.newPage();
  await abrir(page, "/");
  await cartaoDaOferta(page, peixe).click();
  await tela(page).getByRole("textbox", { name: "Seu nome" }).fill("Cliente Teste");
  await tela(page).getByRole("button", { name: /^Comprar/ }).click();
  await page.waitForURL(/\/reserva\//);
  await tela(page).getByRole("button", { name: "Já paguei" }).click();
  const codigo = (await tela(page).getByTestId("codigo-retirada").innerText()).replace(/\D/g, "");
  await contexto.close();
  return codigo;
}

test.describe("Tarefa 6 · Começar a vender", () => {
  test("o cadastro pede só 4 coisas e o botão aparece sem precisar procurar", async ({ page }) => {
    await abrir(page, "/produtor");
    const campos = tela(page).locator("form").locator("input:visible:not([type=radio]), select:visible, textarea:visible");
    await expect(campos).toHaveCount(3); // nome, WhatsApp, onde vende (+ escolha do tipo)
    // Só quem pesca: pescador ou ribeirinho
    await expect(tela(page).getByRole("radio")).toHaveCount(2);
    await expect(tela(page).getByRole("button", { name: "Criar cadastro" })).toBeEnabled();
  });

  test("publicar uma venda: 2 toques e 3 campos digitados", async ({ page }) => {
    await cadastrar(page);
    const j = new Jornada(page);
    await j.toque(tela(page).getByRole("link", { name: /Vender o que sobrou/ }));
    const pescada = unico("Pescada de teste");
    await j.digitar(tela(page).getByRole("textbox", { name: "O que é?" }), pescada);
    await j.digitar(tela(page).getByRole("textbox", { name: "Quanto tem?" }), "8");
    await j.digitar(tela(page).getByRole("textbox", { name: /^Preço o / }), "20");
    await page.screenshot({ path: `test-results/telas/${test.info().project.name}/nova-venda.png`, fullPage: true });
    // O preço mínimo é calculado sozinho
    await expect(tela(page).getByText(/vai baixando até/)).toContainText("R$ 12,00");
    await j.toque(tela(page).getByRole("button", { name: "Colocar à venda" }));
    await page.waitForURL(/\/produtor$/);
    await expect(tela(page).getByRole("listitem").filter({ hasText: pescada })).toBeVisible();
    expect(j.toques).toBe(2);
    expect(j.campos).toBe(3);
  });

  test("o formulário de venda é só para peixe inteiro e não pede o tipo do produto", async ({ page }) => {
    await cadastrar(page, "Seu Peixe");
    await tela(page).getByRole("link", { name: /Vender o que sobrou/ }).click();
    await expect(tela(page).getByRole("heading", { name: "Que peixe sobrou hoje?" })).toBeVisible();
    const oQueE = tela(page).getByRole("textbox", { name: "O que é?" });
    await expect(oQueE).toHaveAccessibleDescription(/Só peixe inteiro/);
    // A única lista de escolha é a unidade (kg, cambada, unidade): não há categoria
    const listas = tela(page).getByRole("combobox");
    await expect(listas).toHaveCount(1);
    await expect(listas.locator("option")).toHaveText(["kg", "cambada", "unidade"]);

    // O que foi publicado entra como peixe
    const dourada = unico("Dourada de teste");
    await oQueE.fill(dourada);
    await tela(page).getByRole("textbox", { name: "Quanto tem?" }).fill("6");
    await tela(page).getByRole("textbox", { name: /^Preço o / }).fill("25");
    await tela(page).getByRole("button", { name: "Colocar à venda" }).click();
    await page.waitForURL(/\/produtor$/);
    const { data } = await supabaseAdmin().from("ofertas").select("categoria").eq("produto", dourada).single();
    expect(data?.categoria).toBe("peixe");
  });

  test("o formulário de venda mostra só o essencial; o resto fica em “Mais detalhes”", async ({ page }) => {
    await cadastrar(page);
    await tela(page).getByRole("link", { name: /Vender o que sobrou/ }).click();
    await expect(tela(page).getByRole("textbox", { name: "Onde buscar" })).toBeHidden();
    await tela(page).getByText("Mais detalhes (opcional)").click();
    await expect(tela(page).getByRole("textbox", { name: "Onde buscar" })).toBeVisible();
  });
});

test.describe("Tarefa 7 · Entregar", () => {
  test("pedido novo aparece no painel e a entrega é confirmada com o código", async ({ page, browser }) => {
    await cadastrar(page, "Seu Entrega");
    const dourada = unico("Dourada de teste");
    await publicar(page, dourada);
    const codigo = await compradorPaga(browser, dourada);

    await page.reload();
    const pedido = tela(page).getByTestId("pedido").filter({ hasText: "Cliente Teste" });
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
    const tucunare = unico("Tucunaré de teste");
    await publicar(page, tucunare);
    await compradorPaga(browser, tucunare);
    await page.reload();
    const pedido = tela(page).getByTestId("pedido").first();
    const botao = pedido.getByRole("button", { name: "Entreguei" });
    await expect(botao).toBeEnabled();
    await botao.click();
    await expect(pedido.getByRole("alert")).toContainText(/4 números/);
  });

  test("com pedido esperando, ele aparece antes de qualquer outra coisa", async ({ page, browser }, info) => {
    await cadastrar(page, "Seu Primeiro");
    const filhote = unico("Filhote de teste");
    await publicar(page, filhote);
    await compradorPaga(browser, filhote);
    await page.reload();
    await visivelSemRolar(page, tela(page).getByRole("heading", { name: /Pedidos para entregar/ }));
    await page.screenshot({ path: `test-results/telas/${info.project.name}/painel-com-pedido.png` });
  });
});

test.describe("Tarefa 8 · Parar de vender", () => {
  test("encerrar a venda pede confirmação com o nome do peixe", async ({ page }) => {
    await cadastrar(page, "Seu Encerra");
    const pratiqueira = unico("Pratiqueira de teste");
    await publicar(page, pratiqueira);
    await tela(page).getByRole("button", { name: /parar de vender/i }).click();
    const dialogo = page.getByRole("dialog");
    await expect(dialogo).toContainText(pratiqueira);
    await expect(dialogo.getByRole("button", { name: "Manter à venda" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(tela(page).getByRole("listitem").filter({ hasText: pratiqueira })).toBeVisible();

    await tela(page).getByRole("button", { name: /parar de vender/i }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Parar de vender" }).click();
    await expect(tela(page).getByRole("listitem").filter({ hasText: pratiqueira })).toHaveCount(0);
  });
});

test.describe("Tarefa 9 · Vender pelo WhatsApp", () => {
  /** Simula a mensagem que chega do WhatsApp (Twilio) do pescador de teste. */
  async function mandar(request: import("@playwright/test").APIRequestContext, texto: string) {
    const resposta = await request.post("/api/whatsapp", { form: { From: `whatsapp:${PREFIXO_TELEFONE_TESTE}0000`, Body: texto } });
    expect(resposta.ok()).toBe(true);
    return resposta.text();
  }

  test("o que não é peixe inteiro recebe uma resposta curta e educada, e não entra na vitrine", async ({ request }) => {
    const produtor = dado("PRODUTOR_ID");
    for (const texto of ["açaí 10 litros 15 reais até 18h", "camarão 5 kg 30 2h", "filé de pescada 3 kg 40 2h", "caranguejo 2 cambadas 50 2h"]) {
      const resposta = await mandar(request, texto);
      expect(resposta, texto).toContain("só peixe inteiro");
      expect(resposta, `${texto}: não culpa a pessoa`).not.toMatch(/inválid|errad|proibid/i);
    }
    const { data } = await supabaseAdmin().from("ofertas").select("produto").eq("produtor_id", produtor).or("produto.ilike.%açaí%,produto.ilike.%camarão%,produto.ilike.%filé%,produto.ilike.%caranguejo%");
    expect(data).toEqual([]);
  });

  test("peixe inteiro é publicado no Fecha o Dia como peixe", async ({ request }) => {
    const quilos = Math.floor(Math.random() * 90) + 3; // os dois celulares rodam juntos: quantidade única
    const resposta = await mandar(request, `tainha zap ${quilos} kg 9 2h`);
    expect(resposta).toContain("Publicado no Fecha o Dia");
    const sb = supabaseAdmin();
    const { data } = await sb.from("ofertas").select("id, categoria").eq("produtor_id", dado("PRODUTOR_ID")).eq("produto", "Tainha zap").eq("quantidade", quilos);
    expect(data?.map((o) => o.categoria)).toEqual(["peixe"]);
    await sb.from("ofertas").delete().in("id", data!.map((o) => o.id));
  });
});
