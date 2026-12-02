#!/usr/bin/env bash
# Scaffolds skills/<category>/<name>/SKILL.md, links it for local use, and syncs.
#   scripts/new-skill.sh <category> <name>
set -euo pipefail
cd "$(dirname "$0")/.."
category=${1:?usage: new-skill.sh <category> <name>}
name=${2:?usage: new-skill.sh <category> <name>}
dir="skills/$category/$name"
[ -e "$dir" ] && { echo "$dir already exists"; exit 1; }
mkdir -p "$dir"
cat > "$dir/SKILL.md" <<EOF
---
name: $name
description: "<Leading word>: <what it does>. Use when <each distinct trigger>."
---

<What the skill is for, in one or two sentences.>

## Steps

1. **<Step>.** <What to do.> Done when <a checkable condition>.
EOF
echo "created $dir/SKILL.md"
scripts/link-skills.sh "$name"
node scripts/sync.mjs
