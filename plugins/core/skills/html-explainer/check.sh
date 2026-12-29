#!/usr/bin/env bash
# Checks one HTML page: nothing loads from the network, then a desktop and a phone screenshot.
# Usage: check.sh page.html [height in px, default 4000]
set -euo pipefail
[ -f "${1:-}" ] || { echo "Usage: check.sh page.html [height]" >&2; exit 2; }
page="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
height="${2:-4000}"

# shortcut: finds addresses written in the page, not ones a script builds; use a browser's network log if that matters.
# Plain links (<a href>) are fine: they load nothing until a click.
if grep -nEi "<(script|img|iframe|source|video|audio|embed|image)[^>]*(src|srcset|href)=[\"']?(https?:)?//|<link[^>]*href=[\"']?(https?:)?//|url\([\"']?(https?:)?//|@import|(fetch|import|WebSocket|EventSource)\([\"'\`](https?:|wss?:)?//|from [\"']https?://" "$page"; then
  echo "FAIL: the lines above load from the network" >&2
  exit 1
fi
echo "OK: loads nothing from the network"

for chrome in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" google-chrome google-chrome-stable chromium chromium-browser ""; do
  command -v "$chrome" >/dev/null 2>&1 && break
done
[ -n "$chrome" ] || { echo "Chrome not found: no screenshots made" >&2; exit 3; }

out="$(mktemp -d)"
# Chrome does not open a window as narrow as a phone, so the phone view is a 390px frame.
url="$(python3 -c 'import pathlib,sys; print(pathlib.Path(sys.argv[1]).as_uri())' "$page")"
echo "<body style='margin:0'><iframe src=\"$url\" style='border:0;width:390px;height:${height}px'></iframe>" > "$out/phone.html"
shoot() { "$chrome" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$out/profile-$1" --window-size="$2,$height" --screenshot="$out/$1.png" "$3" >/dev/null 2>&1; }
shoot desktop 1280 "$url" & a=$!
shoot phone 500 "file://$out/phone.html" & b=$!
wait $a; wait $b
for f in desktop phone; do [ -s "$out/$f.png" ] || { echo "FAIL: no $f screenshot" >&2; exit 1; }; echo "$out/$f.png"; done
