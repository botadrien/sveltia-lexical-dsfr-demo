#!/usr/bin/env bash
# Construit le package npm du fork sveltia-cms (branche feat/register-lexical-node)
# et le place dans vendor/sveltia-cms.tgz, consommé via "file:" dans package.json.
set -euo pipefail
cd "$(dirname "$0")/.."

REF="${SVELTIA_CMS_REF:-feat/register-lexical-node}"
REPO="${SVELTIA_CMS_REPO:-https://github.com/botadrien/sveltia-cms.git}"

echo ">> clone $REPO@$REF"
rm -rf vendor
mkdir -p vendor/src
git clone --depth 1 --branch "$REF" "$REPO" vendor/src/sveltia-cms

echo ">> install + build du CMS (sortie npm dans package/)"
cd vendor/src/sveltia-cms
if command -v corepack >/dev/null 2>&1; then
  corepack enable
  PNPM="corepack pnpm"
else
  PNPM="npx pnpm@12"
fi
$PNPM install --frozen-lockfile
# Workaround build (hors feature) : la génération des déclarations lance
# `tsc <file>` sans tsconfig ; avec TS 6 le lib par défaut ne contient plus
# `Disposable` (types lexical) → on ajoute --skipLibCheck à cette commande
sed -i 's/--emitDeclarationOnly --listEmittedFiles /--emitDeclarationOnly --listEmittedFiles --skipLibCheck /' scripts/vite/schema.js
$PNPM build

echo ">> npm pack"
cd package
npm pack --pack-destination ../../../ >/dev/null
cd ../../..
mv sveltia-cms-*.tgz sveltia-cms.tgz
echo ">> OK: vendor/sveltia-cms.tgz"

# markdown-it-dsfr n'est pas publié sur npm : c'est un package local du repo
# doc-rdv-service-public-eleventy (packages/markdown-it-dsfr) → on le copie tel quel
echo ">> vendor markdown-it-dsfr depuis botadrien/doc-rdv-service-public-eleventy"
DOC_REPO="${DOC_RDV_REPO:-https://github.com/botadrien/doc-rdv-service-public-eleventy.git}"
git clone --depth 1 --branch main --filter=blob:none --sparse "$DOC_REPO" vendor/src/doc-rdv
git -C vendor/src/doc-rdv sparse-checkout set packages/markdown-it-dsfr
rm -rf vendor-src/markdown-it-dsfr
mkdir -p vendor-src
cp -r vendor/src/doc-rdv/packages/markdown-it-dsfr vendor-src/markdown-it-dsfr
# Patch strict-mode : containers.js assigne title_elem/small_class sans déclaration
# (global implicite OK en CJS sloppy, ReferenceError en ESM strict bundlé par Vite)
sed -i.bak \
  -e "s/^                    title_elem = '';/                    var title_elem = '';/" \
  -e "s/^                    small_class = 'fr-alert--sm';/                    var small_class = 'fr-alert--sm';/" \
  vendor-src/markdown-it-dsfr/containers.js
rm -f vendor-src/markdown-it-dsfr/containers.js.bak
echo ">> OK: vendor-src/markdown-it-dsfr"

# On le pack en tgz (comme sveltia-cms) : consommé via file:vendor/*.tgz, npm ci
# copie alors un vrai dossier dans node_modules (le symlink file:<dossier> n'est
# pas créé de façon fiable selon les versions de npm → build cassé en CI).
(cd vendor-src/markdown-it-dsfr && npm pack --pack-destination ../../vendor/ >/dev/null)
mv vendor/markdown-it-dsfr-*.tgz vendor/markdown-it-dsfr.tgz
echo ">> OK: vendor/markdown-it-dsfr.tgz"
