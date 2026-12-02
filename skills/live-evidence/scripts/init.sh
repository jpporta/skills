#!/usr/bin/env bash
# Sets up <repo>/.evidence for the live-evidence skill.
#   bash init.sh [repo-root]        # first time: kit, config, profile, git exclude
#   bash init.sh [repo-root] --kit  # refresh only .evidence/kit from the skill
# config.cjs and PROJECT.md are never overwritten.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "${1:-.}" && git rev-parse --show-toplevel)
EV="$ROOT/.evidence"
mkdir -p "$EV/logs"

rm -rf "$EV/kit"
cp -R "$HERE/kit" "$EV/kit"
chmod +x "$EV/kit/assemble.sh"
echo "kit -> $EV/kit"
[ "${2:-}" = "--kit" ] && exit 0

[ -f "$EV/config.cjs" ] || { cp "$HERE/kit/templates/config.cjs" "$EV/config.cjs"; echo "created $EV/config.cjs"; }
[ -f "$EV/PROJECT.md" ] || { sed "s/<project>/$(basename "$ROOT")/" "$HERE/kit/templates/PROJECT.md" > "$EV/PROJECT.md"; echo "created $EV/PROJECT.md"; }

# Exclude locally, without touching the tracked .gitignore.
EXCLUDE="$(git -C "$ROOT" rev-parse --git-common-dir)/info/exclude"
case "$EXCLUDE" in /*) ;; *) EXCLUDE="$ROOT/$EXCLUDE" ;; esac
mkdir -p "$(dirname "$EXCLUDE")"
grep -qxF '/.evidence/' "$EXCLUDE" 2>/dev/null || { printf '\n# live-evidence harness and outputs (local only)\n/.evidence/\n' >> "$EXCLUDE"; echo "excluded /.evidence/ in $EXCLUDE"; }

for t in node ffmpeg; do command -v "$t" >/dev/null || echo "missing: $t"; done
command -v ttyd >/dev/null || echo "optional: ttyd (terminal recordings)"
echo "next: fill $EV/PROJECT.md and $EV/config.cjs"
