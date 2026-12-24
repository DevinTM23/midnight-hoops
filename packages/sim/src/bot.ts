import { clamp, dist, isThree, MID, toHoop } from './court.ts';
import { canUse, handler, laneTo, nearestFoe, type Player, type PlayInput, type PlayState } from './play.ts';
import { createRng, nextFloat, range, type Rng } from './rng.ts';
import { contest, finishChance, finishKind, jumperChance } from './shot.ts';
import { TUNE } from './tuning.ts';

/** Plays a possession for the computer, with the same inputs a person has. */
export interface Bot { rng: Rng; owner: number; wait: number; /** Where on the meter it will let go. */ let: number }
export const createBot = (seed: number): Bot => ({ rng: createRng(seed), owner: -1, wait: 0, let: 0 });

/** Points a jump shot from here is worth with ordinary timing. */
const worth = (s: PlayState, p: Player) => (jumperChance(s, p, TUNE.green) - (isThree(p) ? 0.13 : 0.2)) * (isThree(p) ? 3 : 2);
export function botInputs(bot: Bot, s: PlayState): PlayInput[] {
  const c = handler(s), act = (action: PlayInput['action'], x = 0, y = 0): PlayInput[] => [{ tick: s.tick, action, x, y }];
  if (!c || s.scored !== null) { bot.owner = -1; bot.wait = 0; return []; }
  if (s.meter) return s.meter.t >= bot.let ? act('release') : [];
  const shoot = () => { const slack = 0.39 - 0.018 * c.skill.shooting; bot.let = clamp(TUNE.green + (nextFloat(bot.rng) + nextFloat(bot.rng) - 1) * slack, 0.1, 0.99); return act('gather'); };
  if (s.free) { if (++bot.wait < 45) return []; bot.wait = 0; return shoot(); }
  // Their own signature, now and then, when it would help
  if (c.special && !c.spent && s.time > 1.2 && s.tick % 20 === 0 && canUse(s, c) && (c.special !== 'dime' || toHoop(c) < 10) && (c.special !== 'deep' || toHoop(c) < 9) && nextFloat(bot.rng) < 0.035) { shoot(); return act('special'); }
  const kind = finishKind(s, c);
  if (kind && (finishChance(s, c, kind) > 0.5 - clamp((12 - s.shotClock) * 0.02, 0, 0.2) || s.shotClock < 3)) return shoot();
  if (bot.owner !== c.id) { bot.owner = c.id; bot.wait = Math.floor(contest(s, c) < 0.45 && toHoop(c) < 9 ? range(bot.rng, 4, 14) : range(bot.rng, 22, 55)); }
  if (s.shotClock < 1.6) return shoot();
  if (--bot.wait > 0 || (s.move && s.shotClock > 3)) return [];
  bot.wait = Math.floor(range(bot.rng, 22, 48));
  const far = toHoop(c), foe = nearestFoe(s, c), near = dist(foe.x, foe.y, c.x, c.y), hurry = clamp((11 - s.shotClock) * 0.04, 0, 0.4), mine = far < 9.2 ? worth(s, c) : 0;
  if (far > 10.5) return [];
  if (mine > 1.0 - hurry && nextFloat(bot.rng) < 0.85) return shoot();
  // Beaten defender: go.
  if ((foe.stun > 0 || near > 1.9) && s.driveCooldown <= 0 && far > 3 && nextFloat(bot.rng) < 0.6) return act('dodge', 1, 0);
  let best: Player | null = null, top = mine + 0.12;
  for (const p of s.players) if (p.team === 0 && p.id !== c.id && p.stun <= 0) { const lane = laneTo(s, p); if (lane < 1) continue; const v = (toHoop(p) < 3 ? 1.3 - contest(s, p) * 0.75 : worth(s, p)) + range(bot.rng, -0.15, 0.25); if (v > top) { top = v; best = p; } }
  if (best && nextFloat(bot.rng) < 0.7) { const d = dist(best.x, best.y, s.ball.x, s.ball.y), power = clamp((d - TUNE.passMin) / TUNE.passRange, 0.05, 1); return act('kick', ((best.x - s.ball.x) / d) * power, ((best.y - s.ball.y) / d) * power); }
  const r = nextFloat(bot.rng);
  if (near < 2 && r < 0.45 && s.crossCooldown <= 0) return act('dodge', 0, Math.abs(c.y - MID) > 4 ? (c.y > MID ? -1 : 1) : nextFloat(bot.rng) < 0.5 ? -1 : 1);
  if (r < 0.52 && far < 6 && s.powerCooldown <= 0 && c.skill.inside >= 6) return act('power');
  if (r < 0.62 && s.driveCooldown <= 0) return act('dodge', 1, 0);
  return [];
}
