// Debug du flux sign-in test-repo : chaque étape est loguée avec un timestamp
import { chromium } from '@playwright/test';

const base = (process.env.BASE_URL ?? 'http://localhost:4173/sveltia-lexical-dsfr-demo').replace(/\/$/, '');
const t0 = Date.now();
const log = (...a) => console.log(`[+${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('console', (msg) => log('[console]', msg.type(), msg.text().slice(0, 200)));
page.on('pageerror', (err) => log('[pageerror]', String(err).slice(0, 300)));

log('goto /admin/');
await page.goto(base + '/admin/', { waitUntil: 'load', timeout: 60000 });
log('loaded, title =', await page.title());

const btn = page.getByRole('button', { name: 'Start Demo' });
log('button count =', await btn.count());
await btn.click();
log('clicked Start Demo');

for (let i = 0; i < 20; i++) {
  await page.waitForTimeout(1000);
  const url = page.url();
  const body = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' | ').slice(0, 300);
  log('url=', url, 'body=', body);
  if (/accueil/i.test(body)) { log('ACCUEIL VISIBLE'); break; }
}
await page.screenshot({ path: '/tmp/debug-signin.png', fullPage: true });
await browser.close();
log('done');
