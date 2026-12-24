import { addLine, createMatch, newLine, nextPlay, playFinished, simulate, type Line, type Match } from './match.ts';
import { createRng, nextFloat, type Rng } from './rng.ts';
import { DIFFICULTY, fielded, lineupOr, sideOf, strength, TEAMS, type Difficulty, type Lineup } from './teams.ts';

/** One team's season: 15 games, then 16 teams play four rounds for the championship. Plain data, so it can be saved as it is. */
export const GAMES = 15;
export const LENGTHS = [1, 3, 7] as const;
export type Length = (typeof LENGTHS)[number];
export interface Row { won: number; lost: number; scored: number; against: number }
export interface Series { a: number; b: number; wonA: number; wonB: number }
export interface Result { rival: number; us: number; them: number; /** 0 in the regular season, then 1 to 4. */ round: number }
export interface Season {
  v: 1; year: number; team: number; level: Difficulty; length: Length; seed: number;
  lineup: Lineup;
  /** Days played, regular season and playoffs together. */
  day: number;
  rows: Row[]; results: Result[];
  /** What each of the ten players has done. */
  stats: { games: number; line: Line }[];
  /** One list of series for each round so far: East first, then West. */
  playoffs: Series[][] | null;
  champion: number | null;
  /** Championships won with this team, this one included. */
  titles: number;
}
export const ROUNDS = ['First round', 'Conference semifinals', 'Conference finals', 'The championship'] as const;
export function newSeason(o: { team: number; level: Difficulty; length: Length; seed: number; lineup?: Lineup; year?: number; titles?: number }): Season {
  return { v: 1, year: o.year ?? 1, team: o.team, level: o.level, length: o.length, seed: o.seed, lineup: lineupOr(o.lineup), day: 0, rows: TEAMS.map(() => ({ won: 0, lost: 0, scored: 0, against: 0 })), results: [], stats: Array.from({ length: 10 }, () => ({ games: 0, line: newLine() })), playoffs: null, champion: null, titles: o.titles ?? 0 };
}
/** The same team goes again, with the lineup and titles kept. */
export const nextSeason = (s: Season, seed: number) => newSeason({ ...s, seed, year: s.year + 1 });

/** Who plays whom on a day of the regular season. Nobody meets twice. */
export function fixtures(seed: number, day: number): [number, number][] {
  const rng = createRng(seed), order = TEAMS.map((t) => t.id);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(nextFloat(rng) * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!]; }
  // One team stays put while the others move round the table.
  const [still, ...rest] = order as [number, ...number[]], n = rest.length, turn = rest.map((_, i) => rest[(i + day) % n]!), ring = [still, ...turn];
  return Array.from({ length: ring.length / 2 }, (_, i) => [ring[i]!, ring[ring.length - 1 - i]!]);
}
const share = (r: Row) => (r.won + r.lost ? r.won / (r.won + r.lost) : 0);
/** Best first: wins, then points scored less points given up. */
export const standings = (s: Season, east: boolean): number[] => TEAMS.filter((t) => t.east === east).map((t) => t.id).sort((a, b) => { const p = s.rows[a]!, q = s.rows[b]!; return share(q) - share(p) || q.scored - q.against - (p.scored - p.against) || a - b; });
const need = (s: Season) => (s.length + 1) / 2;
export const seriesWinner = (s: Season, x: Series): number | null => (x.wonA >= need(s) ? x.a : x.wonB >= need(s) ? x.b : null);
const current = (s: Season) => s.playoffs?.at(-1) ?? [];
/** The series your team is in now, if it is still playing. */
export const ownSeries = (s: Season): Series | null => (s.champion === null ? current(s).find((x) => (x.a === s.team || x.b === s.team) && seriesWinner(s, x) === null) ?? null : null);
/** Who you play next, or null when there is nobody left to play. */
export function nextRival(s: Season): number | null {
  if (!s.playoffs) { const g = fixtures(s.seed, s.day).find((p) => p.includes(s.team))!; return g[0] === s.team ? g[1] : g[0]; }
  const x = ownSeries(s); return x ? (x.a === s.team ? x.b : x.a) : null;
}

/** A result for two computer teams, from their ratings and some luck. */
function quick(rng: Rng, a: number, b: number): [number, number] {
  const luck = nextFloat(rng) + nextFloat(rng) + nextFloat(rng) - 1.5, gap = Math.round((strength(a) - strength(b)) * 0.55 + luck * 15) || (nextFloat(rng) < 0.5 ? 1 : -1), low = 17 + Math.floor(nextFloat(rng) * 11);
  return gap > 0 ? [low + gap, low] : [low, low - gap];
}
function count(s: Season, a: number, b: number, [x, y]: readonly [number, number]) { const p = s.rows[a]!, q = s.rows[b]!; p.scored += x; p.against += y; q.scored += y; q.against += x; if (x > y) { p.won++; q.lost++; } else { q.won++; p.lost++; } }
function bracket(s: Season): Series[] { return [true, false].flatMap((east) => { const o = standings(s, east); return ([[0, 7], [3, 4], [2, 5], [1, 6]] as const).map(([i, j]) => ({ a: o[i]!, b: o[j]!, wonA: 0, wonB: 0 })); }); }
/** Moves to the next round once every series is settled. */
function settle(s: Season) {
  const now = current(s), won = now.map((x) => seriesWinner(s, x)); if (won.some((w) => w === null)) return;
  if (now.length === 1) { s.champion = won[0]!; if (s.champion === s.team) s.titles++; return; }
  s.playoffs!.push(Array.from({ length: now.length / 2 }, (_, i) => ({ a: won[i * 2]!, b: won[i * 2 + 1]!, wonA: 0, wonB: 0 })));
}
/** Counts your game and plays everybody else's for that day. `score` is yours first. */
export function finishDay(s: Season, score: readonly [number, number], lines?: readonly Line[]) {
  const rival = nextRival(s); if (rival === null || score[0] === score[1]) return;
  lines?.forEach((l, i) => { const p = s.stats[s.lineup[i]!]!; p.games++; p.line = addLine(p.line, l); });
  s.results.push({ rival, us: score[0], them: score[1], round: s.playoffs?.length ?? 0 });
  others(s, score);
}
function others(s: Season, own: readonly [number, number] | null) {
  const rng = createRng((s.seed + (s.day + 1) * 7919) >>> 0); s.day++;
  if (!s.playoffs) {
    for (const [a, b] of fixtures(s.seed, s.day - 1)) { if (own && a === s.team) count(s, a, b, own); else if (own && b === s.team) count(s, b, a, own); else count(s, a, b, quick(rng, a, b)); }
    if (s.day >= GAMES) s.playoffs = [bracket(s)];
    return;
  }
  const mine = ownSeries(s), game = (x: Series) => { const [p, q] = quick(rng, x.a, x.b); if (p > q) x.wonA++; else x.wonB++; };
  for (const x of current(s)) { if (seriesWinner(s, x) !== null) continue; if (x === mine && own) { if ((own[0] > own[1]) === (x.a === s.team)) x.wonA++; else x.wonB++; } else game(x); }
  // Nobody waits around: once yours is over, the rest of the round is played out.
  if (!ownSeries(s)) for (const x of current(s)) while (seriesWinner(s, x) === null) game(x);
  settle(s);
}
/** With your team out, plays on until there is a champion. */
export function playOut(s: Season) { let n = 0; while (s.playoffs && s.champion === null && nextRival(s) === null && n++ < 40) others(s, null); }
export const seasonMatch = (s: Season, seconds: number): Match => { const rival = nextRival(s)!; return createMatch((s.seed + (s.day + 1) * 104729) >>> 0, [sideOf(fielded(s.team, s.lineup)), sideOf(fielded(rival), DIFFICULTY[s.level])], seconds); };
/** Lets the computer play your game. */
export function skipDay(s: Season) {
  if (nextRival(s) === null) return;
  const m = seasonMatch(s, 120); while (!m.over) { const p = nextPlay(m, { assist: 2, aimSpeed: 1 }); simulate(m, p); playFinished(m, p); }
  finishDay(s, m.score, m.lines[0]);
}

/** Reads a saved season. Anything that does not add up gives null rather than a broken season. */
export function parseSeason(text: string | null): Season | null {
  try {
    const r = JSON.parse(text ?? 'null') as Season, whole = (n: unknown, max: number, min = 0): n is number => Number.isInteger(n) && (n as number) >= min && (n as number) <= max, team = (n: unknown) => whole(n, TEAMS.length - 1);
    if (!r || r.v !== 1 || !team(r.team) || !Object.hasOwn(DIFFICULTY, r.level) || !LENGTHS.includes(r.length) || !whole(r.seed, 0xffffffff) || !whole(r.year, 9999, 1) || !whole(r.titles, 9999) || !whole(r.day, 60)) return null;
    if (!Array.isArray(r.rows) || r.rows.length !== TEAMS.length || !r.rows.every((x) => [x.won, x.lost, x.scored, x.against].every((n) => whole(n, 99999)))) return null;
    if (!Array.isArray(r.results) || !r.results.every((x) => team(x.rival) && whole(x.us, 999) && whole(x.them, 999) && whole(x.round, 4))) return null;
    const keys = Object.keys(newLine()) as (keyof Line)[]; if (!Array.isArray(r.stats) || r.stats.length !== 10 || !r.stats.every((p) => whole(p.games, 99) && keys.every((k) => whole(p.line[k], 99999)))) return null;
    if (r.playoffs !== null && (!Array.isArray(r.playoffs) || !r.playoffs.length || r.playoffs.length > 4 || !r.playoffs.every((l, i) => Array.isArray(l) && l.length === 8 >> i && l.every((x) => team(x.a) && team(x.b) && x.a !== x.b && whole(x.wonA, 4) && whole(x.wonB, 4))))) return null;
    if ((r.playoffs === null) !== r.day < GAMES || (r.champion !== null && (!team(r.champion) || r.playoffs?.length !== 4))) return null;
    return { v: 1, year: r.year, team: r.team, level: r.level, length: r.length, seed: r.seed, lineup: lineupOr(r.lineup), day: r.day, rows: r.rows, results: r.results, stats: r.stats, playoffs: r.playoffs, champion: r.champion, titles: r.titles };
  } catch { return null; }
}
