/**
 * Composants DSFR supplémentaires définis **côté hôte** (dans ce repo), en s'appuyant
 * sur les briques exportées par lexical-dsfr :
 * - `DsfrContainerNode` : base des nœuds conteneur (createDOM sans enfant ajouté à la
 *   main, `__arg`, import/export JSON) ;
 * - `createDsfrContainerTransformer` : round-trip markdown multiligne `:::…:::` ;
 * - `$createFilledContainer` : nœud pré-rempli à l'insertion menu.
 *
 * Syntaxes markdown (rendues aussi côté page publique via les règles markdown-it-container
 * de src/main.js) :
 *   :::card /lien-optionnel\n…\n:::        → <article class="fr-card"> (titre = 1ʳᵉ ligne en gras)
 *   :::notice Titre optionnel\n…\n:::      → <div class="fr-notice">
 */
import MarkdownIt from 'markdown-it';
import {
  DsfrContainerNode,
  createDsfrContainerTransformer,
  $createFilledContainer,
} from 'lexical-dsfr';

// markdown-it pur pour les aperçus (markdown-it-dsfr est CJS → casse le bundle Vite)
const md = new MarkdownIt({ html: false, linkify: true });

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* --------------------------------- Nœuds --------------------------------- */

/** `:::card /lien\n…\n:::` → `<article class="fr-card fr-enlarge-link">` ; `__arg` = lien. */
export class CardNode extends DsfrContainerNode {
  static getType() {
    return 'dsfr-card';
  }
  static clone(node) {
    return new CardNode(node.__arg, node.__key);
  }
  static importJSON(s) {
    return new CardNode(s.arg ?? '').updateFromJSON(s);
  }
  domTag() {
    return 'article';
  }
  domClass() {
    return 'fr-card fr-enlarge-link';
  }
}
export const $createCardNode = (link = '') => new CardNode(link);

/** `:::notice Titre\n…\n:::` → `<div class="fr-notice">` */
export class NoticeNode extends DsfrContainerNode {
  static getType() {
    return 'dsfr-notice';
  }
  static clone(node) {
    return new NoticeNode(node.__arg, node.__key);
  }
  static importJSON(s) {
    return new NoticeNode(s.arg ?? '').updateFromJSON(s);
  }
  domTag() {
    return 'div';
  }
  domClass() {
    return 'fr-notice';
  }
}
export const $createNoticeNode = (arg = '') => new NoticeNode(arg);

/* ------------------------------ Transformers ------------------------------ */

export const CARD_TRANSFORMER = createDsfrContainerTransformer({
  nodeClass: CardNode,
  createNode: (arg) => new CardNode(arg),
  getArg: (n) => n.getArg(),
  regExpStart: /^:::card(?: (\S+))?$/,
  startPrefix: ':::card',
  argSeparator: ' ',
  endMarker: ':::',
  argGroup: 1, // lien
  titleGroup: 0, // le titre reste la 1ʳᵉ ligne (gras) du contenu
  titleFromContent: false,
});

export const NOTICE_TRANSFORMER = createDsfrContainerTransformer({
  nodeClass: NoticeNode,
  createNode: (arg) => new NoticeNode(arg),
  getArg: () => '',
  regExpStart: /^:::notice(?: ([^\n]*\S))?$/,
  startPrefix: ':::notice',
  argSeparator: ' ',
  endMarker: ':::',
  argGroup: 0,
  titleGroup: 1, // titre optionnel sur la ligne d'ouverture
  titleFromContent: true,
});

/* --------------------------- Définitions CMS (fork) --------------------------- */

/**
 * Composants enregistrés via CMS.registerEditorComponent() en plus des 5 de lexical-dsfr.
 * Même shape que ceux de register-dsfr.js : id, label, icon, node, createNode, transformer,
 * createMarkdown, pattern (aperçu mode brut), toPreview (aperçu liste).
 */
export const EXTRA_COMPONENTS = [
  {
    id: 'dsfr-card',
    label: 'Carte',
    icon: 'article',
    node: CardNode,
    createNode: () => $createFilledContainer($createCardNode('/documentation'), 'Titre de la carte'),
    transformer: CARD_TRANSFORMER,
    createMarkdown: () =>
      ':::card /documentation\n\n**Titre de la carte**\n\nDescription de la carte.\n:::',
    pattern: /^:::card(?: (\S+))?\n(?<body>[\s\S]*?)\n:::$/gm,
    toPreview: ({ body }) =>
      `<div class="fr-card fr-enlarge-link"><div class="fr-card__body"><div class="fr-card__content">` +
      `${md.render(body ?? '')}</div></div></div>`,
  },
  {
    id: 'dsfr-notice',
    label: 'Notice',
    icon: 'campaign',
    node: NoticeNode,
    createNode: () => $createFilledContainer($createNoticeNode(), 'Titre de la notice'),
    transformer: NOTICE_TRANSFORMER,
    createMarkdown: () => ':::notice Titre de la notice\n\nContenu de la notice.\n:::',
    pattern: /^:::notice(?: (?<title>[^\n]*))?\n(?<body>[\s\S]*?)\n:::$/gm,
    toPreview: ({ title, body }) =>
      `<div class="fr-notice"><p class="fr-notice__title"><strong>${escapeHtml(title ?? '')}</strong></p>` +
      `${md.render(body ?? '')}</div>`,
  },
];
