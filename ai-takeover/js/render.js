"use strict";
// ============================== rendering

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function circle(x, y, r, fill = true) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fill ? ctx.fill() : ctx.stroke(); }
function text(str, x, y, size, color, align = 'center', weight = 900, font = "'Arial Black', Arial, sans-serif") {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillText(str, x, y);
}
function glowText(str, x, y, size, color, glow, align = 'center') {
  ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 18;
  text(str, x, y, size, color, align); ctx.restore();
}

// ---------- saber
function drawSaber(hx, hy, ang, c, len = 46) {
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
  ctx.strokeStyle = c.handle; ctx.lineWidth = 5; ctx.lineCap = 'round';
  line(-9, 0, 3, 0);
  ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 2; line(-9, 0, -6, 0);
  ctx.shadowColor = c.blade; ctx.shadowBlur = 14;
  ctx.strokeStyle = c.blade; ctx.lineWidth = 6; ctx.lineCap = 'round';
  const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * .9;
  line(5, 0, 5 + len, 0);
  ctx.shadowBlur = 0; ctx.globalAlpha = a0;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4;
  line(5, 0, 5 + len, 0);
  ctx.restore();
}

// ---------- shared headgear: original swaying dreadlocks or cropped hair (glasses) — always black
function drawHeadgear(c, hx, hy, anim = 0) {
  if (c.style === 'dreads') {
    ctx.fillStyle = c.ink;
    ctx.beginPath(); ctx.arc(hx - .5, hy - 2, 10.6, Math.PI * .93, Math.PI * 2.02); ctx.fill();
    ctx.strokeStyle = c.ink; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (1.02 + i * .19);
      const x0 = hx - .5 + Math.cos(a) * 9.5, y0 = hy - 2 + Math.sin(a) * 9.5;
      const sway = Math.sin(anim * 6 + i) * 1.2;
      line(x0, y0, x0 + Math.cos(a) * 3 + sway, y0 + Math.sin(a) * 3 + 6);
    }
  } else {
    // cropped hair — dome only, stays above the eye line so it never overlaps the glasses
    ctx.fillStyle = c.ink;
    ctx.beginPath(); ctx.arc(hx, hy - 2.2, 8.6, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  }
}

// black-outlined stick line: light halo behind, black stroke on top (visible on dark bg)
function stickLine(c, x1, y1, x2, y2, w) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = c.line; ctx.lineWidth = w + 2.2; line(x1, y1, x2, y2);
  ctx.strokeStyle = c.ink; ctx.lineWidth = w; line(x1, y1, x2, y2);
}

// ---------- kid hero (local space: faces +x, feet at 0,0)
function drawKid(p, c) {
  const st = p.state, t = p.t;
  const walk = st === 'walk' ? Math.sin(p.anim * 13) : 0;
  const bob = st === 'walk' ? Math.abs(Math.cos(p.anim * 13)) * 2 : Math.sin(p.anim * 2.5);
  const ly = -bob;

  if (st === 'down' || (st === 'rise' && t < .22)) { // lying flat stick figure
    stickLine(c, -30, -10, 6, -10, 3);
    stickLine(c, -30, -10, -35, -4, 3); stickLine(c, -30, -10, -35, -16, 3);
    stickLine(c, 6, -10, 12, -4, 3); stickLine(c, 6, -10, 12, -16, 3);
    ctx.fillStyle = c.line; circle(-35, -10, 8);
    ctx.strokeStyle = c.ink; ctx.lineWidth = 1.3; circle(-35, -10, 8, false);
    drawHeadgear(c, -35, -10, p.anim);
    drawSaber(6, -6, .12, c, 40);
    return;
  }

  const hipY = -21 + ly;

  // legs — single hip point splitting into two plain stick legs, no feet marks
  const lfx = -3 + walk * 7, rfx = 3 - walk * 7;
  stickLine(c, 0, hipY, lfx, -3, 3.6);
  stickLine(c, 0, hipY, rfx, -3, 3.6);

  // torso
  stickLine(c, 0, hipY, 2, -44 + ly, 4);

  // back arm — thin, secondary
  stickLine(c, 2, -38 + ly, -13 - walk * 3, -27 + ly, 2.6);

  // head
  const hx = 3, hy = -52 + ly;
  ctx.fillStyle = c.line; circle(hx, hy, 8.5);
  ctx.strokeStyle = c.ink; ctx.lineWidth = 1.3; circle(hx, hy, 8.5, false);
  ctx.fillStyle = c.ink;
  circle(hx + 4.4, hy - 1, 1.2); circle(hx - .8, hy - 1, 1.2);

  drawHeadgear(c, hx, hy, p.anim);
  if (c.style === 'glasses') {
    ctx.strokeStyle = c.ink; ctx.lineWidth = 1.5;
    ctx.fillStyle = 'rgba(255,255,255,.15)';
    circle(hx + 4.6, hy - 1, 3.1); circle(hx + 4.6, hy - 1, 3.1, false);
    circle(hx - 2.4, hy - 1, 3.1); circle(hx - 2.4, hy - 1, 3.1, false);
    line(hx + 1.5, hy - 1, hx + 1, hy - 1);
    line(hx - 5.5, hy - 1, hx - 8.4, hy - 2.4);
  }

  // front arm + saber pose
  const shx = 5, shy = -38 + ly;
  let hxd = 13, hyd = -28 + ly, sa = .55;
  if (st === 'atk1') { const k = clamp(t / .26, 0, 1); sa = lerp(-1.9, .7, easeOut(k)); hxd = 10 + 10 * Math.sin(Math.PI * k); hyd = -34 + ly; }
  else if (st === 'atk2') { const k = clamp(t / .26, 0, 1); sa = lerp(1.1, -1.6, easeOut(k)); hxd = 12 + 8 * Math.sin(Math.PI * k); hyd = -30 + ly; }
  else if (st === 'atk3') { const k = clamp(t / .34, 0, 1); sa = lerp(-2.7, .9, easeOut(k)); hxd = 8 + 14 * Math.sin(Math.PI * k); hyd = -36 + ly + 6 * k; }
  else if (st === 'airatk') { sa = .95; hxd = 16; hyd = -30 + ly; }
  else if (st === 'special') { sa = p.t * 13; hxd = 6 + Math.cos(sa) * 11; hyd = -32 + ly + Math.sin(sa) * 4; }
  else if (st === 'hurt') { sa = 1.5; hxd = 6; hyd = -26 + ly; }
  else if (st === 'dying') { sa = 2; hxd = 10; hyd = -26 + ly; }
  else if (st === 'walk') { sa = .55 + walk * .12; }

  stickLine(c, shx, shy, hxd, hyd, 3.6);
  drawSaber(hxd, hyd, sa, c);

  if (st === 'special') {
    ctx.save();
    ctx.strokeStyle = c.blade; ctx.globalAlpha *= .3; ctx.lineWidth = 9; ctx.shadowColor = c.blade; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(0, -30 + ly, 48, sa - 2.2, sa - .2); ctx.stroke();
    ctx.restore();
  }
}

function drawPlayer(p) {
  if (p.state === 'gone') return;
  const c = p.char;
  ctx.save();
  ctx.translate(p.x, p.y - p.z);
  if (p.invuln > 0 && p.state !== 'dying' && Math.floor(p.anim * 18) % 2 === 0) ctx.globalAlpha = .45;
  if (p.state === 'dying') { ctx.rotate(p.t * 9 * p.facing); ctx.globalAlpha = Math.max(0, 1 - p.t / 1.3); }
  ctx.scale(p.facing, 1);
  drawKid(p, c);
  ctx.restore();
  if (p.tagT > 0 && p.state !== 'dying') {
    ctx.save(); ctx.globalAlpha = Math.min(1, p.tagT);
    glowText('P' + (p.slot + 1), p.x, p.y - p.z - 84 - Math.sin(game.time * 5) * 3, 13, '#fff', c.blade);
    ctx.restore();
  }
}

// ---------- robots (local space: faces +x, feet at 0,0, ~52 tall unscaled)
function drawRobot(e) {
  if (e.hp <= 0) return;
  const s = e.s, sc = s.scale;
  const moving = Math.abs(e.vx) + Math.abs(e.vy) > 10;
  const wob = moving ? Math.sin(e.anim * 10) : 0;
  ctx.save();
  ctx.translate(e.x, e.y - e.z);
  ctx.scale(e.facing || 1, 1);
  ctx.scale(sc, sc);
  if (e.state === 'down' || (e.state === 'rise' && e.t < .2)) ctx.rotate(-Math.PI / 2.3), ctx.translate(6, 8);

  const body = s.color, dark = '#3a3f48', glowEye = s.eye;
  const slim = e.type === 'scout' || e.type === 'volt9';
  const wide = e.type === 'brute' || e.type === 'crusher' || e.type === 'omega';

  // legs
  ctx.strokeStyle = dark; ctx.lineWidth = wide ? 8 : 5; ctx.lineCap = 'round';
  if (slim) { // mono-wheel
    line(0, -20, 0, -9);
    ctx.fillStyle = dark; circle(0, -6, 6);
    ctx.fillStyle = '#20242b'; circle(0, -6, 3);
  } else {
    line(-6, -20, -6 + wob * 5, -2);
    line(6, -20, 6 - wob * 5, -2);
    ctx.fillStyle = dark;
    rr(-6 + wob * 5 - 5, -4, 10, 4, 1); ctx.fill();
    rr(6 - wob * 5 - 5, -4, 10, 4, 1); ctx.fill();
  }

  // torso
  ctx.fillStyle = body;
  if (wide) { rr(-18, -46, 36, 30, 6); ctx.fill(); }
  else if (slim) { rr(-8, -40, 16, 22, 6); ctx.fill(); }
  else { rr(-12, -42, 24, 26, 4); ctx.fill(); }
  ctx.strokeStyle = dark; ctx.lineWidth = 1.5;
  line(-6, -34, 6, -34);
  ctx.fillStyle = dark; circle(0, -28, 3.5);
  ctx.fillStyle = glowEye; ctx.save(); ctx.shadowColor = glowEye; ctx.shadowBlur = 6; circle(0, -28, 1.8); ctx.restore();

  // shoulders / arms
  if (wide) {
    ctx.fillStyle = dark; circle(-16, -44, 7); circle(16, -44, 7);
    ctx.strokeStyle = body; ctx.lineWidth = 9;
    const punch = e.state === 'strike' && e.atkMode === 'melee' ? 14 : 0;
    line(16, -42, 26 + punch, -24 + wob * 2);
    line(-16, -42, -24, -24 - wob * 2);
    ctx.fillStyle = dark; circle(26 + punch, -22 + wob * 2, 7); circle(-24, -22 - wob * 2, 7);
  } else if (slim) {
    ctx.strokeStyle = dark; ctx.lineWidth = 3.5;
    const stab = e.state === 'strike' && e.atkMode === 'melee' ? 10 : 0;
    line(6, -34, 18 + stab, -30);
    line(-6, -34, -14, -28);
    ctx.strokeStyle = glowEye; ctx.lineWidth = 2;
    ctx.save(); ctx.shadowColor = glowEye; ctx.shadowBlur = 6;
    line(18 + stab, -30, 27 + stab, -30); ctx.restore();
  } else {
    ctx.strokeStyle = dark; ctx.lineWidth = 4.5;
    const punch = e.state === 'strike' && e.atkMode === 'melee' ? 12 : 0;
    line(8, -36, 18 + punch, -26);
    line(-8, -36, -15, -26);
    ctx.fillStyle = dark; circle(18 + punch, -25, 4.5);
  }

  // gunner / boss cannon
  if (e.type === 'gunner' || e.type === 'omega' || e.type === 'volt9') {
    ctx.fillStyle = dark; rr(8, -36, 17, 8, 3); ctx.fill();
    ctx.fillStyle = '#14161c'; circle(25, -32, 2.6);
    if (e.state === 'windup' && (e.atkMode === 'shoot' || e.atkMode === 'spread')) {
      ctx.fillStyle = glowEye; ctx.save(); ctx.shadowColor = glowEye; ctx.shadowBlur = 10;
      circle(25, -32, 2 + Math.sin(e.t * 25) * 1.2); ctx.restore();
    }
  }

  // head
  ctx.fillStyle = body;
  if (wide) { rr(-8, -56, 16, 11, 3); ctx.fill(); }
  else if (slim) { ctx.beginPath(); ctx.arc(0, -44, 7, Math.PI, 0); ctx.fill(); }
  else { rr(-8, -54, 16, 12, 3); ctx.fill(); }
  const eyY = slim ? -45 : wide ? -51 : -49;
  ctx.save(); ctx.shadowColor = glowEye; ctx.shadowBlur = 9;
  ctx.fillStyle = glowEye;
  if (slim) circle(2, eyY, 3);
  else if (e.type === 'brute' || e.type === 'crusher') { ctx.fillRect(0, eyY, 4, 3); ctx.fillRect(5.5, eyY, 4, 3); }
  else ctx.fillRect(1, eyY, 7, 3.4);
  ctx.restore();
  ctx.strokeStyle = dark; ctx.lineWidth = 1.5; line(-2, -56 - (slim ? -5 : 0), -2, -60);
  ctx.fillStyle = glowEye; circle(-2, -61, 1.4);

  // boss dressing
  if (e.type === 'crusher') {
    ctx.fillStyle = '#2e2a26'; rr(-20, -58, 6, 12, 2); ctx.fill(); rr(14, -58, 6, 12, 2); ctx.fill();
    ctx.fillStyle = dark; for (let i = 0; i < 3; i++) circle(-12 + i * 12, -20, 1.6);
  } else if (e.type === 'volt9') {
    ctx.strokeStyle = glowEye; ctx.lineWidth = 1.4;
    ctx.save(); ctx.shadowColor = glowEye; ctx.shadowBlur = 6;
    circle(-9, -42, 3.4, false); circle(9, -42, 3.4, false);
    if (Math.floor(e.anim * 12) % 3 === 0) {
      ctx.beginPath(); ctx.moveTo(-9, -42);
      ctx.lineTo(-4 + rand(-2, 2), -48 + rand(-2, 2)); ctx.lineTo(3 + rand(-2, 2), -42 + rand(-2, 2)); ctx.lineTo(9, -46);
      ctx.stroke();
    }
    ctx.restore();
  } else if (e.type === 'omega') {
    ctx.strokeStyle = glowEye; ctx.lineWidth = 2;
    line(-8, -56, -14, -66); line(8, -56, 14, -66);
    ctx.save(); ctx.shadowColor = glowEye; ctx.shadowBlur = 12;
    ctx.fillStyle = glowEye; circle(0, -31, 4 + Math.sin(e.anim * 4) * 1.5); ctx.restore();
  }

  // windup telegraph / damage flash
  if (e.state === 'windup' && Math.floor(e.t * 16) % 2 === 0) {
    ctx.globalAlpha = .35; ctx.fillStyle = '#fff';
    rr(wide ? -18 : -12, -56, wide ? 36 : 24, 54, 6); ctx.fill(); ctx.globalAlpha = 1;
  }
  if (e.flash > 0) {
    ctx.globalAlpha = .55; ctx.fillStyle = '#fff';
    rr(wide ? -18 : -12, -56, wide ? 36 : 24, 54, 6); ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.restore();

  // boss mini hp ring above head when off the main bar? no — handled by HUD bar
}

// ---------- world bits
function drawShadow(x, y, z, r) {
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  const k = Math.max(.35, 1 - z / 320);
  ctx.beginPath(); ctx.ellipse(x, y, r * k, r * .3 * k, 0, 0, Math.PI * 2); ctx.fill();
}
function drawBolt(b) {
  ctx.save(); ctx.translate(b.x, b.y - b.z);
  const a = Math.atan2(b.vy, b.vx);
  ctx.rotate(a);
  ctx.shadowColor = b.color; ctx.shadowBlur = 10;
  ctx.strokeStyle = b.color; ctx.lineWidth = 5; ctx.lineCap = 'round'; line(-8, 0, 8, 0);
  ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; line(-8, 0, 8, 0);
  ctx.restore();
}
function drawPickup(pk) {
  const bobz = 14 + Math.sin(pk.t * 4) * 3;
  ctx.save(); ctx.translate(pk.x, pk.y - bobz);
  ctx.shadowColor = '#2bd97a'; ctx.shadowBlur = 12;
  ctx.fillStyle = '#1a9a55'; rr(-8, -8, 16, 16, 4); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#aef7cd'; ctx.fillRect(-5, -1.5, 10, 3); ctx.fillRect(-1.5, -5, 3, 10);
  ctx.restore();
}
function drawRing(r) {
  ctx.save();
  ctx.strokeStyle = '#ffb020'; ctx.globalAlpha = Math.max(0, 1 - r.r / r.maxR);
  ctx.lineWidth = 6; ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * .35, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function drawParticle(p) {
  const a = Math.max(0, p.life / p.max);
  if (p.t === 'spark') {
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.lineWidth = 2.2;
    const l = 6;
    const m = Math.hypot(p.vx, p.vz) || 1;
    line(p.x, p.y - p.z, p.x - p.vx / m * l, p.y - p.z + p.vz / m * l);
    ctx.restore();
  } else if (p.t === 'puff') {
    ctx.save(); ctx.globalAlpha = a * .5; ctx.fillStyle = p.color;
    circle(p.x, p.y - p.z, p.r * (1.6 - a * .6)); ctx.restore();
  } else if (p.t === 'flash') {
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff';
    circle(p.x, p.y - p.z, 34 * (1.4 - a)); ctx.restore();
  }
}

// ---------- backdrops
function bgCity(cx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_TOP);
  g.addColorStop(0, '#070a24'); g.addColorStop(1, '#221540');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, GROUND_TOP);
  ctx.fillStyle = '#dfe8ff';
  for (let i = 0; i < 50; i++) {
    const x = wrap(srnd(i) * 1200 - cx * .04, 1200) - 120, y = srnd(i + 99) * 200;
    ctx.globalAlpha = .3 + srnd(i + 7) * .5; ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.shadowColor = '#fff8e0'; ctx.shadowBlur = 24;
  ctx.fillStyle = '#fff3d0'; circle(W - 140, 74, 28); ctx.restore();
  ctx.fillStyle = '#11142c';
  for (let i = 0; i < 16; i++) {
    const x = wrap(i * 92 + srnd(i) * 40 - cx * .18, 1400) - 200;
    const h = 70 + srnd(i + 3) * 130;
    ctx.fillRect(x, GROUND_TOP - 30 - h, 66, h + 30);
  }
  ctx.fillStyle = '#ffd27f';
  for (let i = 0; i < 60; i++) {
    const bx = wrap(Math.floor(i / 4) * 92 + srnd(Math.floor(i / 4)) * 40 - cx * .18, 1400) - 200;
    const bh = 70 + srnd(Math.floor(i / 4) + 3) * 130;
    if (srnd(i + 31) > .5) { ctx.globalAlpha = .7; ctx.fillRect(bx + 8 + (i % 4) * 14, GROUND_TOP - 44 - srnd(i + 13) * (bh - 20), 6, 7); }
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 10; i++) {
    const x = wrap(i * 150 + srnd(i + 40) * 60 - cx * .45, 1600) - 260;
    const h = 130 + srnd(i + 44) * 160;
    ctx.fillStyle = '#0b0e1e'; ctx.fillRect(x, GROUND_TOP - 26 - h, 110, h + 26);
    if (srnd(i + 55) > .55) {
      const nc = ['#ff4d8d', '#35e0ff', '#b7ff3d'][i % 3];
      ctx.save(); ctx.shadowColor = nc; ctx.shadowBlur = 12; ctx.fillStyle = nc;
      ctx.fillRect(x + 16, GROUND_TOP - h + 10, 60, 14); ctx.restore();
      text(['ROBO-MART', 'NOODLE-9', 'MEGACORP'][i % 3], x + 46, GROUND_TOP - h + 17, 9, '#0b0e1e');
    }
  }
  ctx.fillStyle = '#2a2e3a'; ctx.fillRect(0, GROUND_TOP - 26, W, 26);
  ctx.fillStyle = '#3a4050'; ctx.fillRect(0, GROUND_TOP - 26, W, 3);
  ctx.fillStyle = '#191c24'; ctx.fillRect(0, GROUND_TOP, W, H - GROUND_TOP);
  ctx.fillStyle = '#c9b458'; ctx.globalAlpha = .5;
  for (let i = 0; i < 14; i++) {
    const x = wrap(i * 90 - cx, W + 180) - 90;
    ctx.fillRect(x, (GROUND_TOP + GROUND_BOT) / 2, 46, 4);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 12; i++) {
    const x = i * 380 - cx;
    if (x < -60 || x > W + 60) continue;
    ctx.strokeStyle = '#3c4254'; ctx.lineWidth = 5; line(x, GROUND_TOP - 26, x, GROUND_TOP - 140);
    line(x, GROUND_TOP - 140, x + 26, GROUND_TOP - 132);
    ctx.save(); ctx.shadowColor = '#ffe9a3'; ctx.shadowBlur = 14; ctx.fillStyle = '#ffe9a3';
    circle(x + 28, GROUND_TOP - 130, 5); ctx.restore();
  }
}

function bgFactory(cx, t) {
  ctx.fillStyle = '#15181f'; ctx.fillRect(0, 0, W, GROUND_TOP);
  for (let i = 0; i < 3; i++) {
    const y = 46 + i * 52;
    ctx.fillStyle = '#232830'; ctx.fillRect(0, y, W, 14);
    for (let j = 0; j < 8; j++) {
      const x = wrap(j * 170 + i * 60 - cx * .3, W + 340) - 170;
      ctx.fillStyle = '#2e343e'; circle(x, y + 7, 11);
      ctx.fillStyle = '#1a1e26'; circle(x, y + 7, 5);
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = wrap(i * 330 - cx * .38, W + 660) - 330;
    const r = 46 + srnd(i) * 26, a = t * .4 + i;
    ctx.strokeStyle = '#262c36'; ctx.lineWidth = 10; circle(x, 220, r, false);
    for (let k = 0; k < 6; k++) {
      line(x + Math.cos(a + k) * r * .4, 220 + Math.sin(a + k) * r * .4,
           x + Math.cos(a + k) * r, 220 + Math.sin(a + k) * r);
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = wrap(i * 200 - cx * .6, W + 400) - 200;
    ctx.save(); ctx.shadowColor = '#ff9a3d'; ctx.shadowBlur = 8;
    ctx.fillStyle = '#ff9a3d'; ctx.globalAlpha = .5 + .3 * Math.sin(t * 2 + i);
    ctx.fillRect(x, 250, 26, 34); ctx.restore(); ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#0e1015'; ctx.fillRect(0, GROUND_TOP - 22, W, 22);
  for (let i = 0; i < 20; i++) {
    const x = wrap(i * 60 - cx, W + 120) - 60;
    ctx.fillStyle = i % 2 ? '#e8b93d' : '#22242a';
    ctx.beginPath(); ctx.moveTo(x, GROUND_TOP - 22); ctx.lineTo(x + 30, GROUND_TOP - 22);
    ctx.lineTo(x + 16, GROUND_TOP); ctx.lineTo(x - 14, GROUND_TOP); ctx.fill();
  }
  ctx.fillStyle = '#23262d'; ctx.fillRect(0, GROUND_TOP, W, H - GROUND_TOP);
  ctx.strokeStyle = '#1a1d23'; ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const x = wrap(i * 120 - cx, W + 240) - 120;
    line(x, GROUND_TOP, x - 30, H);
  }
  const beltY = (GROUND_TOP + GROUND_BOT) / 2 + 20;
  ctx.fillStyle = '#191b20'; ctx.fillRect(0, beltY - 12, W, 24);
  ctx.strokeStyle = '#2f333c'; ctx.lineWidth = 3;
  for (let i = 0; i < 20; i++) {
    const x = wrap(i * 70 - cx - t * 60, W + 140) - 70;
    line(x, beltY + 8, x + 14, beltY - 8);
  }
}

function bgSky(cx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_TOP);
  g.addColorStop(0, '#1a0f33'); g.addColorStop(.6, '#7a2b4d'); g.addColorStop(1, '#e8724a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, GROUND_TOP);
  ctx.save(); ctx.shadowColor = '#ffd9a0'; ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffd9a0'; circle(180, 230, 34); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.09)';
  for (let i = 0; i < 10; i++) {
    const x = wrap(i * 210 - cx * .12, W + 420) - 210, y = 60 + srnd(i) * 170;
    ctx.beginPath(); ctx.ellipse(x, y, 90 + srnd(i + 5) * 60, 16, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#241531';
  for (let i = 0; i < 24; i++) {
    const x = wrap(i * 60 - cx * .2, 1440) - 240, h = 20 + srnd(i + 60) * 60;
    ctx.fillRect(x, GROUND_TOP - 20 - h, 34, h);
  }
  for (let i = 0; i < 6; i++) {
    const x = wrap(i * 420 - cx * .5, W + 840) - 420;
    ctx.strokeStyle = '#38253f'; ctx.lineWidth = 4;
    line(x, GROUND_TOP - 20, x, GROUND_TOP - 210);
    line(x - 24, GROUND_TOP - 20, x, GROUND_TOP - 140);
    line(x + 24, GROUND_TOP - 20, x, GROUND_TOP - 140);
    ctx.fillStyle = Math.sin(t * 3 + i * 2) > 0 ? '#ff3050' : '#5a2030';
    ctx.save(); ctx.shadowColor = '#ff3050'; ctx.shadowBlur = 10; circle(x, GROUND_TOP - 214, 4); ctx.restore();
  }
  ctx.fillStyle = '#2c3140'; ctx.fillRect(0, GROUND_TOP - 14, W, H - GROUND_TOP + 14);
  ctx.fillStyle = '#3d4356'; ctx.fillRect(0, GROUND_TOP - 14, W, 4);
  ctx.strokeStyle = '#232836'; ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const x = wrap(i * 120 - cx, W + 240) - 120;
    line(x, GROUND_TOP - 10, x - 26, H);
  }
  for (let i = 0; i < 12; i++) {
    const x = wrap(i * 90 - cx, W + 180) - 90;
    ctx.strokeStyle = '#4a5568'; ctx.lineWidth = 3;
    line(x, GROUND_TOP - 14, x, GROUND_TOP - 46);
  }
  ctx.strokeStyle = '#4a5568'; ctx.lineWidth = 3; line(0, GROUND_TOP - 46, W, GROUND_TOP - 46);
}

const BACKDROPS = { city: bgCity, factory: bgFactory, sky: bgSky };

// ---------- HUD
function drawPortrait(c, x, y) {
  ctx.fillStyle = '#12162a'; circle(x, y, 15);
  ctx.strokeStyle = c.blade; ctx.lineWidth = 2; circle(x, y, 15, false);
  ctx.fillStyle = c.line; circle(x, y + 2, 8);
  ctx.strokeStyle = c.ink; ctx.lineWidth = 1.2; circle(x, y + 2, 8, false);
  ctx.fillStyle = c.ink; circle(x + 3.4, y + 1, 1.1); circle(x - .6, y + 1, 1.1);
  drawHeadgear(c, x, y + 2);
  if (c.style === 'glasses') {
    ctx.strokeStyle = c.ink; ctx.lineWidth = 1.3;
    circle(x - 2.2, y + 1, 2.6, false); circle(x + 3.6, y + 1, 2.6, false);
    line(x + 1, y + 1, x + 1.4, y + 1);
  }
}
function drawBar(x, y, w, h, pct, color, bg = '#20242e') {
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(pct, 0, 1), h);
  ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h);
}
function drawHUD() {
  for (const p of game.players) {
    const right = p.slot === 1, x0 = right ? W - 258 : 16;
    const c = p.char;
    drawPortrait(c, x0 + 16, 30);
    text(c.name, x0 + 38, 22, 13, '#fff', 'left');
    const hpPct = p.hp / p.maxHp;
    drawBar(x0 + 38, 30, 170, 11, hpPct, hpPct > .5 ? '#4ade60' : hpPct > .25 ? '#ffb020' : '#ff4040');
    drawBar(x0 + 38, 44, 170, 5, p.meter / 100, c.blade);
    if (p.meter >= 100 && Math.floor(game.time * 3) % 2 === 0)
      text('SPECIAL READY!', x0 + 38, 57, 9, c.blade, 'left');
    text('×' + Math.max(0, p.lives), x0 + 216, 36, 13, '#fff', 'left');
    text(String(p.score).padStart(7, '0'), x0 + 38, right ? 70 : 70, 11, '#8fa3c9', 'left');
    if (p.state === 'gone') glowText('OUT', x0 + 120, 36, 16, '#ff4040', '#ff4040');
  }
  const boss = game.bossRef;
  if (boss && boss.hp > 0) {
    const bw = 420, bx = (W - bw) / 2;
    glowText(boss.s.name, W / 2, H - 44, 13, '#ffdddd', '#ff3050');
    drawBar(bx, H - 32, bw, 13, boss.hp / boss.maxHp, '#ff3050', '#2a1016');
  }
  if (game.state === 'play' && !game.locked && game.waveIdx < game.stage.waves.length && game.waveIdx > 0) {
    if (Math.floor(game.time * 2.5) % 2 === 0)
      glowText('GO →', W - 80, GROUND_TOP - 60, 30, '#ffe066', '#ffb020');
  }
  if (game.warnT > 0 && Math.floor(game.time * 6) % 2 === 0) {
    ctx.fillStyle = 'rgba(255,20,40,.18)'; ctx.fillRect(0, H / 2 - 44, W, 88);
    glowText('⚠ WARNING ⚠', W / 2, H / 2 - 16, 30, '#ff4050', '#ff0030');
    glowText((game.bossRef ? game.bossRef.s.name : '') + ' APPROACHING', W / 2, H / 2 + 18, 16, '#ffb0b8', '#ff0030');
  }
  if (Aud.muted) text('MUTED (M)', 12, H - 12, 10, '#5a6478', 'left');
}

// ---------- world render
function drawWorld() {
  BACKDROPS[game.stage.theme](cam.x, game.time);
  ctx.save();
  ctx.translate(-cam.x + cam.kx, cam.ky);

  for (const r of game.rings) drawRing(r);
  for (const pk of game.pickups) if (!pk.got) drawShadow(pk.x, pk.y, 14, 9);
  for (const e of game.enemies) drawShadow(e.x, e.y, e.z, 15 * e.s.scale);
  for (const p of game.players) if (p.state !== 'gone') drawShadow(p.x, p.y, p.z, 13);

  const ents = [];
  for (const p of game.players) if (p.state !== 'gone') ents.push({ y: p.y, f: () => drawPlayer(p) });
  for (const e of game.enemies) ents.push({ y: e.y, f: () => drawRobot(e) });
  for (const pk of game.pickups) if (!pk.got) ents.push({ y: pk.y, f: () => drawPickup(pk) });
  ents.sort((a, b) => a.y - b.y);
  for (const en of ents) en.f();

  for (const b of game.bolts) drawBolt(b);
  for (const p of particles) drawParticle(p);
  ctx.restore();
}

// ---------- screens
function drawTitleSabers(y) {
  ctx.save(); ctx.translate(W / 2, y);
  ctx.save(); ctx.rotate(-.6); drawSaber(-30, 0, 0, CHARS.micah, 130); ctx.restore();
  ctx.save(); ctx.rotate(Math.PI + .6); drawSaber(-30, 0, 0, CHARS.ferguson, 130); ctx.restore();
  ctx.restore();
}
function drawMenu() {
  bgCity(game.time * 40, game.time);
  ctx.fillStyle = 'rgba(4,6,18,.55)'; ctx.fillRect(0, 0, W, H);
  drawTitleSabers(132);
  ctx.save();
  ctx.font = "900 62px 'Arial Black', Arial, sans-serif";
  const titleGap = 20;
  const w1 = ctx.measureText('AI').width, w2 = ctx.measureText('TAKEOVER').width;
  const titleX = W / 2 - (w1 + titleGap + w2) / 2;
  ctx.shadowColor = '#ff2a2a'; ctx.shadowBlur = 26;
  text('AI', titleX, 120, 62, '#ffefef', 'left');
  ctx.shadowColor = '#2a7fff';
  text('TAKEOVER', titleX + w1 + titleGap, 120, 62, '#eef4ff', 'left');
  ctx.restore();
  text('R O B O T   U P R I S I N G', W / 2, 172, 16, '#8fa3c9');

  const items = ['1 PLAYER — STORY', '2 PLAYERS — CO-OP'];
  items.forEach((it, i) => {
    const sel = game.menuIdx === i, y = 250 + i * 44;
    if (sel) glowText('▶ ' + it + ' ◀', W / 2, y, 22, '#fff', i === 0 ? '#ff2a2a' : '#2a7fff');
    else text(it, W / 2, y, 20, '#5f6b85');
  });
  if (Math.floor(game.time * 2) % 2 === 0)
    text('PRESS ENTER', W / 2, 348, 14, '#ffe066');

  ctx.fillStyle = 'rgba(10,14,30,.75)'; ctx.fillRect(70, 390, W - 140, 118);
  ctx.strokeStyle = '#26304a'; ctx.strokeRect(70, 390, W - 140, 118);
  text('P1 — MICAH', 250, 410, 13, '#ff6060');
  text('MOVE: W A S D', 250, 432, 11, '#aab6cf');
  text('ATTACK: F    JUMP: G', 250, 450, 11, '#aab6cf');
  text('SPECIAL: H (METER FULL)', 250, 468, 11, '#aab6cf');
  text('P2 — FERGUSON', W - 250, 410, 13, '#6aa8ff');
  text('MOVE: ARROW KEYS', W - 250, 432, 11, '#aab6cf');
  text('ATTACK: ,    JUMP: .', W - 250, 450, 11, '#aab6cf');
  text('SPECIAL: / (METER FULL)', W - 250, 468, 11, '#aab6cf');
  text('DEFLECT BOLTS WITH YOUR SWING · ESC PAUSE · M MUTE', W / 2, 492, 10, '#5f6b85');
}
function drawSelect() {
  ctx.fillStyle = '#070a1c'; ctx.fillRect(0, 0, W, H);
  bgCity(game.time * 30, game.time);
  ctx.fillStyle = 'rgba(4,6,18,.7)'; ctx.fillRect(0, 0, W, H);
  glowText('CHOOSE YOUR HERO', W / 2, 60, 30, '#fff', '#8fa3c9');
  ['micah', 'ferguson'].forEach((id, i) => {
    const c = CHARS[id], x = W / 2 + (i === 0 ? -210 : 210), sel = game.selIdx === i;
    ctx.fillStyle = sel ? 'rgba(30,40,70,.9)' : 'rgba(14,18,34,.9)';
    rr(x - 150, 100, 300, 330, 12); ctx.fill();
    ctx.strokeStyle = sel ? c.blade : '#26304a'; ctx.lineWidth = sel ? 3 : 1.5;
    rr(x - 150, 100, 300, 330, 12); ctx.stroke();
    ctx.save(); ctx.translate(x, 330); ctx.scale(2.2, 2.2);
    drawKid({ state: 'idle', t: 0, anim: game.time + i, facing: 1 }, c);
    ctx.restore();
    glowText(c.name, x, 368, 26, '#fff', c.blade);
    text(c.tag, x, 394, 12, c.blade);
    text(c.blurb, x, 414, 10, '#8fa3c9');
  });
  if (Math.floor(game.time * 2) % 2 === 0)
    text('← → SELECT   ·   ENTER CONFIRM   ·   ESC BACK', W / 2, 472, 13, '#ffe066');
}
function drawIntro() {
  const a = game.introT < .4 ? game.introT / .4 : game.introT > 1.8 ? Math.max(0, (2.2 - game.introT) / .4) : 1;
  ctx.fillStyle = `rgba(3,5,14,${.72 * a})`; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = a;
  glowText('STAGE ' + (game.stageIdx + 1), W / 2, 200, 26, '#8fa3c9', '#4060a0');
  glowText(game.stage.name, W / 2, 250, 44, '#fff', '#ffb020');
  text(game.stage.sub, W / 2, 292, 14, '#8fa3c9');
  text('SMASH EVERY ROBOT. PROTECT THE CITY.', W / 2, 330, 12, '#ffe066');
  ctx.restore();
}
function drawClear() {
  ctx.fillStyle = 'rgba(3,5,14,.5)'; ctx.fillRect(0, 0, W, H);
  glowText('STAGE CLEAR!', W / 2, 210, 48, '#fff', '#4ade60');
  game.players.forEach((p, i) => {
    if (p.state !== 'gone')
      text(p.char.name + '  BONUS +' + (1000 + Math.max(0, p.lives) * 300), W / 2, 268 + i * 26, 15, '#ffe066');
  });
}
function drawOver() {
  ctx.fillStyle = 'rgba(3,3,8,.78)'; ctx.fillRect(0, 0, W, H);
  glowText('GAME OVER', W / 2, 210, 56, '#ff4040', '#900');
  text('THE ROBOTS HAVE TAKEN THE CITY... FOR NOW.', W / 2, 268, 13, '#8fa3c9');
  if (Math.floor(game.time * 2) % 2 === 0) {
    text('ENTER — CONTINUE (RESTART STAGE)', W / 2, 320, 15, '#ffe066');
    text('ESC — TITLE SCREEN', W / 2, 348, 13, '#8fa3c9');
  }
}
function drawVictory() {
  bgSky(game.time * 25, game.time);
  ctx.fillStyle = 'rgba(4,6,18,.45)'; ctx.fillRect(0, 0, W, H);
  glowText('THE CITY IS SAVED!', W / 2, 130, 44, '#fff', '#ffb020');
  text('OMEGA PRIME IS SCRAP METAL. THE TAKEOVER IS OVER.', W / 2, 172, 13, '#ffe066');
  const heroes = game.players.length ? game.players : [];
  heroes.forEach((p, i) => {
    const x = W / 2 + (heroes.length === 1 ? 0 : i === 0 ? -140 : 140);
    ctx.save(); ctx.translate(x, 350); ctx.scale((i === 0 ? 1 : -1) * 1.9, 1.9);
    drawKid({ state: 'idle', t: 0, anim: game.time + i, facing: 1 }, p.char);
    ctx.restore();
    glowText(p.char.name, x, 380, 18, '#fff', p.char.blade);
    text('SCORE  ' + String(p.score).padStart(7, '0'), x, 404, 13, '#ffe066');
  });
  if (Math.floor(game.time * 2) % 2 === 0)
    text('ENTER — TITLE SCREEN', W / 2, 470, 13, '#8fa3c9');
}
function drawPause() {
  ctx.fillStyle = 'rgba(3,5,14,.6)'; ctx.fillRect(0, 0, W, H);
  glowText('PAUSED', W / 2, H / 2 - 10, 40, '#fff', '#8fa3c9');
  text('ESC / P — RESUME   ·   M — MUTE', W / 2, H / 2 + 34, 12, '#8fa3c9');
}

// scanline overlay built once
const scan = document.createElement('canvas');
scan.width = W; scan.height = H;
{
  const s = scan.getContext('2d');
  s.fillStyle = 'rgba(0,0,0,.07)';
  for (let y = 0; y < H; y += 3) s.fillRect(0, y, W, 1);
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, W, H);
  switch (game.state) {
    case 'menu': drawMenu(); break;
    case 'select': drawSelect(); break;
    case 'victory': drawVictory(); break;
    default:
      drawWorld(); drawHUD();
      if (game.state === 'intro') drawIntro();
      if (game.state === 'clear') drawClear();
      if (game.state === 'over') drawOver();
      if (game.paused && game.state === 'play') drawPause();
  }
  ctx.drawImage(scan, 0, 0);
}
