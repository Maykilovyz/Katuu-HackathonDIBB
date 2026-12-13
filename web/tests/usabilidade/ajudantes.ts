import { expect, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { BAIRRO_TESTE, RUA_TESTE, dado } from "./dados-de-teste";

/**
 * Métricas de usabilidade pensadas para quem tem pouca prática com celular.
 * Os limites seguem WCAG 2.1 AA e as metas do projeto (ver docs/teste-de-usabilidade.md).
 */
export const META = {
  /** Área mínima de toque (px CSS). WCAG 2.5.5 recomenda 44 × 44. */
  alvoDeToque: 44,
  /** Menor texto aceitável na interface (px CSS). */
  textoMinimo: 14,
  /** Altura mínima do botão principal de uma tela (ex.: “Reservar”). */
  botaoPrincipal: 56,
};

/** Conta toques numa jornada, como um observador faria com papel e caneta. */
export class Jornada {
  toques = 0;
  campos = 0;
  constructor(private page: Page) {}

  async toque(alvo: Locator) {
    await alvo.scrollIntoViewIfNeeded();
    await alvo.click();
    this.toques++;
  }

  async digitar(campo: Locator, texto: string) {
    await campo.fill(texto);
    this.campos++;
  }
}

/**
 * O elemento está na tela sem rolar e não está escondido por baixo
 * de outra coisa (ex.: a barra de navegação fixa).
 */
export async function visivelSemRolar(page: Page, alvo: Locator) {
  await expect(alvo).toBeVisible();
  const resultado = await alvo.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const dentro = r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const topo = document.elementFromPoint(cx, cy);
    const livre = !!topo && (el === topo || el.contains(topo));
    return { dentro, livre, bottom: Math.round(r.bottom), altura: window.innerHeight, rolagem: window.scrollY };
  });
  expect(resultado.rolagem, "a página não deveria ter rolado").toBe(0);
  expect(resultado.dentro, `fora da tela (termina em ${resultado.bottom}px, tela tem ${resultado.altura}px)`).toBe(true);
  expect(resultado.livre, "está coberto por outro elemento (barra fixa?)").toBe(true);
}

/** Nenhuma rolagem para o lado na página inteira. */
export async function semRolagemHorizontal(page: Page) {
  const { scroll, cliente } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    cliente: document.documentElement.clientWidth,
  }));
  expect(scroll, "a página rola para o lado").toBeLessThanOrEqual(cliente);
}

/** Todo botão, link e campo visível tem pelo menos 44 × 44 px. */
export async function alvosDeToqueGrandes(page: Page) {
  const pequenos = await page.evaluate((min) => {
    const visivel = (el: Element) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.opacity !== "0";
    };
    const alvos = new Set<Element>();
    document
      .querySelectorAll("a[href], button, select, textarea, summary, input:not([type=hidden])")
      .forEach((el) => {
        if (el.closest(".leaflet-container")) return;
        // Rádio, caixa ou arquivo escondido: quem recebe o toque é o <label> em volta
        if (el instanceof HTMLInputElement && ["radio", "checkbox", "file"].includes(el.type)) {
          const label = el.closest("label");
          if (label) return alvos.add(label);
        }
        alvos.add(el);
      });
    return [...alvos]
      .filter(visivel)
      .map((el) => {
        const r = el.getBoundingClientRect();
        const nome = (el.getAttribute("aria-label") || (el as HTMLElement).innerText || el.getAttribute("placeholder") || el.tagName).trim().slice(0, 40);
        return { nome, largura: Math.round(r.width), altura: Math.round(r.height) };
      })
      .filter((a) => a.largura < min || a.altura < min);
  }, META.alvoDeToque);
  expect(pequenos, `alvos de toque menores que ${META.alvoDeToque}px`).toEqual([]);
}

/** Nenhum texto visível menor que 14 px. */
export async function textoLegivel(page: Page) {
  const miudos = await page.evaluate((min) => {
    const achados: { texto: string; tamanho: number }[] = [];
    const caminhante = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (caminhante.nextNode()) {
      const no = caminhante.currentNode;
      const texto = no.textContent?.trim();
      const pai = no.parentElement;
      if (!texto || !pai || pai.closest(".leaflet-container, script, style, [aria-hidden=true]")) continue;
      const s = getComputedStyle(pai);
      const r = pai.getBoundingClientRect();
      const escondido = r.width <= 1 || r.height <= 1 || s.visibility === "hidden" || s.display === "none";
      if (escondido) continue;
      const tamanho = parseFloat(s.fontSize);
      if (tamanho < min) achados.push({ texto: texto.slice(0, 40), tamanho });
    }
    return achados;
  }, META.textoMinimo);
  expect(miudos, `textos menores que ${META.textoMinimo}px`).toEqual([]);
}

/** Sem problemas sérios de acessibilidade (contraste, nomes de botões, rótulos…). */
export async function semProblemasDeAcessibilidade(page: Page) {
  const resultado = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude(".leaflet-container")
    .analyze();
  const graves = resultado.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({ regra: v.id, ajuda: v.help, onde: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }));
  expect(graves, "problemas de acessibilidade graves").toEqual([]);
}

/** Botões dizem o que fazem (começam com verbo), nada de "OK" ou "Enviar". */
export async function botoesComVerbo(page: Page) {
  const proibidos = ["ok", "enviar", "submeter", "prosseguir", "continuar", "confirmar"];
  const ruins = await page
    .locator("button:visible, a.botao-primario:visible, a.botao-secundario:visible")
    .evaluateAll((els, lista) => els.map((e) => (e as HTMLElement).innerText.trim().toLowerCase()).filter((t) => lista.includes(t)), proibidos);
  expect(ruins, "botões com rótulo vago").toEqual([]);
}

/** Abre uma página e espera o conteúdo do cliente carregar (sem esqueletos piscando). */
export async function abrir(page: Page, caminho: string) {
  await page.goto(caminho);
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".animate-pulse:visible")).toHaveCount(0);
}

/** Cartão de uma oferta de teste no feed. */
export function cartaoDaOferta(page: Page, produto: string) {
  return page.getByRole("link", { name: new RegExp(produto) }).first();
}

/**
 * A página que está na tela. O Next guarda até 3 páginas já visitadas escondidas
 * no DOM (display: none): procurar por papel dentro de `tela()` ignora as escondidas.
 */
export function tela(page: Page) {
  return page.getByRole("main");
}

/** "R$ 1.234,56" → 1234.56 */
export function reais(texto: string): number {
  const m = texto.match(/R\$\s*(-?[\d.]+,\d{2})/);
  if (!m) throw new Error(`não achei um valor em reais em “${texto}”`);
  return Number(m[1].replace(/\./g, "").replace(",", "."));
}

/** 2.5 → "2,5" (como o app escreve quilos). */
export function kg(valor: number): string {
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

/** 16.5 → "16,50" (sem o “R$”). */
export function emReais(valor: number): string {
  return valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Arredonda em centavos, como o round(x, 2) do banco. */
export function centavos(valor: number): number {
  return Math.round(Number((valor * 100).toPrecision(12))) / 100;
}

/** Valor em reais de uma linha “rótulo → valor” (<dt>/<dd>) dentro do escopo. */
export async function valorDaLinha(escopo: Locator, rotulo: RegExp): Promise<number> {
  const dd = escopo.locator("dt").filter({ hasText: rotulo }).locator("xpath=following-sibling::dd[1]");
  return reais(await dd.innerText());
}

/** Escolhe “Receber em casa” tocando no cartão da opção (o rádio em si é invisível). */
export async function escolherEntrega(page: Page) {
  const radio = page.getByRole("radio", { name: /Receber em casa/ });
  await tela(page).locator("label").filter({ has: radio }).click();
  await expect(tela(page).getByRole("radio", { name: /Receber em casa/ })).toBeChecked();
}

/** A barra de navegação de baixo (fica fora do <main>). */
export function navegacao(page: Page) {
  return page.getByRole("navigation", { name: "Navegação principal" });
}

/** Do detalhe do peixe agendado até a tela do pedido (nome e WhatsApp preenchidos). */
export async function reservarAgendado(
  page: Page,
  { id = dado("AGENDADO_ID"), entrega = false, nome = "Ana", whatsapp = "(91) 98888-7777" }: { id?: string; entrega?: boolean; nome?: string; whatsapp?: string } = {},
) {
  await abrir(page, `/agendar/${id}`);
  const main = tela(page);
  if (entrega) {
    await escolherEntrega(page);
    await main.getByRole("group", { name: "Bairro" }).getByText(BAIRRO_TESTE, { exact: true }).click();
    await main.getByRole("textbox", { name: "Rua e número" }).fill(RUA_TESTE);
  }
  await main.getByRole("textbox", { name: "Seu nome" }).fill(nome);
  await main.getByRole("textbox", { name: "Seu WhatsApp" }).fill(whatsapp);
  await main.getByRole("button", { name: "Reservar", exact: true }).click();
  await page.waitForURL(/\/pedido\//);
  await expect(linhaDoTempo(page)).toBeVisible();
}

/** A linha do tempo do pedido agendado (Reservado → Lote conferido → Pago → Retirado). */
export function linhaDoTempo(page: Page) {
  return tela(page).getByRole("list", { name: "Andamento do pedido" });
}

/** Demonstração: o agente “pesa” o lote e o pedido passa a “Falta pagar”. */
export async function simularConferencia(page: Page) {
  await tela(page).getByRole("button", { name: "Simular conferência", exact: true }).click();
  await expect(tela(page).getByText("Falta pagar", { exact: true })).toBeVisible();
}

/** Toca em “Já paguei” e espera o código de retirada aparecer. */
export async function pagarAgendado(page: Page) {
  await tela(page).getByRole("button", { name: "Já paguei" }).click();
  await expect(tela(page).getByTestId("codigo-retirada")).toBeVisible();
}
