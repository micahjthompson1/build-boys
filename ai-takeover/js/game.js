"use strict";
// ============================== game state machine + combat resolution

const game = {
  state: 'menu', paused: false, time: 0,
  menuIdx: 0, selIdx: 0, mode: 1,
  stageIdx: 0, stage: STAGES[0],
  players: [], enemies: [], bolts: [], rings: [], pickups: [],
  waveIdx: 0, locked: false, lockX: 0, bossRef: null,
  introT: 0, clearT: 0, warnT: 0,

  startGame(mode, charId) {
    this.mode = mode;
    this.players = mode === 1
      ? [new Player(charId, [P1KEYS, P2KEYS], 0)]
      : [new Player('micah', [P1KEYS], 0), new Player('ferguson', [P2KEYS], 1)];
    this.stageIdx = 0;
    this.loadStage(0);
  },

  loadStage(i) {
    this.stageIdx = i; this.stage = STAGES[i];
    this.enemies = []; this.bolts = []; this.rings = []; this.pickups = []; particles = [];
    this.waveIdx = 0; this.locked = false; this.lockX = 0; this.bossRef = null; this.warnT = 0;
    cam.x = 0; cam.shake = 0;
    this.players.forEach((p, idx) => {
      if (p.state === 'gone') { p.lives = 2; p.hp = p.maxHp; } // fallen partner rejoins next stage
      p.state = 'idle'; p.t = 0; p.hp = Math.max(p.hp, 60);
      p.x = 90 + idx * 70; p.y = (GROUND_TOP + GROUND_BOT) / 2 + (idx ? 26 : -10);
      p.z = 0; p.vx = 0; p.vy = 0; p.vz = 0; p.invuln = 2; p.tagT = 3.5;
    });
    this.state = 'intro'; this.introT = 0;
    Music.start();
  },

  nearestPlayer(x, y) {
    let best = null, bd = Infinity;
    for (const p of this.players) {
      if (!p.alive) continue;
      const d = dist2(x, y, p.x, p.y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  },

  spawnWave(w) {
    const mult = this.players.length > 1 ? 1.3 : 1;
    let list = w.spawns;
    if (this.players.length > 1 && w.coop) list = list.concat(w.coop);
    for (const [type, side] of list) {
      const x = side > 0 ? cam.x + W + rand(30, 90) : cam.x - rand(30, 90);
      const e = new Enemy(type, x, rand(GROUND_TOP + 14, GROUND_BOT - 14), mult);
      this.enemies.push(e);
      if (e.s.boss) { this.bossRef = e; this.warnT = 1.8; SFX.warn(); }
    }
  },

  summon(boss, n) {
    if (this.enemies.length > 7) return;
    const mult = this.players.length > 1 ? 1.3 : 1;
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      this.enemies.push(new Enemy('grunt', side > 0 ? cam.x + W + 50 : cam.x - 50, rand(GROUND_TOP + 14, GROUND_BOT - 14), mult));
    }
    spark(boss.x, boss.y, 60, boss.s.eye, 12, 200);
  },

  onKill(e) {
    const by = e.lastBy;
    if (by) { by.score += e.s.score; by.meter = Math.min(100, by.meter + 12); }
    if (e.s.boss) {
      this.bossRef = null; shake(10);
      spark(e.x, e.y, 40, '#ffd34d', 30, 320); puff(e.x, e.y, 20, '#8a93a5', 14);
      this.pickups.push({ x: e.x - 34, y: clamp(e.y, GROUND_TOP + 10, GROUND_BOT - 10), t: 0 });
      this.pickups.push({ x: e.x + 34, y: clamp(e.y + 10, GROUND_TOP + 10, GROUND_BOT - 10), t: 0 });
    } else if (chance(.16)) {
      this.pickups.push({ x: e.x, y: e.y, t: 0 });
    }
  },

  // player saber swing vs enemies — returns true if anything was hit
  meleeFromPlayer(p, reach, dmg, knockdown) {
    let hits = 0;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const dxf = (e.x - p.x) * p.facing, dy = Math.abs(e.y - p.y);
      if (dxf > -16 && dxf < reach && dy < 30 && Math.abs(e.z - p.z) < 70) {
        e.damage(dmg, p.x, { knockdown, color: p.char.glow, by: p });
        p.meter = Math.min(100, p.meter + 7); p.score += 10; hits++;
      }
    }
    if (hits) shake(1.5);
    return hits > 0;
  },

  // spinning special — radial, tagged so each window hits each enemy once
  spinHit(p, radius, dmg) {
    const win = p.t < .3 ? 0 : 1;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const key = e.id + ':' + win;
      if (p.hitIds.has(key)) continue;
      if (Math.abs(e.x - p.x) < radius && Math.abs(e.y - p.y) < 44) {
        p.hitIds.add(key);
        e.damage(dmg, p.x, { knockdown: true, color: p.char.glow, by: p });
        p.score += 10;
      }
    }
  },

  meleeFromEnemy(e) {
    SFX.swing();
    for (const p of this.players) {
      if (!p.targetable) continue;
      const dxf = (p.x - e.x) * e.facing, dy = Math.abs(p.y - e.y);
      if (dxf > -12 && dxf < e.s.reach + 14 && dy < 22 && p.z < 45)
        p.hurt(e.s.dmg, e.x, !!e.s.knockdown);
    }
  },

  shoot(e) {
    const tgt = this.nearestPlayer(e.x, e.y);
    const dir = tgt ? (Math.sign(tgt.x - e.x) || e.facing) : e.facing;
    const col = e.type === 'gunner' ? '#c86bff' : e.type === 'volt9' ? '#35e0ff' : '#ff4060';
    const angles = e.atkMode === 'spread' ? [-.24, 0, .24] : [0];
    for (const a of angles)
      this.bolts.push({
        x: e.x + dir * 26 * e.s.scale, y: e.y, z: 32 * e.s.scale,
        vx: dir * Math.cos(a) * 340, vy: Math.sin(a) * 150,
        owner: 'enemy', dmg: e.s.dmg, color: col, life: 3.2, dead: false
      });
    SFX.shoot();
  },

  // saber deflects incoming bolts back at the robots
  deflect(p, reach) {
    for (const b of this.bolts) {
      if (b.owner !== 'enemy' || b.dead) continue;
      const dxf = (b.x - p.x) * p.facing;
      if (dxf > -6 && dxf < reach && Math.abs(b.y - p.y) < 28 && p.z < 60) {
        b.owner = 'player'; b.vx = -b.vx * 1.25; b.vy = rand(-40, 40);
        b.dmg = 14; b.color = p.char.blade; b.life = 2.5; b.by = p;
        p.score += 25; SFX.clash(); spark(b.x, b.y, b.z, '#fff', 6, 160);
      }
    }
  },
  deflectRadial(p, radius) {
    for (const b of this.bolts) {
      if (b.owner !== 'enemy' || b.dead) continue;
      if (Math.abs(b.x - p.x) < radius && Math.abs(b.y - p.y) < 40) {
        b.owner = 'player'; b.vx = -b.vx * 1.25; b.dmg = 14; b.color = p.char.blade; b.life = 2.5; b.by = p;
        p.score += 25; SFX.clash(); spark(b.x, b.y, b.z, '#fff', 6, 160);
      }
    }
  },

  update(dt) {
    this.time += dt;
    cam.shake = Math.max(0, cam.shake - 14 * dt);
    cam.kx = rand(-1, 1) * cam.shake; cam.ky = rand(-1, 1) * cam.shake;
    if (pressed.has('KeyM')) Aud.muted = !Aud.muted;

    switch (this.state) {
      case 'menu': {
        Music.stop();
        if (pressed.has('KeyW') || pressed.has('ArrowUp') || pressed.has('KeyS') || pressed.has('ArrowDown')) {
          this.menuIdx = 1 - this.menuIdx; SFX.select();
        }
        if (pressed.has('Enter') || pressed.has('Space') || pressed.has('KeyF') || pressed.has('Comma')) {
          SFX.confirm();
          if (this.menuIdx === 0) { this.state = 'select'; this.selIdx = 0; }
          else this.startGame(2);
        }
        break;
      }
      case 'select': {
        if (pressed.has('KeyA') || pressed.has('ArrowLeft') || pressed.has('KeyD') || pressed.has('ArrowRight')) {
          this.selIdx = 1 - this.selIdx; SFX.select();
        }
        if (pressed.has('Enter') || pressed.has('Space') || pressed.has('KeyF') || pressed.has('Comma')) {
          SFX.confirm(); this.startGame(1, this.selIdx === 0 ? 'micah' : 'ferguson');
        }
        if (pressed.has('Escape')) this.state = 'menu';
        break;
      }
      case 'intro':
        this.introT += dt; updParticles(dt);
        if (this.introT > 2.2 || pressed.has('Enter')) { this.state = 'play'; }
        break;
      case 'play':
        if (pressed.has('Escape') || pressed.has('KeyP')) this.paused = !this.paused;
        if (!this.paused) this.updatePlay(dt);
        break;
      case 'clear':
        this.clearT += dt; updParticles(dt);
        for (const p of this.players) p.update(dt, this);
        for (const b of this.bolts) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
        this.bolts = this.bolts.filter(b => !b.dead && b.life > 0);
        for (const r of this.rings) r.r += r.vr * dt;
        this.rings = this.rings.filter(r => r.r < r.maxR);
        for (const pk of this.pickups) pk.t += dt;
        this.pickups = this.pickups.filter(pk => !pk.got && pk.t < 14);
        if (this.clearT > 2.8) {
          if (this.stageIdx + 1 < STAGES.length) this.loadStage(this.stageIdx + 1);
          else { this.state = 'victory'; Music.stop(); }
        }
        break;
      case 'over':
        updParticles(dt);
        if (pressed.has('Enter')) {
          this.players.forEach(p => { p.lives = 3; p.hp = p.maxHp; p.state = 'idle'; });
          this.loadStage(this.stageIdx);
        } else if (pressed.has('Escape')) this.state = 'menu';
        break;
      case 'victory':
        if (pressed.has('Enter') || pressed.has('Escape')) this.state = 'menu';
        break;
    }
  },

  updatePlay(dt) {
    this.warnT = Math.max(0, this.warnT - dt);
    for (const p of this.players) p.update(dt, this);
    for (const e of this.enemies) e.update(dt, this);
    this.enemies = this.enemies.filter(e => e.hp > 0);

    // bolts
    for (const b of this.bolts) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.owner === 'enemy') {
        for (const p of this.players) {
          if (!p.targetable || p.z > 40) continue;
          if (Math.abs(b.x - p.x) < 16 && Math.abs(b.y - p.y) < 20) { b.dead = true; p.hurt(b.dmg, b.x, false); break; }
        }
      } else {
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          if (Math.abs(b.x - e.x) < 14 + 10 * e.s.scale && Math.abs(b.y - e.y) < 24) {
            b.dead = true; e.damage(b.dmg, b.x, { color: b.color, by: b.by }); break;
          }
        }
      }
    }
    this.bolts = this.bolts.filter(b => !b.dead && b.life > 0 && b.x > cam.x - 140 && b.x < cam.x + W + 140);

    // shockwave rings
    for (const r of this.rings) {
      r.r += r.vr * dt;
      for (const p of this.players) {
        if (!p.targetable || r.hit.has(p) || p.z > 26) continue;
        const d = Math.hypot(p.x - r.x, (p.y - r.y) * 2.2);
        if (Math.abs(d - r.r) < 26) { r.hit.add(p); p.hurt(r.dmg, r.x, true); }
      }
    }
    this.rings = this.rings.filter(r => r.r < r.maxR);

    for (const pk of this.pickups) pk.t += dt;
    this.pickups = this.pickups.filter(pk => !pk.got && pk.t < 14);
    updParticles(dt);

    // camera — follows players, never scrolls back, locks on waves
    const alive = this.players.filter(p => p.state !== 'gone');
    if (alive.length) {
      const mx = alive.reduce((s, p) => s + p.x, 0) / alive.length;
      const maxCam = this.locked ? this.lockX : this.stage.length - W;
      const target = clamp(mx - W * .42, cam.x, maxCam);
      cam.x += (target - cam.x) * Math.min(1, 6 * dt);
    }

    // waves
    const wv = this.stage.waves;
    if (this.waveIdx < wv.length && !this.locked && cam.x >= wv[this.waveIdx].trigger - 2) {
      this.locked = true;
      this.lockX = Math.min(wv[this.waveIdx].trigger, this.stage.length - W);
      this.spawnWave(wv[this.waveIdx]);
    }
    if (this.locked && this.enemies.length === 0) {
      this.locked = false; this.waveIdx++;
      if (this.waveIdx < wv.length) SFX.go();
    }

    // stage clear / game over
    if (this.waveIdx >= wv.length && this.enemies.length === 0 && !this.locked) {
      this.state = 'clear'; this.clearT = 0; Music.stop(); SFX.confirm();
      for (const p of this.players) if (p.state !== 'gone') p.score += 1000 + Math.max(0, p.lives) * 300;
    }
    if (this.players.length && this.players.every(p => p.state === 'gone')) { this.state = 'over'; Music.stop(); }
  },
};

// small debug hooks for automated testing (harmless in normal play)
game.debug = {
  killWave() { game.enemies.forEach(e => { e.lastBy = game.players[0]; e.damage(99999, e.x - 1); }); },
  toWave(i) {
    const w = game.stage.waves[i]; if (!w) return;
    game.enemies = []; game.locked = false; game.waveIdx = i;
    cam.x = Math.max(cam.x, w.trigger - 4);
    game.players.forEach(p => { if (p.state !== 'gone') { p.x = cam.x + 200; } });
  },
};
window.GAME = game;
