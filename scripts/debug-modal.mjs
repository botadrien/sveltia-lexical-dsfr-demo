// Debug : quel dialogue modal bloque après le sign-in ?
import { chromium } from '@playwright/test';

const base = (process.env.BASE_URL ?? 'http://localhost:4173/sveltia-lexical-dsfr-demo').replace(/\/$/, '');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (err) => console.log('[pageerror]', String(err).slice(0, 300)));

await page.goto(base + '/admin/', { waitUntil: 'load' });
await page.getByRole('button', { name: 'Start Demo' }).click();
await page.waitForTimeout(3000);
const dialogs = await page.locator('dialog[open], .sui.modal.open').allInnerTexts();
console.log('[dialogs]', JSON.stringify(dialogs).slice(0, 1200));
const btns = await page.locator('dialog[open] button, .sui.modal.open button').allTextContents();
console.log('[modal buttons]', JSON.stringify(btns).slice(0, 600));
await page.screenshot({ path: '/tmp/debug-modal.png', fullPage: false });
await browser.close();
