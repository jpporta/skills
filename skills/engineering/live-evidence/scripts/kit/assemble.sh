#!/usr/bin/env bash
# Builds report/<key>-{before,after}.mp4 and report/<key>-side-by-side.mp4 from
# <change-dir>/out/{before,after}/<key>/*.webm, and copies the screenshots.
#   bash assemble.sh <change-dir>
set -euo pipefail
cd "${1:?usage: assemble.sh <change-dir>}"
command -v ffmpeg >/dev/null || { echo "ffmpeg is required"; exit 1; }
mkdir -p report
first_webm() { find "$1" -maxdepth 1 -name '*.webm' 2>/dev/null | sort | head -1; }
dur() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }

keys=$(find out/before out/after -mindepth 1 -maxdepth 1 -type d -printf '%f\n' 2>/dev/null | sort -u)
for k in $keys; do
  for v in before after; do
    src=$(first_webm "out/$v/$k")
    [ -n "$src" ] && ffmpeg -loglevel error -y -i "$src" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "report/$k-$v.mp4"
    for p in out/$v/$k/*.png; do [ -f "$p" ] && cp "$p" "report/$k-$v-$(basename "$p")"; done
  done
  b="report/$k-before.mp4" a="report/$k-after.mp4"
  if [ -f "$b" ] && [ -f "$a" ]; then
    max=$(awk -v x="$(dur "$b")" -v y="$(dur "$a")" 'BEGIN{print (x>y?x:y)}')
    # Each side keeps its last frame until the longer one ends.
    ffmpeg -loglevel error -y -i "$b" -i "$a" -filter_complex \
      "[0:v]scale=960:-2,tpad=stop_mode=clone:stop_duration=600[l];[1:v]scale=960:-2,tpad=stop_mode=clone:stop_duration=600[r];[l][r]hstack=inputs=2[v]" \
      -map "[v]" -t "$max" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "report/$k-side-by-side.mp4"
  fi
done
ls -1 report
