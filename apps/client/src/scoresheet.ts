import { playerOfGame, squad, totals, type Line, type Match } from '@midnight-hoops/sim';
import { h } from './dom.ts';
import { portrait, statRow } from './portrait.ts';
import type { Club } from './teams.ts';

const head = (first: string, cols: readonly (readonly [string, string])[]) => h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, first), ...cols.map(([t, title]) => h('th', { scope: 'col', title }, t))));
const COLS = [['PTS', 'Points'], ['FG', 'Shots made and taken'], ['3PT', 'Threes made and taken'], ['FT', 'Free throws made and taken'], ['REB', 'Rebounds'], ['AST', 'Assists'], ['STL', 'Steals'], ['BLK', 'Blocks'], ['TO', 'Turnovers'], ['PF', 'Fouls']] as const;
const cells = (l: Line) => [h('td', { class: 'total' }, l.points), ...[`${l.made}-${l.shots}`, `${l.threes}-${l.threeShots}`, `${l.free}-${l.freeShots}`, l.rebounds, l.assists, l.steals, l.blocks, l.turnovers, l.fouls].map((v) => h('td', {}, v))];
/** Points by quarter, then every player, yours first. */
export function scoresheet(m: Match, teams: readonly [Club, Club]): HTMLElement {
  const played = m.byPeriod.filter((_, i) => m.over || i + 1 < m.period), count = Math.max(4, played.length);
  const quarters = Array.from({ length: count }, (_, i) => [i < 4 ? String(i + 1) : i === 4 ? 'OT' : `${i - 3}OT`, ''] as const);
  const row = (side: 0 | 1) => h('tr', {}, h('th', { scope: 'row' }, teams[side].name), ...quarters.map((_, i) => h('td', {}, played[i]?.[side] ?? '-')), h('td', { class: 'total' }, m.score[side]));
  const box = (side: 0 | 1) => h('table', {}, head(teams[side].name, COLS), h('tbody', {}, ...m.lines[side].map((l, i) => h('tr', {}, h('th', { scope: 'row' }, teams[side].names[i]!), ...cells(l))), h('tr', {}, h('th', { scope: 'row' }, 'Team'), ...cells(totals(m, side)))));
  const best = m.over ? playerOfGame(m) : null, star = best && teams[best.side].five[best.slot]!;
  const award = best && star ? [h('div', { class: 'honor', id: 'player-of-game' }, portrait(teams[best.side].id, squad(teams[best.side].id).indexOf(star)), h('div', {}, h('h2', {}, 'Player of the game'), h('b', {}, star.name), statRow(m.lines[best.side][best.slot]!)))] : [];
  return h('div', {}, ...award, h('table', {}, head('Team', [...quarters, ['T', 'Total']]), h('tbody', {}, row(0), row(1))), box(0), box(1));
}
