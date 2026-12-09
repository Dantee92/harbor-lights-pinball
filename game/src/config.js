// Harbor Lights Pinball — table geometry and tuning constants.
// One clear job: every number that shapes the table lives here, so the
// physics, table layout and renderer all agree on the same measurements.

export const TABLE = {
  // Table playfield (the canvas is 1280x720; the table occupies the left).
  left: 62,
  right: 726,
  top: 34,
  bottom: 700,
  // Plunger lane runs down the right edge of the table.
  laneLeft: 678,
  laneDividerTop: 150,
  // Flippers.
  flipperLength: 80,
  flipperRestAngle: 0.52, // radians below horizontal at rest
  flipperUpAngle: -0.55, // radians above horizontal when fired
  flipperSpeed: 26, // radians per second while swinging
  leftFlipperPivot: { x: 300, y: 628 },
  rightFlipperPivot: { x: 490, y: 628 },
  // Ball.
  ballRadius: 10,
  gravity: 1150, // px per second squared
  maxBallSpeed: 1650,
  // Plunger.
  plungerRestY: 648,
  plungerTopY: 560,
  plungerPowerMax: 1500,
  // Drain: the gap between the flipper tips.
  drainY: 688,
};

export const SCORES = {
  bumper: 100,
  sling: 50,
  rollover: 150,
  lane: 250,
  ramp: 500,
  rampComboBonus: 250,
  skillShot: 1000,
  lock: 750,
  multiballJackpot: 2500,
  beaconComplete: 2000,
  ballSave: 0,
};

export const RULES = {
  ballsPerGame: 3,
  ballSaveSeconds: 12,
  beaconLetters: ['L', 'I', 'G', 'H', 'T'],
  locksForMultiball: 3,
  multiballBalls: 3,
  jackpotLitSeconds: 20,
  rampComboWindowSeconds: 8,
};

// Harbor-night palette: deep water blue, warm lantern amber, lighthouse white.
export const PALETTE = {
  waterDeep: '#06182e',
  waterMid: '#0a2a4d',
  waterLight: '#11456f',
  woodDark: '#1c130c',
  wood: '#4a2f1a',
  woodLight: '#7a5230',
  brass: '#d9a441',
  lantern: '#ffb347',
  lanternHot: '#ffe9a8',
  lighthouse: '#f4f1e6',
  beam: 'rgba(255, 236, 170, 0.20)',
  bumperRed: '#ff5a5a',
  bumperBlue: '#4db2ff',
  bumperGreen: '#58e08a',
  flipper: '#e8c15a',
  ball: '#f8f4e8',
  text: '#eaf3ff',
  textDim: '#9db8d6',
  danger: '#ff6b6b',
  panel: '#081c33',
  panelEdge: '#1d4a7a',
};
