# Démo Sveltia CMS × lexical-dsfr

Démo live de l'intégration de composants [DSFR](https://www.systeme-de-design.gouv.fr/)
comme **vrais nœuds Lexical** dans l'éditeur riche de [Sveltia CMS](https://sveltiacms.app).

👉 **Site déployé (GitHub Pages) : https://botadrien.github.io/sveltia-lexical-dsfr-demo/**
👉 **Admin (édition WYSIWYG) : https://botadrien.github.io/sveltia-lexical-dsfr-demo/admin/**

## Ce que ça démontre

- Le fork minimal de Sveltia CMS (`botadrien/sveltia-cms`, branche
  [`feat/register-editor-component`](https://github.com/botadrien/sveltia-cms/tree/feat/register-editor-component))
  expose une API publique `CMS.registerEditorComponent({ node, transformer, register })`
  qui enregistre des nœuds Lexical natifs (avec leurs transformers markdown, raccourcis,
  menu « Insérer » et rendu dans l'aperçu) dans tous les champs riches du CMS. Le CMS
  enveloppe chaque nœud dans une extension Lexical (`defineExtension`) passée via la prop
  `extensions` du fork [`botadrien/sveltia-ui`](https://github.com/botadrien/sveltia-ui)
  (branche `feat/expose-lexical-editor`) : le hook `register(editor)` de chaque nœud
  tourne dans la phase `register` de cette extension, avec l'instance Lexical du
  `TextEditor` — aucun accès au DOM nécessaire côté CMS.
- [`lexical-dsfr`](https://github.com/botadrien/lexical-dsfr) est une **extension Lexical
  pure** (aucun couplage CMS) : nœuds DSFR + transformers + `DSFR_EXTENSION`
  (`defineExtension`). C'est ce repo qui fait le câblage hôte — `admin/register-dsfr.js`
  appelle `CMS.registerEditorComponent({ node, … })` pour chacun des 7 composants (alerte, encadré
  *callout*, mise en relief *highlight*, citation *quote*, accordéon) — pour les rendre
  éditables en WYSIWYG.
- Le contenu est stocké en **markdown** avec la syntaxe `:::severity Titre … :::` /
  `??? Titre … ???` (compatible
  [`markdown-it-dsfr`](https://github.com/botadrien/markdown-it-dsfr)),
  donc lisible et versionnable avec n'importe quel outil markdown.
- La page d'accueil rend ce même markdown côté front avec `markdown-it` +
  `markdown-it-dsfr`.
- Le backend `test-repo` de Sveltia CMS stocke les modifications dans l'**OPFS**
  du navigateur : la démo fonctionne sans aucun serveur, et vos modifications
  persistent d'une session à l'autre (bouton « Start Demo » sur la page de connexion).
  Toutes les démos sur `botadrien.github.io` partagent un même dépôt OPFS
  `sveltia-cms-test` : `admin/seed.js` recopie les fichiers seed manquants de cette
  démo avant `CMS.init()` pour que les entrées des autres démos n'apparaissent pas
  ici (test E2E n°5). Vider le cache du navigateur ne vide pas l'OPFS — utiliser
  « Erase All Data » dans le CMS ou les réglages de données de site du navigateur.

## Utilisation

```js
// admin/index.js
import CMS from '@sveltia/cms';
import { registerLexicalDsfr } from './register-dsfr.js'; // câblage hôte CMS.registerEditorComponent
import 'lexical-dsfr/style.css';

registerLexicalDsfr(CMS); // enregistre les 7 composants DSFR comme nœuds Lexical
CMS.init();
```

```yaml
# admin/config.yml
collections:
  - name: content
    folder: content
    fields:
      - { label: Body, name: body, widget: markdown,
          editor_components: [dsfr-alert, dsfr-callout, dsfr-highlight, dsfr-quote, dsfr-accordion,
                           dsfr-card, dsfr-notice] }
```

Dans l'éditeur : menu **Insérer → Alerte / Encadré / …**, ou raccourcis markdown
(`:::info Titre` … `:::`, `??? Question` … `???`). Le bouton de l'overlay permet de
changer la sévérité d'une alerte.

## Développement local

```bash
# 1. Builder le vendor : clone + build du fork sveltia-ui (feat/expose-lexical-editor)
#    puis du fork sveltia-cms (feat/register-editor-component, qui en dépend)
#    → vendor/sveltia-cms.tgz (markdown-it-dsfr est une dépendance git directe)
bash scripts/build-vendor.sh   # nécessite pnpm 12 (corepack) et node 22

# 2. Installer (--ignore-scripts : le preinstall de @gouvfr/dsfr échoue hors CI).
#    `npm install` et non `npm ci` : les tgz vendored sont regénérés à chaque run
#    de build-vendor.sh, leur integrity ne correspond plus au lockfile.
npm install --ignore-scripts --no-audit --no-fund

# 3. Builder et servir
npm run build
npm run preview                # http://localhost:4173/sveltia-lexical-dsfr-demo/

# 4. Tests E2E (Playwright, lance automatiquement le preview)
npx playwright test                          # contre le build local
npm run test:e2e:prod                        # contre le site GitHub Pages en prod
```

## Architecture

```
index.html + src/main.js          page publique : rend le markdown (OPFS d'abord, seed sinon)
                                  avec markdown-it + markdown-it-dsfr
admin/index.html + admin/index.js admin Sveltia CMS : CMS.init()
admin/register-dsfr.js             câblage hôte : CMS.registerEditorComponent({ node, … }) × 5 composants lexical-dsfr
admin/lexical-extra.js              carte (fr-card) + notice (fr-notice) définis côté hôte sur les briques de lexical-dsfr
                                  (lexical-dsfr reste une extension Lexical pure)
public/admin/config.yml           config CMS (backend test-repo, collection « content »)
public/seed/                      manifeste + contenu seed (seeding OPFS au premier lancement)
scripts/build-vendor.sh           build le fork sveltia-cms en .tgz (file:vendor/sveltia-cms.tgz)
e2e/demo.spec.js                  tests Playwright : rendu front, sign-in, édition WYSIWYG,
                                  raccourcis :::, overlay sévérité, persistance OPFS
.github/workflows/                ci.yml (build + e2e local), deploy.yml (GitHub Pages),
                                  e2e-prod.yml (e2e contre la prod, manuel + cron)
```

## Repos liés

| Repo | Rôle |
| --- | --- |
| [`botadrien/sveltia-cms`](https://github.com/botadrien/sveltia-cms) (branche `feat/register-editor-component`) | fork minimal de Sveltia CMS exposant `CMS.registerEditorComponent({ node, transformer, register })` pour les nœuds Lexical natifs |
| [`botadrien/sveltia-ui`](https://github.com/botadrien/sveltia-ui) (branche `feat/expose-lexical-editor`) | fork minimal de `@sveltia/ui` : prop `extensions` sur `TextEditor`/`CodeEditor` |
| [`botadrien/lexical-dsfr`](https://github.com/botadrien/lexical-dsfr) | nœuds Lexical DSFR + `registerLexicalDsfr(CMS)` |
| [`botadrien/markdown-it-dsfr`](https://github.com/botadrien/markdown-it-dsfr) | plugin markdown-it des conteneurs DSFR (`:::…:::` / `???…???`), extrait de doc-rdv-service-public-eleventy ; la syntaxe est aussi celle round-trippée par lexical-dsfr |
| ce repo | la démo + sa CI + ses tests E2E |
