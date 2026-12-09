// Harbor Lights Pinball — game state, rules and the main loop.
// One clear job: own the game (score, balls, multiball, ball save, ramp
// rides, skill shots) and run the loop that steps physics and draws.

import { TABLE, SCORES, RULES } from './config.js';
import { Ball, stepBall } from './physics.js';
import { Table, Plunger, makeFlippers } from './table.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { Renderer } from './render.js';

const HIGH_KEY = 'harbor-lights-pinball-high';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.table = new Table();
    this.table.flippers = makeFlippers();
    this.plunger = new Plunger();
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.renderer = new Renderer(canvas);
    this.time = 0;
    this.phase = 'title'; // title | playing | paused | gameover
    this.score = 0;
    this.highScore = this.loadHigh();
    this.isNewHigh = false;
    this.multiplier = 1;
    this.ballsLeft = RULES.ballsPerGame;
    this.balls = [];
    this.ballState = 'idle'; // idle | ready | live
    this.ballSaveTimer = 0;
    this.ballSaveActive = false;
    this.ballSaveUsed = false;
    this.locks = 0;
    this.multiball = false;
    this.jackpotTimer = 0;
    this.rampHits = 0;
    this.rampCombo = 0;
    this.rampComboTimer = 0;
    this.rampFlash = 0;
    this.message = 'Hold SPACE to charge the plunger.';
    this.particles = [];
    this.popups = [];
    this.skillShotPending = false;
    this.servedCount = 0;
    this._wireInput();
    this._last = performance.now();
    this._acc = 0;
    requestAnimationFrame((t) => this.loop(t));
  }

  loadHigh() {
    try {
      return parseInt(localStorage.getItem(HIGH_KEY) || '0', 10) || 0;
    } catch (e) {
      return 0;
    }
  }

  saveHigh() {
    try {
      localStorage.setItem(HIGH_KEY, String(this.highScore));
    } catch (e) { /* storage unavailable: high score lives for the session */ }
  }

  _wireInput() {
    this.input.onStart = () => {
      if (this.phase === 'title' || this.phase === 'gameover') this.startGame();
    };
    this.input.onPlungerStart = () => {
      if (this.phase === 'playing' && this.ballState === 'ready') {
        this.plunger.start();
        this.sounds.ensure();
      }
    };
    this.input.onPlungerRelease = () => {
      if (this.phase === 'playing' && this.ballState === 'ready' && this.plunger.charging) {
        this.launchBall();
      }
    };
    this.input.onPause = () => {
      if (this.phase === 'playing') this.phase = 'paused';
      else if (this.phase === 'paused') this.phase = 'playing';
    };
    this.input.mutedToggle = () => {
      this.sounds.muted = !this.sounds.muted;
      this.message = this.sounds.muted ? 'Sound off (X to turn back on).' : 'Sound on.';
    };
  }

  startGame() {
    this.score = 0;
    this.isNewHigh = false;
    this.multiplier = 1;
    this.ballsLeft = RULES.ballsPerGame;
    this.locks = 0;
    this.multiball = false;
    this.jackpotTimer = 0;
    this.rampHits = 0;
    this.rampCombo = 0;
    this.ballSaveUsed = false;
    this.table.resetLights();
    this.table.lockSaucer.lit = false;
    this.balls = [];
    this.particles = [];
    this.popups = [];
    this.phase = 'playing';
    this.message = 'Ball 1 — hold SPACE, release to launch!';
    this.serveBall();
    this.sounds.ensure();
  }

  serveBall() {
    const laneX = (TABLE.laneLeft + TABLE.right) / 2;
    const ball = new Ball(laneX, TABLE.plungerRestY);
    ball.inLane = true;
    this.balls = [ball];
    this.ballState = 'ready';
    this.ballSaveTimer = RULES.ballSaveSeconds;
    this.ballSaveActive = true;
    this.skillShotPending = false;
    this.servedCount++;
  }

  launchBall() {
    const power = this.plunger.releasePower();
    const ball = this.balls[0];
    if (!ball) return;
    const strength = 0.35 + power * 0.65;
    ball.vy = -TABLE.plungerPowerMax * strength;
    ball.vx = 0;
    ball.inLane = true;
    this.ballState = 'live';
    this.skillShotPending = this.plunger.isSkillShot(power);
    this.sounds.launch();
    this.message = this.skillShotPending
      ? 'Skill shot armed — reach the top for +1,000!'
      : 'Ball away! Mind the drain.';
  }

  addScore(base, x, y, label) {
    const pts = base * this.multiplier;
    this.score += pts;
    if (label) this.popup(x, y, `+${pts.toLocaleString('en-US')}`);
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewHigh = true;
      this.saveHigh();
    }
    return pts;
  }

  popup(x, y, text) {
    this.popups.push({ x, y, text, life: 1.1, maxLife: 1.1 });
  }

  burst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 60 + Math.random() * 180;
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        size: 2 + Math.random() * 3, color,
        life: 0.5 + Math.random() * 0.4, maxLife: 0.9,
      });
    }
  }

  // --- scoring events reported by the physics step ---

  onBumperHit(bumper) {
    this.addScore(SCORES.bumper, bumper.x, bumper.y - 34, `+${SCORES.bumper * this.multiplier}`);
    this.burst(bumper.x, bumper.y, bumper.color, 8);
    this.sounds.bumper();
  }

  onSlingHit(sling) {
    sling.flash = 1;
    const x = (sling.ax + sling.bx + sling.cx) / 3;
    const y = (sling.ay + sling.by + sling.cy) / 3;
    this.addScore(SCORES.sling, x, y - 20, `+${SCORES.sling * this.multiplier}`);
    this.sounds.sling();
  }

  checkRollovers(ball) {
    for (const r of this.table.rollovers) {
      const d = Math.hypot(ball.x - r.x, ball.y - r.y);
      if (d < r.r + ball.r + 2 && !r._armed) {
        r._armed = true;
        const pts = this.table.rolloverHit(r);
        if (pts > 0) {
          this.addScore(pts, r.x, r.y - 26, `+${pts.toLocaleString('en-US')}`);
          this.sounds.rollover();
          this.burst(r.x, r.y, '#ffe9a8', 8);
          if (this.table.beaconComplete()) {
            this.table.lockSaucer.lit = true;
            this.message = 'LIGHT spelled! The LOCK saucer is lit — shoot it!';
            this.sounds.lock();
          }
        }
      } else if (d > r.r + ball.r + 14) {
        r._armed = false;
      }
    }
    for (const l of this.table.lanes) {
      const d = Math.hypot(ball.x - l.x, ball.y - l.y);
      if (d < l.r + ball.r + 2 && !l._armed) {
        l._armed = true;
        if (!l.lit) {
          l.lit = true;
          l.flash = 1;
          this.addScore(SCORES.lane, l.x, l.y - 22, `+${SCORES.lane * this.multiplier}`);
          this.sounds.lane();
          if (this.table.lanes.every((x) => x.lit)) {
            this.multiplier = Math.min(3, this.multiplier + 1);
            for (const x of this.table.lanes) x.lit = false;
            this.message = `Multiplier up! Now x${this.multiplier}.`;
          }
        }
      } else if (d > l.r + ball.r + 14) {
        l._armed = false;
      }
    }
  }

  checkRamp(ball) {
    if (ball.onRamp) return;
    const e = this.table.ramp.entrance;
    const d = Math.hypot(ball.x - e.x, ball.y - e.y);
    if (d < e.r + ball.r && ball.vx < -60 && ball.vy < 120 && ball.speed() > 320) {
      ball.onRamp = true;
      ball.rampT = 0;
      ball.vx = 0;
      ball.vy = 0;
    }
  }

  stepRamp(ball, dt) {
    ball.rampT += dt / 0.85;
    if (ball.rampT >= 1) {
      const exit = this.table.ramp.exit;
      ball.onRamp = false;
      ball.x = exit.x;
      ball.y = exit.y;
      ball.vx = -160;
      ball.vy = 240;
      this.rampHits++;
      this.rampFlash = 1;
      let pts = SCORES.ramp;
      if (this.rampComboTimer > 0) {
        this.rampCombo++;
        pts += SCORES.rampComboBonus * this.rampCombo;
      } else {
        this.rampCombo = 0;
      }
      this.rampComboTimer = RULES.rampComboWindowSeconds;
      this.addScore(pts, exit.x - 60, exit.y - 20, `RAMP +${pts.toLocaleString('en-US')}`);
      this.burst(exit.x, exit.y, '#ffe9a8', 14);
      this.sounds.ramp();
      this.message = this.rampCombo > 0
        ? `Ramp combo x${this.rampCombo + 1}! Keep it rolling!`
        : 'Lighthouse Ramp! +500';
    } else {
      const p = this.table.rampPoint(ball.rampT);
      ball.x = p.x;
      ball.y = p.y;
    }
  }

  checkLock(ball) {
    const s = this.table.lockSaucer;
    if (!s.lit) return false;
    const d = Math.hypot(ball.x - s.x, ball.y - s.y);
    if (d < s.r) {
      s.flash = 1;
      this.locks++;
      this.addScore(SCORES.lock, s.x, s.y - 30, `LOCKED +${SCORES.lock * this.multiplier}`);
      this.sounds.lock();
      this.burst(s.x, s.y, '#ffb347', 16);
      this.table.resetLights();
      s.lit = false;
      if (this.locks >= RULES.locksForMultiball) {
        this.removeBall(ball);
        this.startMultiball();
      } else {
        this.message = `Ball ${this.locks} locked! ${RULES.locksForMultiball - this.locks} more for multiball.`;
        if (this.removeBall(ball) === 0) this.serveBall();
      }
      return true;
    }
    return false;
  }

  startMultiball() {
    this.multiball = true;
    this.jackpotTimer = RULES.jackpotLitSeconds;
    this.locks = 0;
    this.sounds.multiball();
    this.message = '★ MULTIBALL! Jackpot lit on the ramp! ★';
    // One ball in the lane, two more dropped onto the table.
    this.serveBall();
    const b2 = new Ball(300, 320);
    b2.vx = 220; b2.vy = -160;
    const b3 = new Ball(490, 300);
    b3.vx = -200; b3.vy = -120;
    this.balls.push(b2, b3);
    this.ballState = 'ready';
    this.ballSaveTimer = RULES.ballSaveSeconds;
    this.ballSaveActive = true;
  }

  // Remove a dead ball from play. Returns how many live balls remain.
  // The ball save only rescues the LAST ball: while other balls are live
  // (multiball) a drain just takes that ball out of play.
  removeBall(ball) {
    ball.dead = true;
    this.balls = this.balls.filter((b) => !b.dead);
    if (this.balls.length === 1) this.multiball = false;
    return this.balls.length;
  }

  drainBall(ball) {
    this.sounds.drain();
    if (this.removeBall(ball) > 0) return; // other balls still in play
    // The last ball drained.
    if (this.ballSaveActive && !this.ballSaveUsed) {
      this.ballSaveUsed = true;
      this.ballSaveActive = false;
      this.message = 'BALL SAVED by the Harbor Rescue!';
      this.sounds.ballSave();
      this.serveBall();
      return;
    }
    this.multiball = false;
    this.ballsLeft--;
    if (this.ballsLeft > 0) {
      this.message = `Ball ${RULES.ballsPerGame - this.ballsLeft + 1} — hold SPACE to launch!`;
      this.ballSaveUsed = false;
      this.serveBall();
    } else {
      this.phase = 'gameover';
      this.ballState = 'idle';
      this.message = 'Game over — press R to play again.';
      // Sync the high score even if the score was set outside addScore.
      if (this.score > this.highScore) {
        this.highScore = this.score;
        this.isNewHigh = true;
        this.saveHigh();
      }
      if (this.isNewHigh) this.sounds.newHigh();
      else this.sounds.gameOver();
    }
  }

  update(dt) {
    this.time += dt;
    // Decay flashes.
    for (const b of this.table.bumpers) b.flash = Math.max(0, b.flash - dt * 2.2);
    for (const r of this.table.rollovers) r.flash = Math.max(0, r.flash - dt * 2);
    for (const l of this.table.lanes) l.flash = Math.max(0, l.flash - dt * 2);
    for (const s of this.table.slings) s.flash = Math.max(0, s.flash - dt * 3);
    this.table.lockSaucer.flash = Math.max(0, this.table.lockSaucer.flash - dt * 2);
    this.rampFlash = Math.max(0, this.rampFlash - dt * 1.5);
    if (this.rampComboTimer > 0) {
      this.rampComboTimer -= dt;
      if (this.rampComboTimer <= 0) this.rampCombo = 0;
    }
    if (this.jackpotTimer > 0) {
      this.jackpotTimer -= dt;
      if (this.jackpotTimer <= 0 && this.multiball) this.message = 'Multiball continues — jackpot faded.';
    }
    if (this.ballSaveTimer > 0) {
      this.ballSaveTimer -= dt;
      if (this.ballSaveTimer <= 0) this.ballSaveActive = false;
    }
    // Particles and popups.
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.popups) { p.y -= 34 * dt; p.life -= dt; }
    this.popups = this.popups.filter((p) => p.life > 0);

    if (this.phase !== 'playing') return;

    // Flippers follow input.
    const flippers = this.table.flippers;
    flippers[0].setPressed(this.input.leftFlipper);
    flippers[1].setPressed(this.input.rightFlipper);
    for (const f of flippers) f.update(dt);

    // Plunger charging.
    if (this.plunger.charging) this.plunger.update(dt);

    // A ball waiting in the lane rests on the plunger.
    if (this.ballState === 'ready' && this.balls[0]) {
      const laneX = (TABLE.laneLeft + TABLE.right) / 2;
      const ball = this.balls[0];
      ball.x = laneX;
      ball.y = this.plunger.charging
        ? TABLE.plungerRestY - this.plunger.power * 8
        : TABLE.plungerRestY;
      ball.vx = 0; ball.vy = 0;
    }

    // A live ball that falls back down the plunger lane and comes to rest
    // on the plunger is ready to launch again.
    if (this.ballState === 'live' && !this.multiball) {
      const laneBall = this.balls.find((b) => !b.dead && !b.onRamp && b.x > TABLE.laneLeft && b.y > 600 && b.speed() < 80);
      if (laneBall) {
        laneBall.inLane = true;
        this.ballState = 'ready';
        this.message = 'Ball back on the plunger — hold SPACE to launch!';
      }
    }

    if (this.ballState !== 'live' && !(this.multiball && this.balls.length > 1)) return;

    const world = {
      walls: this.table.walls,
      bumpers: this.table.bumpers,
      flippers: this.table.flippers,
      slings: this.table.slings,
      onBumperHit: (b) => this.onBumperHit(b),
      onSlingHit: (s) => this.onSlingHit(s),
    };
    // Fixed substeps for stable physics.
    const sub = 1 / 120;
    let remaining = dt;
    while (remaining > 0) {
      const h = Math.min(sub, remaining);
      remaining -= h;
      for (const ball of [...this.balls]) {
        if (ball.dead) continue;
        if (ball.onRamp) { this.stepRamp(ball, h); continue; }
        stepBall(ball, h, world);
        this.checkRollovers(ball);
        this.checkRamp(ball);
        if (this.checkLock(ball)) continue;
        // Skill shot: first time the launched ball reaches the top.
        if (this.skillShotPending && ball.y < 175) {
          this.skillShotPending = false;
          this.addScore(SCORES.skillShot, ball.x, ball.y - 20, 'SKILL SHOT +1,000');
          this.sounds.skillShot();
          this.message = 'Skill shot! +1,000';
        }
        // Drain: below the flippers, outside the plunger lane.
        if (ball.y > TABLE.drainY && ball.x < TABLE.laneLeft - ball.r) {
          this.drainBall(ball);
        }
        // Safety net: a ball that somehow escapes the table is a drain.
        if (ball.y > 730 || ball.x < 30 || ball.x > 760) {
          this.drainBall(ball);
        }
      }
      if (this.phase !== 'playing') break;
    }
    // Multiball ends when only one ball is left in play.
    if (this.multiball && this.balls.filter((b) => !b.dead).length <= 1 && this.ballState === 'live') {
      this.multiball = false;
    }
  }

  loop(t) {
    const dt = Math.min(0.05, (t - this._last) / 1000);
    this._last = t;
    this.update(dt);
    this.renderer.draw(this);
    requestAnimationFrame((t2) => this.loop(t2));
  }

  // --- debug hooks for play-testing and screenshots (same game code) ---
  debugState() {
    return {
      phase: this.phase,
      score: this.score,
      balls: this.balls.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), dead: b.dead })),
      ballsLeft: this.ballsLeft,
      multiball: this.multiball,
      locks: this.locks,
      rampHits: this.rampHits,
      ballState: this.ballState,
    };
  }
}

// Boot the game and expose a small debug handle for testing.
const canvas = document.getElementById('game');
const game = new Game(canvas);

window.HarborPinball = {
  game,
  state: () => game.debugState(),
  start: () => game.startGame(),
  launch: (power) => {
    if (game.ballState !== 'ready') return false;
    game.plunger.start();
    game.plunger.power = power;
    game.launchBall();
    return true;
  },
  setBall: (x, y, vx, vy) => {
    const ball = game.balls.find((b) => !b.dead);
    if (!ball) return false;
    ball.x = x; ball.y = y; ball.vx = vx || 0; ball.vy = vy || 0;
    ball.onRamp = false;
    game.ballState = 'live';
    return true;
  },
  pressFlipper: (side, down) => {
    if (side === 'left') game.input.leftFlipper = down;
    else game.input.rightFlipper = down;
  },
  lightBeacon: () => {
    for (const r of game.table.rollovers) r.lit = true;
    game.table.lockSaucer.lit = true;
  },
  startMultiballDemo: () => {
    game.startGame();
    game.locks = 2;
    game.table.lockSaucer.lit = true;
    game.score = 12450;
    game.rampHits = 3;
  },
};
