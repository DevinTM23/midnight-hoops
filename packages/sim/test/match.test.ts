import { describe, expect, it } from 'vitest';
import { BONUS, botInputs, createBot, clockText, COURT, createMatch, createPlay, flat, freeChance, HOOP, matchWinner, MID, nextPlay, periodSeconds, playFinished, simulate, stepMatch, stepPlay, totals, TUNE, type Match, type Outcome, type Side } from '../src/index.ts';

const side = (n: number): Side => ({ players: Array(5).fill(flat(n)) }), options = { assist: 2, aimSpeed: 1 };
const whole = (seed: number, a = 6, b = 6, seconds = 120) => { const m = createMatch(seed, [side(a), side(b)], seconds); let n = 0; while (!m.over && n++ < 900) { const s = nextPlay(m, options); simulate(m, s); playFinished(m, s); } return m; };
/** Records a possession that ended in a set way after a few seconds. */
const force = (m: Match, turn: 0 | 1, o: Partial<Outcome>, time = 5) => { m.turn = turn; const s = nextPlay(m, options); s.time = time; s.outcome = { type: 'horn', points: 0, free: 0, fouler: -1, by: 0, x: 20, y: 7, ...o }; if (o.type === 'rebound' || o.type === 'stolen') s.taker = 6; return playFinished(m, s); };
const start = () => createMatch(1, [side(6), side(6)]);

describe('a game', () => {
  it('always ends with a winner, and the box score adds up', () => {
    for (let i = 1; i <= 60; i++) {
      const m = whole(i); expect(m.over).toBe(true); expect(matchWinner(m)).toBe(m.score[0] > m.score[1] ? 0 : 1);
      for (const n of [0, 1] as const) {
        const t = totals(m, n); expect(t.points).toBe(m.score[n]); expect(m.byPeriod.reduce((sum, p) => sum + p[n], 0)).toBe(m.score[n]);
        expect(t.points).toBe((t.made - t.threes) * 2 + t.threes * 3 + t.free); for (const l of m.lines[n]) { expect(l.made).toBeLessThanOrEqual(l.shots); expect(l.threeShots).toBeLessThanOrEqual(l.shots); expect(l.free).toBeLessThanOrEqual(l.freeShots); } expect(t.assists).toBeLessThanOrEqual(t.made);
      }
    }
  });
  it('replays exactly from the same seed', () => { for (let i = 1; i < 4; i++) expect(whole(i)).toEqual(whole(i)); });
  it('has the scores we want, and the better team wins more but not always', () => {
    let points = 0, wins = 0; const n = 60; for (let i = 1; i <= n; i++) { const m = whole(i); points += m.score[0] + m.score[1]; if (matchWinner(whole(i, 7, 5)) === 0) wins++; }
    expect(points / n / 2).toBeGreaterThan(20); expect(points / n / 2).toBeLessThan(35); expect(wins / n).toBeGreaterThan(0.65); expect(wins / n).toBeLessThan(0.98);
  });
});
describe('the clock', () => {
  it('runs through four quarters, and a tie means overtime until somebody wins', () => {
    const m = start(); expect(clockText(m)).toBe('2:00'); m.clock = 112.65; expect(clockText(m)).toBe('7.3');
    for (let p = 1; p <= 4; p++) { expect(m.period).toBe(p); m.clock = 118; expect(force(m, 0, {}).ended).toBe(p); }
    expect(m.over).toBe(false); expect(m.period).toBe(5); expect(periodSeconds(m)).toBe(60); m.clock = 58; force(m, 0, {}); expect(m.period).toBe(6);
    m.clock = 58; force(m, 1, { type: 'made', points: 2 }); expect(m.over).toBe(true); expect(matchWinner(m)).toBe(1);
  });
  it('the side that lost the tip starts the second and third quarters', () => { const m = start(), lost = m.tip ? 0 : 1; m.clock = 118; force(m, 0, {}); expect(m.turn).toBe(lost); m.clock = 118; force(m, 0, {}); expect(m.turn).toBe(lost); m.clock = 118; force(m, 0, {}); expect(m.turn).toBe(m.tip); });
  it('the horn stops a dribble but not a shot in the air', () => {
    const m = start(); m.clock = 119.9; const s = nextPlay(m, options); while (!s.outcome) stepMatch(m, s, []); expect(s.outcome.type).toBe('horn');
    let counted = 0;
    for (let i = 1; i < 15; i++) { const k = createMatch(i, [side(9), side(1)]), t = nextPlay(k, options), p = t.players[0]!; for (const d of t.players) if (d.id) Object.assign(d, { x: 2, y: 2, stun: 99 }); Object.assign(p, { x: HOOP.x - 5, y: MID }); t.settle = 9; stepMatch(k, t, [{ tick: 0, action: 'gather', x: 0, y: 0 }]); while (t.meter && t.meter.t < TUNE.green) stepMatch(k, t, []); k.clock = 120 - t.time - 0.02; stepMatch(k, t, [{ tick: t.tick, action: 'release', x: 0, y: 0 }]); while (!t.outcome) stepMatch(k, t, []); const r = playFinished(k, t); if (r.points === 2) { counted++; expect(Math.max(...k.score)).toBe(2); } expect(r.ended).toBe(1); }
    expect(counted).toBeGreaterThan(3);
  });
});
describe('fouls', () => {
  it('a foul on a missed shot gives two or three free throws, taken one by one with the clock stopped', () => {
    const m = start(); expect(force(m, 0, { type: 'fouled', by: 2, free: 3, fouler: 7 }).free).toBe(3); const clock = m.clock; expect(m.turn).toBe(0); expect(m.fouls).toEqual([0, 1]); expect(m.lines[1][2]!.fouls).toBe(1);
    for (let left = 3; left > 0; left--) { expect(m.free).toMatchObject({ slot: 2, left }); const s = nextPlay(m, options); expect(s.free).toBe(true); expect(s.ball.owner).toBe(2); s.outcome = { type: 'made', points: 1, free: 0, fouler: -1, by: 2, x: 0, y: 0 }; playFinished(m, s); }
    expect(m.score[0]).toBe(3); expect(m.lines[0][2]).toMatchObject({ points: 3, free: 3, freeShots: 3, shots: 0 }); expect(m.free).toBeNull(); expect(m.turn).toBe(1); expect(m.clock).toBe(clock);
  });
  it('a basket and a foul gives one more', () => { const m = start(); expect(force(m, 0, { type: 'made', points: 2, free: 1, fouler: 5, by: 1 }).free).toBe(1); expect(m.score[0]).toBe(2); expect(m.turn).toBe(0); expect(m.free).toMatchObject({ slot: 1, left: 1 }); });
  it('other fouls keep the ball, and give free throws after four in a quarter', () => {
    const m = start(); for (let i = 1; i <= BONUS; i++) { expect(force(m, 0, { type: 'foul', by: 3, fouler: 8 }, 1).free).toBe(0); expect(m.turn).toBe(0); }
    expect(force(m, 0, { type: 'foul', by: 3, fouler: 8 }, 1).free).toBe(2);
  });
  it('free throws at the end of a quarter are still taken', () => { const m = start(); m.clock = 118; expect(force(m, 0, { type: 'fouled', free: 2, fouler: 5 }).ended).toBeNull(); for (const ended of [null, 1]) { const s = nextPlay(m, options); simulate(m, s); expect(playFinished(m, s).ended).toBe(ended); } });
  it('good timing makes free throws easy', () => { const p = nextPlay(start(), options).players[0]!; expect(freeChance(p, TUNE.green)).toBeGreaterThan(0.9); expect(freeChance(p, 0.4)).toBeLessThan(0.4); });
});
describe('who gets the ball', () => {
  it('a rebound or steal changes sides from where it happened', () => { const m = start(); force(m, 0, { type: 'rebound', x: 26 }); expect(m.turn).toBe(1); expect(m.start.x).toBeLessThan(5); expect(m.lines[1][1]!.rebounds).toBe(1); force(m, 0, { type: 'stolen', x: 18 }); expect(m.lines[1][1]!.steals).toBe(1); expect(m.lines[0][0]!.turnovers).toBe(1); });
  it('a ball the defense knocks out stays with the attack', () => { const m = start(); force(m, 0, { type: 'out', by: 7 }); expect(m.turn).toBe(0); expect(totals(m, 0).turnovers).toBe(0); force(m, 0, { type: 'out', by: 2 }); expect(m.turn).toBe(1); expect(m.lines[0][2]!.turnovers).toBe(1); });
});
describe('skipping', () => {
  it('during a wind-up does not spoil the shot', () => {
    let checked = 0;
    for (let i = 1; i < 30; i++) {
      const m = createMatch(i, [side(6), side(6)]), s = nextPlay(m, options), bot = createBot(i); while (!s.outcome && !s.meter) stepMatch(m, s, botInputs(bot, s));
      if (!s.meter) continue;
      // Watching the rest and skipping it must come to the same thing.
      const watched = structuredClone({ m, s, bot }); while (!watched.s.outcome) stepMatch(watched.m, watched.s, botInputs(watched.bot, watched.s));
      simulate(m, s, bot); expect(s.outcome).toEqual(watched.s.outcome); expect(s.shots).toEqual(watched.s.shots); checked++;
    }
    expect(checked).toBeGreaterThan(10);
  });
});
describe('stealing the ball', () => {
  /** Plays their possessions until the person's team takes the ball. */
  const steal = () => { for (let i = 1; i < 200; i++) { const m = createMatch(i, [side(9), side(4)]); m.turn = 1; const s = nextPlay(m, { ...options, quick: true }), bot = createBot(i); while (!s.outcome) stepMatch(m, s, botInputs(bot, s), s.tick % 20 ? [] : [{ tick: s.tick, action: 'gather', x: 0, y: 0 }]); if (s.outcome.type === 'stolen' || s.outcome.type === 'intercepted') return { m, s }; } throw new Error('no steal'); };
  it('runs straight on from where everybody is', () => {
    const { m, s } = steal(), used = m.clock; playFinished(m, s); expect(m.turn).toBe(0); expect(m.clock).toBeCloseTo(used + s.time);
    const next = nextPlay(m, { ...options, quick: true }); expect(next.carried).toBe(true); expect(next.ball.owner).toBe(s.taker - 5); expect(next.shotClock).toBe(TUNE.shotClock);
    next.players.forEach((p, i) => { const was = s.players[(i + 5) % 10]!; expect(Math.abs(p.x - (COURT.length - was.x))).toBeLessThan(0.35); expect(Math.abs(p.y - was.y)).toBeLessThan(0.35); });
    const bot = createBot(3); while (!next.outcome) stepMatch(m, next, botInputs(bot, next)); playFinished(m, next); expect(nextPlay(m, options).carried).toBe(false);
  });
  it('does not carry over a quarter break, or when the possession was skipped', () => {
    const a = steal(); a.m.clock = a.m.quarterSeconds; playFinished(a.m, a.s); expect(a.m.period).toBe(2); expect(nextPlay(a.m, options).carried).toBe(false);
    const b = steal(); b.s.guard = null; playFinished(b.m, b.s); expect(nextPlay(b.m, options).carried).toBe(false);
  });
});
describe('playing defense', () => {
  const guarded = (seed = 1) => { const s = createPlay({ seed, defend: true }); while (!s.outcome && s.players[0]!.x < 18) stepPlay(s, []); return s; };
  const ask = (s: ReturnType<typeof createPlay>, action: 'gather' | 'pass' | 'power') => stepPlay(s, [], [{ tick: s.tick, action, x: 0, y: 0 }]);
  it('controls whoever guards the ball, and can switch', () => { const s = guarded(); expect(s.guard!.me).toBe(5); ask(s, 'pass'); expect(s.guard!.me).not.toBe(5); });
  it('a steal can work, be missed, or be a foul', () => { const seen = new Set<string>(); for (let i = 1; i < 80; i++) { const s = guarded(i); if (s.outcome) continue; ask(s, 'gather'); seen.add((s as { outcome: Outcome | null }).outcome?.type ?? 'missed'); } expect([...seen].sort()).toEqual(['foul', 'missed', 'stolen']); });
  it('jumping leaves the floor once', () => { const s = guarded(); ask(s, 'power'); const v = s.players[5]!.vz; expect(v).toBeGreaterThan(3); ask(s, 'power'); expect(s.players[5]!.vz).toBeLessThan(v); });
  it('attackers cannot be steered from the defending side', () => { const s = createPlay({ seed: 1 }); stepPlay(s, [], [{ tick: 0, action: 'gather', x: 0, y: 0 }]); expect(s.meter).toBeNull(); });
});
