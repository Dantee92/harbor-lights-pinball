// Harbor Lights Pinball — synthesized sound effects.
// One clear job: every sound the game makes, built with WebAudio only.
// No audio files, no network: each effect is an oscillator + envelope.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.bumpCount = 0;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.35;
        this.master.connect(this.ctx.destination);
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, duration, type, volume, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + duration);
    gain.gain.setValueAtTime(volume || 0.5, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  noiseBurst(duration, volume, lowpass) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.4, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  // Named effects, one per game event.
  flipper() { this.noiseBurst(0.05, 0.25, 2400); this.tone(190, 0.06, 'square', 0.12, 320); }
  bumper() {
    this.bumpCount++;
    const base = 340 + (this.bumpCount % 4) * 70;
    this.tone(base, 0.12, 'sine', 0.55, base * 1.8);
    this.tone(base * 2, 0.08, 'triangle', 0.2);
  }
  sling() { this.tone(520, 0.07, 'square', 0.3, 260); }
  rollover() { this.tone(880, 0.1, 'sine', 0.4, 1320); }
  lane() { this.tone(660, 0.09, 'triangle', 0.35, 990); }
  ramp() {
    this.tone(440, 0.5, 'sine', 0.4, 1760);
    this.tone(660, 0.4, 'triangle', 0.25, 1980);
  }
  skillShot() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'sine', 0.4), i * 70));
  }
  lock() { this.tone(392, 0.15, 'sine', 0.45); setTimeout(() => this.tone(587, 0.25, 'sine', 0.45), 120); }
  multiball() {
    [392, 523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.4), i * 80));
  }
  jackpot() {
    [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'sine', 0.5), i * 90));
    this.noiseBurst(0.3, 0.2, 5000);
  }
  drain() { this.tone(330, 0.5, 'sawtooth', 0.25, 110); }
  ballSave() { this.tone(523, 0.15, 'sine', 0.4); setTimeout(() => this.tone(784, 0.3, 'sine', 0.4), 130); }
  launch() { this.noiseBurst(0.12, 0.3, 1200); this.tone(160, 0.15, 'sine', 0.3, 420); }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'triangle', 0.4), i * 200));
  }
  newHigh() {
    [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, 'sine', 0.45), i * 100));
  }
}
