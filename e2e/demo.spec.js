import { expect, test } from '@playwright/test';

/**
 * E2E de la démo Sveltia × lexical-dsfr.
 * Couvre : chargement admin (backend test-repo + seed), édition WYSIWYG,
 * insertion des composants DSFR (menu Insérer + raccourcis markdown :::),
 * interaction overlay (sévérité), persistance OPFS au rechargement, et rendu
 * front de la page avec markdown-it-dsfr.
 */

const BASE = (process.env.BASE_URL ?? 'http://localhost:4173/sveltia-lexical-dsfr-demo').replace(/\/?$/, '/');
// page.goto('/admin/') résoudrait contre l'origine (sans le chemin de base) :
// on construit toujours l'URL complète.
const go = (page, path) => page.goto(BASE + path.replace(/^\//, ''));

// Sign-in test-repo (bouton « Start Demo ») + fermeture du modal de bienvenue
// « Welcome to Sveltia CMS Demo » (présent au premier lancement seulement).
const signIn = async (page) => {
  await page.getByRole('button', { name: 'Start Demo' }).click();
  await page.getByRole('button', { name: 'Show Account Menu' }).waitFor();
  const getStarted = page.getByRole('button', { name: 'Get Started' });
  if (await getStarted.isVisible().catch(() => false)) await getStarted.click();
};

test.beforeEach(async ({ page }) => {
  await go(page, 'admin/');
});

test('la page d\'accueil rend les composants DSFR du contenu seed', async ({ page }) => {
  await go(page, '');
  await expect(page.locator('#content .fr-alert--info')).toBeVisible();
  await expect(page.locator('#content .fr-callout')).toBeVisible();
  await expect(page.locator('#content .fr-accordion')).toBeVisible();
});

test('sign-in test-repo puis la page seed apparaît dans la liste des entrées', async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('button', { name: 'Show Account Menu' })).toBeVisible();
  await expect(page.getByRole('row', { name: /accueil/i })).toBeVisible();
});

test('édition WYSIWYG : menu Insérer → Alerte rend un .fr-alert éditable, overlay cycle la sévérité', async ({
  page,
}) => {
  await signIn(page);
  await page.getByRole('row', { name: /accueil/i }).click();

  // L'éditeur Lexical est rendu, avec le contenu seed (alerte info déjà présente)
  const editor = page.locator('[data-lexical-editor]').first();
  await expect(editor).toBeVisible();
  await expect(editor.locator('.fr-alert--info')).toBeVisible();

  // Menu Insérer → Alerte
  await page.getByRole('button', { name: 'Insert' }).click();
  await page.getByRole('menuitem', { name: 'Alerte' }).click();

  // Un deuxième .fr-alert (info par défaut) est inséré
  await expect(editor.locator('.fr-alert').first()).toBeVisible();
  await expect(editor.locator('.fr-alert')).toHaveCount(2);

  // Le caret est dans la nouvelle alerte → l'overlay affiche le bouton de sévérité
  const overlayBtn = page.locator('.dsfr-block-tools__btn').first();
  await expect(overlayBtn).toBeVisible();
  await overlayBtn.click();
  // info → success
  await expect(editor.locator('.fr-alert--success')).toBeVisible();
});

test('raccourci markdown :::callout … ::: crée un encadré WYSIWYG et round-trip en markdown', async ({
  page,
}) => {
  await signIn(page);
  await page.getByRole('row', { name: /accueil/i }).click();

  const editor = page.locator('[data-lexical-editor]').first();
  await expect(editor).toBeVisible();

  // Place le caret à la fin du contenu et tape un conteneur callout en markdown brut
  await editor.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type(':::callout Titre de test');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Corps du callout');
  await page.keyboard.press('Enter');
  await page.keyboard.type(':::');

  // Le transformer multiligne convertit le bloc en nœud → rendu DSFR
  await expect(editor.locator('.fr-callout')).toBeVisible();
  await expect(editor.locator('.fr-callout')).toContainText('Titre de test');
  await expect(editor.locator('.fr-callout')).toContainText('Corps du callout');

  // Le mode texte brut contient bien la syntaxe :::callout … :::
  await page.getByRole('button', { name: /raw|markdown|source/i }).first().click();
  const textarea = page.locator('textarea').first();
  await expect(textarea).toBeVisible();
  await expect(textarea).toContainText(':::callout Titre de test');
});

test('persistance : la modification survit à un rechargement (OPFS du backend test-repo)', async ({
  page,
}) => {
  await signIn(page);
  await page.getByRole('row', { name: /accueil/i }).click();

  const editor = page.locator('[data-lexical-editor]').first();
  await expect(editor).toBeVisible();

  await page.getByRole('button', { name: 'Insert' }).click();
  await page.getByRole('menuitem', { name: 'Mise en relief' }).click();
  await expect(editor.locator('.fr-highlight')).toBeVisible();

  await page.reload();
  await signIn(page);
  await page.getByRole('row', { name: /accueil/i }).click();
  await expect(page.locator('[data-lexical-editor]').first().locator('.fr-highlight')).toBeVisible();
});
