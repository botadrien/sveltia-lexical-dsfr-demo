import CMS from '@sveltia/cms';
import { registerLexicalDsfr } from './register-dsfr.js';

// CSS DSFR : les createDOM() des nœuds rendent les vrais composants DSFR dans l'éditeur
import '@gouvfr/dsfr/dist/dsfr.min.css';
import '@gouvfr/dsfr/dist/utility/utility.min.css';
// Overlay d'outils (sévérité alerte, image citation…) + overrides WYSIWYG lexical-dsfr
import 'lexical-dsfr/style.css';

// Enregistre les 5 conteneurs DSFR comme nœuds Lexical natifs (fork sveltia-cms :
// branche feat/register-lexical-node-on-editor-init, API CMS.registerLexicalNode,
// hook register() branché via la prop onEditorInit du fork sveltia-ui)
registerLexicalDsfr(CMS);

CMS.init();
