import { describe, expect, it } from 'vitest';
import { botInputs, contest, COURT, createBot, createPlay, flat, greenZone, HOOP, isThree, jumperChance, MID, stepPlay, toHoop, TUNE, type PlayInput, type PlayState } from '../src/index.ts';

const auto = (seed: number, setup = {}) => { const s = createPlay({ seed, assist: 2, aimSpeed: 1, ...setup }), bot = createBot(seed + 999); while (!s.outcome) stepPlay(s, botInputs(bot, s)); return s; };
const act = (s: PlayState, action: PlayInput['action'], x = 0, y = 0) => stepPlay(s, [{ tick: s.tick, action, x, y }]);
/** Puts the handler somewhere with every defender far away. */
const alone = (x: number, y = MID, seed = 1, skill = flat(6)) => { const s = createPlay({ seed, offense: Array(5).fill(skill) }); Object.assign(s.players[0]!, { x, y }); for (const p of s.players) if (p.id) { Object.assign(p, { x: 2, y: 2, stun: 99 }); } return s; };
const shootAt = (s: PlayState, t: number) => { act(s, 'gather'); while (s.meter && s.meter.t < t) stepPlay(s, []); act(s, 'release'); while (s.ball.state === 'shot' || s.ball.state === 'net') { if (s.outcome) break; stepPlay(s, []); } return s; };

describe('a possession', () => {
  it('always ends, even when nobody does anything', () => { for (let i = 1; i <= 40; i++) { const s = createPlay({ seed: i }); let n = 0; while (!s.outcome && n++ < 6000) stepPlay(s, []); expect(['clock', 'stolen', 'foul']).toContain(s.outcome?.type); expect(s.time).toBeLessThanOrEqual(TUNE.shotClock + 0.1); } });
  it('replays exactly from the same seed', () => { for (let i = 1; i < 12; i++) expect(auto(i)).toEqual(auto(i)); });
  it('keeps everyone on the court with sensible numbers', () => { for (let i = 1; i < 60; i++) { const s = createPlay({ seed: i }), bot = createBot(i); while (!s.outcome) { stepPlay(s, botInputs(bot, s)); for (const p of s.players) { expect(p.x >= 0 && p.x <= COURT.length && p.y >= 0 && p.y <= COURT.width && p.z >= 0).toBe(true); } expect(Number.isFinite(s.ball.x + s.ball.y + s.ball.z)).toBe(true); } } });
  it('ignores input that is not a number', () => { const s = createPlay({ seed: 1 }); for (const a of ['aim', 'kick', 'dodge'] as const) act(s, a, NaN, Infinity); expect(s.ball.state).toBe('held'); expect(s.aim).toBeNull(); });
});
describe('shooting', () => {
  it('counts three from behind the line and two inside it', () => {
    expect(isThree({ x: HOOP.x - 7.3, y: MID })).toBe(true); expect(isThree({ x: HOOP.x - 7.1, y: MID })).toBe(false); expect(isThree({ x: HOOP.x, y: 0.8 })).toBe(true); expect(isThree({ x: HOOP.x, y: 1.2 })).toBe(false);
    for (const [x, points] of [[HOOP.x - 7.8, 3], [HOOP.x - 5, 2]] as const) { let made = 0; for (let i = 1; i < 30; i++) { const s = shootAt(alone(x, MID, i), TUNE.green); if (s.scored !== null || s.outcome) { while (!s.outcome) stepPlay(s, []); expect(s.outcome).toMatchObject({ type: 'made', points, by: 0 }); made++; } } expect(made).toBeGreaterThan(8); }
  });
  it('makes open threes easier for a person, but not covered ones, twos or the computer', () => {
    const at = (far: number, quick: boolean, guarded: number) => { const s = alone(HOOP.x - far); s.quick = quick; return jumperChance(s, s.players[0]!, TUNE.green, guarded); };
    expect(at(7.6, true, 0)).toBeGreaterThan(at(7.6, false, 0) + 0.05); expect(at(7.6, true, 1)).toBeCloseTo(at(7.6, false, 1)); expect(at(5, true, 0)).toBeCloseTo(at(5, false, 0));
  });
  it('rewards good timing', () => { const s = alone(HOOP.x - 6), p = s.players[0]!; expect(jumperChance(s, p, TUNE.green)).toBeGreaterThan(jumperChance(s, p, 0.55) + 0.25); expect(jumperChance(s, p, TUNE.green)).toBeGreaterThan(jumperChance(s, p, 1) + 0.25); });
  it('has a wider green zone for open and better shooters', () => {
    const width = (s: PlayState) => { const z = greenZone(s, s.players[0]!); return z.to - z.from; }, open = alone(HOOP.x - 6), tight = alone(HOOP.x - 6); Object.assign(tight.players[5]!, { x: HOOP.x - 5.2, y: MID, stun: 0 });
    expect(contest(tight, tight.players[0]!)).toBe(1); expect(width(open)).toBeGreaterThan(width(tight)); expect(width(alone(HOOP.x - 6, MID, 1, flat(9)))).toBeGreaterThan(width(open));
  });
  it('lets go by itself, late, when held too long', () => { const s = alone(HOOP.x - 6); act(s, 'gather'); for (let i = 0; i < 90; i++) stepPlay(s, []); expect(s.shots[0]?.timing).toBe('late'); });
  it('turns into a dunk or layup at the rim', () => { const big = alone(HOOP.x - 2, MID, 1, flat(9)); act(big, 'gather'); expect(big.finish?.kind).toBe('dunk'); const small = alone(HOOP.x - 2, MID, 1, flat(3)); act(small, 'gather'); expect(small.finish?.kind).toBe('layup'); });
  it('counts a shot that left the hand before the shot clock ran out', () => { let counted = 0; for (let i = 1; i < 12; i++) { const s = alone(HOOP.x - 5, MID, i); act(s, 'gather'); while (s.meter!.t < TUNE.green) stepPlay(s, []); s.shotClock = 0.03; act(s, 'release'); while (!s.outcome) stepPlay(s, []); if (s.outcome.type === 'made') counted++; } expect(counted).toBeGreaterThan(2); });
});
describe('losing the ball', () => {
  it('a rebound by a teammate keeps the possession going', () => { let kept = 0; for (let i = 1; i < 200; i++) { const s = auto(i); if (s.boards.length) { kept++; expect(s.shots.length).toBeGreaterThan(0); } } expect(kept).toBeGreaterThan(8); });
  it('a pass thrown off the court is out', () => { const s = alone(15, 3); act(s, 'kick', 0, -1); while (!s.outcome) stepPlay(s, []); expect(s.outcome.type).toBe('out'); });
  it('a pass reaches an open teammate', () => { const s = alone(18); Object.assign(s.players[1]!, { x: 20, y: 3, stun: 0 }); act(s, 'pass'); for (let i = 0; i < 60; i++) stepPlay(s, []); expect(s.ball.owner).toBe(1); expect(s.chain).toEqual([0, 1]); });
});
describe('balance', () => {
  it('looks like basketball', () => {
    const n = 1500; let points = 0, shots = 0, made = 0, threes = 0, time = 0, lost = 0;
    for (let i = 1; i <= n; i++) { const s = auto(i); points += s.outcome!.points; time += s.time; shots += s.shots.length; threes += s.shots.filter((t) => t.points === 3).length; if (s.outcome!.type === 'made') made++; if (['stolen', 'intercepted', 'out', 'charge', 'clock'].includes(s.outcome!.type)) lost++; }
    const got = { each: points / n, percent: made / shots, threes: threes / shots, seconds: time / n, lost: lost / n };
    expect(got.each).toBeGreaterThan(0.95); expect(got.each).toBeLessThan(1.3); expect(got.percent).toBeGreaterThan(0.42); expect(got.percent).toBeLessThan(0.53); expect(got.threes).toBeGreaterThan(0.25); expect(got.threes).toBeLessThan(0.48); expect(got.lost).toBeGreaterThan(0.08); expect(got.lost).toBeLessThan(0.22);
  });
  it('better players score more', () => { const each = (a: number, d: number) => { let p = 0; for (let i = 1; i <= 500; i++) p += auto(i, { offense: Array(5).fill(flat(a)), defense: Array(5).fill(flat(d)) }).outcome!.points; return p / 500; }; expect(each(9, 4)).toBeGreaterThan(each(4, 9) + 0.25); });
  it('no position on the floor is a sure thing', () => { for (const far of [1.5, 3.5, 5, 7.5]) expect(jumperChance(alone(HOOP.x - far), alone(HOOP.x - far).players[0]!, TUNE.green)).toBeLessThan(0.8); expect(toHoop(HOOP)).toBe(0); });
});
describe('walking with the ball', () => {
  const go = (s: PlayState, x: number, y: number, ticks: number) => { for (let i = 0; i < ticks; i++) act(s, 'steer', x, y); return s.players[0]!; };
  it('goes where it is told, stops when let go, and stays on the court', () => {
    const s = alone(18), p = go(s, 0, -1, 60); expect(p.y).toBeLessThan(MID - 2); expect(Math.abs(p.x - 18)).toBeLessThan(0.3);
    go(s, 0, 0, 40); const at = { x: p.x, y: p.y }; go(s, 0, 0, 40); expect(Math.abs(p.x - at.x) + Math.abs(p.y - at.y)).toBeLessThan(0.05);
    go(s, -1, 0, 60); expect(p.x).toBeLessThan(at.x - 2); go(s, 0, -1, 400); expect(p.y).toBeGreaterThan(0); expect(s.ball.owner).toBe(0);
  });
  it('is slowed by a defender standing in the way', () => { const free = alone(18), blocked = alone(18); Object.assign(blocked.players[5]!, { x: 19, y: MID, stun: 0 }); blocked.settle = 9; expect(go(free, 1, 0, 40).x).toBeGreaterThan(go(blocked, 1, 0, 40).x + 0.8); });
  it('ignores a direction that is not a number', () => { const s = alone(18); act(s, 'steer', NaN, 1); expect(s.steer).toEqual({ x: 0, y: 0 }); expect(s.steered).toBe(false); });
  it('moves the defender for whoever is on defense', () => { const s = createPlay({ seed: 3, defend: true }), y = s.players[5]!.y; for (let i = 0; i < 30; i++) stepPlay(s, [], [{ tick: s.tick, action: 'steer', x: 0, y: 1 }]); expect(s.players[s.guard!.me]!.y).toBeGreaterThan(y + 0.8); });
});
describe('rebounds', () => {
  /** How often a team gets the ball after a miss, with a person jumping as it comes down or not at all. */
  const share = (defend: boolean, quick: boolean, jump: boolean) => { let got = 0, all = 0; for (let i = 1; i <= 260; i++) { const s = createPlay({ seed: i, defend, quick }), b = createBot(i + 5); let was = false; while (!s.outcome) { const loose = s.ball.state === 'loose' && !!s.shot, press = jump && loose && s.tick % 4 === 0 && s.ball.vz < 0 && s.ball.z < 3 ? [{ tick: s.tick, action: 'power' as const, x: 0, y: 0 }] : []; if (loose && !was) all++; stepPlay(s, defend ? botInputs(b, s) : [...botInputs(b, s), ...press], defend ? press : []); if (loose && s.ball.state === 'held' && (s.ball.owner >= 5) === defend) got++; was = loose; } } return got / all; };
  it('reward a person who jumps as the ball comes down, at both ends', () => { const own = share(false, true, true); expect(own).toBeGreaterThan(0.35); expect(own).toBeLessThan(0.6); expect(own).toBeGreaterThan(share(false, true, false) + 0.2); expect(share(true, false, true)).toBeGreaterThan(share(true, false, false) + 0.08); });
  it('do not give the computer the same help', () => { expect(share(false, false, true)).toBeLessThan(0.3); });
});
describe('the green', () => {
  /** Shoots from `far` metres with a defender right there, letting go where `when` says. */
  const shoot = (seed: number, far: number, quick: boolean, when: (z: { from: number; to: number }) => number, free = false) => {
    const s = createPlay({ seed, quick, free: free ? 0 : undefined }); if (!free) { Object.assign(s.players[0]!, { x: HOOP.x - far, y: MID, vx: 0, vy: 0 }); Object.assign(s.players[5]!, { x: HOOP.x - far + 0.7, y: MID, vx: 0, vy: 0 }); } s.settle = 0;
    stepPlay(s, [{ tick: s.tick, action: 'gather', x: 0, y: 0 }]); expect(s.meter).not.toBeNull(); const c = s.players[s.ball.owner]!; s.meter!.t = when(greenZone(s, c)); s.meter!.t -= 1e-9; stepPlay(s, [{ tick: s.tick, action: 'release', x: 0, y: 0 }]); return s.shots[0]!;
  };
  it('always goes in for a person: anywhere in it, guarded, from anywhere, and at the line', () => { for (let i = 1; i <= 150; i++) for (const far of [5, 8.2, 13]) for (const when of [(z: { from: number }) => z.from + 0.001, (z: { to: number }) => z.to - 0.001]) { expect(shoot(i, far, true, when)).toMatchObject({ good: true, blocked: false, timing: 'perfect' }); } for (let i = 1; i <= 60; i++) expect(shoot(i, 0, true, (z) => z.from, true).good).toBe(true); });
  it('can still miss outside it, and the computer can miss inside it', () => { let out = 0, computer = 0; for (let i = 1; i <= 150; i++) { if (!shoot(i, 6, true, (z) => z.from - 0.1).good) out++; if (!shoot(i, 6, false, () => TUNE.green).good) computer++; } expect(out).toBeGreaterThan(70); expect(computer).toBeGreaterThan(40); });
  it('is much smaller from way out', () => { const size = (far: number) => { const s = createPlay({ seed: 3, quick: true }); s.players[0]!.x = HOOP.x - far; const z = greenZone(s, s.players[0]!, 0); return z.to - z.from; }; expect(size(13)).toBeLessThan(size(8) / 2.5); });
});
