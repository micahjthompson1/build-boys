#!/bin/zsh
OUT=selftest.html
{
  echo '<!doctype html><html><head><meta charset="utf-8"><title>RT selftest</title></head><body><pre id="o">running…</pre>'
  echo '<script>window.RT={};</script>'
  for f in js/engine.js js/solver3x3.js js/solver2x2.js js/solverNxN.js js/pyraminx.js; do
    [ -f "$f" ] && { echo '<script>'; cat "$f"; echo '</script>'; }
  done
  echo '<script>'; cat tests.js; echo '</script>'
  echo '</body></html>'
} > $OUT
echo "built $OUT ($(wc -c < $OUT) bytes)"
