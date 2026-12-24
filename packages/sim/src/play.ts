import type { Ability } from './abilities.ts';
import { moveDefense, moveSupport } from './ai.ts';
import { clamp, confine, COURT, dist, HOOP, isOut, isThree, MID, toHoop } from './court.ts';
import { createRng, nextFloat, range, type Rng } from './rng.ts';
import { contest, finishChance, finishKind, freeChance, greenZone, inGreen, jumperChance, timingOf, type Timing } from './shot.ts';
import { GRAVITY, TICK, TUNE } from './tuning.ts';

/** What somebody is good at, each from 1 to 10. */
export interface Skill { shooting: number; inside: number; passing: number; defense: number; speed: number }
export const flat = (n: number): Skill => ({ shooting: n, inside: n, passing: n, defense: n, speed: n });

/** How a possession ended. `rebound` is a miss the other side picked up, `fouled` a foul on a missed shot, `foul` any other foul, and `missed` a free throw. */
export interface Outcome { type: 'made' | 'rebound' | 'stolen' | 'intercepted' | 'charge' | 'out' | 'clock' | 'fouled' | 'foul' | 'missed' | 'horn'; points: 0 | 1 | 2 | 3; /** Free throws to come. */ free: number; /** The defender who fouled, or -1. */ fouler: number; /** Who scored or lost it. */ by: number; x: number; y: number }
/** Everybody where they already are, when play runs straight on after a steal. In the new attack's ids and direction. */
export interface Carry { players: readonly { x: number; y: number; vx: number; vy: number; stun: number }[]; owner: number }
export interface PlaySetup {
  seed: number;
  /** Five each: point guard, shooting guard, small forward, power forward, center. */
  offense?: readonly Skill[]; defense?: readonly Skill[];
  /** Special abilities of the attackers, then of the defenders. */
  special?: readonly [readonly (Ability | null)[], readonly (Ability | null)[]];
  /** Where the ball starts. */
  x?: number; y?: number;
  /** Pass help radius in metres, 0 (off) to 2.5. */
  assist?: number;
  /** Game speed while aiming a pass, 0.05 to 1. */
  aimSpeed?: number;
  /** A person has the ball, and is a little quicker. */
  quick?: boolean;
  /** A person is on defense, and controls one defender. */
  defend?: boolean;
  /** A break after a steal: most of the defense is still getting back. */
  fast?: boolean;
  shotClock?: number;
  carry?: Carry;
  /** A free throw by the attacker in this slot, with nobody in the way. */
  free?: number;
}
export interface PlayInput { tick: number; action: 'aim' | 'cancel' | 'kick' | 'pass' | 'dodge' | 'power' | 'gather' | 'release' | 'steer' | 'spin' | 'fake' | 'special'; x: number; y: number }

export interface Player {
  /** Attackers are 0 to 4 and defenders 5 to 9, in slot order. */
  id: number; team: 0 | 1; slot: number; skill: Skill; /** Their special ability, and whether it is spent for this possession. */ special: Ability | null; spent: boolean;
  x: number; y: number; vx: number; vy: number;
  /** Height of the feet, for jumps. */
  z: number; vz: number;
  /** Seconds left out of the play. */
  stun: number;
  /** Seconds before another go at a pass or rebound. */
  rest: number;
}
export interface Ball {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  owner: number; /** The teammate a pass is meant for, or -1. */ target: number;
  /** Who passed, shot or last touched it. */ last: number;
  age: number;
  state: 'held' | 'pass' | 'shot' | 'loose' | 'net';
}
export interface ShotTry { by: number; kind: 'jumper' | 'layup' | 'dunk'; points: 1 | 2 | 3; good: boolean; timing: Timing | null; /** 0 open to 1 covered. */ contest: number; blocked: boolean; /** Closest defender, who gets the block. */ foe: number; fouled: boolean; /** Teammate who set it up, or -1. */ from: number }
/** The defender a person controls, who had the ball when they were picked, and seconds until the next try. */
export interface Guard { me: number; owner: number; rest: number }
export type Kind = 'steal' | 'crossed' | 'power' | 'stopped' | 'rebound' | 'block' | 'rim' | 'swish' | 'perfect' | 'early' | 'late' | 'dunk' | 'reach' | 'foul' | 'spun' | 'faked' | 'special' | 'cannot';
export interface PlayState {
  tick: number; time: number; rng: Rng; assist: number; aimSpeed: number; quick: boolean; free: boolean; guard: Guard | null;
  players: Player[]; ball: Ball;
  shotClock: number;
  aim: { x: number; y: number } | null;
  /** Which way a person is walking their player, up to length 1, and whether they have this possession. */
  steer: { x: number; y: number }; steered: boolean;
  move: { kind: 'cross' | 'drive' | 'step' | 'power' | 'spin' | 'fake'; dir: number; left: number } | null;
  /** The jump shot being wound up; `t` runs from 0 to 1. */
  meter: { t: number; /** How closely they were guarded when it started. */ guarded: number; special?: 'deep' | 'fade' | 'hook' } | null;
  /** On the way up for a layup or dunk. */
  finish: { kind: 'layup' | 'dunk'; t: number; x: number; y: number; guarded: number; special?: 'poster' | 'euro' } | null;
  shot: ShotTry | null;
  /** Every shot taken, for the box score. */
  shots: ShotTry[];
  /** Everyone who had the ball, in order, for assists. */
  chain: number[];
  /** When the ball handler got the ball. */
  since: number;
  crossCooldown: number; driveCooldown: number; powerCooldown: number; spinCooldown: number; fakeCooldown: number;
  /** The last ability used: what, by whom and when. */
  gift: { kind: Ability; by: number; tick: number } | null;
  /** The pass in the air cannot be picked off. */
  safe: boolean;
  /** The defender cannot reach in for this long. */
  settle: number;
  /** The player a person sent up for the ball in the air, or -1. */
  leaper: number;
  /** Attackers who won a rebound. */
  boards: number[];
  /** Whoever took it away. */
  taker: number;
  event: { kind: Kind; tick: number; x: number; y: number } | null;
  /** Counts down after a basket, so the ball can be seen dropping through. */
  scored: number | null;
  /** This possession ran straight on from a steal. */
  carried: boolean;
  outcome: Outcome | null;
}

const START: readonly (readonly [number, number])[] = [[0, 0], [3, -4.6], [3.5, 4.8], [7, -3], [8, 2.6]];
const option = (n: number | undefined, fallback: number, lo: number, hi: number) => (n !== undefined && Number.isFinite(n) ? clamp(n, lo, hi) : fallback);
const HAND = 0.45, CARRY = 0.95, RELEASE = 2.35;

export function createPlay(setup: PlaySetup): PlayState {
  const rng = createRng(setup.seed), x0 = option(setup.x, 11, 1, 20), y0 = option(setup.y, MID, 1.5, COURT.width - 1.5), players: Player[] = [];
  const clean = (k: Skill | undefined): Skill => { const out = flat(6); if (k) for (const n of Object.keys(out) as (keyof Skill)[]) out[n] = option(k[n], 6, 1, 10); return out; };
  const add = (team: 0 | 1, slot: number, x: number, y: number, skill: Skill) => { const p: Player = { id: players.length, team, slot, skill, special: setup.special?.[team][slot] ?? null, spent: false, x, y, vx: 0, vy: 0, z: 0, vz: 0, stun: 0, rest: 0 }; confine(p, 0.5); players.push(p); };
  START.forEach(([dx, dy], i) => add(0, i, x0 + dx + (i ? range(rng, -0.8, 0.8) : 0), i ? MID + dy + range(rng, -0.6, 0.6) : y0, clean(setup.offense?.[i])));
  START.forEach(([dx, dy], i) => add(1, i, setup.fast && i > 1 ? x0 - 3 + i : Math.max(x0 + dx + 4, 18 + i), MID + dy * 0.7, clean(setup.defense?.[i])));
  const free = setup.free !== undefined, carry = free ? undefined : setup.carry, at = free ? clamp(Math.trunc(setup.free!), 0, 4) : carry ? clamp(Math.trunc(carry.owner), 0, 4) : 0;
  carry?.players.forEach((q, i) => { const p = players[i]; if (!p) return; Object.assign(p, { x: q.x, y: q.y, vx: q.vx, vy: q.vy, stun: p.team === 0 ? 0 : Math.min(q.stun, 0.6) }); confine(p); });
  if (free) {
    // Shooter at the line, two teammates and three defenders along the lane, everyone else back
    const lane = (p: Player, i: number, side: number) => { p.x = HOOP.x - 0.6 - i * 1.15; p.y = MID + side * 2.8; };
    for (const p of players) { const k = (p.slot - at + 5) % 5; if (p.team === 0) { if (k === 0) { p.x = HOOP.x - TUNE.freeLine; p.y = MID; } else if (k < 3) lane(p, 1, k === 1 ? 1 : -1); else { p.x = 17; p.y = MID + (k === 3 ? 3 : -3); } } else if (k < 2) lane(p, 0, k ? 1 : -1); else if (k === 2) lane(p, 2, 1); else { p.x = 18; p.y = MID + (k === 3 ? 2 : -2); } }
  }
  const shooter = players[at]!;
  return {
    tick: 0, time: 0, rng, assist: option(setup.assist, 1.5, 0, TUNE.assistMax), aimSpeed: option(setup.aimSpeed, 0.25, 0.05, 1), quick: setup.quick ?? false, free, guard: setup.defend && !free ? { me: 5, owner: 0, rest: 0 } : null,
    players, ball: { x: shooter.x + HAND, y: shooter.y, z: CARRY, vx: 0, vy: 0, vz: 0, owner: at, target: -1, last: at, age: 0, state: 'held' },
    shotClock: option(setup.shotClock, TUNE.shotClock, 1, TUNE.shotClock), aim: null, steer: { x: 0, y: 0 }, steered: false, move: null, meter: null, finish: null, shot: null, shots: [], chain: [at], since: 0, crossCooldown: 0, driveCooldown: 0, powerCooldown: 0, spinCooldown: 0, fakeCooldown: 0, gift: null, safe: false, settle: carry ? 1.2 : 0.5, boards: [], leaper: -1, taker: -1, event: null, scored: null, carried: !!carry, outcome: null,
  };
}

const say = (s: PlayState, kind: Kind, at: { x: number; y: number } = s.ball) => { s.event = { kind, tick: s.tick, x: at.x, y: at.y }; };
const end = (s: PlayState, type: Outcome['type'], by: number, points: Outcome['points'] = 0, free = 0, fouler = -1) => { s.aim = null; s.meter = null; s.outcome = { type, points, free, fouler, by, x: clamp(s.ball.x, 0, COURT.length), y: clamp(s.ball.y, 0, COURT.width) }; };
/** The attacker with the ball, when they are free to do something with it. */
export const handler = (s: PlayState): Player | null => (s.ball.state === 'held' && !s.finish ? s.players[s.ball.owner] ?? null : null);
/** The defender closest to somebody. */
export const nearestFoe = (s: PlayState, p: Player): Player => { let best: Player | null = null; for (const d of s.players) if (d.team !== p.team && (!best || dist(d.x, d.y, p.x, p.y) < dist(best.x, best.y, p.x, p.y))) best = d; return best!; };

// ---- Passing
function vector(x: number, y: number) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const cx = clamp(x, -1000, 1000), cy = clamp(y, -1000, 1000), l = Math.sqrt(cx * cx + cy * cy);
  return l > 1 ? { x: cx / l, y: cy / l, power: 1 } : { x: cx, y: cy, power: l };
}
const passPace = (length: number) => TUNE.passSpeed + TUNE.passSpeedRange * clamp((length - TUNE.passMin) / TUNE.passRange, 0, 1);
/** Where somebody will be when a pass reaches them. */
function lead(s: PlayState, p: Player) {
  const d = dist(s.ball.x, s.ball.y, p.x, p.y), t = d / passPace(d), at = { x: p.x + p.vx * t, y: p.y + p.vy * t };
  confine(at, 0.5);
  return at;
}
function findTarget(s: PlayState, v: { x: number; y: number; power: number }) {
  const length = TUNE.passMin + TUNE.passRange * v.power, x = s.ball.x + (v.x / v.power) * length, y = s.ball.y + (v.y / v.power) * length;
  let best: Player | null = null, gap = s.assist;
  for (const p of s.players) if (p.team === 0 && p.id !== s.ball.owner) { const at = lead(s, p), d = Math.min(dist(x, y, p.x, p.y), dist(x, y, at.x, at.y)); if (d < gap) { gap = d; best = p; } }
  return { best, x, y };
}
/** Id of the teammate this aim would find, or -1. */
export function passTarget(s: PlayState, x: number, y: number): number { const v = vector(x, y); return !v || v.power < TUNE.minKick || !handler(s) ? -1 : findTarget(s, v).best?.id ?? -1; }
/** Where an aimed pass would land. */
export function previewPass(s: PlayState, x: number, y: number): { x: number; y: number } | null {
  const v = vector(x, y);
  if (!v || v.power < TUNE.minKick || !handler(s)) return null;
  const t = findTarget(s, v);
  return t.best ? lead(s, t.best) : { x: t.x, y: t.y };
}
/** How open the way to a teammate is, in metres from the closest defender to the line of the pass. */
export function laneTo(s: PlayState, p: { x: number; y: number }): number {
  const b = s.ball, px = p.x - b.x, py = p.y - b.y, l2 = px * px + py * py || 1; let gap = 9;
  for (const d of s.players) if (d.team === 1 && d.stun <= 0) { const t = clamp(((d.x - b.x) * px + (d.y - b.y) * py) / l2, 0, 1); if (t > 0.08) gap = Math.min(gap, dist(d.x, d.y, b.x + px * t, b.y + py * t)); }
  return gap;
}
/** Who a one-button pass goes to: close by, with a clear way there. */
export function openMate(s: PlayState): Player | null {
  const c = handler(s);
  if (!c) return null;
  let best: Player | null = null, top = -99;
  for (const p of s.players) if (p.team === 0 && p.id !== c.id && p.stun <= 0) { const score = Math.min(1.2, laneTo(s, p)) * 6 - dist(p.x, p.y, c.x, c.y) + (1 - contest(s, p)) * 3; if (score > top) { top = score; best = p; } }
  return best;
}
function throwTo(s: PlayState, x: number, y: number, target: number) {
  const b = s.ball, c = s.players[b.owner]!, length = dist(b.x, b.y, x, y) || 1, luck = (nextFloat(s.rng) + nextFloat(s.rng) - 1) * (0.07 - 0.0055 * c.skill.passing), dx = (x - b.x) / length, dy = (y - b.y) / length, pace = passPace(length);
  Object.assign(b, { state: 'pass', owner: -1, target, last: c.id, age: 0, z: 1.35, vx: (dx - dy * luck) * pace, vy: (dy + dx * luck) * pace, vz: (length / pace) * GRAVITY * 0.5 * 0.35 });
  s.aim = null; s.move = null; s.meter = null; s.safe = false;
  for (const p of s.players) p.rest = 0;
}

// ---- Shooting
function gather(s: PlayState, c: Player) {
  const kind = finishKind(s, c);
  s.aim = null;
  if (!kind) { s.move = null; s.meter = { t: 0, guarded: contest(s, c) }; return; }
  // Leaping at the hoop from here; whoever is close now is who they have to beat.
  s.finish = { kind, t: 0, x: c.x, y: c.y, guarded: contest(s, c) }; s.move = null;
}
/** Lets a jump shot go. In the green, a person's shot always goes in and cannot be blocked. Mostly it matters how open they were when they went up; a late hand in the face counts a little. */
function letGo(s: PlayState, c: Player, t: number) { if (s.quick && c.team === 0 && inGreen(s, c, t)) { attempt(s, c, 'jumper', 1, 'perfect', s.free ? 0 : 0.7 * s.meter!.guarded + 0.3 * contest(s, c), true); return; } if (s.free) { attempt(s, c, 'jumper', freeChance(c, t), timingOf(greenZone(s, c), t), 0); return; } const hand = 0.7 * s.meter!.guarded + 0.3 * contest(s, c); attempt(s, c, 'jumper', jumperChance(s, c, t, hand), timingOf(greenZone(s, c, s.meter!.guarded), t), s.meter!.special ? 0.1 : hand, false, !!s.meter!.special); }
function attempt(s: PlayState, c: Player, kind: ShotTry['kind'], chance: number, timing: Timing | null, guarded: number, sure = false, clean = false) {
  const b = s.ball, foe = nearestFoe(s, c), near = dist(foe.x, foe.y, c.x, c.y), points = s.free ? 1 : kind === 'jumper' && isThree(c) ? 3 : 2;
  // A person who left the floor in time can get a hand on it, or a hand on the shooter.
  const me = s.guard ? s.players[s.guard.me]! : null, up = me !== null && me.stun <= 0 && me.z > 0.12 && dist(me.x, me.y, c.x, c.y) < (s.gift?.kind === 'wall' && s.gift.by === me.id ? TUNE.wallAt : TUNE.jumpAt), hard = kind === 'dunk' ? 0.5 : kind === 'jumper' ? 0.7 : 1;
  const wall = up && s.gift?.kind === 'wall' && s.gift.by === me.id, swat = up && nextFloat(s.rng) < (wall ? TUNE.wallWin : 1) * (wall ? 1 : (TUNE.jumpBlock + TUNE.jumpBlockPer * me.skill.defense) * hard * (me.z > 0.45 ? 1 : 0.55));
  const blocked = !sure && !clean && !s.free && (swat || (foe.stun <= 0 && near < TUNE.blockReach && nextFloat(s.rng) < (TUNE.block + TUNE.blockPer * foe.skill.defense) * (kind === 'dunk' ? 0.4 : kind === 'jumper' ? 0.4 : 1))), who = up ? me : foe;
  const fouled = !blocked && !s.free && nextFloat(s.rng) < (kind === 'jumper' ? TUNE.foulJumper : TUNE.foulFinish) * guarded + (up && !wall ? (me.z > 0.45 ? TUNE.jumpFoulGood : TUNE.jumpFoul) * hard : 0);
  const setUp = s.chain.at(-2), from = !s.free && setUp !== undefined && setUp !== c.id && s.time - s.since < 3.2 ? setUp : -1, good = sure || (!blocked && nextFloat(s.rng) < chance - (up ? TUNE.jumpContest : 0));
  s.shot = { by: c.id, kind, points, good, timing, contest: guarded, blocked, foe: who.id, fouled, from };
  s.shots.push(s.shot); s.meter = null; s.finish = null; s.move = null;
  Object.assign(b, { owner: -1, target: -1, last: c.id, age: 0 });
  if (!s.free && near < 2.2 && foe !== me && foe.stun <= 0 && foe.z <= 0) foe.vz = 3.6;
  // Swatted away from everybody who was going for the rebound
  if (blocked) { b.last = who.id; b.state = 'loose'; const dx = c.x - HOOP.x, dy = c.y - HOOP.y, l = Math.sqrt(dx * dx + dy * dy) || 1; b.vx = (dx / l) * range(s.rng, 1, 5) + range(s.rng, -2, 2); b.vy = (dy / l) * range(s.rng, 1, 5) + range(s.rng, -2, 2); b.vz = range(s.rng, 0, 2); say(s, 'block'); return; }
  if (kind === 'dunk') {
    b.x = HOOP.x; b.y = HOOP.y; b.z = HOOP.z + 0.1;
    if (good) { say(s, 'dunk'); drop(s); } else rimOut(s, 1.5);
    return;
  }
  b.z = c.z + RELEASE; b.state = 'shot';
  // A flight that passes exactly through the hoop on the way down. Misses are pulled off it a little.
  const far = dist(b.x, b.y, HOOP.x, HOOP.y), t = kind === 'layup' ? 0.42 : 0.62 + far * 0.06, off = good ? 0 : range(s.rng, 0.16, 0.3), way = nextFloat(s.rng) < 0.5 ? -1 : 1;
  b.vx = (HOOP.x + off * way - b.x) / t; b.vy = (HOOP.y + (good ? 0 : range(s.rng, -0.2, 0.2)) - b.y) / t; b.vz = (HOOP.z - b.z) / t + 0.5 * GRAVITY * t;
  if (timing) say(s, timing, c);
}
/** Through the net: the points count, and the ball drops. */
function drop(s: PlayState) { Object.assign(s.ball, { state: 'net', x: HOOP.x, y: HOOP.y, vx: 0, vy: 0, vz: -1.5 }); s.scored = 0.7; }
function rimOut(s: PlayState, lively = 1) {
  const b = s.ball, far = s.shot ? toHoop(s.players[s.shot.by]!) : 4, push = (1.1 + far * 0.16) * lively;
  Object.assign(b, { state: 'loose', age: 0, z: HOOP.z + 0.12, vx: -range(s.rng, 0.2, 1.5) * push, vy: range(s.rng, -1.25, 1.25) * push, vz: range(s.rng, 1.2, 3.2) });
  for (const p of s.players) p.rest = 0;
  s.shotClock = Math.max(s.shotClock, TUNE.secondClock);
  say(s, 'rim');
  if (s.free) end(s, 'missed', s.shot!.by);
  else if (s.shot?.fouled) { say(s, 'foul'); end(s, 'fouled', s.shot.by, 0, s.shot.points, s.shot.foe); }
}

// ---- What the person or the computer asks for
function steer(s: PlayState, i: PlayInput) { const v = vector(i.x, i.y); s.steer = v ? { x: v.x, y: v.y } : { x: 0, y: 0 }; if (v && v.power > 0) s.steered = true; }
function applyInput(s: PlayState, i: PlayInput) {
  if (i.action === 'steer') { steer(s, i); return; }
  const c = handler(s);
  if (!c) {
    // With the ball in the air off the rim, the closest teammate goes up for it.
    if (i.action === 'power' && s.ball.state === 'loose') { const p = reboundHero(s); if (p && p.stun <= 0) { if (p.z <= 0) p.vz = 4.2; if (s.quick) s.leaper = p.id; } }
    return;
  }
  if (i.action === 'release') { if (s.meter) letGo(s, c, s.meter.t); return; }
  if (s.meter) return;
  if (i.action === 'special') { special(s, c); return; }
  if (s.free) { if (i.action === 'gather') s.meter = { t: 0, guarded: 0 }; return; }
  if (i.action === 'cancel') s.aim = null;
  else if (i.action === 'gather') gather(s, c);
  else if (i.action === 'pass') { const p = openMate(s); if (p) { const at = lead(s, p); throwTo(s, at.x, at.y, p.id); } }
  else if (i.action === 'spin') spin(s, c);
  else if (i.action === 'fake') fake(s, c);
  else if (i.action === 'power') { if (s.powerCooldown <= 0) { s.aim = null; s.powerCooldown = TUNE.powerCooldown; s.move = { kind: 'power', dir: 1, left: TUNE.powerTime }; } }
  else {
    const v = vector(i.x, i.y);
    if (!v) { s.aim = null; return; }
    if (i.action === 'aim') s.aim = { x: v.x, y: v.y };
    else if (i.action === 'kick') { s.aim = null; if (v.power < TUNE.minKick) return; const t = findTarget(s, v), at = t.best ? lead(s, t.best) : t; throwTo(s, at.x, at.y, t.best?.id ?? -1); }
    else if (v.power > 0 && s.move?.kind !== 'power') dodge(s, c, v);
  }
}
function dodge(s: PlayState, c: Player, v: { x: number; y: number }) {
  if (Math.abs(v.y) < Math.abs(v.x)) {
    if (s.driveCooldown > 0) return;
    s.driveCooldown = TUNE.driveCooldown + (v.x > 0 ? TUNE.driveTime : 0);
    s.move = v.x > 0 ? { kind: 'drive', dir: 1, left: TUNE.driveTime } : { kind: 'step', dir: -1, left: TUNE.stepTime };
    return;
  }
  if (s.crossCooldown > 0) return;
  s.crossCooldown = TUNE.crossCooldown; s.move = { kind: 'cross', dir: v.y > 0 ? 1 : -1, left: TUNE.crossTime }; s.settle = Math.max(s.settle, 0.4);
  const d = nearestFoe(s, c);
  if (d.stun <= 0 && dist(d.x, d.y, c.x, c.y) < 2.2 && nextFloat(s.rng) < clamp(TUNE.crossWin + TUNE.crossPer * (c.skill.speed - d.skill.defense), 0.15, 0.85)) { d.stun = TUNE.crossStun; d.vx *= 0.2; d.vy = -s.move.dir * 1.5; say(s, 'crossed', d); }
}
/** Rolls round the defender, on the side with more room or the way the player is being walked. */
function spin(s: PlayState, c: Player) {
  if (s.spinCooldown > 0 || s.move?.kind === 'power') return;
  const d = nearestFoe(s, c), dir = Math.abs(s.steer.y) > 0.3 ? Math.sign(s.steer.y) : Math.abs(d.y - c.y) > 0.15 ? -Math.sign(d.y - c.y) : c.y > MID ? -1 : 1;
  s.aim = null; s.spinCooldown = TUNE.spinCooldown; s.settle = Math.max(s.settle, 0.4); s.move = { kind: 'spin', dir, left: TUNE.spinTime };
  if (d.stun <= 0 && dist(d.x, d.y, c.x, c.y) < 1.9 && nextFloat(s.rng) < clamp(TUNE.spinWin + TUNE.spinPer * ((c.skill.speed + c.skill.inside) / 2 - d.skill.defense), 0.15, 0.85)) { d.stun = TUNE.spinStun; d.vx *= 0.2; d.vy = -dir * 1.8; say(s, 'spun', d); }
}
/** Shows the ball as if to shoot. A defender who believes it leaves the floor. */
function fake(s: PlayState, c: Player) {
  if (s.fakeCooldown > 0 || s.move?.kind === 'power') return;
  s.aim = null; s.fakeCooldown = TUNE.fakeCooldown; s.move = { kind: 'fake', dir: 1, left: TUNE.fakeTime };
  const d = nearestFoe(s, c);
  if (d.stun <= 0 && dist(d.x, d.y, c.x, c.y) < 2.4 && nextFloat(s.rng) < clamp(TUNE.fakeWin + TUNE.fakePer * (c.skill.shooting - d.skill.defense), 0.12, 0.8)) { d.stun = TUNE.fakeStun; d.vz = 3.8; const dx = c.x - d.x, dy = c.y - d.y, l = Math.sqrt(dx * dx + dy * dy) || 1; d.vx = (dx / l) * 2.6 + 0.4; d.vy = (dy / l) * 2.6 + (d.y >= c.y ? 1.4 : -1.4); say(s, 'faked', d); }
}
/** Whether an attacker's ability would work from where they are. */
export function canUse(s: PlayState, c: Player): boolean {
  const far = toHoop(c); if (!c.special || c.spent || s.free || s.meter || s.finish || c.x > HOOP.x + 0.6) return false;
  switch (c.special) { case 'deep': return isThree(c) && far <= TUNE.deepFar; case 'fade': return far <= TUNE.fadeFar && far > 1.6; case 'hook': return far <= TUNE.hookFar; case 'poster': return far <= TUNE.posterFar; case 'euro': return far <= TUNE.euroFar; case 'ankles': return s.players.some((d) => d.team !== c.team && d.stun <= 0 && dist(d.x, d.y, c.x, c.y) < TUNE.anklesReach); case 'dime': return true; default: return false; }
}
function special(s: PlayState, c: Player) {
  if (!c.special || c.spent) return;
  if (!canUse(s, c)) { say(s, 'cannot', c); return; }
  const kind = c.special, close = (x: number, y: number, reach: number) => s.players.filter((d) => d.team !== c.team && d.stun <= 0 && dist(d.x, d.y, x, y) < reach);
  c.spent = true; s.aim = null; s.gift = { kind, by: c.id, tick: s.tick }; say(s, 'special', c);
  if (kind === 'deep' || kind === 'fade' || kind === 'hook') { s.move = null; s.settle = Math.max(s.settle, 1); s.meter = { t: 0, guarded: 0.1, special: kind }; }
  else if (kind === 'poster' || kind === 'euro') { s.move = null; s.finish = { kind: kind === 'poster' ? 'dunk' : 'layup', t: 0, x: c.x, y: c.y, guarded: 0, special: kind }; }
  else if (kind === 'ankles') { const dir = c.y > MID ? -1 : 1; for (const d of close(c.x, c.y, TUNE.anklesReach)) { d.stun = TUNE.anklesStun; d.vx = 0.6; d.vy = -dir * 1.6; } s.settle = Math.max(s.settle, 1); s.move = { kind: 'cross', dir, left: TUNE.crossTime }; }
  else if (kind === 'dime') {
    // To whoever is best placed near the hoop, whatever is in the way
    let best: Player | null = null, top = -99; for (const p of s.players) if (p.team === 0 && p.id !== c.id) { const v = -Math.abs(toHoop(p) - 2.5) - contest(s, p) * 1.5 + 0.12 * p.skill.inside; if (v > top) { top = v; best = p; } }
    for (const d of close(best!.x, best!.y, 2.2)) d.stun = TUNE.dimeStun; const at = lead(s, best!); throwTo(s, at.x, at.y, best!.id); s.safe = true;
  }
}
/** What a person asks of their defender. */
function guardInput(s: PlayState, g: Guard, i: PlayInput) {
  if (i.action === 'steer') { steer(s, i); return; }
  const b = s.ball, me = s.players[g.me]!, c = s.players[b.owner];
  if (i.action === 'pass') { const others = s.players.filter((p) => p.team === 1 && p.id !== g.me && p.stun <= 0).sort((p, q) => dist(p.x, p.y, b.x, b.y) - dist(q.x, q.y, b.x, b.y) || p.id - q.id); if (others[0]) g.me = others[0].id; return; }
  if (i.action === 'power') { const p = b.state === 'loose' ? reboundHero(s, 1) : me; if (p && b.state === 'loose') s.leaper = p.id; if (p && p.z <= 0 && p.stun <= 0) { p.vz = 4; g.me = p.id; /* Nobody was shooting: they are out of it until they land and turn round. */ if (b.state === 'held' && !s.meter && !s.finish) p.stun = TUNE.fooled; } return; }
  if (me.stun > 0 || me.z > 0) return;
  if (i.action === 'special') {
    if (me.spent || (me.special !== 'wall' && me.special !== 'clamps')) return;
    if (me.special === 'wall') { me.spent = true; me.vz = 4.9; s.gift = { kind: 'wall', by: me.id, tick: s.tick }; say(s, 'special', me); return; }
    if (!c || b.state !== 'held' || s.finish || dist(me.x, me.y, c.x, c.y) > TUNE.clampsAt) { say(s, 'cannot', me); return; }
    me.spent = true; s.gift = { kind: 'clamps', by: me.id, tick: s.tick };
    if (nextFloat(s.rng) < TUNE.clampsWin) { s.taker = me.id; say(s, 'steal'); end(s, 'stolen', c.id); } else { me.stun = 0.5; say(s, 'reach', me); }
    return;
  }
  if (i.action === 'dodge') { if (Number.isFinite(i.y) && Math.abs(i.y) > 0.5) me.vy = TUNE.slide * Math.sign(i.y); return; }
  if (i.action !== 'gather' || g.rest > 0) return;
  g.rest = TUNE.stealRest;
  if (!c || b.state !== 'held' || s.finish || dist(me.x, me.y, c.x, c.y) > TUNE.stealAt) { me.stun = 0.25; say(s, 'reach', me); return; }
  const open = s.move ? 2.6 : 0.8;
  if (nextFloat(s.rng) < clamp(TUNE.stealTry + TUNE.stealTryPer * (me.skill.defense - c.skill.passing), 0.05, 0.5) * open) { s.taker = me.id; say(s, 'steal'); end(s, 'stolen', c.id); return; }
  if (nextFloat(s.rng) < TUNE.stealFoul) { say(s, 'foul'); end(s, 'foul', c.id, 0, 0, me.id); return; }
  me.stun = TUNE.stealStun; say(s, 'reach', me);
}
/** Whoever is best placed for a loose ball. */
export const reboundHero = (s: PlayState, team: 0 | 1 = 0): Player | null => { const at = landing(s); let best: Player | null = null; for (const p of s.players) if (p.team === team && p.stun <= 0 && (!best || dist(p.x, p.y, at.x, at.y) < dist(best.x, best.y, at.x, at.y))) best = p; return best; };
/** Where a ball in the air comes down to hand height. */
export function landing(s: PlayState): { x: number; y: number } {
  const b = s.ball, above = Math.max(0, b.z - 1.8), t = Math.max(0, (b.vz + Math.sqrt(Math.max(0, b.vz * b.vz + 2 * GRAVITY * above))) / GRAVITY), at = { x: b.x + b.vx * t, y: b.y + b.vy * t };
  confine(at, 0.4);
  return at;
}

// ---- Moving
function moveHandler(s: PlayState, c: Player, dt: number) {
  const b = s.ball, f = s.finish;
  if (f) {
    f.t += dt / (f.special === 'poster' ? TUNE.posterTime : f.special === 'euro' ? TUNE.euroTime : TUNE.finishTime);
    const k = Math.min(1, f.t), side = f.y < HOOP.y - 0.3 ? -0.35 : f.y > HOOP.y + 0.3 ? 0.35 : 0, tx = HOOP.x - (f.kind === 'dunk' ? 0.45 : 0.8), ty = HOOP.y + side, px = c.x, py = c.y;
    c.x = f.x + (tx - f.x) * k; c.y = f.y + (ty - f.y) * k + (f.special === 'euro' ? 4 * k * (1 - k) * (1 - 2 * k) * 2 * TUNE.euroSwing * (f.y > MID ? 1 : -1) : 0); c.vx = (c.x - px) / dt; c.vy = (c.y - py) / dt;
    c.z = (f.special === 'poster' ? 1.35 : f.kind === 'dunk' ? 1.05 : 0.65) * (1 - (1 - k) * (1 - k)); c.vz = 0;
    b.x = c.x + 0.25; b.y = c.y; b.z = c.z + 1.3 + 1.1 * k;
    if (f.special === 'poster') for (const d of s.players) if (d.team !== c.team && d.stun <= 0 && dist(d.x, d.y, c.x, c.y) < 1.1) { const dy = d.y - c.y || 0.1; d.stun = TUNE.posterStun; d.vx = 2.2; d.vy = Math.sign(dy) * 2.6; }
    if (k >= 1 && f.special) { attempt(s, c, f.kind, f.special === 'poster' ? TUNE.posterChance : TUNE.euroChance, null, 0, false, true); return; }
    if (k >= 1) attempt(s, c, f.kind, finishChance(s, c, f.kind, Math.max(f.guarded * 0.8, contest(s, c) * 0.9)), null, f.guarded);
    return;
  }
  let vx = 0, vy = 0, ease = Math.min(1, TUNE.glide * dt);
  if (s.meter) {
    s.meter.t += dt / TUNE.meterTime;
    // Up in the air for the second half of the meter
    if (s.meter.t > 0.42 && c.z <= 0 && c.vz <= 0) c.vz = 3;
    ease = Math.min(1, 9 * dt);
    if (s.meter.special === 'fade' && s.meter.t > 0.2) { const hx = c.x - HOOP.x, hy = c.y - HOOP.y, l = Math.sqrt(hx * hx + hy * hy) || 1; vx = (hx / l) * 1.9; vy = (hy / l) * 1.9; }
  } else {
    const hx = HOOP.x - c.x, hy = HOOP.y - c.y, far = Math.sqrt(hx * hx + hy * hy) || 1, edge = s.quick ? TUNE.playerEdge : 1, run = (TUNE.run + TUNE.runPer * c.skill.speed) * edge;
    if (s.move) {
      s.move.left -= dt; ease = Math.min(1, 14 * dt);
      const m = s.move.kind, stop = far < 1.1 ? 0 : 1;
      if (m === 'fake') { vx = 0; vy = 0; }
      else if (m === 'spin') { vx = (hx / far) * TUNE.spinRun * edge * stop; vy = (hy / far) * TUNE.spinRun * stop + TUNE.spinSide * s.move.dir * (s.move.left > TUNE.spinTime / 2 ? 1 : 0.2); }
      else if (m === 'cross') { vx = hx / far; vy = TUNE.crossSpeed * s.move.dir; }
      else if (m === 'step') { vx = (-hx / far) * TUNE.stepSpeed; vy = (-hy / far) * TUNE.stepSpeed; }
      else {
        let pace = (m === 'power' ? TUNE.powerSpeed + 0.05 * c.skill.inside : TUNE.drive + TUNE.drivePer * c.skill.speed) * edge * stop;
        // A set defender in the way has to be beaten first.
        if (m === 'drive') for (const d of s.players) if (d.team === 1 && d.stun <= 0) { const dx = d.x - c.x, dy = d.y - c.y, l = Math.sqrt(dx * dx + dy * dy); if (l < TUNE.wallReach && (dx * hx + dy * hy) / ((l || 1) * far) > 0.75) { pace *= TUNE.walled; break; } }
        vx = (hx / far) * pace; vy = (hy / far) * pace;
      }
      if (s.move.left <= 0) s.move = null;
    } else if (s.steered && !s.guard) {
      // Walked by a person: anywhere they like, but not straight through a set defender.
      const { x, y } = s.steer; let pace = run;
      if (x || y) for (const d of s.players) if (d.team === 1 && d.stun <= 0) { const dx = d.x - c.x, dy = d.y - c.y, l = Math.sqrt(dx * dx + dy * dy) || 1; if (l < TUNE.wallReach && (dx * x + dy * y) / (l * Math.sqrt(x * x + y * y)) > 0.75) { pace *= TUNE.walled; break; } }
      vx = x * pace; vy = y * pace;
    } else if (c.x < HOOP.x - TUNE.holdAt) { const go = clamp((far - TUNE.holdAt) * 0.9, 0, 1); vx = (hx / far) * run * go; vy = (hy / far) * run * go; }
  }
  c.vx += (vx - c.vx) * ease; c.vy += (vy - c.vy) * ease; c.x += c.vx * dt; c.y += c.vy * dt; confine(c, 0.35);
  if (s.meter) { b.x = c.x + 0.15; b.y = c.y; b.z = c.z + 1.3 + (RELEASE - 1.3) * Math.min(1, s.meter.t / 0.6); } else { b.x = c.x + HAND; b.y = c.y; b.z = CARRY; }
  confine(b, 0.05);
}

/** Lowering a shoulder into whoever is in the way. True when that ended the possession. */
function bump(s: PlayState, c: Player): boolean {
  if (s.move?.kind !== 'power') return false;
  for (const d of s.players) {
    if (d.team === 0 || d.stun > 0 || dist(d.x, d.y, c.x, c.y) > TUNE.powerReach) continue;
    if (nextFloat(s.rng) < clamp(TUNE.powerWin + TUNE.powerPer * (c.skill.inside - d.skill.defense), 0.2, 0.9)) { const dx = d.x - c.x, dy = d.y - c.y, l = Math.sqrt(dx * dx + dy * dy) || 1; d.stun = TUNE.powerStun; d.vx = 1.5 + (dx / l) * 3; d.vy = (dy / l) * 3.5; say(s, 'power', d); continue; }
    if (nextFloat(s.rng) < TUNE.charge) { d.stun = 1; end(s, 'charge', c.id); return true; }
    s.move = null; c.vx = 0; c.vy = 0; say(s, 'stopped', c);
    return false;
  }
  return false;
}
function reachIn(s: PlayState, c: Player, dt: number) {
  if (s.settle > 0 || s.finish) return;
  for (const d of s.players) {
    if (d.team === 0 || d.stun > 0 || dist(d.x, d.y, c.x, c.y) > TUNE.stealReach) continue;
    if (nextFloat(s.rng) < Math.max(0.01, TUNE.stealRate + TUNE.stealPer * (d.skill.defense - c.skill.passing)) * dt * (s.move?.kind === 'drive' ? 2 : 1)) { s.taker = d.id; say(s, 'steal'); end(s, 'stolen', c.id); return; }
    if (!s.meter && nextFloat(s.rng) < TUNE.foulReach * dt * (s.move ? 3 : 1)) { say(s, 'foul'); end(s, 'foul', c.id, 0, 0, d.id); return; }
  }
}
function take(s: PlayState, p: Player) {
  Object.assign(s.ball, { state: 'held', owner: p.id, target: -1, last: p.id, age: 0, vx: 0, vy: 0, vz: 0 });
  s.settle = TUNE.firstTouch; s.move = null; s.driveCooldown = 0; s.chain.push(p.id); s.since = s.time;
}

function moveBall(s: PlayState, dt: number) {
  const b = s.ball, wasZ = b.z;
  b.age += dt; b.vz -= GRAVITY * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (b.z < 0.12) { b.z = 0.12; b.vz = Math.abs(b.vz) * 0.62; b.vx *= 0.85; b.vy *= 0.85; }
  if (b.state === 'net') return;
  if (b.state === 'shot') {
    if (b.vz < 0 && wasZ >= HOOP.z && b.z < HOOP.z) { if (s.shot!.good) { say(s, 'swish'); drop(s); } else rimOut(s); }
    return;
  }
  if (isOut(b)) { end(s, 'out', b.last); return; }
  const target = s.players[b.target];
  if (b.state === 'pass' && target) {
    // Bends a little towards the hands it was meant for.
    const d = dist(b.x, b.y, target.x, target.y) || 1;
    if (d < 1 + s.assist) { const pace = Math.sqrt(b.vx * b.vx + b.vy * b.vy), k = Math.min(1, 9 * dt); b.vx += (((target.x - b.x) / d) * pace - b.vx) * k; b.vy += (((target.y - b.y) / d) * pace - b.vy) * k; }
  }
  if (b.state === 'pass' && b.age > 1.3) { b.state = 'loose'; b.target = -1; }
  if (b.state !== 'loose') s.leaper = -1;
  if (b.age < 0.07) return;
  const leaps = (p: Player) => p.id === s.leaper && p.z > 0.05, first = (p: Player) => leaps(p) && p.team === 1, help = (p: Player) => (leaps(p) ? (p.team === 1 ? 1 : TUNE.leapOwn) : 0);
  const near = s.players.filter((p) => p.stun <= 0 && p.rest <= 0 && (p.id !== b.last || b.age > 0.6)).map((p) => ({ p, d: dist(p.x, p.y, b.x, b.y) })).sort((m, n) => Number(first(n.p)) - Number(first(m.p)) || m.d - n.d || m.p.id - n.p.id);
  for (const { p, d } of near) {
    if (b.z > TUNE.reach + p.z + (p.z > 0.05 ? 0.15 : 0) + TUNE.leapHigh * help(p)) continue;
    if (b.state === 'pass') {
      if (p.team === 0) { if (d < TUNE.catchReach) { take(s, p); return; } continue; }
      if (d > TUNE.pickReach || s.safe) continue;
      p.rest = 1.5;
      if (nextFloat(s.rng) < TUNE.pickBase + TUNE.pickPer * p.skill.defense) { s.taker = p.id; say(s, 'steal'); end(s, 'intercepted', b.last); return; }
      continue;
    }
    if (d > TUNE.grab + (p.z > 0.05 ? TUNE.jumpReach : 0) + TUNE.leapReach * help(p)) continue;
    p.rest = 0.22;
    if (!first(p) && nextFloat(s.rng) >= (TUNE.grabChance + 0.02 * p.skill.inside + (p.z > 0.05 ? TUNE.jumpBonus : 0)) * (p.team === 1 && s.shot ? TUNE.boxedOut : 1)) continue;
    if (p.team === 1) { s.taker = p.id; b.owner = p.id; b.state = 'held'; end(s, s.shot ? 'rebound' : 'stolen', s.shot?.by ?? b.last); return; }
    if (s.shot) { s.boards.push(p.id); say(s, 'rebound', p); s.shotClock = Math.max(s.shotClock, TUNE.secondClock); s.shot = null; s.chain = []; }
    take(s, p);
    return;
  }
}

/** Advances the possession by one tick. Does nothing once it is over. */
export function stepPlay(s: PlayState, inputs: readonly PlayInput[], defending: readonly PlayInput[] = []): void {
  if (s.outcome) return;
  for (const i of inputs) if (i.tick === s.tick && !s.outcome && s.scored === null) applyInput(s, i);
  if (s.guard) for (const i of defending) if (i.tick === s.tick && !s.outcome && s.scored === null) guardInput(s, s.guard, i);
  if (s.outcome) return;
  const dt = TICK * (s.aim ? s.aimSpeed : 1);
  s.tick++; s.time += dt;
  s.crossCooldown = Math.max(0, s.crossCooldown - dt); s.driveCooldown = Math.max(0, s.driveCooldown - dt); s.powerCooldown = Math.max(0, s.powerCooldown - dt); s.spinCooldown = Math.max(0, s.spinCooldown - dt); s.fakeCooldown = Math.max(0, s.fakeCooldown - dt); s.settle = Math.max(0, s.settle - dt);
  for (const p of s.players) {
    p.rest = Math.max(0, p.rest - dt);
    if (p.vz !== 0 || p.z > 0) { if (s.finish && p.id === s.ball.owner) continue; p.vz -= GRAVITY * dt; p.z += p.vz * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; } }
    if (p.stun > 0) { p.stun = Math.max(0, p.stun - dt); p.x += p.vx * dt; p.y += p.vy * dt; const k = Math.max(0, 1 - 5 * dt); p.vx *= k; p.vy *= k; confine(p, 0.3); }
  }
  if (s.guard) { const g = s.guard; g.rest = Math.max(0, g.rest - dt); if (s.ball.owner >= 0 && s.ball.owner !== g.owner) { g.owner = s.ball.owner; g.me = 5 + g.owner; } }
  if (s.scored !== null) { s.scored -= dt; moveBall(s, dt); if (!s.free) { moveSupport(s, dt); moveDefense(s, dt); } if (s.scored <= 0) { s.ball.z = Math.max(0.12, s.ball.z); end(s, 'made', s.shot!.by, s.shot!.points, s.shot!.fouled ? 1 : 0, s.shot!.fouled ? s.shot!.foe : -1); } return; }
  const c = s.ball.state === 'held' ? s.players[s.ball.owner]! : null;
  if (c) {
    moveHandler(s, c, dt);
    // Holding on too long lets it go anyway, badly.
    if (s.meter && s.meter.t >= 1) letGo(s, c, 1);
    if (s.ball.state === 'held' && !s.free && !bump(s, c)) reachIn(s, c, dt);
  } else moveBall(s, dt);
  if (s.outcome || s.free) return;
  moveSupport(s, dt); moveDefense(s, dt);
  if (s.ball.state !== 'shot' && s.ball.state !== 'net') s.shotClock = Math.max(0, s.shotClock - dt);
  // A shot already in the air still counts.
  if ((s.shotClock <= 0 && (s.ball.state === 'held' || s.ball.state === 'pass')) || s.time > TUNE.hardStop) end(s, 'clock', Math.max(0, s.ball.owner));
}
