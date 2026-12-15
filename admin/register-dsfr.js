/**
 * Câblage hôte Sveltia CMS (fork) pour lexical-dsfr.
 *
 * lexical-dsfr est une extension Lexical pure (DSFR_EXTENSION) : elle ne connaît
 * aucun CMS. C'est ici, côté projet, qu'on enregistre chaque composant DSFR auprès
 * de l'API du fork : CMS.registerEditorComponent({ id, label, icon, node, transformer,
 * createNode, createMarkdown, pattern, toPreview, register }).
 *
 * Voir la branche feat/register-editor-component de botadrien/sveltia-cms.
 */
import MarkdownIt from 'markdown-it';
import {
  $createFilledContainer,
  registerDsfrEditor,
  AccordionNode,
  AlertNode,
  CalloutNode,
  HighlightNode,
  QuoteNode,
  ACCORDION_TRANSFORMER,
  ALERT_TRANSFORMER,
  CALLOUT_TRANSFORMER,
  HIGHLIGHT_TRANSFORMER,
  QUOTE_TRANSFORMER,
  $createAccordionNode,
  $createAlertNode,
  $createCalloutNode,
  $createHighlightNode,
  $createQuoteNode,
} from 'lexical-dsfr';
import { EXTRA_COMPONENTS } from './lexical-extra.js';

// markdown-it pur pour les aperçus (markdown-it-dsfr est CJS → casse le bundle Vite)
const md = new MarkdownIt({ html: false, linkify: true });

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Titre du conteneur = 1ʳᵉ ligne, rendue en gras comme dans l'éditeur. */
const previewTitle = (title, cls) => {
  if (!title) return '';
  const inner = `<strong>${escapeHtml(title)}</strong>`;
  return cls ? `<p class="${cls}">${inner}</p>` : `<p>${inner}</p>`;
};

const previewBody = (body) => md.render(body ?? '');

/**
 * Les 5 composants DSFR de lexical-dsfr + les 2 composants définis côté hôte dans
 * lexical-extra.js (carte, notice), dans l'ordre du menu « Insérer ». Le titre
 * éventuel d'un conteneur est sa 1ʳᵉ ligne, en gras.
 */
const COMPONENTS = [
  {
    id: 'dsfr-alert',
    label: 'Alerte',
    icon: 'notification_important',
    node: AlertNode,
    createNode: () => $createFilledContainer($createAlertNode('info'), "Titre de l'alerte"),
    transformer: ALERT_TRANSFORMER,
    createMarkdown: () => ":::info Titre de l'alerte\n\nContenu de l'alerte\n:::",
    pattern:
      /^:::(?<severity>info|success|warning|error)(?: (?<title>[^\n]*))?\n(?<body>[\s\S]*?)\n:::$/gm,
    toPreview: ({ severity, title, body }) =>
      `<div class="fr-alert fr-alert--${escapeHtml(severity ?? 'info')} fr-alert--sm">` +
      `${previewTitle(title)}${previewBody(body)}</div>`,
  },
  {
    id: 'dsfr-callout',
    label: 'Encadré',
    icon: 'lightbulb',
    node: CalloutNode,
    createNode: () => $createFilledContainer($createCalloutNode(), "Titre de l'encadré"),
    transformer: CALLOUT_TRANSFORMER,
    createMarkdown: () => ":::callout Titre de l'encadré\n\nContenu\n:::",
    pattern: /^:::callout(?: (?<title>[^\n]*))?\n(?<body>[\s\S]*?)\n:::$/gm,
    toPreview: ({ title, body }) =>
      `<div class="fr-callout">${previewTitle(title, 'fr-callout__title')}${previewBody(body)}</div>`,
  },
  {
    id: 'dsfr-highlight',
    label: 'Mise en relief',
    icon: 'ink_highlighter',
    node: HighlightNode,
    createNode: () => $createFilledContainer($createHighlightNode(), 'Texte mis en relief'),
    transformer: HIGHLIGHT_TRANSFORMER,
    createMarkdown: () => ':::highlight\n\nTexte mis en relief\n:::',
    pattern: /^:::highlight\n(?<body>[\s\S]*?)\n:::$/gm,
    toPreview: ({ body }) => `<div class="fr-highlight">${previewBody(body)}</div>`,
  },
  {
    id: 'dsfr-quote',
    label: 'Citation',
    icon: 'format_quote',
    node: QuoteNode,
    createNode: () => $createFilledContainer($createQuoteNode(), '« Citation »'),
    transformer: QUOTE_TRANSFORMER,
    createMarkdown: () => ':::quote\n\n« Citation »\n:::',
    pattern: /^:::quote(?: (?<image>[^\n]*))?\n(?<body>[\s\S]*?)\n:::$/gm,
    toPreview: ({ image, body }) =>
      `<figure class="fr-quote fr-quote--column">` +
      (image ? `<div class="fr-quote__image"><img src="${escapeHtml(image)}" alt=""></div>` : '') +
      `<blockquote>${previewBody(body)}</blockquote></figure>`,
  },
  {
    id: 'dsfr-accordion',
    label: 'Accordéon',
    icon: 'menu_open',
    node: AccordionNode,
    createNode: () => $createFilledContainer($createAccordionNode(), "Titre de l'accordéon"),
    transformer: ACCORDION_TRANSFORMER,
    createMarkdown: () => "??? Titre de l'accordéon\n\nContenu\n???",
    pattern: /^\?\?\? (?<title>[^\n]*)\n(?<body>[\s\S]*?)\n\?\?\?$/gm,
    toPreview: ({ title, body }) =>
      `<section class="fr-accordion"><h3 class="fr-accordion__title">${escapeHtml(title ?? '')}</h3>` +
      `<div class="fr-collapse">${previewBody(body)}</div></section>`,
  },
];

/**
 * Enregistre les 5 composants DSFR comme nœuds Lexical natifs dans le CMS Sveltia
 * (fork) — à appeler avant CMS.init() :
 *
 * ```js
 * import { registerLexicalDsfr } from './register-dsfr.js';
 * registerLexicalDsfr(CMS);
 * CMS.init();
 * ```
 *
 * Chaque nœud apparaît dans le menu « Insérer » des champs `markdown`/`richtext` où
 * il est listé dans `editor_components`, est éditable inline (WYSIWYG), et round-trip
 * en markdown `:::…:::` / `???…???`. Le hook `register` tourne dans la phase `register`
 * de l'extension Lexical que le CMS construit pour chaque nœud (prop `extensions` du fork
 * sveltia-ui) : il branche par éditeur l'overlay d'outils et la navigation clavier.
 */
export function registerLexicalDsfr(CMS) {
  for (const component of [...COMPONENTS, ...EXTRA_COMPONENTS]) {
    CMS.registerEditorComponent({ ...component, register: registerDsfrEditor });
  }
}
