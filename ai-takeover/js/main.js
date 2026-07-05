"use strict";
// ============================== main loop / boot

function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  cv.style.width = (W * s | 0) + 'px';
  cv.style.height = (H * s | 0) + 'px';
}
addEventListener('resize', fit);
fit();

let last = 0;
function frame(ts) {
  const dt = Math.min(.05, (ts - last) / 1000 || 0);
  last = ts;
  game.update(dt);
  render();
  Music.update();
  pressed.clear();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
