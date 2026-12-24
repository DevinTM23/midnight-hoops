import { describe, expect, it } from 'vitest';
import { finishDay, fixtures, GAMES, newSeason, nextRival, nextSeason, ownSeries, parseSeason, playOut, seriesWinner, skipDay, standings, TEAMS, type Length, type Season } from '../src/index.ts';

const start = (length: Length = 3, seed = 7) => newSeason({ team: 13, level: 'normal', length, seed });
/** Plays until your season is over, winning or losing as told. */
const run = (s: Season, win: (game: number) => boolean) => { let n = 0; while (nextRival(s) !== null && n < 60) finishDay(s, win(n++) ? [30, 20] : [20, 30]); return n; };
describe('a season', () => {
  it('gives everybody one game a day, and nobody the same rival twice', () => { const met = new Set<string>(); for (let d = 0; d < GAMES; d++) { const day = fixtures(7, d); expect(new Set(day.flat()).size).toBe(30); for (const p of day) { const k = [...p].sort((a, b) => a - b).join(); expect(met.has(k)).toBe(false); met.add(k); } } });
  it('counts every game once, for both teams', () => { const s = start(); for (let d = 1; d <= GAMES; d++) { finishDay(s, [31, 28]); expect(s.rows.reduce((n, r) => n + r.won, 0)).toBe(15 * d); expect(s.rows.reduce((n, r) => n + r.lost, 0)).toBe(15 * d); } expect(s.rows[13]).toEqual({ won: 15, lost: 0, scored: 465, against: 420 }); expect(s.rows.reduce((n, r) => n + r.scored - r.against, 0)).toBe(0); });
  it('does not count a tie or anything after the end', () => { const s = start(); finishDay(s, [20, 20]); expect(s.day).toBe(0); });
  it('sends the best eight of each conference to the playoffs, first against eighth', () => { const s = start(); for (let d = 0; d < GAMES; d++) finishDay(s, [30, 20]); const r = s.playoffs![0]!, east = standings(s, true), west = standings(s, false); expect(r).toHaveLength(8); expect(r[0]).toMatchObject({ a: east[0], b: east[7] }); expect(r[4]).toMatchObject({ a: west[0], b: west[7] }); expect(new Set(r.flatMap((x) => [x.a, x.b])).size).toBe(16); expect(west[0]).toBe(13); });
});
describe('the championship', () => {
  for (const length of [1, 3, 7] as const) it(`is won by winning every series, best of ${length}`, () => { const s = start(length), games = run(s, () => true); expect(games).toBe(GAMES + 4 * ((length + 1) / 2)); expect(s.champion).toBe(13); expect(s.titles).toBe(1); expect(s.playoffs!.map((r) => r.length)).toEqual([8, 4, 2, 1]); const last = s.playoffs![3]![0]!; expect(TEAMS[last.a]!.east).toBe(true); expect(TEAMS[last.b]!.east).toBe(false); });
  it('goes on without you when you lose, and still finds a champion', () => { const s = start(3); run(s, (n) => n < GAMES); expect(s.champion).toBeNull(); expect(ownSeries(s)).toBeNull(); playOut(s); expect(s.champion).not.toBeNull(); expect(s.champion).not.toBe(13); expect(s.titles).toBe(0); expect(seriesWinner(s, s.playoffs![3]![0]!)).toBe(s.champion); });
  it('leaves out a team that loses every game', () => { const s = start(); run(s, () => false); expect(s.results).toHaveLength(GAMES); expect(nextRival(s)).toBeNull(); playOut(s); expect(s.champion).not.toBeNull(); });
  it('keeps titles for the next season and starts the rest again', () => { const s = start(1); run(s, () => true); const n = nextSeason(s, 9); expect(n).toMatchObject({ year: 2, titles: 1, day: 0, champion: null, playoffs: null, team: 13 }); expect(n.rows[13]!.won).toBe(0); });
  it('is won by different teams from year to year', () => { const won = new Set<number>(); for (let i = 1; i <= 30; i++) { const s = start(3, i); run(s, () => false); playOut(s); won.add(s.champion!); } expect(won.size).toBeGreaterThan(6); });
});
describe('playing and saving', () => {
  it('can skip a game, and the box score adds up', () => { const s = start(); for (let i = 0; i < 3; i++) skipDay(s); expect(s.day).toBe(3); expect(s.stats.reduce((n, p) => n + p.line.points, 0)).toBe(s.results.reduce((n, r) => n + r.us, 0)); expect(s.stats[0]!.games).toBe(3); expect(s.stats[9]!.games).toBe(0); });
  it('comes back from a save exactly, at any point', () => { const s = start(1); for (let i = 0; i < 19; i++) { expect(parseSeason(JSON.stringify(s))).toEqual(s); finishDay(s, [30, 20]); } expect(s.champion).toBe(13); expect(parseSeason(JSON.stringify(s))).toEqual(s); });
  it('refuses damaged saves', () => { const good = start(); for (let i = 0; i < 4; i++) finishDay(good, [30, 20]); for (const bad of ['', 'null', '{', '[]', '{"v":1}', ...[{ team: 99 }, { level: 'x' }, { length: 2 }, { rows: [] }, { day: 40 }, { champion: 3 }, { stats: [{}] }, { results: [{ rival: -1 }] }, { playoffs: [[]] }].map((x) => JSON.stringify({ ...good, ...x }))]) expect(parseSeason(bad), bad.slice(0, 60)).toBeNull(); });
});
