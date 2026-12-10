#!/usr/bin/env bash
# usage: bash scripts/make-hero-assets.sh <frames|video> <input.mp4> [fps]
set -euo pipefail
MODE="${1:?mode: frames|video}"
IN="${2:?input video}"
FPS="${3:-15}"
OUT="src/assets/hero"
mkdir -p "$OUT"

if [ "$MODE" = "frames" ]; then
  rm -f "$OUT"/frame-*.webp "$OUT"/look.*
  ffmpeg -y -i "$IN" -vf "fps=$FPS,scale=1280:-2" -c:v libwebp -quality 82 "$OUT/frame-%03d.webp"
elif [ "$MODE" = "video" ]; then
  rm -f "$OUT"/frame-*.webp "$OUT"/look.*
  ffmpeg -y -i "$IN" -an -vf "scale=1280:-2" -c:v libx264 -g 1 -crf 23 -pix_fmt yuv420p -movflags +faststart "$OUT/look.mp4"
else
  echo "mode must be frames or video"; exit 1
fi
ls -lh "$OUT"
