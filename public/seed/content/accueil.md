---
title: Accueil
---

Bienvenue dans la démo **Sveltia CMS × lexical-dsfr**.

Ouvrez l'[éditeur](/sveltia-lexical-dsfr-demo/admin/) : les composants DSFR
sont de vrais nœuds Lexical (WYSIWYG), insérables depuis le menu « Insérer ».

:::info Démo en lecture seule côté serveur
Le backend `test-repo` stocke vos modifications dans l'OPFS du navigateur
(Origin Private File System) : elles persistent d'une session à l'autre sur
ce navigateur, sans aucun serveur.
:::

:::callout À retenir
Le contenu est stocké en markdown `:::…:::` / `???…???`, la syntaxe
`markdown-it-dsfr` — le rendu ci-dessous utilise ce même plugin.
:::

??? Questions fréquentes
**Comment insérer une alerte ?** Menu « Insérer » → « Alerte », ou tapez
`:::warning Titre` dans l'éditeur.
???

:::notice Composants définis côté hôte
Carte et notice ne viennent pas de `lexical-dsfr` : elles sont définies dans ce
repo (`admin/lexical-extra.js`) sur les briques exportées par la lib
(`DsfrContainerNode`, `createDsfrContainerTransformer`), preuve que le fork
accepte n'importe quel nœud Lexical.
:::

:::card /sveltia-lexical-dsfr-demo/admin/
**Ouvrir l'éditeur**
Insérez une carte depuis le menu « Insérer » → « Carte », ou tapez `:::card /lien`
dans l'éditeur.
:::
