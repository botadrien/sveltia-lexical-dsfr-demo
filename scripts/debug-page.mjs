// Debug rapide : ouvre /admin/ en local, dump console + HTML partiel + boutons visibles
import { chromium } from '@playwright/test';

const base = (process.env.BASE_URL ?? 'http://localhost:4173/sveltia-lexical-dsfr-demo').replace(/\/$/, '');
const path = process.argv[2] ?? '/admin/';
const url = base + (path.startsWith('/') ? path : '/' + path);

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('console', (msg) => console.log('[console]', msg.type(), msg.text().slice(0, 300)));
page.on('pageerror', (err) => console.log('[pageerror]', String(err).slice(0, 500)));
page.on('requestfailed', (req) => console.log('[reqfail]', req.url().slice(-120), req.failure()?.errorText));

await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch((e) => console.log('[goto]', String(e)));
await page.waitForTimeout(4000);

const buttons = await page.locator('button').allTextContents();
console.log('[buttons]', JSON.stringify(buttons.map((b) => b.trim()).filter(Boolean)).slice(0, 1500));
console.log('[title]', await page.title());
const bodyText = (await page.locator('body').innerText().catch(() => '')).slice(0, 800);
console.log('[body]', bodyText.replace(/\n+/g, ' | '));
await page.screenshot({ path: '/tmp/debug-admin.png', fullPage: false });

await browser.close();
