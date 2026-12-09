// Harbor Lights Pinball — the table layout and its rules.
// One clear job: build the playfield (walls, bumpers, rollovers, ramp,
// slingshots, lock saucer) and score the events the physics reports.

import { TABLE, SCORES, RULES, PALETTE } from './config.js';
import { Wall, Bumper, Flipper } from './physics.js';

export class Table {
  constructor() {
    this.walls = [];
    this.bumpers = [];
    this.slings = [];
    this.rollovers = []; // LIGHT letters across the top
    this.lanes = []; // inlane / outlane rollovers near the flippers
    this.buildWalls();
    this.buildBumpers();
    this.buildRollovers();
    this.buildSlings();
    this.buildRamp();
    this.buildLock();
  }

  buildWalls() {
    const { left, right, top, bottom, laneLeft, laneDividerTop } = TABLE;
    const W = (x1, y1, x2, y2, bounce) => this.walls.push(new Wall(x1, y1, x2, y2, bounce));
    // Outer frame.
    W(left, top, left, bottom, 0.3); // left wall
    W(right, top, right, bottom, 0.3); // right wall (plunger lane outer)
    // Top arch: a shallow arc approximated by short segments. It spans the
    // full width, ending ON the right wall, so the ball the plunger fires
    // up the lane is guided left over the divider and into the playfield.
    // (No connector to the divider: its top sits below the arch, leaving
    // the gap the ball crosses over.)
    const cx = (left + right) / 2;
    const cy = top + 130;
    const rx = (right - left) / 2;
    const ry = 130;
    let px = left;
    let py = cy;
    for (let a = Math.PI; a >= 0; a -= Math.PI / 14) {
      const x = cx + Math.cos(a) * rx;
      const y = cy - Math.sin(a) * ry;
      W(px, py, x, y, 0.45);
      px = x; py = y;
    }
    // Plunger lane divider: ball in the lane can only leave at the top.
    W(laneLeft, laneDividerTop, laneLeft, bottom - 40, 0.2);
    // Lane floor: a ball that falls back down the lane rests on the plunger.
    W(laneLeft, bottom - 40, right, bottom - 40, 0.2);
    // Bottom: angled guides funneling the ball onto the flippers. Each
    // guide runs all the way to its flipper's pivot, so the ball can never
    // wedge in a pocket beside the flipper — it lands on the flipper or
    // falls through the drain gap between the flipper tips. (No separate
    // inlane guide: a second guide converging on the pivot makes a wedge
    // the ball can get stuck in.)
    W(left, bottom - 90, 300, 640, 0.4);
    W(right - 48, bottom - 90, 490, 640, 0.4);
  }

  buildBumpers() {
    this.bumpers.push(new Bumper(292, 268, 27, PALETTE.bumperRed, 0));
    this.bumpers.push(new Bumper(394, 226, 27, PALETTE.bumperBlue, 1));
    this.bumpers.push(new Bumper(496, 268, 27, PALETTE.bumperGreen, 2));
  }

  buildRollovers() {
    // LIGHT letters in an arc under the top of the table.
    const spots = [
      { x: 238, y: 158, letter: 'L' },
      { x: 306, y: 138, letter: 'I' },
      { x: 374, y: 130, letter: 'G' },
      { x: 442, y: 138, letter: 'H' },
      { x: 510, y: 158, letter: 'T' },
    ];
    for (const s of spots) {
      this.rollovers.push({ ...s, r: 15, lit: false, flash: 0 });
    }
    // Inlane / outlane rollovers: left pair, right pair.
    this.lanes = [
      { x: 236, y: 622, r: 11, lit: false, flash: 0, name: 'left-out' },
      { x: 292, y: 612, r: 11, lit: false, flash: 0, name: 'left-in' },
      { x: 496, y: 612, r: 11, lit: false, flash: 0, name: 'right-in' },
      { x: 552, y: 622, r: 11, lit: false, flash: 0, name: 'right-out' },
    ];
  }

  buildSlings() {
    // Triangular slingshots above each flipper.
    this.slings.push({
      ax: 236, ay: 560, bx: 300, by: 596, cx: 236, cy: 606,
      dir: 1, flash: 0, label: 'PIER',
    });
    this.slings.push({
      ax: 552, ay: 560, bx: 488, by: 596, cx: 552, cy: 606,
      dir: -1, flash: 0, label: 'DOCK',
    });
  }

  buildRamp() {
    // The Lighthouse Ramp: a curved shot over the top of the table.
    // Entrance at the upper left; the ball rides the arc and drops out
    // on the right, above the plunger lane divider.
    this.ramp = {
      entrance: { x: 168, y: 236, r: 26 },
      // Cubic bezier control points for the ride.
      p0: { x: 168, y: 236 },
      p1: { x: 150, y: 90 },
      p2: { x: 640, y: 70 },
      p3: { x: 636, y: 250 },
      exit: { x: 636, y: 250 },
    };
  }

  buildLock() {
    // The Harbor Lock saucer on the left wall: catch a ball to lock it.
    this.lockSaucer = { x: 118, y: 452, r: 24, flash: 0, lit: false };
  }

  // Cubic bezier point on the ramp at t in [0,1].
  rampPoint(t) {
    const { p0, p1, p2, p3 } = this.ramp;
    const u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    };
  }

  beaconComplete() {
    return this.rollovers.every((r) => r.lit);
  }

  resetLights() {
    for (const r of this.rollovers) r.lit = false;
    for (const l of this.lanes) l.lit = false;
  }

  // Score a rollover the ball just crossed. Returns points earned.
  rolloverHit(rollover) {
    if (rollover.lit) return 0;
    rollover.lit = true;
    rollover.flash = 1;
    if (this.beaconComplete()) return SCORES.beaconComplete;
    return SCORES.rollover;
  }
}

// The plunger: hold to charge, release to launch the ball up the lane.
export class Plunger {
  constructor() {
    this.charging = false;
    this.power = 0; // 0..1
    this.chargeTime = 0;
  }

  start() {
    this.charging = true;
    this.chargeTime = 0;
    this.power = 0;
  }

  update(dt) {
    if (!this.charging) return;
    this.chargeTime += dt;
    // Power oscillates up and down so timing matters.
    const cycle = (this.chargeTime % 1.6) / 1.6;
    this.power = cycle < 0.5 ? cycle * 2 : 2 - cycle * 2;
  }

  releasePower() {
    this.charging = false;
    const p = this.power;
    this.power = 0;
    return p;
  }

  // Skill shot: a near-full-power launch is the sweet spot.
  isSkillShot(power) {
    return power > 0.86 && power < 0.99;
  }
}

// The flippers as a pair, so input maps to both at once.
export function makeFlippers() {
  return [
    new Flipper(TABLE.leftFlipperPivot, 'left'),
    new Flipper(TABLE.rightFlipperPivot, 'right'),
  ];
}
