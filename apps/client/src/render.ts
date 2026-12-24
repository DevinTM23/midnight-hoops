import { BOARD, COURT, greenZone, inGreen, HOOP, MID, passTarget, previewPass, reboundHero, type PlayState } from '@midnight-hoops/sim';
import { box, digits, disc, ring, stroke } from './pixels.ts';
import { sprite, type Kit, type Pose, type Look } from './sprites.ts';
import { EXTRAS } from './looks.ts';
import { MIDNIGHT, paint, type Floor } from './floors.ts';

/** Pixels per metre: along the court, across it (squashed for the side-on view), and up. */
export const PX = 17;
export const PY = 12;
const PZ = 8.5, MARGIN = 56, GRAB_PX = 36;
const W = Math.round(COURT.length * PX), H = Math.round(COURT.width * PY);

/** Drawing pixels to a unit. Every one of them is shown as a block of whole screen pixels, so edges stay sharp. */
const D = 1.6;
/** The empty court and the crowd, drawn once. */
export function drawCourt(floor: Floor): HTMLCanvasElement {
  const c = document.createElement('canvas'), M = Math.round(MARGIN * D), w = Math.round(W * D), h = Math.round(H * D), full = [w + M * 2, h + M * 2] as const;
  [c.width, c.height] = full;
  const g = c.getContext('2d')!;
  g.fillStyle = '#100e26'; g.fillRect(0, 0, ...full);
  // The crowd stays dim, so that the players stand out.
  const own = floor.key ?? floor.ends ?? floor.ink, coats = [own, own, floor.words, '#2a3566', '#46507e', '#8a93b8', '#d8dbe8'];
  for (let y = 2, r = 0; y < full[1]; y += 11, r++) for (let x = r % 2 ? 1 : 6; x < full[0]; x += 11) {
    const n = Math.imul(x * 73 + y * 151, 2654435761) >>> 0;
    g.fillStyle = coats[(n >>> 5) % coats.length]!; g.fillRect(x, y + 4, 8, 6); g.fillStyle = ['#e8b88f', '#a86f45', '#cf9565', '#7a4a2c'][n % 4]!; g.fillRect(x + 2, y, 4, 4);
  }
  g.fillStyle = 'rgba(12,10,32,.58)'; g.fillRect(0, 0, ...full);
  g.translate(M, M);
  const px = PX * D, py = PY * D;
  const eo = 32 / px, so = 19 / py; g.fillStyle = '#0c0a20'; g.fillRect(-35, -22, w + 70, h + 44);
  const at = (n: number, k: number) => Math.round(n * k);
  paint({ g, kx: px, ky: py, endOut: eo, sideOut: so, board: [2.75, 0.36], grainOf: (i) => (Math.imul(Math.imul(i + 11, 2654435761) ^ (i << 7), 1597334677) >>> 16 & 1023) / 1024,
    rect(x, y, rw, rh, color) { g.fillStyle = color; const x0 = at(x, px), y0 = at(y, py); g.fillRect(x0, y0, Math.max(rw < 0.1 ? 2 : 1, at(x + rw, px) - x0), Math.max(rh < 0.1 ? 2 : 1, at(y + rh, py) - y0)); },
    disc(x, y, r, color) { g.fillStyle = color; disc(g, x * px, y * py, r * px, r * py); }, arc(x, y, r, color, from = 0, to = Math.PI * 2, thick = 1) { g.fillStyle = color; ring(g, x * px, y * py, r * px, r * py, Math.round(2 * Math.min(1.5, thick)), from, to); },
    text(words, x, y, tall, wide, color, turn = 0) {
      // Letters are drawn apart and hardened, so they stay as crisp as the rest
      const n = document.createElement('canvas'), q = n.getContext('2d')!, kx = turn ? py : px, ky = turn ? px : py; q.font = `900 ${Math.round(tall * ky * 1.12)}px system-ui, sans-serif`; const s = Math.min(1.15, (wide * kx) / q.measureText(words).width), tw = Math.ceil(q.measureText(words).width * s) + 4, th = Math.ceil(tall * ky * 1.4);
      n.width = turn ? th : tw; n.height = turn ? tw : th; q.translate(n.width / 2, n.height / 2); q.rotate((turn * Math.PI) / 2); q.scale(s, 1); q.font = `900 ${Math.round(tall * ky * 1.12)}px system-ui, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = color; q.fillText(words, 0, 1);
      const d = q.getImageData(0, 0, n.width, n.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i]! > 120 ? 255 : 0; q.putImageData(d, 0, 0); g.drawImage(n, Math.round(x * px - n.width / 2), Math.round(y * py - n.height / 2));
    } }, floor);
  return c;
}
const p0 = (p: { slot: number; style: number; since: number }) => ({ ...p, t: (performance.now() - p.since) / 1000 });
export class Renderer {
  /** Everything is drawn small on `sheet`, then enlarged by a whole number onto the screen. */
  private sheet = document.createElement('canvas'); private g = this.sheet.getContext('2d')!; private screen: CanvasRenderingContext2D; private zoom = 1;
  private court = drawCourt(MIDNIGHT); private floor = MIDNIGHT;
  /** Lays the floor of whoever is at home. */
  lay(floor: Floor) { if (floor !== this.floor) { this.floor = floor; this.court = drawCourt(floor); } }
  showCircles = true;
  private shake = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Where the pull-back is, relative to the player, in screen pixels. */
  pull: { x: number; y: number } | null = null;
  private scale = 1; private ox = 0; private oy = 0; private camX = 0; private camY = 0; private fresh = true;
  /** Screen pixels hidden by the scoreboard, at its tallest. */
  private top = 0;
  constructor(private canvas: HTMLCanvasElement) { this.screen = canvas.getContext('2d')!; this.resize(); }

  resize() { this.top = 0;
    const dpr = devicePixelRatio || 1, w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    // Whole screen pixels to each drawn one; the floor keeps players readable on upright phones.
    this.zoom = Math.max(1, Math.round((Math.max(1.8, Math.min(innerWidth / 315, innerHeight / 196)) * dpr) / D - 0.2));
    this.scale = (this.zoom * D) / dpr;
    this.sheet.width = Math.ceil(w / this.zoom); this.sheet.height = Math.ceil(h / this.zoom);
    this.canvas.width = w; this.canvas.height = h; this.canvas.style.width = `${w / dpr}px`; this.canvas.style.height = `${h / dpr}px`;
    this.screen.imageSmoothingEnabled = false; this.g.imageSmoothingEnabled = false; this.fresh = true;
  }
  /** Whoever just hit a three, which of the celebrations it is, and when it began. */
  party: { slot: number; style: number; since: number } | null = null;
  /** Shirt numbers and looks, yours first, in position order. */
  numbers: [readonly string[], readonly string[]] = [['1', '3', '7', '21', '34'], ['2', '5', '11', '24', '50']]; people: [readonly Look[], readonly Look[]] = [EXTRAS.slice(0, 5), EXTRAS.slice(5)];
  /** Where somebody's feet are on the screen. */
  spot(p: { x: number; y: number }, mirror: boolean) { return { x: (this.ox + (mirror ? COURT.length - p.x : p.x) * PX) * this.scale, y: (this.oy + p.y * PY + 5) * this.scale }; }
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
    const { g } = this, w = this.sheet.width / D, h = this.sheet.height / D, b = s.ball, e = s.event, ago = e ? s.tick - e.tick : 99;
    const limit = (v: number, view: number, world: number) => (view > world + 2 * MARGIN ? (world - view) / 2 : Math.min(world + MARGIN - view, Math.max(-MARGIN, v)));
    const ease = this.fresh ? 1 : 0.07;
    this.fresh = false;
    this.camX += (limit((mirror ? COURT.length - Math.min(b.x + 3.2, HOOP.x - 2) : Math.min(b.x + 3.2, HOOP.x - 2)) * PX - w * 0.5, w, W) - this.camX) * ease; 
    // Up and down: keep the court clear of the scoreboard, and stand still when all of it fits below.
    this.top = Math.max(this.top, document.getElementById('hud')?.getBoundingClientRect().bottom ?? 0);
    const hud = this.top / this.scale, room = h - hud - H;
    this.camY += ((h > H + 2 * MARGIN ? (H - h) / 2 : room >= 6 ? -(hud + room / 2) : Math.min(H + 14 - h, Math.max(-hud - 16, (b.y * 0.6 + MID * 0.4) * PY - h * 0.54))) - this.camY) * ease;
    const jolt = this.shake && e && ago < 12 && ['dunk', 'block', 'power'].includes(e.kind) ? Math.ceil((12 - ago) / 4) : 0;
    const snap = (v: number) => Math.round(v * D) / D, ox = this.ox = snap(-this.camX) + (ago % 2 ? jolt : -jolt), oy = this.oy = snap(-this.camY) + (ago % 4 < 2 ? jolt : 0);
    const flat = (m: number) => ox + m * PX, X = (m: number) => flat(mirror ? COURT.length - m : m), Y = (m: number) => oy + m * PY, Z = (m: number) => m * PZ;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#100e26'; g.fillRect(0, 0, this.sheet.width, this.sheet.height); g.drawImage(this.court, Math.round((ox - MARGIN) * D), Math.round((oy - MARGIN) * D));
    /** An oval on the floor or in the air, from court units. */
    const oval = (x: number, y: number, rx: number, ry: number) => disc(g, x * D, y * D, rx * D, ry * D), hoop = (x: number, y: number, rx: number, ry: number, wide = 1) => ring(g, x * D, y * D, rx * D, ry * D, wide), block = (x: number, y: number, bw: number, bh: number) => box(g, x * D, y * D, bw * D, bh * D);

    // Pass circles and the aim line
    const holder = b.state === 'held' ? s.players[b.owner] : undefined, target = s.aim ? passTarget(s, s.aim.x, s.aim.y) : b.target;
    if (this.showCircles && s.assist > 0) for (const p of s.players) if (p.team === 0 && p.id !== b.owner && (s.aim || p.id === target)) {
      const on = p.id === target; g.fillStyle = on ? '#fff36b' : '#8a5a20';
      hoop(X(p.x), Y(p.y), s.assist * PX, s.assist * PY, on ? 2 : 1);
    }
    const line = s.aim && previewPass(s, s.aim.x, s.aim.y);
    if (line) for (let i = 1; i <= 10; i++) { g.fillStyle = '#10183f'; const q = i / 10, dot = i === 10 ? 2.2 : 1.1; oval(X(b.x + (line.x - b.x) * q), Y(b.y + (line.y - b.y) * q), dot, dot); }
    if (holder && !s.outcome && this.pull) {
      const cx = X(holder.x), cy = Y(holder.y) - 7, dx = this.pull.x / this.scale, dy = this.pull.y / this.scale, n = Math.max(2, Math.round(Math.hypot(dx, dy) / 4));
      for (const [color, size, off] of [['#10183f', 3, 1], ['#ffd23f', 1, 0]] as const) { g.fillStyle = color; for (let i = 1; i <= n; i++) block(cx + (dx * i) / n - off, cy + (dy * i) / n - off, size, size); }
    }

    g.fillStyle = 'rgba(70,35,10,.35)';
    for (const p of s.players) { const small = Math.min(0.5, p.z * 0.4); oval(X(p.x), Y(p.y), 6.5 * (1 - small), 2.2 * (1 - small)); }
    if (b.state !== 'held') { oval(X(b.x), Y(b.y), 2.6, 1); }

    const hero = b.state === 'loose' && !s.outcome ? reboundHero(s, s.guard ? 1 : 0) : s.guard && !s.outcome ? s.players[s.guard.me] : null;
    // A ring on the floor under whoever you control
    const mine = s.guard ? hero : holder && !mirror ? holder : hero;
    if (mine && !s.outcome) { g.fillStyle = '#10183f'; hoop(X(mine.x), Y(mine.y), 9.4, 4.2, 3); g.fillStyle = '#ffd23f'; hoop(X(mine.x), Y(mine.y), 9.4, 4.2); }
    const joy = this.party && p0(this.party), hops = joy ? Math.abs(Math.sin(joy.t * (joy.style === 1 ? 9 : 6.5))) : 0;
    const things: { y: number; draw: () => void }[] = s.players.map((p) => ({ y: p.y, draw: () => {
      const speed = Math.hypot(p.vx, p.vy), step = Math.floor(s.time * 6 + p.id * 0.7) % 2 === 0, has = p === holder;
      let pose: Pose, flip = p.team === 0 ? p.vx < -1.5 && !has : p.vx < 1.8, high = Z(p.z);
      if (p.stun > 0.55 && p.z <= 0 && p.id !== s.guard?.me) pose = 'down';
      else if (has && s.finish) pose = s.finish.t > 0.35 ? 'reach' : 'hold';
      else if (has && s.meter) pose = s.meter.t > 0.4 ? 'up' : 'hold';
      else if (p.z > 0.05) { pose = 'up'; if (p.team === 0 && s.shot?.by === p.id && s.shot.kind !== 'jumper') pose = 'reach'; }
      else if (s.shot?.by === p.id && b.state === 'shot' && b.age < 0.35) pose = 'up';
      else if (has) pose = speed < 0.7 ? 'ball' : step ? 'ballA' : 'ballB';
      else if (p.team === 1 && holder && p.slot === holder.slot && speed < 2.1) pose = 'guard';
      else pose = speed < 0.7 ? 'stand' : step ? 'runA' : 'runB';
      if (has && s.move?.kind === 'fake') pose = 'up';
      if (has && s.move?.kind === 'spin') flip = Math.floor(s.move.left * 13) % 2 === 0;
      if (has && (s.meter || s.finish)) flip = false;
      if (mirror) flip = !flip;
      if (joy && p.team === 0 && p.slot === joy.slot) {
        // Jumps with an arm up, shimmies, or spins round
        high = joy.style === 1 ? hops * 1.5 : hops * 6; const beat = Math.floor(joy.t * 7) % 2 === 0;
        pose = joy.style === 0 ? 'up' : joy.style === 1 ? (beat ? 'guard' : 'reach') : hops > 0.35 ? 'up' : 'stand'; if (joy.style !== 0) flip = beat;
      }
      const whose = (p.team === 0) === mirror ? 1 : 0, img = sprite(p.team === 0 ? attack : defense, this.people[whose]![p.slot]!, pose, flip, this.numbers[whose]![p.slot]!), x = Math.round(X(p.x) * D - img.width / 2), y = Math.round((Y(p.y) - high) * D) - img.height + 4;
      // An ability lights up whoever uses it: gold sparks that rise round them
      const lit = s.gift && s.gift.by === p.id ? (s.tick - s.gift.tick) / 60 : 9;
      if (lit < 1.1) for (let i = 0; i < 16; i++) { const a = i * 2.4 + lit * 5, up = ((lit * 1.6 + i / 16) % 1) * 46; g.fillStyle = ['#ffd23f', '#ffffff', '#ff7a3a'][i % 3]!; g.fillRect(Math.round(X(p.x) * D + Math.cos(a) * 17), Math.round(Y(p.y) * D - up - Z(p.z) * D), 3, 3); }
      // Drives leave a trail.
      if (has && (s.move?.kind === 'drive' || s.move?.kind === 'power' || s.move?.kind === 'spin' || s.finish?.special)) for (let i = 3; i > 0; i--) { g.globalAlpha = 0.4 - i * 0.1; g.drawImage(img, Math.round(x - p.vx * i * (mirror ? -1.3 : 1.3)), Math.round(y - p.vy * i)); g.globalAlpha = 1; }
      g.drawImage(img, x, y);
      if ((has && !s.guard) || p === hero) { const ax = Math.round(X(p.x) * D), ay = y - (has && (s.meter || s.finish) ? 13 : 8); g.fillStyle = '#10183f'; for (let i = 0; i < 7; i++) g.fillRect(ax - 7 + i, ay - 1 + i, 15 - i * 2, 2); g.fillStyle = '#ffd23f'; for (let i = 0; i < 5; i++) g.fillRect(ax - 5 + i, ay + i, 11 - i * 2, 1); }
    } }));
    const ball = () => {
      const bounce = holder && !s.meter && !s.finish && !s.outcome ? Math.abs(Math.sin(s.time * 7)) * 0.85 + 0.12 : b.z, x = X(b.x) + (holder && !s.meter && !s.finish ? (mirror ? -2 : 2) : 0), y = Y(b.y) - Z(bounce) - (holder ? 1 : 0);
      const bx = Math.round(x * D), by = Math.round((y - 1.5) * D);
      g.fillStyle = '#4a1c08'; disc(g, bx, by, 5, 5); g.fillStyle = '#f0822c'; disc(g, bx, by, 4, 4); g.fillStyle = '#4a1c08'; g.fillRect(bx - 4, by, 9, 1); g.fillRect(bx, by - 4, 1, 9); g.fillStyle = '#ffc089'; g.fillRect(bx - 2, by - 3, 2, 2);
    };
    const above = b.state !== 'net' && b.z > HOOP.z - 0.1;
    if (!above) things.push({ y: b.state === 'net' ? MID + 0.05 : b.y + 0.03, draw: ball });
    things.push({ y: MID + 0.1, draw: () => this.hoop(flat, Y, Z, mirror ? -1 : 1, b.state === 'net') });
    this.hoop(flat, Y, Z, mirror ? 1 : -1, false);
    things.sort((m, n) => m.y - n.y).forEach((t) => t.draw());
    if (above) ball();

    if (holder && s.meter && !mirror) {
      // The meter: let go while the bar is in the green
      const z = greenZone(s, holder), full = 40, x = X(holder.x) - 19, y = Y(holder.y) + 4, t = Math.min(1, s.meter.t), inside = inGreen(s, holder, t);
      g.fillStyle = '#10183f'; block(x - 2, y - full - 2, 9, full + 4); g.fillStyle = '#46507e'; block(x, y - full, 5, full);
      const a = Math.round(z.from * full), c = Math.max(a + 2, Math.round(z.to * full));
      g.fillStyle = '#ffffff'; block(x, y - Math.round(t * full), 5, Math.round(t * full));
      g.fillStyle = inside ? '#8dff7a' : '#2fbf4a'; block(x, y - c, 5, c - a);
      g.fillStyle = inside ? '#ffffff' : '#ffd23f'; block(x - 2, y - Math.round(t * full) - 1, 9, 2);
    }
    if (e && ago < 14 && ['dunk', 'swish', 'power', 'crossed', 'block', 'steal', 'spun', 'faked'].includes(e.kind)) {
      const r = 3 + ago * (e.kind === 'dunk' ? 1.8 : 0.9), high = e.kind === 'dunk' || e.kind === 'swish' ? Z(HOOP.z) : 8;
      g.fillStyle = e.kind === 'dunk' ? '#ffffff' : '#ffd23f'; for (let i = 0; i < 10; i++) { const q = (i / 10) * Math.PI * 2; block(X(e.x) + Math.cos(q) * r, Y(e.y) - high + Math.sin(q) * r, 2, 2); }
    }
    if (joy) {
      const p = s.players[joy.slot]!, cx = Math.round(X(p.x) * D), feet = Math.round(Y(p.y) * D), rise = Math.round(Math.min(1, joy.t * 4) * 12), top = feet - 46 - rise;
      for (let i = 0; i < 26; i++) { const a = i * 2.4, v = 26 + (i * 37) % 34, x = cx + Math.cos(a) * v * joy.t * 1.3, y = feet - 26 - (30 + (i * 53) % 34) * joy.t * 1.6 + 62 * joy.t * joy.t; if (y < feet && joy.t < 1.6) { g.fillStyle = [attack.shirt, attack.shade, '#ffd23f', '#ffffff'][i % 4]!; g.fillRect(Math.round(x), Math.round(y), 2, 2); } }
      g.fillStyle = '#10183f'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 2]] as const) digits(g, '3', cx + dx, top + dy, 3); g.fillStyle = Math.floor(joy.t * 8) % 2 ? '#ffffff' : '#ffd23f'; digits(g, '3', cx, top, 3);
    }
    this.screen.imageSmoothingEnabled = false; this.screen.drawImage(this.sheet, 0, 0, this.sheet.width * this.zoom, this.sheet.height * this.zoom);
  }

  /** `side` is 1 for the hoop on the right. */
  private hoop(X: (m: number) => number, Y: (m: number) => number, Z: (m: number) => number, side: 1 | -1, swish: boolean) {
    const g = this.g, at = (x: number) => (side > 0 ? x : COURT.length - x), bx = Math.round(X(at(BOARD.x)) * D), hx = Math.round(X(at(HOOP.x)) * D), base = Math.round(X(at(COURT.length + 0.9)) * D), up = (m: number) => Math.round((Y(MID) - Z(m)) * D), floor = up(0);
    // Stand and arm
    g.fillStyle = '#2a2f4a'; g.fillRect(base - 3, up(3.3), 7, floor - up(3.3)); g.fillRect(Math.min(base, bx), up(3.4), Math.abs(base - bx), 5); g.fillStyle = this.floor.key ?? this.floor.ends ?? this.floor.ink; g.fillRect(base - 5, up(1.6), 11, floor - up(1.6));
    const top = Math.round((Y(MID - BOARD.halfWidth) - Z(BOARD.top)) * D), bottom = Math.round((Y(MID + BOARD.halfWidth) - Z(BOARD.bottom)) * D);
    g.fillStyle = '#10183f'; g.fillRect(bx - 2, top - 2, 7, bottom - top + 4); g.fillStyle = '#e8f2ff'; g.fillRect(bx, top, 3, bottom - top);
    // Net, then the rim over it
    const y = up(HOOP.z), sway = swish ? Math.round(Math.sin(performance.now() / 45) * 2) : 0;
    g.fillStyle = '#ffffff';
    for (let i = 0; i <= 4; i++) stroke(g, hx - 8 + i * 4, y, hx - 4 + i * 2 + sway, y + 14);
    for (const k of [0.4, 0.75]) stroke(g, hx - 8 + 4 * k + sway * k, y + 14 * k, hx + 8 - 4 * k + sway * k, y + 14 * k);
    g.fillStyle = '#ff5a1f'; ring(g, hx, y, 8, 3, 2); g.fillRect(Math.min(hx + side * 8, bx), y, Math.abs(bx - hx - side * 8), 2);
  }
}
