import { defineConfig } from '@playwright/test';
// Testa o WorkCompanion.html final no Edge instalado. Rode "npm run build" antes. Outro navegador: PW_CHANNEL=chrome
export default defineConfig({
  testDir: 'tests/e2e', timeout: 90_000, workers: 1,
  use: {
    channel: process.env.PW_CHANNEL ?? 'msedge', viewport: null, headless: false,
    // Mantém a economia de segundo plano do navegador, como no uso real.
    launchOptions: {
      // Abre na tela 3. Em outra máquina: PW_WINDOW=0,0
      args: [`--window-position=${process.env.PW_WINDOW ?? '-1880,40'}`],
      ignoreDefaultArgs: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] },
  },
});
