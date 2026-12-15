import MarkdownIt from 'markdown-it';
import container from 'markdown-it-container';
import dsfr from 'markdown-it-dsfr';

import '@gouvfr/dsfr/dist/dsfr.min.css';
import '@gouvfr/dsfr/dist/utility/utility.min.css';

const md = new MarkdownIt({ html: true, linkify: true }).use(dsfr);

// Conteneurs DSFR définis côté hôte (admin/lexical-extra.js) : markdown-it-dsfr ne les
// connaît pas, on enregistre ici les mêmes règles `:::…:::` pour la page publique.
md.use(container, 'card', {
  render: (tokens, idx) =>
    tokens[idx].nesting === 1
      ? '<div class="fr-card fr-enlarge-link"><div class="fr-card__body"><div class="fr-card__content">\n'
      : '</div></div></div>\n',
});
md.use(container, 'notice', {
  render: (tokens, idx) => (tokens[idx].nesting === 1 ? '<div class="fr-notice">\n' : '</div>\n'),
});

/**
 * Lit la version éditée dans l'admin (backend test-repo → OPFS), si elle existe.
 * Chemin OPFS : /sveltia-cms-test/content/accueil.md (cf. TEST_BACKEND_ROOT_DIR_NAME
 * dans sveltia-cms).
 * @returns {Promise<string | undefined>} Contenu édité, ou undefined.
 */
async function readEditedContent() {
  try {
    const root = await navigator.storage.getDirectory();
    const repo = await root.getDirectoryHandle('sveltia-cms-test');
    const content = await repo.getDirectoryHandle('content');
    const file = await content.getFileHandle('accueil.md');
    return await (await file.getFile()).text();
  } catch {
    return undefined;
  }
}

const edited = await readEditedContent();
const seeded = await (await fetch(`${import.meta.env.BASE_URL}seed/content/accueil.md`)).text();

document.querySelector('#content').innerHTML = md.render(edited ?? seeded);
document.title = edited ? 'Accueil (modifié dans l’admin) — Démo Sveltia × lexical-dsfr' : document.title;
