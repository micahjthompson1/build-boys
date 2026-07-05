"use strict";
// ============================== core: utils / input / audio / camera / particles

const W = 960, H = 540;
const GROUND_TOP = 352, GROUND_BOT = 516, GRAV = 1800;

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const chance = p => Math.random() < p;
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
const wrap = (v, m) => ((v % m) + m) % m;
const srnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const easeOut = t => 1 - (1 - t) * (1 - t);

// ---------- input
const keys = new Set(), pressed = new Set();
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; // leave browser shortcuts alone
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Comma', 'Period', 'Slash'].includes(e.code)) e.preventDefault();
  keys.add(e.code); // unconditional: re-registers keys still held across a window blur
  if (!e.repeat) pressed.add(e.code);
  Aud.unlock();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); pressed.clear(); });

const P1KEYS = { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', attack: 'KeyF', jump: 'KeyG', special: 'KeyH' };
const P2KEYS = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', attack: 'Comma', jump: 'Period', special: 'Slash' };
const held = (schemes, act) => schemes.some(s => keys.has(s[act]));
const tapped = (schemes, act) => schemes.some(s => pressed.has(s[act]));

// ---------- audio
const Aud = {
  ctx: null, sfxGain: null, musGain: null, muted: false,
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = .35; this.sfxGain.connect(this.ctx.destination);
        this.musGain = this.ctx.createGain(); this.musGain.gain.value = .15; this.musGain.connect(this.ctx.destination);
      } else if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { /* audio unavailable */ }
  },
  tone(freq, dur, type = 'square', vol = 1, slide = 0, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    o.connect(g); g.connect(this.sfxGain); o.start(t0); o.stop(t0 + dur + .02);
  },
  noise(dur, vol = 1, fc = 1000, when = 0, dest = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const n = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fc;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(dest || this.sfxGain); src.start(t0);
  }
};

const SFX = {
  swing() { Aud.noise(.1, .5, 2600); Aud.tone(700, .08, 'sawtooth', .06, -500); },
  hit() { Aud.tone(210, .09, 'square', .3, -140); Aud.noise(.06, .4, 1800); },
  clash() { Aud.tone(1300, .12, 'sine', .25, -300); Aud.noise(.08, .3, 4000); },
  hurt() { Aud.tone(150, .2, 'sawtooth', .3, -90); },
  jump() { Aud.tone(300, .12, 'square', .12, 220); },
  boom() { Aud.noise(.5, .8, 500); Aud.tone(80, .4, 'sine', .5, -50); },
  shoot() { Aud.tone(880, .1, 'sawtooth', .16, -520); },
  pickup() { Aud.tone(660, .08, 'square', .2); Aud.tone(990, .1, 'square', .2, 0, .08); },
  special() { Aud.tone(220, .35, 'sawtooth', .25, 700); Aud.noise(.3, .3, 3000); },
  select() { Aud.tone(520, .07, 'square', .2); },
  confirm() { Aud.tone(520, .07, 'square', .22); Aud.tone(780, .1, 'square', .22, 0, .07); },
  go() { Aud.tone(880, .09, 'triangle', .25); Aud.tone(880, .09, 'triangle', .25, 0, .14); },
  warn() { Aud.tone(240, .3, 'sawtooth', .3, -60); Aud.tone(240, .3, 'sawtooth', .3, -60, .35); },
};

// ---------- music (tiny step sequencer, A-minor synth loop)
const BASS = [45, -1, 45, -1, 48, 45, -1, 45, 50, -1, 48, -1, 45, -1, 43, -1, 45, -1, 45, -1, 48, 45, -1, 45, 41, -1, 41, -1, 43, -1, 43, 45];
const LEAD = [69, -1, 72, 76, -1, 72, -1, 76, 79, -1, 76, 72, -1, 74, -1, 71, 69, -1, 72, 76, -1, 72, -1, 76, 77, -1, 74, -1, 71, -1, 74, -1];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const Music = {
  step: 0, nextT: 0, on: false,
  start() { this.on = true; this.step = 0; if (Aud.ctx) this.nextT = Aud.ctx.currentTime + .05; },
  stop() { this.on = false; },
  update() {
    if (!this.on || !Aud.ctx || Aud.muted) return;
    const spb = 60 / 140 / 2, now = Aud.ctx.currentTime;
    if (this.nextT < now - .5 || this.nextT === 0) this.nextT = now + .02;
    while (this.nextT < now + .15) {
      const s = this.step % 32;
      if (BASS[s] > 0) this.note(mtof(BASS[s] - 12), spb * .9, 'square', .5);
      if (LEAD[s] > 0) this.note(mtof(LEAD[s]), spb * .75, 'sawtooth', .2);
      if (s % 2 === 0) Aud.noise(.03, .1, 6000, this.nextT - now, Aud.musGain);
      this.step++; this.nextT += spb;
    }
  },
  note(f, d, tp, v) {
    const t0 = this.nextT, o = Aud.ctx.createOscillator(), g = Aud.ctx.createGain();
    o.type = tp; o.frequency.value = f;
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d);
    o.connect(g); g.connect(Aud.musGain); o.start(t0); o.stop(t0 + d + .02);
  }
};

// ---------- camera
const cam = { x: 0, shake: 0, kx: 0, ky: 0 };
const shake = n => { cam.shake = Math.max(cam.shake, n); };

// ---------- particles
let particles = [];
function spark(x, y, z, color, n = 6, pow = 140) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), s = rand(.3, 1) * pow;
    particles.push({ t: 'spark', x, y, z: z + rand(-6, 6), vx: Math.cos(a) * s, vz: Math.sin(a) * s, life: rand(.15, .3), max: .3, color });
  }
}
function puff(x, y, z, color, n = 5) {
  for (let i = 0; i < n; i++)
    particles.push({ t: 'puff', x: x + rand(-8, 8), y, z: z + rand(-6, 10), vx: rand(-30, 30), vz: rand(20, 80), life: rand(.4, .7), max: .7, color, r: rand(4, 9) });
}
function explode(x, y, z) {
  spark(x, y, z, '#ffd34d', 14, 260);
  spark(x, y, z, '#ff8a3d', 8, 180);
  puff(x, y, z, '#8a93a5', 8);
  particles.push({ t: 'flash', x, y, z, life: .16, max: .16 });
  shake(5); SFX.boom();
}
function updParticles(dt) {
  particles = particles.filter(p => {
    p.life -= dt;
    if (p.t === 'spark') { p.x += p.vx * dt; p.z += p.vz * dt; p.vz -= 600 * dt; }
    else if (p.t === 'puff') { p.x += p.vx * dt; p.z += p.vz * dt; }
    return p.life > 0;
  });
}
