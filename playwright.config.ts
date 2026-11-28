import { defineConfig, devices } from '@playwright/test';

const executablePath = process.env.PW_CHROMIUM || undefined;
/** Port du serveur de prévisualisation (modifiable pour ne pas entrer en conflit sur une machine partagée). */
const port = Number(process.env.E2E_PORT) || 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'off',
    launchOptions: executablePath ? { executablePath } : {},
  },
  webServer: { command: `npx vite preview --port ${port} --strictPort`, url: `http://localhost:${port}`, reuseExistingServer: !process.env.CI && !process.env.E2E_PORT, timeout: 60_000 },
  projects: [
    // Le parcours complet et tous les écrans, en viewport de téléphone tactile.
    { name: 'mobile', use: { ...devices['Pixel 7'], deviceScaleFactor: 1 } },
    // Les mêmes écrans (hors parcours complet, déjà couvert) à la souris sur grand écran.
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: [/full-run/, /touch/] },
  ],
});
