import { squad, TEAMS, type Line, type Person, type Tally } from '@midnight-hoops/sim';
import { h } from './dom.ts';
import { lookOf } from './looks.ts';
import { sprite, type Kit } from './sprites.ts';
import { kitOf } from './teams.ts';

const CUP = ['ggggg', 'ggggg', '.ggg.', '..g..', '..g..', '.ddd.'];
/** A player in their team's colors, as in a game; holding a trophy up when they have won something. */
export const portrait = (team: number, i: number, prize = false) => portraitOf(squad(team)[i]!, kitOf(team, true), prize);
export function portraitOf(p: Person, kit: Kit, prize = false): HTMLCanvasElement {
  const img = sprite(kit, { ...lookOf(p.name), inches: p.inches }, prize ? 'up' : 'stand', false, p.no), c = document.createElement('canvas'), top = prize ? 11 : 0; c.width = img.width; c.height = img.height + top;
  const g = c.getContext('2d')!; g.drawImage(img, 0, top); c.className = 'portrait'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', p.name);
  // Both hands are at the right of the drawing
  if (prize) { const x = 12, y = 0; for (const [grow, ink] of [[1, true], [0, false]] as const) CUP.forEach((row, r) => [...row].forEach((ch, k) => { if (ch === '.') return; g.fillStyle = ink ? '#160f1e' : ch === 'g' ? (k < 2 ? '#fff0a0' : '#ffd23f') : '#7a5cff'; g.fillRect(x + k * 2 - grow, 1 + y + r * 2 - grow, 2 + grow * 2, 2 + grow * 2); })); }
  return c;
}
export const teamOf = (team: number) => TEAMS[team]!.name;
const each = (n: number, games: number) => (games ? (n / games).toFixed(1) : '-');
/** The five main numbers, for one game or per game. */
export const statRow = (l: Line, games = 1) => h('dl', { class: 'big-stats' }, ...([['PTS', l.points], ['REB', l.rebounds], ['AST', l.assists], ['STL', l.steals], ['BLK', l.blocks]] as const).map(([k, n]) => h('div', {}, h('dt', {}, k), h('dd', {}, games === 1 ? n : each(n, games)))));
export const perGame = (t: Tally, key: keyof Line) => each(t.line[key], t.games);
