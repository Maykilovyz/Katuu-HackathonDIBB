import { test, expect } from "@playwright/test";
import {
  alvosDeToqueGrandes,
  semProblemasDeAcessibilidade,
  semRolagemHorizontal,
  textoLegivel,
} from "./ajudantes";

// Primeira visita: sem a marca que os outros testes usam para pular a escolha.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Primeira tela · Olá! Quem é você?", () => {
  test("abre antes do Início, com as duas escolhas e sem a barra de baixo", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Olá! Quem é você?" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Quero comprar/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Sou pescador/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Reserve o peixe/ })).toBeHidden();
    await expect(page.getByRole("navigation", { name: "Navegação principal" })).toBeHidden();
  });

  test("“Quero comprar” mostra o Início em 1 toque, e a escolha vale na visita", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Quero comprar/ }).click();
    await expect(page.getByRole("heading", { name: /Reserve o peixe/ })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Navegação principal" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: /Reserve o peixe/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Olá! Quem é você?" })).toBeHidden();
  });

  test("“Sou pescador” leva à área do pescador", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Sou pescador/ }).click();
    await expect(page).toHaveURL(/\/pescador$/);
  });

  test("letra, toque, contraste e rolagem lateral dentro do padrão", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Olá! Quem é você?" })).toBeVisible();
    await semRolagemHorizontal(page);
    await alvosDeToqueGrandes(page);
    await textoLegivel(page);
    await semProblemasDeAcessibilidade(page);
  });
});
