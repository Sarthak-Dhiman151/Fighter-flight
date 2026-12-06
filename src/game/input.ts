// Unified input: keyboard (desktop) + virtual joystick (mobile)
// The joystick reports a normalized direction vector in screen space.

export interface JoystickState {
  active: boolean;
  dx: number;   // -1..1
  dy: number;   // -1..1
  mag: number;  // 0..1 magnitude
}

class InputManager {
  keys = new Set<string>();
  joystick: JoystickState = { active: false, dx: 0, dy: 0, mag: 0 };
  boostHeld = false;
  touchLeft = false;
  touchRight = false;
  abilityQueued = false;
  flareQueued = false;
  private pauseQueued = false;

  private keydown = (e: KeyboardEvent) => {
    // Prevent page scroll on arrows/space
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) this.keys.add(e.code);
    if (!e.repeat && e.code === 'KeyE') this.abilityQueued = true;
    if (!e.repeat && (e.code === 'KeyF' || e.code === 'KeyX')) this.flareQueued = true;
    if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) this.pauseQueued = true;
  };

  private keyup = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private blur = () => {
    this.keys.clear();
    this.clearTouchControls();
    this.flareQueued = false;
    this.pauseQueued = false;
  };

  attach() {
    window.addEventListener('keydown', this.keydown);
    window.addEventListener('keyup', this.keyup);
    window.addEventListener('blur', this.blur);
  }

  detach() {
    window.removeEventListener('keydown', this.keydown);
    window.removeEventListener('keyup', this.keyup);
    window.removeEventListener('blur', this.blur);
    this.keys.clear();
    this.clearTouchControls();
  }

  clearTouchControls() {
    this.boostHeld = false;
    this.touchLeft = false;
    this.touchRight = false;
    this.clearJoystick();
  }

  /** Update joystick from a drag vector (already in px). deadzone in px. */
  setJoystick(active: boolean, rawDx: number, rawDy: number, deadzone = 12, maxRadius = 64) {
    this.joystick.active = active;
    const mag = Math.hypot(rawDx, rawDy);
    if (mag < deadzone) {
      this.joystick.dx = 0;
      this.joystick.dy = 0;
      this.joystick.mag = 0;
      return;
    }
    const clamped = Math.min(mag, maxRadius);
    const scale = clamped / maxRadius;
    this.joystick.dx = (rawDx / mag) * scale;
    this.joystick.dy = (rawDy / mag) * scale;
    this.joystick.mag = scale;
  }

  clearJoystick() {
    this.joystick.active = false;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
    this.joystick.mag = 0;
  }

  consumeAbility() {
    const q = this.abilityQueued;
    this.abilityQueued = false;
    return q;
  }

  consumePause() {
    const queued = this.pauseQueued;
    this.pauseQueued = false;
    return queued;
  }

  consumeFlare() {
    const queued = this.flareQueued;
    this.flareQueued = false;
    return queued;
  }

  get left(): boolean {
    return this.touchLeft || this.keys.has('KeyA') || this.keys.has('ArrowLeft');
  }
  get right(): boolean {
    return this.touchRight || this.keys.has('KeyD') || this.keys.has('ArrowRight');
  }
  get brake(): boolean {
    return this.keys.has('KeyS') || this.keys.has('ArrowDown');
  }
  get boost(): boolean {
    return this.boostHeld || this.keys.has('Space') || this.keys.has('KeyW') || this.keys.has('ArrowUp');
  }
}

export const input = new InputManager();
