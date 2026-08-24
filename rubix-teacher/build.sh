#!/bin/zsh
OUT=RubixTeacher.html
{
  echo '<!doctype html><html lang="en"><head><meta charset="utf-8">'
  echo '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Rubix Teacher</title>'
  echo '<style>'; cat css/style.css; echo '</style></head>'
  echo "<body>"; sed -n "/<body>/,/<\/body>/p" index.html | sed "/<script src=/d; /window.RT={}/d; s|<body>||; s|</body>||"
  echo '<script>window.RT={};</script>'
  for f in js/engine.js js/solver3x3.js js/solver2x2.js js/solverNxN.js js/pyraminx.js js/lessons.js js/app.js; do
    echo '<script>'; cat "$f"; echo '</script>'
  done
  echo '</body></html>'
} > $OUT
echo "built $OUT ($(du -h $OUT | cut -f1))"
