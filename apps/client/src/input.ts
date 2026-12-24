/** Turns pointer movement into game actions. Vectors here are in screen directions, length 0 to 1. */
export interface Gesture { action: 'aim' | 'cancel' | 'kick' | 'dodge' | 'gather' | 'release' | 'pass' | 'power' | 'spin' | 'fake' | 'special'; x: number; y: number }

const SWIPE_MS = 150;
const SWIPE_PX = 24;
const FULL_POWER_PX = 110;
/** Pulling back less than this cancels. Power grows from zero at its edge, so short passes are possible. */
const DEAD_ZONE_PX = 8;
const MIN_POWER = 0.05;

export class Gestures {
  /** 1 is normal; higher means less finger travel. */
  aimSensitivity = 1;
  swipeSensitivity = 1;
  private id: number | null = null;
  private sx = 0; private sy = 0; private x = 0; private y = 0; private t = 0;
  private px = 0; private py = 0;
  private aiming = false;
  /** Started on the player, so it is always an aim and never a dodge. */
  private grabbed = false;
  private queue: Gesture[] = [];

  /** `player` is the ball carrier's centre when the press landed in the circle around them. */
  down(id: number, x: number, y: number, t: number, player?: { x: number; y: number }) {
    if (this.id !== null) return;
    this.id = id; this.sx = this.x = x; this.sy = this.y = y; this.t = t; this.aiming = false;
    this.grabbed = player !== undefined;
    if (player) { this.sx = player.x; this.sy = player.y; }
    this.px = x; this.py = y;
  }
  move(id: number, x: number, y: number) {
    if (id === this.id) { this.x = x; this.y = y; }
  }
  up(id: number, x: number, y: number, t: number) {
    if (id !== this.id) return;
    this.x = x; this.y = y; this.id = null;
    const dx = x - this.sx, dy = y - this.sy, d = Math.hypot(dx, dy);
    if (!this.grabbed && !this.aiming && t - this.t < SWIPE_MS) {
      if (d >= SWIPE_PX / this.swipeSensitivity) this.push('dodge', dx / d, dy / d);
    } else if (d < DEAD_ZONE_PX || (!this.aiming && !this.moved())) this.push('cancel');
    else { const v = this.vector(); this.push('kick', v.x, v.y); }
    this.aiming = false;
  }
  cancel() {
    if (this.aiming) this.push('cancel');
    this.id = null; this.aiming = false;
  }
  key(x: number, y: number) { this.push('dodge', x, y); }
  /** A button: start a shot, let it go, pass, or lower a shoulder. Drops any pull in progress so letting go does not pass again. */
  act(action: 'gather' | 'release' | 'pass' | 'power' | 'spin' | 'fake' | 'special') { this.id = null; this.aiming = false; this.push(action); }

  /** Actions since the last call. Call once per frame. */
  poll(t: number): Gesture[] {
    if (this.id !== null && (this.grabbed || t - this.t >= SWIPE_MS)) {
      const far = Math.hypot(this.x - this.sx, this.y - this.sy) >= DEAD_ZONE_PX && (this.aiming || this.moved());
      if (far) { this.aiming = true; const v = this.vector(); this.push('aim', v.x, v.y); }
      else if (this.aiming) { this.push('aim'); }
    }
    return this.queue.splice(0);
  }
  private get fullPower() { return FULL_POWER_PX / this.aimSensitivity; }
  /** How far back the pull is right now, in screen pixels, for drawing. */
  pull(): { x: number; y: number } | null {
    return this.id !== null && this.aiming ? { x: this.x - this.sx, y: this.y - this.sy } : null;
  }
  /** Moved since the press; an off-centre press alone is not an aim. */
  private moved() { return Math.hypot(this.x - this.px, this.y - this.py) >= 4; }
  private vector() {
    const dx = this.sx - this.x, dy = this.sy - this.y, d = Math.hypot(dx, dy);
    const p = Math.min(1, Math.max(MIN_POWER, (d - DEAD_ZONE_PX) / (this.fullPower - DEAD_ZONE_PX)));
    return d === 0 ? { x: 0, y: 0 } : { x: (dx / d) * p, y: (dy / d) * p };
  }
  private push(action: Gesture['action'], x = 0, y = 0) { this.queue.push({ action, x, y }); }
}
