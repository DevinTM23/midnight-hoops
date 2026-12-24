import { GAMES, LENGTHS, newSeason, nextRival, nextSeason, ownSeries, parseSeason, playOut, ROUNDS, seriesWinner, skipDay, squad, standings, strength, TEAMS, type Difficulty, type Length, type Season, type Series } from '@midnight-hoops/sim';
import { h } from './dom.ts';
import { levels, lineupEditor, options, swatch, teamGrid } from './pick.ts';

const KEY = 'midnight-hoops.season.v1';
const load = () => { try { return parseSeason(localStorage.getItem(KEY)); } catch { return null; } };
const LENGTH_NAMES = { 1: '1 game', 3: 'Best of 3', 7: 'Best of 7' } as const, nick = (id: number) => TEAMS[id]!.nick;
const button = (words: string, onclick: () => void, quiet = true, id?: string) => h('button', { type: 'button', class: quiet ? 'quiet' : null, id, onclick }, words);
type Tab = 'standings' | 'bracket' | 'results' | 'players' | 'lineup';

/** Everything between the games of a season. */
export class SeasonPage {
  season = load(); private tab: Tab = 'standings';
  constructor(private root: HTMLElement, private hooks: { play: (s: Season) => void; back: () => void; lift: (s: Season) => void; random: () => number }) {}
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.season)); } catch { /* Private windows can block this; the season then lasts for the visit. */ } }
  open() { if (this.season) this.home(); else this.pick(); }
  private put(...nodes: Node[]) { this.root.replaceChildren(h('div', { class: 'page' }, ...nodes)); this.root.scrollTop = 0; }
  private pick() { this.put(h('h1', {}, 'Pick your team for the season'), teamGrid(null, (id) => this.begin(id)), h('div', { class: 'foot' }, button('Back', () => (this.season ? this.home() : this.hooks.back())))); this.root.querySelector<HTMLElement>('.team')!.focus({ preventScroll: true }); }
  private begin(team: number) {
    let level: Difficulty = 'normal', length: Length = 3; const go = button('Start the season', () => { this.season = newSeason({ team, level, length, seed: this.hooks.random() }); this.tab = 'standings'; this.save(); this.home(); }, false);
    this.put(h('div', { class: 'title' }, swatch(team), h('h1', {}, TEAMS[team]!.name), h('b', {}, strength(team))), h('p', {}, `${GAMES} games, then the best eight teams in each conference go to the playoffs. Win four rounds and you are the champions.`),
      h('div', { class: 'side-panel narrow' }, h('span', { class: 'label' }, 'Difficulty'), levels(level, (d) => { level = d; }), h('span', { class: 'label' }, 'Playoff rounds'), options('Playoff rounds', LENGTHS.map((n) => [n, LENGTH_NAMES[n]] as const), length, (n) => { length = n; }), go, button('Back', () => this.pick())));
    go.focus({ preventScroll: true });
  }
  home() {
    const s = this.season!, rival = nextRival(s), mine = s.rows[s.team]!, series = ownSeries(s), out = s.playoffs && rival === null && s.champion === null, tabs: [Tab, string][] = [...(s.playoffs ? [['bracket', 'Playoffs'] as [Tab, string]] : []), ['standings', 'Standings'], ['results', 'Games'], ['players', 'Players'], ['lineup', 'Lineup']];
    if (!s.playoffs && this.tab === 'bracket') this.tab = 'standings';
    const last = s.results.at(-1), said = last ? `Last game: ${last.us > last.them ? 'won' : 'lost'} ${last.us}-${last.them} against the ${nick(last.rival)}.` : 'Your first game is up next.';
    const wins = series ? (series.a === s.team ? [series.wonA, series.wonB] : [series.wonB, series.wonA]) : null;
    const next = s.champion !== null
      ? [h('h2', {}, s.champion === s.team ? 'You are the champions!' : `The ${nick(s.champion)} are the champions`), h('div', { class: 'row-buttons' }, button('Play the next season', () => { this.season = nextSeason(s, this.hooks.random()); this.tab = 'standings'; this.save(); this.home(); }, false, 'next-day'), ...(s.champion === s.team ? [button('Watch the ceremony', () => this.hooks.lift(s))] : []))]
      : out ? [h('h2', {}, s.results.some((r) => r.round) ? 'Your season is over: knocked out' : 'You missed the playoffs'), h('p', {}, 'The others play on without you.'), h('div', { class: 'row-buttons' }, button('See who wins the championship', () => { playOut(s); this.save(); this.home(); }, false, 'next-day'))]
        : [h('h2', {}, s.playoffs ? `${ROUNDS[s.playoffs.length - 1]}${s.length > 1 ? `, game ${wins![0]! + wins![1]! + 1}` : ''}` : `Game ${s.day + 1} of ${GAMES}`), h('div', { class: 'match-up' }, swatch(rival!), h('span', {}, `Against the ${TEAMS[rival!]!.name}`), h('b', { title: 'Team rating' }, strength(rival!))),
          ...(wins && s.length > 1 ? [h('p', {}, wins[0] === wins[1] ? `The series is tied ${wins[0]}-${wins[1]}. First to ${(s.length + 1) / 2}.` : `You ${wins[0]! > wins[1]! ? 'lead' : 'trail'} the series ${wins[0]}-${wins[1]}. First to ${(s.length + 1) / 2}.`)] : []),
          h('div', { class: 'row-buttons' }, button('Play', () => this.hooks.play(s), false, 'next-day'), button('Skip to the result', () => { skipDay(s); this.finished(); }))];
    const body = h('div', { class: 'tab-body' }), bar = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Season pages' }, ...tabs.map(([k, words]) => h('button', { type: 'button', 'aria-pressed': String(k === this.tab), onclick: () => { this.tab = k; for (const b of bar.children) b.setAttribute('aria-pressed', String(b.textContent === words)); body.replaceChildren(this.show(s)); } }, words)));
    body.append(this.show(s));
    this.put(h('div', { class: 'title' }, swatch(s.team), h('h1', {}, TEAMS[s.team]!.name), h('b', { title: 'Wins and losses' }, `${mine.won}-${mine.lost}`), h('span', {}, `Season ${s.year}${s.titles ? `, ${s.titles} ${s.titles === 1 ? 'championship' : 'championships'}` : ''}`), h('button', { type: 'button', class: 'quiet', onclick: this.hooks.back }, 'Main menu')),
      h('div', { class: 'next-game' }, ...next, h('p', { id: 'last-game' }, said)), bar, body, h('div', { class: 'foot' }, button('Start over with a new team', () => this.restart())));
    this.root.querySelector<HTMLElement>('#next-day')!.focus({ preventScroll: true });
  }
  /** Saves a finished game, and shows the ceremony when it won the championship. */
  finished() { const s = this.season!; if (s.playoffs) this.tab = 'bracket'; this.save(); if (s.champion === s.team) this.hooks.lift(s); else this.home(); }
  private restart() { this.put(h('h1', {}, 'Start over?'), h('p', {}, 'This season and your championships will be erased.'), h('div', { class: 'row-buttons' }, button('Keep my season', () => this.home(), false), button('Erase and pick a team', () => this.pick()))); }
  private show(s: Season): Node {
    if (this.tab === 'lineup') return lineupEditor(s.team, s.lineup, (l) => { s.lineup = l; this.save(); });
    if (this.tab === 'bracket') return this.bracket(s);
    const table = (cols: string[], rows: (string | number)[][], mine = -1) => h('div', { class: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, ...cols.map((c) => h('th', { scope: 'col' }, c)))), h('tbody', {}, ...rows.map((r, i) => h('tr', { class: i === mine ? 'mine' : null }, h('th', { scope: 'row' }, r[0]!), ...r.slice(1).map((v) => h('td', {}, v)))))));
    if (this.tab === 'results') return s.results.length ? table(['Opponent', 'Result', 'Score', ''], [...s.results].reverse().map((r) => [TEAMS[r.rival]!.name, r.us > r.them ? 'Won' : 'Lost', `${r.us}-${r.them}`, r.round ? ROUNDS[r.round - 1]! : ''])) : h('p', {}, 'No games played yet.');
    if (this.tab === 'players') { const per = (n: number, g: number) => (g ? (n / g).toFixed(1) : '-'), pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '-'); return table(['Per game', 'G', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'FG', '3PT'], s.stats.map((p, i) => ({ p, i })).sort((a, b) => b.p.line.points - a.p.line.points || a.i - b.i).map(({ p: { games: g, line: l }, i }) => [squad(s.team)[i]!.name, g, per(l.points, g), per(l.rebounds, g), per(l.assists, g), per(l.steals, g), per(l.blocks, g), pct(l.made, l.shots), pct(l.threes, l.threeShots)])); }
    const half = (east: boolean) => { const o = standings(s, east); return h('div', {}, h('h2', {}, east ? 'East' : 'West'), table(['Team', 'W', 'L', '+/-'], o.map((id, i) => { const r = s.rows[id]!, d = r.scored - r.against; return [`${i + 1}. ${nick(id)}`, r.won, r.lost, d > 0 ? `+${d}` : d]; }), o.indexOf(s.team))); }, mine = TEAMS[s.team]!.east;
    return h('div', {}, h('div', { class: 'two' }, half(mine), half(!mine)), h('p', {}, 'The top eight in each conference go to the playoffs.'));
  }
  private bracket(s: Season): Node {
    const one = (x: Series) => { const w = seriesWinner(s, x), side = (id: number, n: number) => h('div', { class: `${w === id ? 'won' : w !== null ? 'lost' : ''}${id === s.team ? ' mine' : ''}` }, swatch(id), h('span', {}, nick(id)), h('b', {}, n)); return h('div', { class: 'series' }, side(x.a, x.wonA), side(x.b, x.wonB)); };
    return h('div', { class: 'bracket' }, ...ROUNDS.map((name, i) => h('div', { class: 'round' }, h('h2', {}, name), ...(s.playoffs![i] ?? []).flatMap((x, k, all) => (all.length > 1 && (k === 0 || k === all.length / 2) ? [h('small', {}, k ? 'West' : 'East'), one(x)] : [one(x)])), ...(s.playoffs![i] ? [] : [h('p', {}, 'Still to come')]))));
  }
}
