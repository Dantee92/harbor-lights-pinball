// Harbor Lights Pinball — all drawing.
// One clear job: paint the table, the ball, the lights and the scoreboard
// on the canvas. It reads game state and draws it; it changes nothing.

import { TABLE, PALETTE } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.beamAngle = 0;
    this.time = 0;
  }

  draw(game) {
    const ctx = this.ctx;
    this.time = game.time;
    this.beamAngle = (game.time * 0.5) % (Math.PI * 2);
    ctx.clearRect(0, 0, 1280, 720);
    this.drawBackdrop(ctx);
    this.drawTable(ctx, game);
    this.drawRamp(ctx, game);
    this.drawBumpers(ctx, game);
    this.drawRollovers(ctx, game);
    this.drawSlings(ctx, game);
    this.drawLockSaucer(ctx, game);
    this.drawFlippers(ctx, game);
    this.drawPlunger(ctx, game);
    this.drawBalls(ctx, game);
    this.drawParticles(ctx, game);
    this.drawSidePanel(ctx, game);
    this.drawOverlays(ctx, game);
  }

  drawBackdrop(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, '#0a2440');
    g.addColorStop(0.55, '#06182e');
    g.addColorStop(1, '#030d1a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 720);
    // Stars over the harbor sky.
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 70; i++) {
      const x = (i * 173.3) % 1280;
      const y = (i * 97.7) % 300;
      const tw = 0.25 + 0.25 * Math.sin(this.time * 2 + i);
      ctx.globalAlpha = Math.max(0.08, tw);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  drawTable(ctx, game) {
    const { left, right, top, bottom, laneLeft } = TABLE;
    // Table body: dark wood frame with a water-blue playfield.
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left - 16, top - 14, right - left + 32, bottom - top + 28, 26);
    ctx.fillStyle = '#241708';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.woodLight;
    ctx.stroke();
    // Playfield.
    ctx.beginPath();
    ctx.roundRect(left, top, right - left, bottom - top, 20);
    const g = ctx.createRadialGradient(394, 300, 60, 394, 360, 560);
    g.addColorStop(0, '#123f68');
    g.addColorStop(0.6, '#0a2a4d');
    g.addColorStop(1, '#071f3a');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.clip();
    // Water shimmer lines.
    ctx.strokeStyle = 'rgba(120, 190, 255, 0.07)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const y = 90 + i * 62 + Math.sin(this.time + i) * 4;
      ctx.beginPath();
      ctx.moveTo(left + 20, y);
      ctx.bezierCurveTo(250, y - 8, 520, y + 8, right - 20, y);
      ctx.stroke();
    }
    // The lighthouse, drawn on the playfield's upper-left shore.
    this.drawLighthouse(ctx, 128, 92);
    // Plunger lane divider.
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(laneLeft - 3, TABLE.laneDividerTop, 6, bottom - TABLE.laneDividerTop - 40);
    // Drain label.
    ctx.fillStyle = 'rgba(255, 107, 107, 0.85)';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('D R A I N', 394, 692);
    ctx.restore();
  }

  drawLighthouse(ctx, x, y) {
    // A small lighthouse on a rocky shore, beam sweeping the table.
    ctx.save();
    ctx.translate(x, y);
    // Beam sweeping across the table.
    ctx.save();
    ctx.rotate(this.beamAngle - Math.PI / 2);
    const beam = ctx.createLinearGradient(0, 0, 420, 0);
    beam.addColorStop(0, 'rgba(255, 236, 170, 0.30)');
    beam.addColorStop(1, 'rgba(255, 236, 170, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(420, -46);
    ctx.lineTo(420, 46);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Rocks.
    ctx.fillStyle = '#2c2c38';
    ctx.beginPath();
    ctx.ellipse(0, 26, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tower: red and white bands.
    ctx.fillStyle = PALETTE.lighthouse;
    ctx.beginPath();
    ctx.moveTo(-9, 26);
    ctx.lineTo(-6, -22);
    ctx.lineTo(6, -22);
    ctx.lineTo(9, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-7.4, -8, 14.8, 9);
    ctx.fillRect(-6.6, 8, 13.2, 9);
    // Lamp room.
    ctx.fillStyle = '#222';
    ctx.fillRect(-8, -30, 16, 9);
    ctx.fillStyle = PALETTE.lanternHot;
    ctx.beginPath();
    ctx.arc(0, -25, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(-9, -30);
    ctx.lineTo(0, -38);
    ctx.lineTo(9, -30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawRamp(ctx, game) {
    const ramp = game.table.ramp;
    ctx.save();
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    // The ramp tube: a glowing arc over the top of the table.
    ctx.strokeStyle = game.rampFlash > 0 ? 'rgba(255, 233, 168, 0.95)' : 'rgba(217, 164, 65, 0.55)';
    ctx.beginPath();
    ctx.moveTo(ramp.p0.x, ramp.p0.y);
    ctx.bezierCurveTo(ramp.p1.x, ramp.p1.y, ramp.p2.x, ramp.p2.y, ramp.p3.x, ramp.p3.y);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(ramp.p0.x, ramp.p0.y);
    ctx.bezierCurveTo(ramp.p1.x, ramp.p1.y, ramp.p2.x, ramp.p2.y, ramp.p3.x, ramp.p3.y);
    ctx.stroke();
    // Ramp mouth label.
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LIGHTHOUSE RAMP  +500', 394, 78);
    ctx.restore();
  }

  drawBumpers(ctx, game) {
    for (const b of game.table.bumpers) {
      ctx.save();
      // Glow ring when lit.
      if (b.flash > 0) {
        ctx.globalAlpha = b.flash * 0.8;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      const g = ctx.createRadialGradient(b.x - 8, b.y - 9, 3, b.x, b.y, b.r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, b.color);
      g.addColorStop(1, '#3a0d0d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.stroke();
      // Cap.
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('100', b.x, b.y);
      ctx.restore();
    }
  }

  drawRollovers(ctx, game) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const r of game.table.rollovers) {
      const lit = r.lit || r.flash > 0;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.fillStyle = lit ? PALETTE.lanternHot : 'rgba(20, 50, 90, 0.9)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = lit ? PALETTE.lantern : '#2c5a8a';
      ctx.stroke();
      ctx.fillStyle = lit ? '#3a2400' : PALETTE.textDim;
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
      ctx.fillText(r.letter, r.x, r.y + 1);
    }
    for (const l of game.table.lanes) {
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fillStyle = l.lit ? PALETTE.lanternHot : 'rgba(20, 50, 90, 0.9)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = l.lit ? PALETTE.lantern : '#2c5a8a';
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSlings(ctx, game) {
    for (const s of game.table.slings) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(s.ax, s.ay);
      ctx.lineTo(s.bx, s.by);
      ctx.lineTo(s.cx, s.cy);
      ctx.closePath();
      const g = ctx.createLinearGradient(s.ax, s.ay, s.bx, s.by);
      g.addColorStop(0, '#7a5230');
      g.addColorStop(1, '#3a2412');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = s.flash > 0 ? PALETTE.lanternHot : PALETTE.brass;
      ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.label, (s.ax + s.bx + s.cx) / 3, (s.ay + s.by + s.cy) / 3 + 12);
      ctx.restore();
    }
  }

  drawLockSaucer(ctx, game) {
    const s = game.table.lockSaucer;
    ctx.save();
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + 6, 0, Math.PI * 2);
    ctx.fillStyle = s.lit ? 'rgba(255, 179, 71, 0.5)' : 'rgba(10, 30, 60, 0.9)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = s.lit ? PALETTE.lanternHot : PALETTE.brass;
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOCK', s.x, s.y - 1);
    ctx.font = 'bold 10px "Trebuchet MS", sans-serif';
    ctx.fillText(`${game.locks}/3`, s.x, s.y + 12);
    ctx.restore();
  }

  drawFlippers(ctx, game) {
    for (const f of game.table.flippers) {
      const tip = f.tip();
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = 15;
      ctx.strokeStyle = '#8a6a20';
      ctx.beginPath();
      ctx.moveTo(f.pivot.x, f.pivot.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      ctx.lineWidth = 11;
      ctx.strokeStyle = PALETTE.flipper;
      ctx.beginPath();
      ctx.moveTo(f.pivot.x, f.pivot.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(f.pivot.x, f.pivot.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawPlunger(ctx, game) {
    const laneX = (TABLE.laneLeft + TABLE.right) / 2;
    ctx.save();
    // Lane track.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(laneX - 7, TABLE.plungerTopY - 10, 14, TABLE.plungerRestY - TABLE.plungerTopY + 30);
    // Power meter beside the lane.
    const meterH = 150;
    const meterY = TABLE.plungerRestY - meterH;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(laneX + 12, meterY, 8, meterH);
    if (game.plunger.charging) {
      const h = game.plunger.power * meterH;
      const g = ctx.createLinearGradient(0, meterY + meterH, 0, meterY);
      g.addColorStop(0, '#58e08a');
      g.addColorStop(0.6, '#ffb347');
      g.addColorStop(1, '#ff5a5a');
      ctx.fillStyle = g;
      ctx.fillRect(laneX + 12, meterY + meterH - h, 8, h);
      // Skill-shot band near the top of the meter.
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(laneX + 9, meterY + meterH * 0.08, 14, 4);
    }
    // Plunger handle.
    const handleY = game.plunger.charging
      ? TABLE.plungerRestY - game.plunger.power * 60
      : TABLE.plungerRestY;
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.roundRect(laneX - 11, handleY - 8, 22, 26, 5);
    ctx.fill();
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PLUNGER', laneX, TABLE.plungerRestY + 34);
    ctx.restore();
  }

  drawBalls(ctx, game) {
    for (const ball of game.balls) {
      if (ball.dead) continue;
      ctx.save();
      // Soft shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(ball.x + 3, ball.y + 4, ball.r, ball.r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createRadialGradient(ball.x - 3, ball.y - 4, 1, ball.x, ball.y, ball.r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, PALETTE.ball);
      g.addColorStop(1, '#9a8f7a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(ctx, game) {
    for (const p of game.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Floating score popups, clamped inside the table so none is clipped
    // by the panel or the frame.
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    for (const p of game.popups) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = '#ffe9a8';
      const px = Math.max(90, Math.min(690, p.x));
      const py = Math.max(64, p.y);
      ctx.fillText(p.text, px, py);
    }
    ctx.restore();
  }

  drawSidePanel(ctx, game) {
    const x = 770;
    ctx.save();
    // Panel background.
    ctx.beginPath();
    ctx.roundRect(x, 34, 466, 652, 18);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.textAlign = 'left';
    // Title.
    ctx.fillStyle = PALETTE.lantern;
    ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
    ctx.fillText('HARBOR LIGHTS', x + 24, 92);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillText('P I N B A L L', x + 24, 116);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(x + 24, 132);
    ctx.lineTo(x + 442, 132);
    ctx.stroke();
    // Score.
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText('SCORE', x + 24, 168);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px "Trebuchet MS", sans-serif';
    ctx.fillText(game.score.toLocaleString('en-US'), x + 24, 214);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText(`HIGH  ${game.highScore.toLocaleString('en-US')}`, x + 24, 244);
    // Multiplier + balls.
    ctx.fillStyle = game.multiplier > 1 ? PALETTE.lanternHot : PALETTE.textDim;
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText(`MULTIPLIER  x${game.multiplier}`, x + 24, 282);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    const ballsLeft = '●'.repeat(Math.max(0, game.ballsLeft)) + '○'.repeat(Math.max(0, 3 - game.ballsLeft));
    ctx.fillText(`BALLS  ${ballsLeft}`, x + 24, 316);
    // Mode line.
    ctx.fillStyle = game.multiball ? '#ff8fb0' : PALETTE.textDim;
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    if (game.multiball) ctx.fillText('★ MULTIBALL — JACKPOT LIT ★', x + 24, 352);
    else if (game.ballSaveActive) ctx.fillText('BALL SAVE ACTIVE', x + 24, 352);
    else if (game.table.lockSaucer.lit) ctx.fillText('LOCK IS LIT — SHOOT THE SAUCER', x + 24, 352);
    else ctx.fillText('SPELL LIGHT TO LIGHT THE LOCK', x + 24, 352);
    // LIGHT progress.
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText('BEACON LETTERS', x + 24, 392);
    let lx = x + 24;
    for (const r of game.table.rollovers) {
      ctx.beginPath();
      ctx.arc(lx + 14, 414, 15, 0, Math.PI * 2);
      ctx.fillStyle = r.lit ? PALETTE.lanternHot : '#12294a';
      ctx.fill();
      ctx.strokeStyle = r.lit ? PALETTE.lantern : '#2c5a8a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = r.lit ? '#3a2400' : PALETTE.textDim;
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.letter, lx + 14, 419);
      ctx.textAlign = 'left';
      lx += 40;
    }
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText(`BALLS LOCKED  ${game.locks} / 3`, x + 24, 452);
    ctx.fillText(`RAMP HITS  ${game.rampHits}`, x + 24, 478);
    // Message line.
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    ctx.fillText(game.message, x + 24, 516, 418);
    // Controls.
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '15px "Trebuchet MS", sans-serif';
    const lines = [
      'FLIPPERS  ← →  or  Z / M  —  tap left / right half',
      'PLUNGER  hold SPACE / ↓  —  release to launch',
      '         drag the plunger on touch screens',
      'PAUSE  P      MUTE  X      RESTART  R',
      '',
      'Skill shot: launch near full power for +1,000.',
      'Spell LIGHT, lock 3 balls, start MULTIBALL.',
      'Ramp shots build a combo — keep it rolling!',
    ];
    let cy = 546;
    for (const line of lines) {
      ctx.fillText(line, x + 24, cy);
      cy += 18;
    }
    ctx.restore();
  }

  drawOverlays(ctx, game) {
    ctx.save();
    ctx.textAlign = 'center';
    if (game.phase === 'title') {
      ctx.fillStyle = 'rgba(3, 13, 26, 0.72)';
      ctx.fillRect(62, 34, 664, 666);
      ctx.fillStyle = PALETTE.lantern;
      ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
      ctx.fillText('HARBOR LIGHTS', 394, 300);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
      ctx.fillText('PINBALL', 394, 336);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '17px "Trebuchet MS", sans-serif';
      ctx.fillText('Keep the ball alive. Spell LIGHT. Lock 3 balls.', 394, 380);
      ctx.fillText('Ride the Lighthouse Ramp. Chase the high score.', 394, 406);
      ctx.fillStyle = PALETTE.lanternHot;
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      const blink = 0.6 + 0.4 * Math.sin(this.time * 4);
      ctx.globalAlpha = blink;
      ctx.fillText('PRESS ENTER OR TAP TO PLAY', 394, 460);
      ctx.globalAlpha = 1;
    } else if (game.phase === 'gameover') {
      ctx.fillStyle = 'rgba(3, 13, 26, 0.78)';
      ctx.fillRect(62, 34, 664, 666);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
      ctx.fillText('GAME OVER', 394, 300);
      ctx.fillStyle = PALETTE.lantern;
      ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
      ctx.fillText(`SCORE  ${game.score.toLocaleString('en-US')}`, 394, 352);
      if (game.isNewHigh) {
        ctx.fillStyle = '#ffe9a8';
        ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
        ctx.fillText('★ NEW HIGH SCORE ★', 394, 392);
      }
      ctx.fillStyle = PALETTE.text;
      ctx.font = '17px "Trebuchet MS", sans-serif';
      ctx.fillText(`Best: ${game.highScore.toLocaleString('en-US')}   •   Ramp hits: ${game.rampHits}`, 394, 432);
      ctx.fillStyle = PALETTE.lanternHot;
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      ctx.fillText('PRESS R OR ENTER TO PLAY AGAIN', 394, 480);
    } else if (game.phase === 'paused') {
      ctx.fillStyle = 'rgba(3, 13, 26, 0.6)';
      ctx.fillRect(62, 34, 664, 666);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px "Trebuchet MS", sans-serif';
      ctx.fillText('PAUSED', 394, 360);
    }
    ctx.restore();
  }
}
