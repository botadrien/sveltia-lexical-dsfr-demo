#!/usr/bin/env bash
# Construit le package npm vendored consommé via "file:vendor/sveltia-cms.tgz" :
#  - vendor/sveltia-cms.tgz : fork sveltia-cms (branche SVELTIA_CMS_REF), buildé contre le
#    fork sveltia-ui (branche SVELTIA_UI_REF) dont le dist buildé est overlayé dans
#    node_modules/@sveltia/ui (une dep git ne contient que les fichiers listés dans le champ
#    "files" du package, donc pas dist/)
# markdown-it-dsfr est un package publié sur son propre repo (github:botadrien/markdown-it-dsfr)
# Tous les chemins sont absolus (ROOT) : un `cd` raté ne doit pas décaler la suite.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

CMS_REF="${SVELTIA_CMS_REF:-feat/register-lexical-node-on-editor-init}"
CMS_REPO="${SVELTIA_CMS_REPO:-https://github.com/botadrien/sveltia-cms.git}"
UI_REF="${SVELTIA_UI_REF:-feat/expose-lexical-editor}"
UI_REPO="${SVELTIA_UI_REPO:-https://github.com/botadrien/sveltia-ui.git}"

if command -v corepack >/dev/null 2>&1; then
  corepack enable
  PNPM="corepack pnpm"
else
  PNPM="npx pnpm@12"
fi

# Le fork sveltia-ui est buildé dans /tmp : svelte-package y échoue sur certains montages
# système de fichiers (cpSync y crée des fichiers non lisibles, EACCES)
UI_BUILD="$(mktemp -d /tmp/sveltia-ui-build.XXXXXX)"
trap 'rm -rf "$UI_BUILD"' EXIT

echo ">> clone $UI_REPO@$UI_REF"
git clone --depth 1 --branch "$UI_REF" "$UI_REPO" "$UI_BUILD"

echo ">> install + build de @sveltia/ui (sortie dist/)"
cd "$UI_BUILD"
$PNPM install --frozen-lockfile
$PNPM build

echo ">> clone $CMS_REPO@$CMS_REF"
rm -rf "$ROOT/vendor"
mkdir -p "$ROOT/vendor/src"
git clone --depth 1 --branch "$CMS_REF" "$CMS_REPO" "$ROOT/vendor/src/sveltia-cms"

echo ">> install du CMS + overlay du dist de @sveltia/ui"
cd "$ROOT/vendor/src/sveltia-cms"
$PNPM install --frozen-lockfile
UI_REAL="$(readlink -f node_modules/@sveltia/ui)"
rm -rf "$UI_REAL/dist"
cp -r "$UI_BUILD/dist" "$UI_REAL/dist"

# Workaround build (hors feature) : la génération des déclarations lance
# `tsc <file>` sans tsconfig ; avec TS 6 le lib par défaut ne contient plus
# `Disposable` (types lexical) → on ajoute --skipLibCheck à cette commande
sed -i 's/--emitDeclarationOnly --listEmittedFiles /--emitDeclarationOnly --listEmittedFiles --skipLibCheck /' scripts/vite/schema.js
$PNPM build

echo ">> npm pack"
cd "$ROOT/vendor/src/sveltia-cms/package"
npm pack --pack-destination "$ROOT/vendor/" >/dev/null
cd "$ROOT"
mv "$ROOT"/vendor/sveltia-cms-*.tgz "$ROOT/vendor/sveltia-cms.tgz"
echo ">> OK: vendor/sveltia-cms.tgz"
