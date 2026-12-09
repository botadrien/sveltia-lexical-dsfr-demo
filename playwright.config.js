import { defineConfig } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4173/sveltia-lexical-dsfr-demo';

export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1, // OPFS : une origine = un espace de stockage partagé entre les contextes
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    locale: 'en-US', // libellés de l'UI Sveltia en anglais dans les tests
    viewport: { width: 1440, height: 900 },
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  // En local : sert le build via `vite preview`. En prod (BASE_URL=https://botadrien.github.io/…),
  // aucun serveur local n'est lancé.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npx vite preview --port 4173 --strictPort',
        url: 'http://localhost:4173/sveltia-lexical-dsfr-demo/',
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
      },
});
