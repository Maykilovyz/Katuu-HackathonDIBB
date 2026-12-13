import { expect, test, type Page } from "@playwright/test";
import {
  abrir,
  alvosDeToqueGrandes,
  botoesComVerbo,
  cartaoDaOferta,
  escolherEntrega,
  pagarAgendado,
  reservarAgendado,
  semProblemasDeAcessibilidade,
  semRolagemHorizontal,
  simularConferencia,
  tela,
  textoLegivel,
} from "./ajudantes";
import { PEIXE, dado } from "./dados-de-teste";
import { PREFIXO_TELEFONE_TESTE } from "./supabase-admin";

/**
 * Regras que valem para toda tela: nada pequeno demais para tocar ou ler,
 * nada que role para o lado, contraste e rótulos certos, botões que dizem o que fazem.
 * As fotos ficam em test-results/telas/ para revisão visual.
 */

type Tela = { nome: string; abrir: (page: Page) => Promise<void> };

// --- Peixe agendado -------------------------------------------------------

/** Pedido agendado na etapa pedida, recarregado (sem páginas escondidas no DOM). */
async function irAtePedidoAgendado(page: Page, etapa: "reservado" | "conferido" | "pago", entrega = false) {
  await reservarAgendado(page, { entrega });
  if (etapa !== "reservado") await simularConferencia(page);
  if (etapa === "pago") await pagarAgendado(page);
  await abrir(page, page.url());
}

// --- Fecha o Dia ----------------------------------------------------------

async function irAteOferta(page: Page) {
  await abrir(page, "/");
  await cartaoDaOferta(page, PEIXE).click();
  await tela(page).getByRole("button", { name: /^Comprar/ }).waitFor();
}

async function irAteReserva(page: Page, pago: boolean) {
  await irAteOferta(page);
  await tela(page).getByRole("textbox", { name: "Seu nome" }).fill("Ana");
  await tela(page).getByRole("button", { name: /^Comprar/ }).click();
  await page.waitForURL(/\/reserva\//);
  if (pago) {
    await tela(page).getByRole("button", { name: "Já paguei" }).click();
    await expect(tela(page).getByTestId("codigo-retirada")).toBeVisible();
  }
  await abrir(page, page.url());
}

// --- Vender ---------------------------------------------------------------

async function cadastrarVendedor(page: Page) {
  await abrir(page, "/produtor");
  await tela(page).getByRole("textbox", { name: "Seu nome" }).fill("Dona Tela");
  await tela(page).getByRole("textbox", { name: "Seu WhatsApp" }).fill(`${PREFIXO_TELEFONE_TESTE.slice(3)}${Math.floor(Math.random() * 9000) + 1000}`);
  await tela(page).getByRole("textbox", { name: "Onde você vende?" }).fill("Ver-o-Peso");
  await tela(page).getByRole("button", { name: "Criar cadastro" }).click();
  await expect(tela(page).getByRole("link", { name: /Vender o que sobrou/ })).toBeVisible();
}

const TELAS: Tela[] = [
  { nome: "inicio", abrir: (p) => abrir(p, "/") },
  {
    nome: "inicio-fecha-o-dia-mapa",
    abrir: async (p) => {
      await abrir(p, "/");
      await tela(p).getByRole("region", { name: "Fecha o Dia" }).getByRole("button", { name: "Ver no mapa" }).click();
      await expect(tela(p).locator(".leaflet-container")).toBeVisible();
    },
  },
  { nome: "agendar", abrir: (p) => abrir(p, "/agendar") },
  { nome: "agendar-detalhe", abrir: (p) => abrir(p, `/agendar/${dado("AGENDADO_ID")}`) },
  {
    nome: "agendar-detalhe-entrega",
    abrir: async (p) => {
      await abrir(p, `/agendar/${dado("AGENDADO_ID")}`);
      await escolherEntrega(p);
    },
  },
  {
    nome: "agendar-detalhe-erros",
    abrir: async (p) => {
      await abrir(p, `/agendar/${dado("AGENDADO_ID")}`);
      await escolherEntrega(p);
      await tela(p).getByRole("button", { name: "Reservar", exact: true }).click();
      await expect(tela(p).getByRole("group", { name: "Bairro" }).getByRole("radio").first()).toBeFocused();
    },
  },
  { nome: "pedido-reservado", abrir: (p) => irAtePedidoAgendado(p, "reservado") },
  { nome: "pedido-conferido", abrir: (p) => irAtePedidoAgendado(p, "conferido") },
  { nome: "pedido-conferido-entrega", abrir: (p) => irAtePedidoAgendado(p, "conferido", true) },
  { nome: "pedido-pago", abrir: (p) => irAtePedidoAgendado(p, "pago") },
  { nome: "oferta", abrir: irAteOferta },
  { nome: "reserva-a-pagar", abrir: (p) => irAteReserva(p, false) },
  { nome: "reserva-paga", abrir: (p) => irAteReserva(p, true) },
  {
    nome: "meus-pedidos",
    abrir: async (p) => {
      await irAtePedidoAgendado(p, "pago");
      await irAteReserva(p, true);
      await abrir(p, "/reservas");
      await expect(tela(p).getByRole("heading", { name: "Peixe agendado" })).toBeVisible();
    },
  },
  { nome: "meus-pedidos-vazio", abrir: (p) => abrir(p, "/reservas") },
  { nome: "vender-cadastro", abrir: (p) => abrir(p, "/produtor") },
  { nome: "vender-painel", abrir: cadastrarVendedor },
  {
    nome: "vender-nova-oferta",
    abrir: async (p) => {
      await cadastrarVendedor(p);
      await abrir(p, "/produtor/nova-oferta");
    },
  },
  { nome: "perfil-produtor", abrir: (p) => abrir(p, `/produtor/${dado("PRODUTOR_ID")}`) },
];

for (const t of TELAS) {
  test.describe(`Tela: ${t.nome}`, () => {
    test.beforeEach(async ({ page }) => {
      await t.abrir(page);
    });

    test("nada rola para o lado (celular e computador)", async ({ page }, info) => {
      await page.screenshot({ path: `test-results/telas/${info.project.name}/${t.nome}.png`, fullPage: true });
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
