import { describe, expect, it } from 'vitest';
import { abilityOf, ABILITIES, botInputs, createBot, createPlay, flat, GIFTED, HOOP, MID, squad, stepPlay, TEAMS, TUNE, type Ability, type PlayInput, type PlayState } from '../src/index.ts';

const act = (s: PlayState, action: PlayInput['action'], x = 0, y = 0) => stepPlay(s, [{ tick: s.tick, action, x, y }]);
/** The handler this far from the hoop with one defender right in front, and everybody else out of the way. */
const duel = (seed: number, far: number, special: Ability | null = null, quick = true) => {
  const s = createPlay({ seed, quick, special: [[special], []], offense: Array(5).fill(flat(7)), defense: Array(5).fill(flat(7)) });
  for (const p of s.players) if (p.id && p.id !== 5) Object.assign(p, { x: 3, y: p.team ? 2 : 13, stun: p.team ? 99 : 0 });
  Object.assign(s.players[0]!, { x: HOOP.x - far, y: MID }); Object.assign(s.players[5]!, { x: HOOP.x - far + 1, y: MID, stun: 0 }); return s;
};
const finish = (s: PlayState) => { while (!s.outcome) stepPlay(s, []); return s; };
const rate = (n: number, f: (i: number) => boolean) => { let k = 0; for (let i = 1; i <= n; i++) if (f(i)) k++; return k / n; };

describe('moves', () => {
  it('a spin or a pump fake often beats the defender, but not always, and not twice in a row', () => {
    for (const move of ['spin', 'fake'] as const) {
      const won = rate(300, (i) => { const s = duel(i, 7); act(s, move); return s.players[5]!.stun > 0; }); expect(won, move).toBeGreaterThan(0.25); expect(won, move).toBeLessThan(0.7);
      const s = duel(1, 7); act(s, move); const wait = move === 'spin' ? s.spinCooldown : s.fakeCooldown; act(s, move); expect(move === 'spin' ? s.spinCooldown : s.fakeCooldown).toBeLessThan(wait);
    }
  });
});
describe('special abilities', () => {
  it('belong to real players on the teams, one each', () => {
    const names = new Set(TEAMS.flatMap((t) => squad(t.id).map((p) => p.name))); expect(GIFTED.filter((n) => !names.has(n))).toEqual([]);
    expect(abilityOf('Stephen Curry')).toBe('deep'); expect(abilityOf('Nobody')).toBeNull(); for (const k of Object.keys(ABILITIES) as Ability[]) expect(GIFTED.some((n) => abilityOf(n) === k), k).toBe(true);
  });
  it('work once in a possession, and only from where they make sense', () => {
    const far = duel(1, 14, 'poster'); act(far, 'special'); expect(far.finish).toBeNull(); expect(far.players[0]!.spent).toBe(false); expect(far.event?.kind).toBe('cannot');
    const s = duel(1, 6, 'ankles'); act(s, 'special'); expect(s.players[5]!.stun).toBeGreaterThan(1); s.players[5]!.stun = 0; act(s, 'special'); expect(s.players[5]!.stun).toBe(0);
    const none = duel(1, 5); act(none, 'special'); expect(none.gift).toBeNull();
  });
  it('the posterizer and the euro step nearly always score', () => { for (const k of ['poster', 'euro'] as const) expect(rate(120, (i) => { const s = duel(i, 4.6, k); act(s, 'special'); return finish(s).outcome!.type === 'made'; }), k).toBeGreaterThan(0.82); });
  it('signature shots beat a covered normal one, but still need timing', () => {
    const shoot = (i: number, k: Ability | null, far: number, t: number) => { const s = duel(i, far, k); act(s, k ? 'special' : 'gather'); while (s.meter && s.meter.t < t) stepPlay(s, []); act(s, 'release'); return finish(s).shots[0]?.good ?? false; };
    for (const [k, far] of [['deep', 8.5], ['fade', 6], ['hook', 4.5]] as const) { expect(rate(100, (i) => shoot(i, k, far, TUNE.green)), k).toBe(1); expect(rate(150, (i) => shoot(i, k, far, 0.45)), k).toBeLessThan(0.45); }
  });
  it('a no-look pass is never picked off', () => { for (let i = 1; i < 80; i++) { const s = duel(i, 8, 'dime'); for (const p of s.players) if (p.team === 1) { p.stun = 0; Object.assign(p, { x: 10 + p.slot * 2, y: MID }); } act(s, 'special'); while (s.ball.state === 'pass' && !s.outcome) stepPlay(s, []); expect(s.outcome?.type).not.toBe('intercepted'); } });
  it('lockdown takes the ball more often than not, once', () => {
    const steal = (i: number) => { const s = createPlay({ seed: i, defend: true, special: [[], ['clamps']] }); Object.assign(s.players[5]!, { x: s.players[0]!.x + 1.2, y: s.players[0]!.y }); s.guard!.me = 5; stepPlay(s, [], [{ tick: s.tick, action: 'special', x: 0, y: 0 }]); expect(s.players[5]!.spent).toBe(true); return s.outcome?.type === 'stolen'; };
    const won = rate(200, steal); expect(won).toBeGreaterThan(0.5); expect(won).toBeLessThan(0.75);
  });
  it('do not make the computer much better', () => {
    const points = (special: (Ability | null)[]) => { let n = 0; for (let i = 1; i <= 500; i++) { const s = createPlay({ seed: i, special: [special, []] }), bot = createBot(i + 9); while (!s.outcome) stepPlay(s, botInputs(bot, s)); n += s.outcome.points; } return n / 500; };
    const plain = points([]), gifted = points(['ankles', 'deep', 'euro', 'poster', 'hook']); expect(gifted).toBeGreaterThan(plain - 0.08); expect(gifted).toBeLessThan(plain + 0.25);
  });
});
