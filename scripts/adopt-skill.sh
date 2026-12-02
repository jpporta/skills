#!/usr/bin/env bash
# Moves an existing local skill folder into the bank, then links it back so it
# keeps working where it was. The bank becomes its source of truth.
#   scripts/adopt-skill.sh <category> <path-to-skill-folder>
set -euo pipefail
cd "$(dirname "$0")/.."
category=${1:?usage: adopt-skill.sh <category> <path>}
src=${2:?usage: adopt-skill.sh <category> <path>}
src=$(cd "$src" && pwd -P) # resolve symlinks to the real folder
name=$(basename "$src")
dest="skills/$category/$name"
[ -f "$src/SKILL.md" ] || { echo "$src has no SKILL.md"; exit 1; }
[ -e "$dest" ] && { echo "$dest already exists"; exit 1; }
mkdir -p "skills/$category"
cp -R "$src" "$dest"
rm -rf "$dest/.git"
# Replace the original with a link only after the copy is in place.
rm -rf "$src"
ln -s "$PWD/$dest" "$src"
echo "adopted $name -> $dest (linked back at $src)"
node scripts/sync.mjs
echo "review the diff for anything private before committing: git diff --stat; git status"
