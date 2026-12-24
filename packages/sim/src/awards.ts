import { addLine, matchWinner, newLine, type Line, type Match } from './match.ts';
import { createRng, nextFloat } from './rng.ts';
import { fielded, squad, type Lineup } from './teams.ts';

/** What one player has done over some games. */
export interface Tally { games: number; line: Line }
/** A player who won something, by team and place in its squad, with the stats that won it. */
export interface Award extends Tally { team: number; i: number }
export const newTally = (): Tally => ({ games: 0, line: newLine() });
/** One number for how much a stat line is worth: points most, then everything else, less misses and lost balls. */
export const worth = (l: Line) => l.points + 1.2 * l.rebounds + 1.5 * l.assists + 2 * (l.steals + l.blocks) - l.turnovers - 0.5 * (l.shots - l.made) - 0.4 * (l.freeShots - l.free);

/** The best player on the winning side of a finished game. */
export function playerOfGame(m: Match): { side: 0 | 1; slot: number } | null {
  const side = matchWinner(m); if (side === null) return null;
  let slot = 0; m.lines[side].forEach((l, i) => { if (worth(l) > worth(m.lines[side][slot]!)) slot = i; });
  return { side, slot };
}

/** Stats for a game nobody watched: they add up to the score and follow the players' ratings, with some luck. */
export function madeUpLines(seed: number, team: number, score: number, lineup?: Lineup): Line[] {
  const rng = createRng(seed), five = fielded(team, lineup), lines = five.map(newLine), roll = () => nextFloat(rng);
  const pick = (w: number[]) => { let r = roll() * w.reduce((n, x) => n + x, 0); for (let i = 0; i < w.length; i++) { r -= w[i]!; if (r < 0) return i; } return w.length - 1; };
  // How each one is doing today
  const form = five.map(() => 0.7 + roll() * 0.6), cube = (x: number) => x * x * x, scorer = five.map((p, i) => cube(Math.max(p.skill.shooting, p.skill.inside) + 0.35 * Math.min(p.skill.shooting, p.skill.inside)) * form[i]!), passer = five.map((p, i) => cube(p.skill.passing) * form[i]!), big = five.map((p, i) => cube(p.skill.inside + p.inches / 8 - 5) * form[i]!), guard = five.map((p, i) => p.skill.defense * p.skill.defense * form[i]!);
  for (let left = score; left > 0;) {
    const i = pick(scorer), l = lines[i]!, p = five[i]!.skill, far = p.shooting / (p.shooting + p.inside);
    if (left === 1 || roll() < 0.06) { l.free++; l.freeShots++; l.points++; left--; continue; }
    const three = left >= 3 && roll() < far * 0.72, points = three ? 3 : 2; l.points += points; l.made++; l.shots++; if (three) { l.threes++; l.threeShots++; } left -= points;
    if (roll() < 0.6) { const to = pick(passer.map((w, k) => (k === i ? 0 : w))); lines[to]!.assists++; }
  }
  const some = (n: number, w: number[], key: 'rebounds' | 'steals' | 'blocks' | 'turnovers' | 'fouls') => { for (let k = Math.floor(n + roll() * n * 0.6 + roll()); k > 0; k--) lines[pick(w)]![key]++; };
  some(8.6, big, 'rebounds'); some(1.5, guard, 'steals'); some(0.6, big, 'blocks'); some(1.7, scorer, 'turnovers'); some(1, guard, 'fouls');
  for (let k = Math.round(score * 0.48 + roll() * 3); k > 0; k--) { const i = pick(scorer), p = five[i]!.skill; lines[i]!.shots++; if (roll() < (p.shooting / (p.shooting + p.inside)) * 0.85) lines[i]!.threeShots++; }
  return lines;
}

/** Everybody's worth per game, best first. Winning teams get a push, and nobody wins it by playing a game or two. */
export function mvpRace(league: readonly (readonly Tally[])[], wins: (team: number) => number): Award[] {
  const most = Math.max(1, ...league.flatMap((t) => t.map((p) => p.games))), value = (a: Award) => (worth(a.line) / a.games) * (0.75 + 0.5 * wins(a.team));
  return league.flatMap((t, team) => t.map((p, i) => ({ team, i, ...p }))).filter((a) => a.games > 0 && a.games >= most * 0.6).sort((a, b) => value(b) - value(a) || a.team - b.team || a.i - b.i);
}
export const LEADERS = [['Points', 'points'], ['Rebounds', 'rebounds'], ['Assists', 'assists'], ['Steals', 'steals'], ['Blocks', 'blocks'], ['Threes made', 'threes']] as const satisfies readonly (readonly [string, keyof Line])[];
/** The best per game at one thing. */
export function leaders(league: readonly (readonly Tally[])[], key: keyof Line, n = 5): Award[] {
  const most = Math.max(1, ...league.flatMap((t) => t.map((p) => p.games)));
  return league.flatMap((t, team) => t.map((p, i) => ({ team, i, ...p }))).filter((a) => a.games > 0 && a.games >= most * 0.6).sort((a, b) => b.line[key] / b.games - a.line[key] / a.games || worth(b.line) - worth(a.line) || a.team - b.team || a.i - b.i).slice(0, n);
}
export const winnerOf = (a: Award) => squad(a.team)[a.i]!;
export const addTo = (t: Tally, l: Line) => { t.games++; t.line = addLine(t.line, l); };
