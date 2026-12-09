#!/usr/bin/env bash
# Construit le package npm vendored consommé via "file:vendor/*.tgz" :
#  - vendor/sveltia-cms.tgz : fork sveltia-cms (branche feat/register-lexical-node)
# markdown-it-dsfr est un package publié sur son propre repo (github:botadrien/markdown-it-dsfr)
# Tous les chemins sont absolus (ROOT) : un `cd` raté ne doit pas décaler la suite.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

REF="${SVELTIA_CMS_REF:-feat/register-lexical-node}"
REPO="${SVELTIA_CMS_REPO:-https://github.com/botadrien/sveltia-cms.git}"

echo ">> clone $REPO@$REF"
rm -rf "$ROOT/vendor"
mkdir -p "$ROOT/vendor/src"
git clone --depth 1 --branch "$REF" "$REPO" "$ROOT/vendor/src/sveltia-cms"

echo ">> install + build du CMS (sortie npm dans package/)"
cd "$ROOT/vendor/src/sveltia-cms"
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
cd "$ROOT/vendor/src/sveltia-cms/package"
npm pack --pack-destination "$ROOT/vendor/" >/dev/null
cd "$ROOT"
mv "$ROOT"/vendor/sveltia-cms-*.tgz "$ROOT/vendor/sveltia-cms.tgz"
echo ">> OK: vendor/sveltia-cms.tgz"
