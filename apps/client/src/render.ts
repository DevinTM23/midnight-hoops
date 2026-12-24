import { ARC, BOARD, COURT, greenZone, HOOP, MID, PAINT, passTarget, previewPass, reboundHero, type PlayState } from '@midnight-hoops/sim';
import { sprite, type Kit, type Pose } from './sprites.ts';

/** Pixels per metre: along the court, across it (squashed for the side-on view), and up. */
export const PX = 17;
export const PY = 12;
const PZ = 8.5, MARGIN = 56, GRAB_PX = 36;
const W = Math.round(COURT.length * PX), H = Math.round(COURT.width * PY);

/** The empty court and the crowd, drawn once. */
function drawCourt(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W + MARGIN * 2; c.height = H + MARGIN * 2;
  const g = c.getContext('2d')!;
  g.fillStyle = '#141230'; g.fillRect(0, 0, c.width, c.height);
  const coats = ['#3b2a8c', '#5a4bb0', '#2a3566', '#c8323c', '#46507e', '#ffd23f', '#8a93b8'];
  for (let y = 2, r = 0; y < c.height; y += 7, r++) for (let x = r % 2 ? 1 : 4; x < c.width; x += 7) {
    const n = Math.imul(x * 73 + y * 151, 2654435761) >>> 0;
    g.fillStyle = ['#e8b88f', '#a86f45', '#cf9565', '#7a4a2c'][n % 4]!; g.fillRect(x + 1, y, 3, 2);
    g.fillStyle = coats[(n >>> 5) % coats.length]!; g.fillRect(x, y + 2, 5, 4);
  }
  g.translate(MARGIN, MARGIN);
  g.fillStyle = '#0c0a20'; g.fillRect(-22, -14, W + 44, H + 28);
  g.fillStyle = '#174f5c'; g.fillRect(-20, -12, W + 40, H + 24);
  // Floorboards
  for (let y = 0, r = 0; y < H; y += 4, r++) for (let x = -((r * 29) % 46); x < W; x += 46) {
    const n = Math.imul(x * 31 + r * 977 + 5, 2654435761) >>> 0, from = Math.max(0, x);
    g.fillStyle = ['#dca45e', '#d69c55', '#e0aa66', '#d39850'][n % 4]!; g.fillRect(from, y, Math.min(W, x + 46) - from, Math.min(4, H - y));
    g.fillStyle = '#c58c47'; g.fillRect(from, y, 1, Math.min(4, H - y));
  }
  const white = '#fff8e6', dot = (x: number, y: number, color = white) => { if (x >= 0 && x < W && y >= 0 && y < H) { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), 1, 1); } };
  const ring = (mx: number, r: number, keep: (x: number, y: number) => boolean = () => true) => { for (let a = 0; a < 900; a++) { const q = (a / 900) * Math.PI * 2, x = mx + Math.cos(q) * r, y = MID + Math.sin(q) * r; if (keep(x, y)) dot(x * PX, y * PY); } };
  for (const side of [1, -1]) {
    const X = (x: number) => (side > 0 ? x : COURT.length - x), left = Math.min(X(PAINT.from), X(COURT.length)) * PX, w = (COURT.length - PAINT.from) * PX, top = Math.round((MID - PAINT.halfWidth) * PY), h = Math.round(PAINT.halfWidth * 2 * PY);
    g.fillStyle = '#1f6f7a'; g.fillRect(Math.round(left), top, Math.round(w), h);
    g.fillStyle = white; g.fillRect(Math.round(left), top, Math.round(w), 1); g.fillRect(Math.round(left), top + h, Math.round(w), 1); g.fillRect(Math.round(X(PAINT.from) * PX), top, 1, h);
    const hx = X(HOOP.x), inward = (x: number) => (side > 0 ? x < hx : x > hx);
    ring(X(PAINT.from), 1.83); ring(hx, 1.22, (x) => inward(x));
    ring(hx, ARC.radius, (x, y) => inward(x) && Math.abs(y - MID) <= ARC.corner);
    const bend = HOOP.x - Math.sqrt(ARC.radius ** 2 - ARC.corner ** 2), a = Math.min(X(bend), X(COURT.length)) * PX, b = (COURT.length - bend) * PX;
    for (const y of [MID - ARC.corner, MID + ARC.corner]) { g.fillStyle = white; g.fillRect(Math.round(a), Math.round(y * PY), Math.round(b), 1); }
  }
  g.fillStyle = white; g.fillRect(Math.round(COURT.half * PX), 0, 1, H); ring(COURT.half, 1.83); ring(COURT.half, 0.61);
  g.fillRect(0, 0, W, 1); g.fillRect(0, H - 1, W, 1); g.fillRect(0, 0, 1, H); g.fillRect(W - 1, 0, 1, H);
  return c;
}

export class Renderer {
  private g: CanvasRenderingContext2D;
  private court = drawCourt();
  showCircles = true;
  private shake = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Where the pull-back is, relative to the player, in screen pixels. */
  pull: { x: number; y: number } | null = null;
  private scale = 1; private ox = 0; private oy = 0; private camX = 0; private camY = 0; private fresh = true;
  constructor(private canvas: HTMLCanvasElement) { this.g = canvas.getContext('2d')!; this.resize(); }

  resize() {
    const w = innerWidth, h = innerHeight, dpr = devicePixelRatio || 1;
    // Whole device pixels keep the art crisp; the floor keeps players readable on upright phones.
    const scale = this.scale = Math.max(1, Math.round(Math.max(1.6, Math.min(w / 330, h / 205)) * dpr)) / dpr;
    this.canvas.width = Math.ceil(w / scale); this.canvas.height = Math.ceil(h / scale);
    this.canvas.style.width = `${this.canvas.width * scale}px`; this.canvas.style.height = `${this.canvas.height * scale}px`;
    this.g.imageSmoothingEnabled = false; this.fresh = true;
  }
  snap() { this.fresh = true; }
  /** The ball handler's centre on screen if the point is inside their circle, with room for a thumb. */
  grab(s: PlayState, x: number, y: number): { x: number; y: number } | undefined {
    const p = s.ball.state === 'held' ? s.players[s.ball.owner] : undefined;
    if (!p) return undefined;
    const at = { x: (this.ox + p.x * PX) * this.scale, y: (this.oy + p.y * PY - 7) * this.scale };
    return Math.hypot(x - at.x, y - at.y) <= GRAB_PX * 1.35 ? at : undefined;
  }

  /** `mirror` turns the court round for the other side's attacks, so your basket is always on the left. */
  draw(s: PlayState, attack: Kit, defense: Kit, mirror = false) {
    const { g, canvas: { width: w, height: h } } = this, b = s.ball, e = s.event, ago = e ? s.tick - e.tick : 99;
    const limit = (v: number, view: number, world: number) => (view > world + 2 * MARGIN ? (world - view) / 2 : Math.min(world + MARGIN - view, Math.max(-MARGIN, v)));
    const ease = this.fresh ? 1 : 0.07;
    this.fresh = false;
    this.camX += (limit((mirror ? COURT.length - Math.min(b.x + 3.2, HOOP.x - 2) : Math.min(b.x + 3.2, HOOP.x - 2)) * PX - w * 0.5, w, W) - this.camX) * ease; this.camY += (limit((b.y * 0.6 + MID * 0.4) * PY - h * 0.54, h, H) - this.camY) * ease;
    const jolt = this.shake && e && ago < 12 && ['dunk', 'block', 'power'].includes(e.kind) ? Math.ceil((12 - ago) / 4) : 0;
    const ox = this.ox = -Math.round(this.camX) + (ago % 2 ? jolt : -jolt), oy = this.oy = -Math.round(this.camY) + (ago % 4 < 2 ? jolt : 0);
    const flat = (m: number) => ox + Math.round(m * PX), X = (m: number) => flat(mirror ? COURT.length - m : m), Y = (m: number) => oy + Math.round(m * PY), Z = (m: number) => Math.round(m * PZ);
    g.fillStyle = '#141230'; g.fillRect(0, 0, w, h); g.drawImage(this.court, ox - MARGIN, oy - MARGIN);

    // Pass circles and the aim line
    const holder = b.state === 'held' ? s.players[b.owner] : undefined, target = s.aim ? passTarget(s, s.aim.x, s.aim.y) : b.target;
    if (this.showCircles && s.assist > 0) for (const p of s.players) if (p.team === 0 && p.id !== b.owner && (s.aim || p.id === target)) {
      const on = p.id === target; g.fillStyle = on ? '#fff36b' : '#8a5a20';
      for (let i = 0; i < 28; i++) { const r = (i / 28) * Math.PI * 2; g.fillRect(X(p.x + Math.cos(r) * s.assist), Y(p.y + Math.sin(r) * s.assist), on ? 2 : 1, on ? 2 : 1); }
    }
    const line = s.aim && previewPass(s, s.aim.x, s.aim.y);
    if (line) for (let i = 1; i <= 10; i++) { g.fillStyle = '#10183f'; const k = i / 10; g.fillRect(X(b.x + (line.x - b.x) * k) - 1, Y(b.y + (line.y - b.y) * k) - 1, i === 10 ? 4 : 2, i === 10 ? 4 : 2); }
    if (holder && !s.outcome && this.pull) {
      const cx = X(holder.x), cy = Y(holder.y) - 7, dx = this.pull.x / this.scale, dy = this.pull.y / this.scale, n = Math.max(2, Math.round(Math.hypot(dx, dy) / 4));
      for (const [color, size, off] of [['#10183f', 3, 1], ['#ffd23f', 1, 0]] as const) { g.fillStyle = color; for (let i = 1; i <= n; i++) g.fillRect(Math.round(cx + (dx * i) / n) - off, Math.round(cy + (dy * i) / n) - off, size, size); }
    }

    g.fillStyle = 'rgba(70,35,10,.35)';
    for (const p of s.players) { const small = Math.min(3, Math.round(p.z * 2)); g.fillRect(X(p.x) - 5 + small, Y(p.y) - 1, 10 - small * 2, 2); }
    if (b.state !== 'held') g.fillRect(X(b.x) - 2, Y(b.y) - 1, 4, 2);

    const hero = b.state === 'loose' && !s.outcome ? reboundHero(s, s.guard ? 1 : 0) : s.guard && !s.outcome ? s.players[s.guard.me] : null;
    const things: { y: number; draw: () => void }[] = s.players.map((p) => ({ y: p.y, draw: () => {
      const speed = Math.hypot(p.vx, p.vy), step = Math.floor(s.time * 8 + p.id * 0.7) % 2 === 0, has = p === holder;
      let pose: Pose, flip = p.team === 0 ? p.vx < -1.5 && !has : p.vx < 1.8, high = Z(p.z);
      if (p.stun > 0.55 && p.z <= 0 && p.id !== s.guard?.me) pose = 'down';
      else if (has && s.finish) pose = s.finish.t > 0.35 ? 'reach' : 'hold';
      else if (has && s.meter) pose = s.meter.t > 0.4 ? 'up' : 'hold';
      else if (p.z > 0.05) { pose = 'up'; if (p.team === 0 && s.shot?.by === p.id && s.shot.kind !== 'jumper') pose = 'reach'; }
      else if (s.shot?.by === p.id && b.state === 'shot' && b.age < 0.35) pose = 'up';
      else if (has) pose = speed < 0.8 ? 'ball' : step ? 'ballA' : 'ballB';
      else if (p.team === 1 && holder && p.slot === holder.slot && speed < 2.6) pose = 'guard';
      else pose = speed < 0.8 ? 'stand' : step ? 'runA' : 'runB';
      if (has && (s.meter || s.finish)) flip = false;
      if (mirror) flip = !flip;
      const img = sprite(p.team === 0 ? attack : defense, p.id % 5 + (mirror === (p.team === 0) ? 5 : 0), pose, flip), x = X(p.x) - 5, y = Y(p.y) - img.height + 1 - high;
      // Drives leave a trail.
      if (has && (s.move?.kind === 'drive' || s.move?.kind === 'power')) for (let i = 3; i > 0; i--) { g.globalAlpha = 0.4 - i * 0.1; g.drawImage(img, Math.round(x - p.vx * i * (mirror ? -0.7 : 0.7)), Math.round(y - p.vy * i * 0.5)); g.globalAlpha = 1; }
      g.drawImage(img, x, y);
      if ((has && !s.guard) || p === hero) { const ax = X(p.x), ay = y - 6; g.fillStyle = has ? '#e0202c' : '#ffd23f'; g.fillRect(ax - 3, ay, 7, 2); g.fillRect(ax - 2, ay + 2, 5, 1); g.fillRect(ax - 1, ay + 3, 3, 1); }
    } }));
    const ball = () => {
      const bounce = holder && !s.meter && !s.finish && !s.outcome ? Math.abs(Math.sin(s.time * 9)) * 0.85 + 0.12 : b.z, x = X(b.x), y = Y(b.y) - Z(bounce);
      g.fillStyle = '#7a3410'; g.fillRect(x - 2, y - 3, 5, 5); g.fillStyle = '#ef7f2a'; g.fillRect(x - 1, y - 3, 3, 5); g.fillRect(x - 2, y - 2, 5, 3); g.fillStyle = '#7a3410'; g.fillRect(x, y - 3, 1, 5); g.fillStyle = '#ffb066'; g.fillRect(x - 1, y - 2, 1, 1);
    };
    const above = b.state !== 'net' && b.z > HOOP.z - 0.1;
    if (!above) things.push({ y: b.state === 'net' ? MID + 0.05 : b.y + 0.03, draw: ball });
    things.push({ y: MID + 0.1, draw: () => this.hoop(flat, Y, Z, mirror ? -1 : 1, b.state === 'net') });
    this.hoop(flat, Y, Z, mirror ? 1 : -1, false);
    things.sort((m, n) => m.y - n.y).forEach((t) => t.draw());
    if (above) ball();

    if (holder && s.meter && !mirror) {
      // The meter: let go while the bar is in the green
      const z = greenZone(s, holder), full = 40, x = X(holder.x) - 17, y = Y(holder.y) + 4, t = Math.min(1, s.meter.t), inside = t >= z.from && t <= z.to;
      g.fillStyle = '#10183f'; g.fillRect(x - 2, y - full - 2, 9, full + 4); g.fillStyle = '#46507e'; g.fillRect(x, y - full, 5, full);
      const a = Math.round(z.from * full), c = Math.max(a + 2, Math.round(z.to * full));
      g.fillStyle = '#ffffff'; g.fillRect(x, y - Math.round(t * full), 5, Math.round(t * full));
      g.fillStyle = inside ? '#8dff7a' : '#2fbf4a'; g.fillRect(x, y - c, 5, c - a);
      g.fillStyle = inside ? '#ffffff' : '#ffd23f'; g.fillRect(x - 2, y - Math.round(t * full) - 1, 9, 2);
    }
    if (e && ago < 14 && ['dunk', 'swish', 'power', 'crossed', 'block', 'steal'].includes(e.kind)) {
      const r = 3 + ago * (e.kind === 'dunk' ? 1.8 : 0.9), high = e.kind === 'dunk' || e.kind === 'swish' ? Z(HOOP.z) : 8;
      g.fillStyle = e.kind === 'dunk' ? '#ffffff' : '#ffd23f'; for (let i = 0; i < 10; i++) { const q = (i / 10) * Math.PI * 2; g.fillRect(Math.round(X(e.x) + Math.cos(q) * r), Math.round(Y(e.y) - high + Math.sin(q) * r), 2, 2); }
    }
  }

  /** `side` is 1 for the hoop on the right. */
  private hoop(X: (m: number) => number, Y: (m: number) => number, Z: (m: number) => number, side: 1 | -1, swish: boolean) {
    const g = this.g, at = (x: number) => (side > 0 ? x : COURT.length - x), bx = X(at(BOARD.x)), hx = X(at(HOOP.x)), base = X(at(COURT.length + 0.9)), my = Y(MID);
    // Stand and arm
    g.fillStyle = '#2a2f4a'; g.fillRect(base - 2, my - Z(3.3), 5, Z(3.3)); g.fillRect(Math.min(base, bx), my - Z(3.4), Math.abs(base - bx), 3); g.fillStyle = '#c8323c'; g.fillRect(base - 3, my - Z(1.6), 7, Z(1.6));
    const top = Y(MID - BOARD.halfWidth) - Z(BOARD.top), bottom = Y(MID + BOARD.halfWidth) - Z(BOARD.bottom);
    g.fillStyle = '#10183f'; g.fillRect(bx - 1, top - 1, 4, bottom - top + 2); g.fillStyle = '#e8f2ff'; g.fillRect(bx, top, 2, bottom - top);
    const y = my - Z(HOOP.z), sway = swish && Math.floor(performance.now() / 70) % 2 ? 1 : 0;
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 4; i++) { g.fillRect(hx - 4 + i + sway, y + 1 + i * 2, 1, 2); g.fillRect(hx + 4 - i + sway, y + 1 + i * 2, 1, 2); g.fillRect(hx - 1 + sway, y + 2 + i * 2, 1, 1); g.fillRect(hx + 2 - (i % 2) + sway, y + 2 + i * 2, 1, 1); }
    g.fillStyle = '#e8501e'; g.fillRect(hx - 4, y - 1, 9, 2); g.fillRect(hx - 3, y - 2, 7, 1); g.fillRect(hx - 3, y + 1, 7, 1); g.fillStyle = '#5a1c08'; g.fillRect(hx - 2, y - 1, 5, 1);
    g.fillStyle = '#e8501e'; g.fillRect(Math.min(hx, bx), y, Math.abs(bx - hx), 1);
  }
}
