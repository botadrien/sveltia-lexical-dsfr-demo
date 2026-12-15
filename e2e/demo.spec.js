import { expect, test } from '@playwright/test';

/**
 * E2E de la démo Sveltia × lexical-dsfr.
 *
 * Objectif : valider l'intégration Sveltia (fork `CMS.registerEditorComponent({ node, … })`) ×
 * lexical-dsfr, c'est-à-dire le câblage complet :
 *   enregistrement des nœuds DSFR → menu Insérer → insertion WYSIWYG →
 *   overlay d'outils → raccourci markdown `:::…:::` → export markdown →
 *   sauvegarde → persistance OPFS → réimport au rechargement.
 *
 * - Test 1 : rendu front (hors éditeur) du seed riche via markdown-it-dsfr.
 * - Test 2 : smoke sign-in test-repo + liste des entrées.
 * - Test 3 : scénario d'intégration complet sur l'entrée « Édition simple »
 *   (seed en markdown pur : l'ouverture de l'éditeur n'exécute aucun
 *   transformer custom, chaque chemin est ainsi testé isolément).
 * - Test 4 : import du seed riche « Accueil » dans l'éditeur WYSIWYG
 *   (canari de l'erreur Lexical #365 : classe du nœud importé vs enregistrée).
 */

const BASE = (process.env.BASE_URL ?? 'http://localhost:4173/sveltia-lexical-dsfr-demo').replace(
  /\/?$/,
  '/'
);
// page.goto('/admin/') résoudrait contre l'origine (sans le chemin de base) :
// on construit toujours l'URL complète.
const go = (page, path) => page.goto(BASE + path.replace(/^\//, ''));

// Sign-in test-repo (bouton « Start Demo ») + fermeture du modal de bienvenue
// « Welcome to Sveltia CMS Demo » (présent au premier lancement seulement).
// Tolérant si la session est déjà active (après un rechargement).
const signIn = async (page) => {
  const accountMenu = page.getByRole('button', { name: 'Show Account Menu' });
  const start = page.getByRole('button', { name: 'Start Demo' });
  // Session déjà active (ex. après reload) : ne JAMAIS recliquer « Start Demo »,
  // cela réinitialiserait le test-repo depuis le seed et écraserait les saves.
  // On n'y clique que si le menu compte n'apparaît pas dans un délai raisonnable.
  try {
    await accountMenu.waitFor({ state: 'visible', timeout: 15_000 });
  } catch {
    await start.waitFor({ state: 'visible', timeout: 60_000 });
    await start.click();
    await accountMenu.waitFor({ state: 'visible', timeout: 60_000 });
  }
  const getStarted = page.getByRole('button', { name: 'Get Started' });
  if (await getStarted.isVisible().catch(() => false)) await getStarted.click();
};

// Ouvre une entrée et attend que l'éditeur Lexical soit rendu.
// Après un rechargement, Sveltia restaure la dernière route : l'éditeur peut
// déjà être ouvert (aucune ligne de la liste n'est alors présente) → on
// attend l'un ou l'autre.
const openEntry = async (page, name) => {
  const editor = page.locator('[data-lexical-editor]').first();
  const row = page.getByRole('row', { name });
  await Promise.race([
    editor.waitFor({ state: 'visible', timeout: 60_000 }),
    row
      .waitFor({ state: 'visible', timeout: 60_000 })
      .then(() => row.click()),
  ]);
  await expect(editor).toBeVisible();
  return editor;
};

test.beforeEach(async ({ page }) => {
  await go(page, 'admin/');
});

test('1. la page d\'accueil rend les composants DSFR du seed (markdown-it-dsfr)', async ({ page }) => {
  await go(page, '');
  await expect(page.locator('#content .fr-alert--info')).toBeVisible();
  await expect(page.locator('#content .fr-callout')).toBeVisible();
  await expect(page.locator('#content .fr-accordion')).toBeVisible();
  // composants définis côté hôte (admin/lexical-extra.js), rendus par les règles
  // markdown-it-container de src/main.js
  await expect(page.locator('#content .fr-notice')).toBeVisible();
  await expect(page.locator('#content .fr-card')).toBeVisible();
});

test('2. sign-in test-repo : les deux entrées seed apparaissent dans la liste', async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('button', { name: 'Show Account Menu' })).toBeVisible();
  await expect(page.getByRole('row', { name: /accueil/i })).toBeVisible();
  await expect(page.getByRole('row', { name: /édition simple/i })).toBeVisible();
});

test('3. intégration : raccourci ::: + insert menu + overlay + export + persistance', async ({
  page,
}) => {
  test.slow(); // sign-in ×2 + édition + save + reload : dépasser les 120 s par défaut
  await signIn(page);
  const editor = await openEntry(page, /édition simple/i);

  // Aucun composant au départ (seed en markdown pur)
  await expect(editor.locator('.fr-alert')).toHaveCount(0);

  // Raccourci markdown : taper la ligne d'ouverture :::callout … puis Entrée
  // → conversion en nœud WYSIWYG (chemin import du transformer multiligne).
  // Le caret est à la fin du seed, hors de tout conteneur.
  await editor.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type(':::callout Titre de test');
  await page.keyboard.press('Enter');
  await expect(editor.locator('.fr-callout')).toBeVisible();
  await expect(editor.locator('.fr-callout')).toContainText('Titre de test');

  // Insertion via le menu : Insérer → Alerte (caret remis dans un paragraphe de
  // premier niveau pour que l'alerte soit un bloc frère, pas imbriquée)
  await editor.locator(':scope > p').last().click();
  await page.getByRole('button', { name: 'Insert' }).click();
  await page.getByRole('menuitem', { name: 'Alerte' }).click();
  await expect(editor.locator('.fr-alert')).toHaveCount(1);

  // Place le caret dans la nouvelle alerte → l'overlay d'outils apparaît
  await editor.locator('.fr-alert').click();
  // Overlay d'outils : cycle la sévérité info → success
  const overlayBtn = page.locator('.dsfr-block-tools__btn').first();
  await expect(overlayBtn).toBeVisible();
  // L'overlay est re-rendu à chaque update Lexical (innerHTML vidée puis reconstruite) :
  // le hit-test de click() échoue, on dispatch l'événement directement.
  await overlayBtn.dispatchEvent('click');
  await expect(editor.locator('.fr-alert--success')).toBeVisible();

  // Mode brut (bouton « Edit in Markdown ») : le markdown exporté contient :::…:::
  await page.getByRole('button', { name: 'Edit in Markdown' }).click();
  const textarea = page.locator('textarea').first();
  await expect(textarea).toBeVisible();
  // textarea : la valeur se lit avec toHaveValue (pas toContainText)
  await expect(textarea).toHaveValue(/:::callout Titre de test/);
  await expect(textarea).toHaveValue(/:::success/);

  // Sauvegarde (depuis le mode brut) puis rechargement : les composants sont
  // réimportés depuis le markdown persisté dans l'OPFS du backend test-repo.
  const saveBtn = page.getByRole('button', { name: 'Save', exact: true });
  await saveBtn.click();
  // Attendre la fin réelle de la sauvegarde (écriture OPFS async du backend
  // test-repo) avant de recharger : selon le timing, Sveltia reste sur l'éditeur
  // (bouton Save repassé disabled) ou revient à la liste des entrées.
  await Promise.race([
    expect(saveBtn).toBeDisabled({ timeout: 30_000 }),
    page.getByRole('row', { name: /édition simple/i }).waitFor({ state: 'visible', timeout: 30_000 }),
  ]);
  // ERR_ABORTED arrive si une navigation est en cours au moment du reload :
  // domcontentloaded + un retry suffisent.
  await page
    .reload({ waitUntil: 'domcontentloaded' })
    .catch(() => page.reload({ waitUntil: 'domcontentloaded' }));
  await signIn(page);
  const editor2 = await openEntry(page, /édition simple/i);
  await expect(editor2.locator('.fr-alert--success')).toBeVisible();
  await expect(editor2.locator('.fr-callout')).toContainText('Titre de test');
});

test('4. import du seed riche : les composants DSFR de « Accueil » s\'affichent dans l\'éditeur WYSIWYG', async ({
  page,
}) => {
  await signIn(page);
  const editor = await openEntry(page, /accueil/i);
  await expect(editor.locator('.fr-alert--info')).toBeVisible();
  await expect(editor.locator('.fr-callout')).toBeVisible();
  await expect(editor.locator('.fr-accordion')).toBeVisible();
  // composants côté hôte importés depuis le markdown du seed
  await expect(editor.locator('.fr-notice')).toBeVisible();
  await expect(editor.locator('.fr-card')).toBeVisible();
});

test('5. régression : un dépôt OPFS déjà utilisé par une autre démo sur cette origine ne fait pas apparaître ses entrées', async ({
  page,
}) => {
  // Simule un navigateur ayant déjà ouvert sveltia-custom-lexical-demo sur botadrien.github.io :
  // le dépôt OPFS sveltia-cms-test existe et contient son dossier `pages/`. Le seed du CMS est
  // alors sauté, donc cette démo doit recréer elle-même ses fichiers seed dans `content/`.
  await page.addInitScript(async () => {
    const root = await navigator.storage.getDirectory();
    const repo = await root.getDirectoryHandle('sveltia-cms-test', { create: true });
    const pages = await repo.getDirectoryHandle('pages', { create: true });
    const file = await pages.getFileHandle('home.md', { create: true });
    const writable = await file.createWritable();
    await writable.write('---\ntitle: Home\n---\n\n:::callout info leftover\n');
    await writable.close();
  });
  await signIn(page);
  await expect(page.getByRole('row', { name: /accueil/i })).toBeVisible();
  await expect(page.getByRole('row', { name: /édition simple/i })).toBeVisible();
  await expect(page.getByRole('row', { name: /^home$/i })).toHaveCount(0);
});
