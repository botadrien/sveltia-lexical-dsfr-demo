// Debug : sign-in puis clic sur la ligne "Accueil" → l'éditeur Lexical s'ouvre-t-il ?
import { chromium } from '@playwright/test';

const base = (process.env.BASE_URL ?? 'http://localhost:4173/sveltia-lexical-dsfr-demo').replace(/\/$/, '');
const t0 = Date.now();
const log = (...a) => console.log(`[+${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (err) => log('[pageerror]', String(err).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') log('[console.error]', m.text().slice(0, 200)); });

await page.goto(base + '/admin/', { waitUntil: 'load' });
// attend le bouton Start Demo
await page.getByRole('button', { name: 'Start Demo' }).click();
log('clicked start demo');
await page.getByRole('row', { name: /accueil/i }).waitFor({ timeout: 20000 });
log('row visible');
const rows = await page.getByRole('row', { name: /accueil/i }).count();
log('rows matching /accueil/i:', rows);
await page.getByRole('row', { name: /^Accueil/ }).click();
log('clicked row ^Accueil');
for (let i = 0; i < 15; i++) {
  await page.waitForTimeout(1000);
  const hasEditor = await page.locator('[data-lexical-editor]').count();
  log('url=', page.url().slice(-60), 'lexical editors =', hasEditor);
  if (hasEditor) break;
}
const body = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' | ').slice(0, 400);
log('body=', body);
await page.screenshot({ path: '/tmp/debug-editor.png', fullPage: false });
await browser.close();
