import { expect, test, type Page } from "@playwright/test";
import QRCode from "qrcode";
import {
  abrir,
  alvosDeToqueGrandes,
  Jornada,
  navegacao,
  pagarAgendado,
  reservarAgendado,
  semProblemasDeAcessibilidade,
  semRolagemHorizontal,
  simularConferencia,
  tela,
  textoLegivel,
} from "./ajudantes";
import { dado } from "./dados-de-teste";

/**
 * Detalhes do peixe (Meus pedidos → Ver detalhes do peixe), a mesma página que
 * abre ao ler o QR do lote: andamento + tudo sobre o peixe, sem dados de quem comprou.
 */
test.describe("Tarefa 6 · Ver os detalhes do peixe (QR do lote)", () => {
  test("em Meus pedidos, 1 toque abre os detalhes do peixe com o andamento e o QR", async ({ page }) => {
    await reservarAgendado(page, { nome: "Ana Detalhe" });
    const id = new URL(page.url()).pathname.split("/").pop()!;

    await abrir(page, "/reservas");
    const j = new Jornada(page);
    await j.toque(tela(page).getByRole("link", { name: "Detalhes", exact: true }).first());
    await page.waitForURL(new RegExp(`/reservas/lote/${id}$`));
    expect(j.toques).toBe(1);

    const main = tela(page);
    await expect(main.getByRole("heading", { level: 1, name: dado("ESPECIE_NOME") })).toBeVisible();
    await expect(main.getByRole("list", { name: "Andamento do pedido" })).toBeVisible();
    await expect(main.getByRole("img", { name: /QR Code do lote/ })).toBeVisible();
    await expect(main).toContainText("Inteiro, in natura, no gelo");
    await expect(main).toContainText("Fora do defeso");
    await expect(main).toContainText(/Peso reservado/);
    await expect(main).toContainText("Pedra do Peixe, Ver-o-Peso");
    // Quem lê o QR não vê dados pessoais
    await expect(main).not.toContainText("Ana Detalhe");
    await expect(navegacao(page).getByRole("link", { name: "Meus pedidos" })).toHaveAttribute("aria-current", "page");
  });

  test("em Meus pedidos, 1 toque em Mostrar QR abre o QR do pedido na hora", async ({ page }) => {
    await reservarAgendado(page);
    await abrir(page, "/reservas");
    const j = new Jornada(page);
    await j.toque(tela(page).getByRole("button", { name: "Mostrar QR" }).first());
    const dialogo = page.getByRole("dialog");
    await expect(dialogo.getByRole("img", { name: /QR do pedido/ })).toBeVisible();
    expect(j.toques).toBe(1);
    await expect(dialogo.getByRole("link", { name: "Ver status e detalhes" })).toBeVisible();
    await dialogo.getByRole("button", { name: "Fechar" }).click();
    await expect(dialogo).toBeHidden();
  });

  test("depois de pago, o QR do pedido aponta para os detalhes e mostra o peso conferido", async ({ page }) => {
    await reservarAgendado(page);
    await simularConferencia(page);
    await pagarAgendado(page);
    const codigo = (await tela(page).getByTestId("codigo-retirada").innerText()).trim();

    await tela(page).getByRole("link", { name: "Ver detalhes do peixe" }).click();
    await page.waitForURL(/\/reservas\/lote\//);
    const main = tela(page);
    await expect(main).toContainText(/Peso conferido/);
    await expect(main).toContainText(/Pago em/);
    await expect(main).not.toContainText(codigo);
  });

  test("letra, toque, contraste e rolagem lateral dentro do padrão", async ({ page }) => {
    await reservarAgendado(page);
    const id = new URL(page.url()).pathname.split("/").pop()!;
    await abrir(page, `/reservas/lote/${id}`);
    await expect(tela(page).getByRole("img", { name: /QR Code do lote/ })).toBeVisible();
    await semRolagemHorizontal(page);
    await alvosDeToqueGrandes(page);
    await textoLegivel(page);
    await semProblemasDeAcessibilidade(page);
  });

  test("lote que não existe mostra aviso e volta para Meus pedidos", async ({ page }) => {
    await abrir(page, "/reservas/lote/00000000-0000-0000-0000-000000000000");
    await expect(tela(page).getByText("Lote não encontrado")).toBeVisible();
    await expect(tela(page).getByRole("link", { name: "Ver meus pedidos" })).toBeVisible();
  });
});

/** Escolhe, na janela do leitor, uma "foto" com o QR que tem este texto. */
async function lerQrDeFoto(page: Page, texto: string) {
  const buffer = await QRCode.toBuffer(texto, { margin: 2, width: 400 });
  await page.getByRole("dialog").locator('input[type="file"]').setInputFiles({ name: "qr.png", mimeType: "image/png", buffer });
}

test.describe("Tarefa 7 · Ler o QR do peixe em Meus pedidos", () => {
  test("o botão “Ler QR do peixe” fica no topo, à esquerda, e lê o QR do lote", async ({ page }) => {
    await reservarAgendado(page);
    const id = new URL(page.url()).pathname.split("/").pop()!;
    await abrir(page, "/reservas");

    const botao = tela(page).getByRole("button", { name: "Ler QR do peixe" });
    const titulo = tela(page).getByRole("heading", { level: 1, name: "Meus pedidos" });
    const [b, h] = [await botao.boundingBox(), await titulo.boundingBox()];
    expect(b!.y).toBeLessThan(h!.y); // acima do título
    expect(b!.x).toBeLessThan(40); // encostado à esquerda

    await botao.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await lerQrDeFoto(page, `https://cirfra.vercel.app/reservas/lote/${id}`);
    await page.waitForURL(new RegExp(`/reservas/lote/${id}$`));
    await expect(tela(page).getByRole("list", { name: "Andamento do pedido" })).toBeVisible();
    await expect(tela(page).getByRole("heading", { level: 1, name: dado("ESPECIE_NOME") })).toBeVisible();
  });

  test("QR que não é da Katuu avisa sem sair da tela; Fechar volta para Meus pedidos", async ({ page }) => {
    await abrir(page, "/reservas");
    await tela(page).getByRole("button", { name: "Ler QR do peixe" }).click();
    const dialogo = page.getByRole("dialog");
    await lerQrDeFoto(page, "https://exemplo.com/qualquer-coisa");
    await expect(dialogo.getByRole("alert").filter({ hasText: "não é de um peixe da Katuu" })).toBeVisible();
    await expect(page).toHaveURL(/\/reservas$/);
    await dialogo.getByRole("button", { name: "Fechar" }).click();
    await expect(dialogo).toBeHidden();
  });

  test("sem câmera liberada, explica e oferece escolher uma foto", async ({ page }) => {
    await abrir(page, "/reservas");
    await tela(page).getByRole("button", { name: "Ler QR do peixe" }).click();
    const dialogo = page.getByRole("dialog");
    await expect(dialogo.getByRole("alert")).toContainText(/câmera/);
    await expect(dialogo.getByRole("button", { name: "Escolher foto do QR" })).toBeVisible();
  });
});
