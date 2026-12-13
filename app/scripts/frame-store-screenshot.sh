#!/bin/bash
# Turns a phone capture into a 9:16 dApp Store screenshot: a 1080x1920 paper card with a
# two-line caption and the capture (status bar cropped off) in a rounded phone frame.
#
#   scripts/frame-store-screenshot.sh <capture.png> "<line 1>" "<line 2>" <out.png>
#
# Needs rsvg-convert (brew install librsvg). Captures are 1080x2280 (Galaxy Note10).
set -euo pipefail

if [ $# -ne 4 ]; then
  echo "usage: $0 <capture.png> <caption line 1> <caption line 2> <out.png>" >&2
  exit 1
fi
raw=$1
line1=$2
line2=$3
out=$4
STATUS_BAR=110

b64=$(base64 < "$raw" | tr -d '\n')
svg=$(mktemp -t store-frame).svg
trap 'rm -f "$svg"' EXIT

cat > "$svg" <<EOF
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1920" viewBox="0 0 1080 1920">
  <rect width="1080" height="1920" fill="#F4F0E6"/>
  <text x="540" y="150" text-anchor="middle" font-family="Menlo" font-weight="bold" font-size="64" fill="#16140F">${line1}</text>
  <text x="540" y="232" text-anchor="middle" font-family="Menlo" font-weight="bold" font-size="64" fill="#16140F">${line2}</text>
  <rect x="300" y="262" width="480" height="14" rx="7" fill="#FFE14A"/>
  <defs><clipPath id="screen"><rect x="160" y="340" width="760" height="1527" rx="48"/></clipPath></defs>
  <rect x="150" y="330" width="780" height="1547" rx="56" fill="#16140F"/>
  <g clip-path="url(#screen)">
    <svg x="160" y="340" width="760" height="1527" viewBox="0 ${STATUS_BAR} 1080 2170" preserveAspectRatio="xMidYMid slice">
      <image x="0" y="0" width="1080" height="2280" xlink:href="data:image/png;base64,${b64}"/>
    </svg>
  </g>
</svg>
EOF
rsvg-convert -w 1080 -h 1920 "$svg" -o "$out"
