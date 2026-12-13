import { test, type Page } from "@playwright/test";
import {
  abrir,
  alvosDeToqueGrandes,
  botoesComVerbo,
  cartaoDaOferta,
  semProblemasDeAcessibilidade,
  semRolagemHorizontal,
  textoLegivel,
} from "./ajudantes";

/**
 * Regras que valem para toda tela: nada pequeno demais para tocar ou ler,
 * nada que role para o lado, contraste e rótulos certos, botões que dizem o que fazem.
 * As fotos ficam em test-results/telas/ para revisão visual.
 */

type Tela = { nome: string; abrir: (page: Page) => Promise<void> };

async function irAteOferta(page: Page) {
  await abrir(page, "/");
  await cartaoDaOferta(page, "Tambaqui de teste").click();
  await page.getByRole("button", { name: /^Comprar/ }).waitFor();
}

async function irAtePedido(page: Page, pago: boolean) {
  await irAteOferta(page);
  await page.getByLabel("Seu nome").fill("Ana");
  await page.getByRole("button", { name: /^Comprar/ }).click();
  await page.waitForURL(/\/reserva\//);
  if (pago) await page.getByRole("button", { name: "Já paguei" }).click();
  await abrir(page, page.url());
}

const TELAS: Tela[] = [
  { nome: "inicio", abrir: (p) => abrir(p, "/") },
  {
    nome: "inicio-mapa",
    abrir: async (p) => {
      await abrir(p, "/");
      await p.getByRole("button", { name: "Ver no mapa" }).click();
    },
  },
  { nome: "oferta", abrir: irAteOferta },
  { nome: "pedido-a-pagar", abrir: (p) => irAtePedido(p, false) },
  { nome: "pedido-pago", abrir: (p) => irAtePedido(p, true) },
  {
    nome: "meus-pedidos",
    abrir: async (p) => {
      await irAtePedido(p, true);
      await abrir(p, "/reservas");
    },
  },
  { nome: "meus-pedidos-vazio", abrir: (p) => abrir(p, "/reservas") },
  { nome: "vender-cadastro", abrir: (p) => abrir(p, "/produtor") },
  {
    nome: "perfil-produtor",
    abrir: async (p) => abrir(p, `/produtor/${process.env.CIRFRA_TESTE_PRODUTOR_ID}`),
  },
];

for (const tela of TELAS) {
  test.describe(`Tela: ${tela.nome}`, () => {
    test.beforeEach(async ({ page }) => {
      await tela.abrir(page);
    });

    test("nada rola para o lado (celular e computador)", async ({ page }, info) => {
      await page.screenshot({ path: `test-results/telas/${info.project.name}/${tela.nome}.png`, fullPage: true });
      await semRolagemHorizontal(page);
      await page.setViewportSize({ width: 1280, height: 800 });
      await semRolagemHorizontal(page);
    });

    test("tudo que se toca tem pelo menos 44 × 44 px", async ({ page }) => {
      await alvosDeToqueGrandes(page);
    });

    test("nenhum texto menor que 14 px", async ({ page }) => {
      await textoLegivel(page);
    });

    test("sem problemas graves de acessibilidade", async ({ page }) => {
      await semProblemasDeAcessibilidade(page);
    });

    test("botões dizem o que fazem", async ({ page }) => {
      await botoesComVerbo(page);
    });
  });
}
