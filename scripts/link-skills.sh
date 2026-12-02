#!/usr/bin/env bash
# Symlinks bank skills into the local skills folder, so edits here are live
# without reinstalling. Existing real folders are left alone.
#   scripts/link-skills.sh [name ...]        (default: every skill)
#   SKILLS_TARGET=~/.agents/skills scripts/link-skills.sh
set -euo pipefail
cd "$(dirname "$0")/.."
target=${SKILLS_TARGET:-$HOME/.claude/skills}
mkdir -p "$target"
for dir in skills/*/*/; do
  dir=${dir%/}
  name=$(basename "$dir")
  [ $# -gt 0 ] && [[ " $* " != *" $name "* ]] && continue
  link="$target/$name"
  if [ -L "$link" ]; then
    ln -sfn "$PWD/$dir" "$link"
  elif [ -e "$link" ]; then
    echo "skip $name: $link is a real folder (adopt it with scripts/adopt-skill.sh)"
    continue
  else
    ln -s "$PWD/$dir" "$link"
  fi
  echo "linked $link -> $dir"
done
