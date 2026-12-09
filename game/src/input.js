// Harbor Lights Pinball — player input.
// One clear job: turn keyboard, mouse and touch into game actions
// (left flipper, right flipper, plunger hold/release, start/restart).
// The game logic never reads the DOM directly; it reads this state.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.leftFlipper = false;
    this.rightFlipper = false;
    this.plungerHeld = false;
    // Callbacks the game wires up.
    this.onStart = null; // Enter / tap to start or restart
    this.onPlungerRelease = null;
    this.onPlungerStart = null;
    this.onPause = null;
    this.mutedToggle = null;
    this._bindKeyboard();
    this._bindPointer();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) {
        if (e.code === 'ArrowDown' || e.code === 'Space') e.preventDefault();
        return;
      }
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyZ':
          this.leftFlipper = true;
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'KeyM':
        case 'Slash':
          this.rightFlipper = true;
          e.preventDefault();
          break;
        case 'ArrowDown':
        case 'Space':
          this.plungerHeld = true;
          if (this.onPlungerStart) this.onPlungerStart();
          e.preventDefault();
          break;
        case 'Enter':
          if (this.onStart) this.onStart();
          break;
        case 'KeyP':
          if (this.onPause) this.onPause();
          break;
        case 'KeyR':
          if (this.onStart) this.onStart();
          break;
        case 'KeyX':
          if (this.mutedToggle) this.mutedToggle();
          break;
        default:
          break;
      }
    });
    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyZ':
          this.leftFlipper = false;
          break;
        case 'ArrowRight':
        case 'KeyM':
        case 'Slash':
          this.rightFlipper = false;
          break;
        case 'ArrowDown':
        case 'Space':
          this.plungerHeld = false;
          if (this.onPlungerRelease) this.onPlungerRelease();
          break;
        default:
          break;
      }
    });
    window.addEventListener('blur', () => {
      this.leftFlipper = false;
      this.rightFlipper = false;
      if (this.plungerHeld) {
        this.plungerHeld = false;
        if (this.onPlungerRelease) this.onPlungerRelease();
      }
    });
  }

  _bindPointer() {
    const pos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
        y: (e.clientY - rect.top) * (this.canvas.height / rect.height),
      };
    };
    // Pointer down: left half = left flipper, right half = right flipper,
    // plunger lane = hold the plunger. Works for mouse and touch alike.
    this.canvas.addEventListener('pointerdown', (e) => {
      const p = pos(e);
      e.preventDefault();
      if (p.x > 660 && p.y > 480) {
        // Plunger zone (bottom of the lane).
        this.plungerHeld = true;
        if (this.onPlungerStart) this.onPlungerStart();
        return;
      }
      if (p.x < 640) this.leftFlipper = true;
      else this.rightFlipper = true;
      if (this.onStart) this.onStart();
    });
    const release = (e) => {
      const p = pos(e);
      if (p.x > 660 && p.y > 480 && this.plungerHeld) {
        this.plungerHeld = false;
        if (this.onPlungerRelease) this.onPlungerRelease();
        return;
      }
      if (p.x < 640) this.leftFlipper = false;
      else this.rightFlipper = false;
    };
    this.canvas.addEventListener('pointerup', release);
    this.canvas.addEventListener('pointercancel', () => {
      this.leftFlipper = false;
      this.rightFlipper = false;
      if (this.plungerHeld) {
        this.plungerHeld = false;
        if (this.onPlungerRelease) this.onPlungerRelease();
      }
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
