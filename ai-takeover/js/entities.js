"use strict";
// ============================== entities: characters, enemy types, Player, Enemy

const CHARS = {
  micah: {
    name: 'MICAH', tag: 'THE DARKSABER', style: 'dreads',
    line: '#f2f2f2', ink: '#0c0c0c', blade: '#ff2a2a', glow: '#ff6060', handle: '#141414',
    pow: 1.15, spd: 1.0, blurb: 'HEAVY SLASHES · RED DARKSABER'
  },
  ferguson: {
    name: 'FERGUSON', tag: 'THE LIGHTSABER', style: 'glasses',
    line: '#f2f2f2', ink: '#0c0c0c', blade: '#2a7fff', glow: '#6aa8ff', handle: '#c7ccd4',
    pow: 1.0, spd: 1.12, blurb: 'QUICK STRIKES · BLUE LIGHTSABER'
  },
};

const ETYPES = {
  grunt:   { hp: 36,  spd: 95,  dmg: 9,  reach: 36, wind: .42, strike: .18, rec: .5,  score: 100,  scale: 1,    color: '#7d8797', eye: '#ffb020' },
  scout:   { hp: 24,  spd: 185, dmg: 6,  reach: 32, wind: .26, strike: .14, rec: .34, score: 150,  scale: .92,  color: '#6f9aa8', eye: '#28e6ff' },
  brute:   { hp: 110, spd: 55,  dmg: 16, reach: 50, wind: .6,  strike: .22, rec: .7,  score: 300,  scale: 1.45, color: '#8d99a8', eye: '#ff4040', armor: true, knockdown: true },
  gunner:  { hp: 30,  spd: 85,  dmg: 8,  reach: 34, wind: .5,  strike: .2,  rec: .85, score: 200,  scale: 1,    color: '#93889f', eye: '#c86bff', ranged: true, keep: 280 },
  crusher: { hp: 420, spd: 72,  dmg: 18, reach: 64, wind: .55, strike: .25, rec: .6,  score: 2000, scale: 2.05, color: '#7c6f66', eye: '#ff4040', boss: true, armor: true, knockdown: true, name: 'CRUSHER MK-II' },
  volt9:   { hp: 460, spd: 145, dmg: 12, reach: 48, wind: .35, strike: .18, rec: .45, score: 2500, scale: 1.75, color: '#5e7d8f', eye: '#28e6ff', boss: true, armor: true, ranged: true, keep: 260, name: 'VOLT-9' },
  omega:   { hp: 650, spd: 88,  dmg: 20, reach: 66, wind: .5,  strike: .22, rec: .55, score: 5000, scale: 2.3,  color: '#4c4a56', eye: '#ff2050', boss: true, armor: true, knockdown: true, ranged: true, keep: 240, name: 'OMEGA PRIME' },
};

// ---------- Player
class Player {
  constructor(charId, schemes, slot) {
    this.charId = charId; this.char = CHARS[charId]; this.schemes = schemes; this.slot = slot;
    this.x = 90; this.y = (GROUND_TOP + GROUND_BOT) / 2; this.z = 0;
    this.vx = 0; this.vy = 0; this.vz = 0; this.facing = 1;
    this.maxHp = 120; this.hp = 120; this.meter = 0; this.lives = 3; this.score = 0;
    this.state = 'idle'; this.t = 0; this.anim = rand(0, 9);
    this.invuln = 0; this.combo = 0; this.buffered = false; this.didHit = false;
    this.tagT = 3.5; this.hitIds = new Set();
  }
  get alive() { return this.state !== 'gone' && this.state !== 'dying'; }
  get targetable() {
    return this.alive && this.invuln <= 0 && this.state !== 'down' && this.state !== 'rise';
  }
  hurt(dmg, fromX, knockdown) {
    if (!this.targetable) return;
    this.hp -= dmg; this.vy = 0; shake(3); SFX.hurt();
    spark(this.x, this.y, this.z + 34, '#ff8080', 5, 120);
    const dir = this.x < fromX ? -1 : 1;
    if (this.hp <= 0) {
      this.hp = 0; this.state = 'dying'; this.t = 0; this.vx = dir * 120; this.vz = 300;
      return;
    }
    if (knockdown) { this.state = 'down'; this.t = 0; this.vx = dir * 180; this.vz = 260; }
    else { this.state = 'hurt'; this.t = 0; this.vx = dir * 160; this.invuln = .7; }
  }
  startAttack(n) {
    this.state = 'atk' + n; this.t = 0; this.combo = n;
    this.didHit = false; this.buffered = false;
    this.vx = this.facing * (n === 3 ? 250 : 130); this.vy = 0;
    SFX.swing();
  }
  update(dt, game) {
    this.t += dt; this.anim += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.tagT = Math.max(0, this.tagT - dt);
    if (this.state === 'gone') return;
    const S = this.schemes, spd = 250 * this.char.spd;

    if (this.z > 0 || this.vz > 0) {
      this.vz -= GRAV * dt; this.z += this.vz * dt;
      if (this.z <= 0) { this.z = 0; this.vz = 0; if (this.state === 'airatk') { this.state = 'idle'; this.t = 0; } }
    }

    switch (this.state) {
      case 'idle': case 'walk': {
        const mx = (held(S, 'right') ? 1 : 0) - (held(S, 'left') ? 1 : 0);
        const my = (held(S, 'down') ? 1 : 0) - (held(S, 'up') ? 1 : 0);
        this.vx = mx * spd; this.vy = my * spd * .6;
        if (mx) this.facing = mx > 0 ? 1 : -1;
        this.state = (mx || my) ? 'walk' : 'idle';
        if (tapped(S, 'attack')) {
          if (this.z > 0) { this.state = 'airatk'; this.t = 0; this.didHit = false; SFX.swing(); }
          else this.startAttack(1);
        } else if (tapped(S, 'jump') && this.z === 0) { this.vz = 580; SFX.jump(); }
        else if (tapped(S, 'special') && this.meter >= 100) {
          this.state = 'special'; this.t = 0; this.meter = 0;
          this.hitIds.clear(); this.vx = 0; this.vy = 0; SFX.special();
        }
        break;
      }
      case 'atk1': case 'atk2': case 'atk3': {
        const dur = this.combo === 3 ? .34 : .26;
        this.vx *= Math.max(0, 1 - 8 * dt); this.vy = 0;
        if (tapped(S, 'attack')) this.buffered = true;
        const w0 = this.combo === 3 ? .12 : .07, w1 = w0 + .1;
        if (this.t >= w0 && this.t <= w1) {
          game.deflect(this, 92);
          if (!this.didHit) {
            const dmg = Math.round([0, 9, 9, 16][this.combo] * this.char.pow);
            if (game.meleeFromPlayer(this, 86, dmg, this.combo === 3)) this.didHit = true;
          }
        }
        if (this.t >= dur) {
          if (this.buffered && this.combo < 3) this.startAttack(this.combo + 1);
          else { this.state = 'idle'; this.t = 0; }
        }
        break;
      }
      case 'airatk': {
        this.vx *= Math.max(0, 1 - 1.5 * dt);
        game.deflect(this, 84);
        if (!this.didHit && game.meleeFromPlayer(this, 80, Math.round(12 * this.char.pow), false)) this.didHit = true;
        break;
      }
      case 'special': {
        this.vx = 0; this.vy = 0;
        if ((this.t > .12 && this.t < .2) || (this.t > .34 && this.t < .42)) {
          game.spinHit(this, 125, Math.round(18 * this.char.pow));
          game.deflectRadial(this, 130);
        }
        if (this.t >= .6) { this.state = 'idle'; this.t = 0; }
        break;
      }
      case 'hurt':
        this.vx *= Math.max(0, 1 - 6 * dt); this.vy = 0;
        if (this.t >= .32) { this.state = 'idle'; this.t = 0; }
        break;
      case 'down':
        this.vx *= Math.max(0, 1 - 3 * dt); this.vy = 0;
        if (this.z === 0 && this.t >= .8) { this.state = 'rise'; this.t = 0; }
        break;
      case 'rise':
        this.vx = 0; this.vy = 0;
        if (this.t >= .45) { this.state = 'idle'; this.t = 0; this.invuln = 1; }
        break;
      case 'dying':
        this.vx *= Math.max(0, 1 - 2 * dt); this.vy = 0;
        if (this.t >= 1.3) {
          this.lives--;
          if (this.lives > 0) {
            this.hp = this.maxHp; this.state = 'idle'; this.t = 0; this.invuln = 2.5;
            this.x = cam.x + 140 + this.slot * 60; this.y = (GROUND_TOP + GROUND_BOT) / 2;
            this.z = 0; this.vx = 0; this.vz = 0; this.tagT = 3; SFX.confirm();
          } else this.state = 'gone';
        }
        break;
    }

    this.x += this.vx * dt; this.y += this.vy * dt;
    this.y = clamp(this.y, GROUND_TOP, GROUND_BOT);
    this.x = clamp(this.x, cam.x + 18, Math.min(cam.x + W - 18, game.stage.length - 20));

    if (this.alive) for (const pk of game.pickups) {
      if (!pk.got && Math.abs(pk.x - this.x) < 26 && Math.abs(pk.y - this.y) < 22 && this.z < 30) {
        pk.got = true; this.hp = Math.min(this.maxHp, this.hp + 45);
        SFX.pickup(); spark(this.x, this.y, 40, '#5cff8a', 8, 100);
      }
    }
  }
}

// ---------- Enemy
let EID = 1;
class Enemy {
  constructor(type, x, y, mult = 1) {
    this.id = EID++; this.type = type; this.s = ETYPES[type];
    this.x = x; this.y = clamp(y, GROUND_TOP + 4, GROUND_BOT - 4); this.z = 0;
    this.vx = 0; this.vy = 0; this.vz = 0; this.facing = -1;
    this.hp = Math.round(this.s.hp * mult); this.maxHp = this.hp;
    this.state = 'chase'; this.t = 0; this.anim = rand(0, 9);
    this.cool = rand(.6, 1.6); this.flash = 0; this.struck = false;
    this.offY = rand(-26, 26); this.atkMode = 'melee'; this.summons = 0; this.lastBy = null;
    this.entered = false;
  }
  damage(dmg, fromX, opts = {}) {
    if (this.hp <= 0) return;
    if (opts.by) this.lastBy = opts.by;
    this.hp -= dmg; this.flash = .12; SFX.hit();
    spark(this.x, this.y, this.z + 30 * this.s.scale, opts.color || '#fff', 6, 150);
    if (this.hp <= 0) { this.hp = 0; explode(this.x, this.y, this.z + 24 * this.s.scale); game.onKill(this); return; }
    const dir = this.x < fromX ? -1 : 1;
    if (this.s.boss) { if (this.state === 'chase') this.vx = dir * 40; return; }
    if (opts.knockdown && !this.s.armor) { this.state = 'down'; this.t = 0; this.vx = dir * 220; this.vz = 280; }
    else if (!this.s.armor || this.state === 'chase') { this.state = 'hurt'; this.t = 0; this.vx = dir * 140; }
  }
  update(dt, game) {
    this.t += dt; this.anim += dt;
    this.flash = Math.max(0, this.flash - dt); this.cool -= dt;
    if (this.z > 0 || this.vz > 0) {
      this.vz -= GRAV * dt; this.z += this.vz * dt;
      if (this.z <= 0) { this.z = 0; this.vz = 0; }
    }
    const S = this.s;
    if (!this.entered) {
      // still off-screen from spawn — beeline for the visible play area first.
      // Skip the normal AI here: a ranged enemy's "keep distance" logic could otherwise
      // read an off-screen spawn as "too close" to the player and retreat further off-screen,
      // getting stuck there forever instead of ever walking into view.
      const center = cam.x + W / 2;
      this.facing = center >= this.x ? 1 : -1;
      this.vx = this.facing * S.spd; this.vy = 0;
      this.x += this.vx * dt; this.y += this.vy * dt;
      this.y = clamp(this.y, GROUND_TOP, GROUND_BOT);
      const margin = 16 * S.scale;
      if (this.x > cam.x + margin && this.x < cam.x + W - margin) this.entered = true;
      else this.x = clamp(this.x, cam.x - 160, cam.x + W + 160);
      return;
    }
    const tgt = game.nearestPlayer(this.x, this.y);
    switch (this.state) {
      case 'chase': {
        if (!tgt) { this.vx = 0; this.vy = 0; break; }
        const dx = tgt.x - this.x, dy = (tgt.y + this.offY * .4) - this.y;
        this.facing = dx > 0 ? 1 : -1;
        if (S.ranged) {
          const adx = Math.abs(dx); let mx = 0;
          if (adx > S.keep + 40) mx = Math.sign(dx); else if (adx < S.keep - 40) mx = -Math.sign(dx);
          this.vx = mx * S.spd; this.vy = clamp(dy, -1, 1) * S.spd * .7;
        } else {
          const gx = tgt.x - this.facing * S.reach * .7;
          this.vx = clamp(gx - this.x, -1, 1) * S.spd;
          this.vy = clamp(dy, -1, 1) * S.spd * .75;
        }
        if (this.cool <= 0) {
          if (S.boss) this.bossPick(tgt, game, dx, dy);
          else if (S.ranged) {
            if (Math.abs(dy) < 18) { this.atkMode = 'shoot'; this.state = 'windup'; this.t = 0; this.vx = 0; this.vy = 0; }
          } else if (Math.abs(dx) < S.reach + 12 && Math.abs(dy) < 16) {
            this.atkMode = 'melee'; this.state = 'windup'; this.t = 0; this.vx = 0; this.vy = 0;
          }
        }
        break;
      }
      case 'windup':
        this.vx = 0; this.vy = 0;
        if (this.t >= S.wind) { this.state = 'strike'; this.t = 0; this.struck = false; }
        break;
      case 'strike': {
        if (!this.struck && this.t >= S.strike * .4) {
          this.struck = true;
          if (this.atkMode === 'shoot' || this.atkMode === 'spread') game.shoot(this);
          else if (this.atkMode === 'pound') {
            game.rings.push({ x: this.x, y: this.y, r: 30, vr: 280, maxR: 260, dmg: 14, hit: new Set() });
            shake(6); SFX.boom();
          } else game.meleeFromEnemy(this);
        }
        if (this.t >= S.strike) { this.state = 'recover'; this.t = 0; }
        break;
      }
      case 'recover':
        this.vx = 0; this.vy = 0;
        if (this.t >= S.rec) { this.state = 'chase'; this.cool = rand(.8, 2); this.atkMode = 'melee'; }
        break;
      case 'hurt':
        this.vx *= Math.max(0, 1 - 6 * dt); this.vy = 0;
        if (this.t >= .26) { this.state = 'chase'; this.t = 0; }
        break;
      case 'down':
        this.vx *= Math.max(0, 1 - 3 * dt); this.vy = 0;
        if (this.z === 0 && this.t >= .7) { this.state = 'rise'; this.t = 0; }
        break;
      case 'rise':
        this.vx = 0; this.vy = 0;
        if (this.t >= .4) { this.state = 'chase'; this.t = 0; this.cool = rand(.4, 1); }
        break;
      case 'charge': {
        this.vx = this.facing * 430; this.vy = 0;
        for (const p of game.players) {
          if (p.targetable && Math.abs(p.x - this.x) < 44 && Math.abs(p.y - this.y) < 24 && p.z < 40)
            p.hurt(14, this.x, true);
        }
        if (this.t >= .9 || this.x < cam.x + 30 || this.x > cam.x + W - 30) {
          this.state = 'recover'; this.t = 0; this.vx = 0;
        }
        break;
      }
    }
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.y = clamp(this.y, GROUND_TOP, GROUND_BOT);
    // already entered by this point (the not-yet-entered case returns early above) — hard-lock to the visible playfield
    this.x = clamp(this.x, cam.x + 16 * S.scale, cam.x + W - 16 * S.scale);
  }
  bossPick(tgt, game, dx, dy) {
    const S = this.s, adx = Math.abs(dx);
    const arm = mode => { this.atkMode = mode; this.state = 'windup'; this.t = 0; this.vx = 0; this.vy = 0; };
    if (this.type === 'crusher') {
      if (this.hp < this.maxHp * .55 && chance(.3)) arm('pound');
      else if (adx > 200 && chance(.5)) { this.state = 'charge'; this.t = 0; this.facing = dx > 0 ? 1 : -1; SFX.swing(); }
      else if (adx < S.reach + 16 && Math.abs(dy) < 18) arm('melee');
    } else if (this.type === 'volt9') {
      if (adx > 180 && Math.abs(dy) < 26 && chance(.6)) arm('spread');
      else if (adx > 260 && chance(.5)) { this.state = 'charge'; this.t = 0; this.facing = dx > 0 ? 1 : -1; SFX.swing(); }
      else if (adx < S.reach + 14 && Math.abs(dy) < 18) arm('melee');
    } else if (this.type === 'omega') {
      if (this.hp < this.maxHp * .66 && this.summons === 0) { this.summons = 1; game.summon(this, 2); this.cool = 1.4; return; }
      if (this.hp < this.maxHp * .33 && this.summons === 1) { this.summons = 2; game.summon(this, 2); this.cool = 1.4; return; }
      if (adx > 200 && Math.abs(dy) < 26 && chance(.5)) arm('spread');
      else if (this.hp < this.maxHp * .6 && chance(.25)) arm('pound');
      else if (adx < S.reach + 16 && Math.abs(dy) < 18) arm('melee');
    }
  }
}
