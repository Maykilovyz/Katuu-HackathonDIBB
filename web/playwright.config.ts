import { defineConfig, devices } from "@playwright/test";

/**
 * Testes de usabilidade da Katuu.
 * Rodam no Chrome do sistema, simulando dois celulares:
 * um pequeno (375 × 667, como iPhone SE / Android de entrada) e um comum (Pixel 7).
 *
 *   npx supabase start   # banco local
 *   npm run test:usabilidade
 */
export default defineConfig({
  testDir: "./tests/usabilidade",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  // O Supabase local (Docker) engasga com muitas abas comprando ao mesmo tempo
  workers: 2,
  retries: 1,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  globalSetup: "./tests/usabilidade/preparar.ts",
  globalTeardown: "./tests/usabilidade/limpar.ts",
  use: {
    baseURL: "http://localhost:3000",
    // Pula a tela "Como você quer usar a Katuu?" (testada à parte em escolha-perfil.spec.ts)
    storageState: "./tests/usabilidade/estado-inicial.json",
    channel: "chrome",
    locale: "pt-BR",
    timezoneId: "America/Belem",
    // Centro de Belém: o feed mostra o que está "perto de você"
    geolocation: { latitude: -1.4558, longitude: -48.4902 },
    permissions: ["geolocation", "clipboard-read", "clipboard-write"],
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "celular-pequeno",
      use: { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    },
    {
      name: "celular",
      use: { ...devices["Pixel 7"], channel: "chrome" },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
