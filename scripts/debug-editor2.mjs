// Debug : ouvre l'éditeur et capture l'erreur Lexical complète (build dev)
import { chromium } from '@playwright/test';

const base = (process.env.BASE_URL ?? 'http://localhost:4173/sveltia-lexical-dsfr-demo').replace(/\/$/, '');
const t0 = Date.now();
const log = (...a) => console.log(`[+${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => {
  const t = m.text();
  if (m.type() === 'error' || /error|Error|365|dsfr/i.test(t)) log('[console]', m.type(), t.slice(0, 1200));
});
page.on('pageerror', (err) => log('[pageerror]', String(err).slice(0, 1200)));

await page.goto(base + '/admin/', { waitUntil: 'load' });
await page.getByRole('button', { name: 'Start Demo' }).click();
await page.getByRole('button', { name: 'Show Account Menu' }).waitFor({ timeout: 20000 });
const gs = page.getByRole('button', { name: 'Get Started' });
if (await gs.isVisible().catch(() => false)) await gs.click();
await page.getByRole('row', { name: /accueil/i }).click();
for (let i = 0; i < 12; i++) {
  await page.waitForTimeout(1000);
  const n = await page.locator('[data-lexical-editor]').count();
  if (n) { log('editor count =', n); break; }
}
await page.waitForTimeout(3000);
const alert = await page.locator('[role="alert"]').allInnerTexts().catch(() => []);
log('[alerts]', JSON.stringify(alert).slice(0, 1500));
await page.screenshot({ path: '/tmp/debug-editor2.png' });
await browser.close();
