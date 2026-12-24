import { clamp, dist, HOOP, isThree, toHoop } from './court.ts';
import type { Player, PlayState } from './play.ts';
import { TUNE } from './tuning.ts';

/** How closely a shooter is guarded: 0 is wide open, 1 is a hand in the face. */
export function contest(s: PlayState, p: Player): number {
  let near = 99;
  for (const d of s.players) if (d.team !== p.team && d.stun <= 0) near = Math.min(near, dist(d.x, d.y, p.x, p.y));
  return near <= TUNE.tight + 1e-9 ? 1 : clamp((TUNE.loose - near) / (TUNE.loose - TUNE.tight), 0, 1);
}
/** Threes are easier for a person than for the computer: 1 when wide open, 0 with a hand in the face. */
const help = (s: PlayState, p: Player, guarded: number) => (s.quick && p.team === 0 && isThree(p) ? 1 - guarded : 0);
/** The green zone for a jump shot from here: open, close and skilled make it wider. */
export function greenZone(s: PlayState, p: Player, guarded = s.meter?.guarded ?? contest(s, p)): { from: number; to: number } {
  if (s.free) return freeZone(p);
  const gift = s.meter?.special; if (gift) { const half = Math.max(0.04, TUNE.greenBase + TUNE.greenPer * p.skill.shooting + TUNE.greenOpen * 0.8 - TUNE.greenFar * 2) + (gift === 'deep' ? TUNE.deepGreen : gift === 'fade' ? TUNE.fadeGreen : TUNE.hookGreen) * (s.quick && p.team === 0 ? 1 : 0.5); return { from: TUNE.green - half, to: Math.min(0.97, TUNE.green + half) }; }
  const half = Math.max(0.03, TUNE.greenBase + TUNE.greenPer * p.skill.shooting + TUNE.greenOpen * (1 - guarded) - TUNE.greenFar * Math.max(0, toHoop(p) - 5)) + TUNE.threeWide * help(s, p, guarded);
  const deep = s.quick && p.team === 0 ? Math.max(0, toHoop(p) - TUNE.deepFrom) : 0, size = deep ? Math.max(TUNE.deepLeast, half - TUNE.deepShrink * deep) : half;
  return { from: TUNE.green - size, to: TUNE.green + size };
}
/** Whether letting go now counts as the green. For a person, touching the edge is enough. */
export function inGreen(s: PlayState, p: Player, t: number): boolean { const z = greenZone(s, p), edge = s.quick && p.team === 0 ? Math.min(TUNE.greenEdge, (z.to - z.from) / 4) : 0; return t >= z.from - edge && t <= z.to + edge; }
/** The green zone at the free-throw line, where nobody is in the way. */
export const freeZone = (p: Player) => { const half = 0.055 + 0.0075 * p.skill.shooting; return { from: TUNE.green - half, to: TUNE.green + half }; };
export const freeChance = (p: Player, t: number) => { const z = freeZone(p), off = Math.max(0, z.from - t, t - z.to); return off === 0 ? TUNE.free : TUNE.freeRough * Math.max(0.05, 1 - off / 0.35); };
export type Timing = 'perfect' | 'early' | 'late';
export const timingOf = (z: { from: number; to: number }, t: number): Timing => (t < z.from ? 'early' : t > z.to ? 'late' : 'perfect');
/** Chance that a jump shot let go at `t` on the meter goes in. */
export function jumperChance(s: PlayState, p: Player, t: number, guarded = contest(s, p)): number {
  const zone = greenZone(s, p, s.meter?.guarded ?? guarded), far = toHoop(p), off = Math.max(0, zone.from - t, t - zone.to);
  const base = isThree(p) ? TUNE.three + TUNE.threePer * p.skill.shooting - 0.13 * Math.max(0, far - 8.6) : TUNE.middle + TUNE.middlePer * p.skill.shooting;
  const gift = s.meter?.special; if (gift) { const sum = (isThree(p) ? TUNE.three + TUNE.threePer * p.skill.shooting : TUNE.middle + TUNE.middlePer * p.skill.shooting) + (gift === 'deep' ? TUNE.deepChance : gift === 'fade' ? TUNE.fadeChance : TUNE.hookChance) - TUNE.contest * 0.1 + (off === 0 ? TUNE.perfect : 0); return clamp(sum * Math.max(0, 1 - off / 0.36), 0.01, 0.95); }
  const fair = base + TUNE.threeHelp * help(s, p, guarded) - TUNE.contest * guarded + (off === 0 ? TUNE.perfect : 0);
  return clamp(fair * Math.max(0, 1 - off / 0.36), 0.01, 0.95);
}
export function finishChance(s: PlayState, p: Player, kind: 'layup' | 'dunk', guarded = contest(s, p)): number {
  return clamp(kind === 'dunk' ? TUNE.dunk - TUNE.dunkContest * guarded : TUNE.layup + TUNE.layupPer * p.skill.inside - TUNE.layupContest * guarded, 0.05, 0.97);
}
/** What a tap near the hoop turns into, or null when it is a jump shot. */
export function finishKind(s: PlayState, p: Player): 'layup' | 'dunk' | null {
  const far = toHoop(p), moving = s.move?.kind === 'drive' || s.move?.kind === 'power' || s.move?.kind === 'spin' || (p.team === 0 && !s.guard && s.steer.x * (HOOP.x - p.x) + s.steer.y * (HOOP.y - p.y) > 0.5 * far);
  if (far > (moving ? TUNE.finishRun : TUNE.finishAt)) return null;
  return far < TUNE.dunkAt && p.skill.inside >= (moving ? 5 : 7) && contest(s, p) < 0.35 + 0.05 * p.skill.inside ? 'dunk' : 'layup';
}
