// Harbor Lights Pinball — ball physics.
// One clear job: the ball's motion and every collision (walls, bumpers,
// flippers, slingshots). No drawing, no scoring, no input — just physics.

import { TABLE } from './config.js';

export class Ball {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.r = TABLE.ballRadius;
    this.onRamp = false; // locked onto the lighthouse ramp arc
    this.rampT = 0; // 0..1 along the ramp path
    this.inLane = false; // inside the plunger lane
    this.dead = false;
  }

  speed() { return Math.hypot(this.vx, this.vy); }

  clampSpeed() {
    const s = this.speed();
    const max = TABLE.maxBallSpeed;
    if (s > max) {
      this.vx = (this.vx / s) * max;
      this.vy = (this.vy / s) * max;
    }
  }
}

// A static wall segment the ball bounces off.
export class Wall {
  constructor(x1, y1, x2, y2, bounce = 0.35) {
    this.x1 = x1; this.y1 = y1; this.x2 = x2; this.y2 = y2;
    this.bounce = bounce;
  }
}

// A round pop bumper: the ball bounces hard and scores.
export class Bumper {
  constructor(x, y, r, color, index) {
    this.x = x; this.y = y; this.r = r;
    this.color = color; this.index = index;
    this.flash = 0; // 0..1, decays; drives the light ring
    this.hits = 0;
  }
}

// A flipper: a rotating segment with a pivot, rest angle and fired angle.
export class Flipper {
  constructor(pivot, side) {
    this.pivot = pivot;
    this.side = side; // 'left' or 'right'
    this.length = TABLE.flipperLength;
    this.angle = side === 'left' ? TABLE.flipperRestAngle : Math.PI - TABLE.flipperRestAngle;
    this.target = this.angle;
    this.angularVel = 0;
    this.pressed = false;
  }

  restAngle() {
    return this.side === 'left' ? TABLE.flipperRestAngle : Math.PI - TABLE.flipperRestAngle;
  }

  upAngle() {
    return this.side === 'left' ? TABLE.flipperUpAngle : Math.PI - TABLE.flipperUpAngle;
  }

  tip() {
    return {
      x: this.pivot.x + Math.cos(this.angle) * this.length,
      y: this.pivot.y + Math.sin(this.angle) * this.length,
    };
  }

  setPressed(pressed) {
    this.pressed = pressed;
    this.target = pressed ? this.upAngle() : this.restAngle();
  }

  update(dt) {
    const prev = this.angle;
    const speed = TABLE.flipperSpeed;
    if (this.angle < this.target) this.angle = Math.min(this.target, this.angle + speed * dt);
    else if (this.angle > this.target) this.angle = Math.max(this.target, this.angle - speed * dt);
    this.angularVel = (this.angle - prev) / Math.max(dt, 1e-6);
  }
}

// Closest point on segment (ax,ay)-(bx,by) to point (px,py).
export function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = 0;
  if (len2 > 0) t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: ax + dx * t, y: ay + dy * t, t };
}

// Bounce the ball off a static wall segment. Returns true on a hit.
export function collideWall(ball, wall) {
  const c = closestOnSegment(ball.x, ball.y, wall.x1, wall.y1, wall.x2, wall.y2);
  const dx = ball.x - c.x;
  const dy = ball.y - c.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= ball.r || dist === 0) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = c.x + nx * ball.r;
  ball.y = c.y + ny * ball.r;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const e = wall.bounce;
    ball.vx -= (1 + e) * vn * nx;
    ball.vy -= (1 + e) * vn * ny;
  }
  return true;
}

// Bounce the ball off a round bumper. Returns true on a hit.
export function collideBumper(ball, bumper, power = 1.55) {
  const dx = ball.x - bumper.x;
  const dy = ball.y - bumper.y;
  const dist = Math.hypot(dx, dy);
  const minDist = ball.r + bumper.r;
  if (dist >= minDist || dist === 0) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = bumper.x + nx * minDist;
  ball.y = bumper.y + ny * minDist;
  const vn = ball.vx * nx + ball.vy * ny;
  // Pop bumpers always throw the ball away hard, even on a soft touch.
  const outSpeed = Math.max(-vn * power, 260);
  ball.vx = ball.vx - vn * nx + nx * outSpeed * 0.9;
  ball.vy = ball.vy - vn * ny + ny * outSpeed * 0.9;
  bumper.flash = 1;
  bumper.hits++;
  return true;
}

// Bounce the ball off a flipper segment, adding the flipper's swing.
// Returns true on a hit.
export function collideFlipper(ball, flipper) {
  const tip = flipper.tip();
  const c = closestOnSegment(ball.x, ball.y, flipper.pivot.x, flipper.pivot.y, tip.x, tip.y);
  const dx = ball.x - c.x;
  const dy = ball.y - c.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= ball.r || dist === 0) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = c.x + nx * ball.r;
  ball.y = c.y + ny * ball.r;
  // Surface velocity at the contact point from the flipper's rotation.
  const rx = c.x - flipper.pivot.x;
  const ry = c.y - flipper.pivot.y;
  const w = flipper.angularVel;
  const svx = -w * ry;
  const svy = w * rx;
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const e = 0.25;
    ball.vx = svx + (rvx - (1 + e) * vn * nx);
    ball.vy = svy + (rvy - (1 + e) * vn * ny);
  }
  // A swinging flipper adds a strong upward kick along its face.
  if (Math.abs(w) > 2) {
    const kick = Math.abs(w) * 26;
    ball.vy -= kick * 0.55;
    ball.vx += (flipper.side === 'left' ? 1 : -1) * kick * 0.18;
  }
  return true;
}

// Step the ball forward one substep: gravity, then wall + bumper + flipper
// collisions. `world` carries walls, bumpers, flippers and a sling callback.
export function stepBall(ball, dt, world) {
  if (ball.onRamp) return; // the ramp animation drives the ball instead
  ball.vy += TABLE.gravity * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.clampSpeed();
  for (const wall of world.walls) collideWall(ball, wall);
  for (const bumper of world.bumpers) {
    if (collideBumper(ball, bumper)) world.onBumperHit(bumper);
  }
  for (const flipper of world.flippers) collideFlipper(ball, flipper);
  for (const sling of world.slings) {
    if (slingHit(ball, sling)) world.onSlingHit(sling);
  }
}

// A slingshot is a triangle (apex + two base points). Hit = ball inside it.
function slingHit(ball, sling) {
  const { ax, ay, bx, by, cx, cy } = sling;
  const d = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (d === 0) return false;
  const u = ((ball.x - ax) * (cy - ay) - (ball.y - ay) * (cx - ax)) / d;
  const v = ((bx - ax) * (ball.y - ay) - (by - ay) * (ball.x - ax)) / d;
  const inside = u >= -0.15 && v >= -0.15 && u + v <= 1.15;
  if (!inside) return false;
  // Kick the ball down-and-out, away from the sling face.
  ball.vy = -Math.abs(ball.vy) * 0.4 - 320;
  ball.vx += sling.dir * 260;
  return true;
}
