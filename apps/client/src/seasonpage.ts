import { type Award, GAMES, leaders, LEADERS, race, LENGTHS, newSeason, nextRival, nextSeason, ownSeries, parseSeason, playOut, ROUNDS, seriesWinner, skipDay, squad, standings, strength, TEAMS, type Difficulty, type Length, type Season, type Series, winnerOf } from '@midnight-hoops/sim';
import { h } from './dom.ts';
import { photo } from './photo.ts';
import { kitOf } from './teams.ts';
import { perGame, portrait, statRow, teamOf } from './portrait.ts';
import { cue } from './sound.ts';
import { levels, lineupEditor, options, swatch, teamGrid } from './pick.ts';

const KEY = 'midnight-hoops.season.v1';
const load = () => { try { return parseSeason(localStorage.getItem(KEY)); } catch { return null; } };
const LENGTH_NAMES = { 1: '1 game', 3: 'Best of 3', 7: 'Best of 7' } as const, nick = (id: number) => TEAMS[id]!.nick;
const button = (words: string, onclick: () => void, quiet = true, id?: string) => h('button', { type: 'button', class: quiet ? 'quiet' : null, id, onclick }, words);
type Tab = 'standings' | 'bracket' | 'results' | 'players' | 'awards' | 'lineup';

/** What had been won before a game. */
export interface Before { mvp: boolean; champion: boolean }
export const before = (s: Season): Before => ({ mvp: !!s.mvp, champion: s.champion !== null });
/** Everything between the games of a season. */
export class SeasonPage {
  season = load(); private tab: Tab = 'standings'; private team: number | null = null; private earned = 0;
  constructor(private root: HTMLElement, private hooks: { play: (s: Season) => void; back: () => void; lift: (s: Season) => void; random: () => number; /** Called with the season as it was before a game: pays for what was won. */ paid: (before: Before, played: boolean) => number }) {}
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
    const s = this.season!, rival = nextRival(s), mine = s.rows[s.team]!, series = ownSeries(s), out = s.playoffs && rival === null && s.champion === null, tabs: [Tab, string][] = [...(s.playoffs ? [['bracket', 'Playoffs'] as [Tab, string]] : []), ['standings', 'Standings'], ['results', 'Games'], ['players', 'Player stats'], ['awards', 'MVP and leaders'], ['lineup', 'Lineup']];
    if (!s.playoffs && this.tab === 'bracket') this.tab = 'standings';
    const last = s.results.at(-1), said = last ? `Last game: ${last.us > last.them ? 'won' : 'lost'} ${last.us}-${last.them} against the ${nick(last.rival)}.${this.earned ? ` +${this.earned} coins.` : ''}` : 'Your first game is up next.';
    const wins = series ? (series.a === s.team ? [series.wonA, series.wonB] : [series.wonB, series.wonA]) : null;
    const next = s.champion !== null
      ? [h('h2', {}, s.champion === s.team ? 'You are the champions!' : `The ${nick(s.champion)} are the champions`), h('div', { class: 'row-buttons' }, button('Play the next season', () => { this.season = nextSeason(s, this.hooks.random()); this.tab = 'standings'; this.save(); this.home(); }, false, 'next-day'), ...(s.champion === s.team ? [button('Watch the ceremony', () => this.hooks.lift(s))] : [])), ...(s.finalsMvp ? [h('p', {}, `Championship MVP: ${winnerOf(s.finalsMvp).name}. Season MVP: ${winnerOf(s.mvp!).name}.`)] : [])]
      : out ? [h('h2', {}, s.results.some((r) => r.round) ? 'Your season is over: knocked out' : 'You missed the playoffs'), h('p', {}, 'The others play on without you.'), h('div', { class: 'row-buttons' }, button('See who wins the championship', () => { playOut(s); this.save(); this.honor('finals'); }, false, 'next-day'))]
        : [h('h2', {}, s.playoffs ? `${ROUNDS[s.playoffs.length - 1]}${s.length > 1 ? `, game ${wins![0]! + wins![1]! + 1}` : ''}` : `Game ${s.day + 1} of ${GAMES}`), h('div', { class: 'match-up' }, swatch(rival!), h('span', {}, `Against the ${TEAMS[rival!]!.name}`), h('b', { title: 'Team rating' }, strength(rival!))),
          ...(wins && s.length > 1 ? [h('p', {}, wins[0] === wins[1] ? `The series is tied ${wins[0]}-${wins[1]}. First to ${(s.length + 1) / 2}.` : `You ${wins[0]! > wins[1]! ? 'lead' : 'trail'} the series ${wins[0]}-${wins[1]}. First to ${(s.length + 1) / 2}.`)] : []),
          h('div', { class: 'row-buttons' }, button('Play', () => this.hooks.play(s), false, 'next-day'), button('Skip to the result', () => { const was = before(s); skipDay(s); const n = this.hooks.paid(was, false); this.earned = n; this.finished(); }))];
    const body = h('div', { class: 'tab-body' }), bar = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Season pages' }, ...tabs.map(([k, words]) => h('button', { type: 'button', 'aria-pressed': String(k === this.tab), onclick: () => { this.tab = k; for (const b of bar.children) b.setAttribute('aria-pressed', String(b.textContent === words)); body.replaceChildren(this.show(s)); } }, words)));
    body.append(this.show(s));
    this.put(h('div', { class: 'title' }, swatch(s.team), h('h1', {}, TEAMS[s.team]!.name), h('b', { title: 'Wins and losses' }, `${mine.won}-${mine.lost}`), h('span', {}, `Season ${s.year}${s.titles ? `, ${s.titles} ${s.titles === 1 ? 'championship' : 'championships'}` : ''}`), h('button', { type: 'button', class: 'quiet', onclick: this.hooks.back }, 'Main menu')),
      h('div', { class: 'next-game' }, ...next, h('p', { id: 'last-game' }, said)), bar, body, h('div', { class: 'foot' }, button('Start over with a new team', () => this.restart())));
    this.root.querySelector<HTMLElement>('#next-day')!.focus({ preventScroll: true });
  }
  /** For a game played by hand, the coins are shown on the box score. */
  forget() { this.earned = 0; }
  /** Saves a finished game, and shows the ceremony when it won the championship. */
  finished() { const s = this.season!; if (s.playoffs) this.tab = 'bracket'; this.save(); if (s.champion === s.team) this.hooks.lift(s); else if (s.champion !== null) this.honor('finals'); else if (s.day === GAMES) this.honor('season'); else this.home(); }
  /** The page that hands out an MVP award. */
  honor(kind: 'season' | 'finals') {
    const s = this.season!, a = kind === 'season' ? s.mvp : s.finalsMvp; if (!a) { this.home(); return; }
    const p = winnerOf(a), next = race(s).slice(1, 4), on = button('Continue', () => this.home(), false);
    this.put(h('div', { class: 'award', id: 'award' }, h('p', { class: 'label' }, kind === 'season' ? `Season ${s.year}` : 'The championship'), h('h1', {}, kind === 'season' ? 'Most Valuable Player' : 'Championship MVP'), portrait(a.team, a.i, true), h('h2', {}, p.name), h('p', {}, a.team === s.team ? `${teamOf(a.team)}. That's your player!` : teamOf(a.team)), statRow(a.line, a.games), h('p', {}, a.games === 1 ? 'In the championship game' : `Per game, over ${a.games} games`), ...(kind === 'season' ? [h('p', {}, `Next in the vote: ${next.map((x) => `${winnerOf(x).name} (${TEAMS[x.team]!.short})`).join(', ')}`)] : []), on));
    on.focus({ preventScroll: true }); cue('shine'); cue('cheer', 0.2);
  }
  private restart() { this.put(h('h1', {}, 'Start over?'), h('p', {}, 'This season and your championships will be erased.'), h('div', { class: 'row-buttons' }, button('Keep my season', () => this.home(), false), button('Erase and pick a team', () => this.pick()))); }
  private show(s: Season): Node {
    if (this.tab === 'lineup') return lineupEditor(squad(s.team), s.lineup, (l) => { s.lineup = l; this.save(); });
    if (this.tab === 'bracket') return this.bracket(s);
    const table = (cols: string[], rows: (string | number)[][], mine = -1) => h('div', { class: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, ...cols.map((c) => h('th', { scope: 'col' }, c)))), h('tbody', {}, ...rows.map((r, i) => h('tr', { class: i === mine ? 'mine' : null }, h('th', { scope: 'row' }, r[0]!), ...r.slice(1).map((v) => h('td', {}, v)))))));
    if (this.tab === 'results') return s.results.length ? table(['Opponent', 'Result', 'Score', ''], [...s.results].reverse().map((r) => [TEAMS[r.rival]!.name, r.us > r.them ? 'Won' : 'Lost', `${r.us}-${r.them}`, r.round ? ROUNDS[r.round - 1]! : ''])) : h('p', {}, 'No games played yet.');
    if (this.tab === 'awards') return this.awards(s);
    if (this.tab === 'players') {
      const id = this.team ?? s.team, own = id === s.team, all = own ? s.stats : s.league[id]!, pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '-');
      const choose = h('select', { id: 'stats-team', onchange: (e: Event) => { this.team = Number((e.target as HTMLSelectElement).value); const body = this.root.querySelector('.tab-body')!; body.replaceChildren(this.show(s)); body.querySelector<HTMLElement>('select')!.focus(); } }, ...[...TEAMS].sort((a, b) => a.name.localeCompare(b.name)).map((x) => h('option', { value: x.id, selected: x.id === id }, x.name)));
      return h('div', {}, h('p', {}, h('label', { for: 'stats-team' }, 'Team '), choose), table(['Per game', 'G', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'TO', 'FG', '3PT', 'FT'], all.map((p, k) => ({ p, k })).filter(({ p }) => own || p.games).sort((a, b) => b.p.line.points - a.p.line.points || a.k - b.k).map(({ p, k }) => [squad(id)[k]!.name, p.games, ...(['points', 'rebounds', 'assists', 'steals', 'blocks', 'turnovers'] as const).map((x) => perGame(p, x)), pct(p.line.made, p.line.shots), pct(p.line.threes, p.line.threeShots), pct(p.line.free, p.line.freeShots)])), h('p', {}, own ? 'Includes the playoffs.' : 'Regular season.'));
    }
    const half = (east: boolean) => { const o = standings(s, east); return h('div', {}, h('h2', {}, east ? 'East' : 'West'), table(['Team', 'W', 'L', '+/-'], o.map((id, i) => { const r = s.rows[id]!, d = r.scored - r.against; return [`${i + 1}. ${nick(id)}`, r.won, r.lost, d > 0 ? `+${d}` : d]; }), o.indexOf(s.team))); }, mine = TEAMS[s.team]!.east;
    return h('div', {}, h('div', { class: 'two' }, half(mine), half(!mine)), h('p', {}, 'The top eight in each conference go to the playoffs.'));
  }
  private awards(s: Season): Node {
    const mine = (a: Award) => (a.team === s.team ? 'mine' : null), name = (a: Award) => `${winnerOf(a).name}, ${TEAMS[a.team]!.short}`, card = (title: string, a: Award) => h('div', { class: 'honor' }, portrait(a.team, a.i, true), h('div', {}, h('h2', {}, title), h('b', {}, winnerOf(a).name), h('span', {}, ` ${teamOf(a.team)}`), statRow(a.line, a.games))), top = race(s).slice(0, 5);
    if (!top.length) return h('p', {}, 'The MVP race starts after your first game.');
    return h('div', {}, ...(s.finalsMvp ? [card('Championship MVP', s.finalsMvp)] : []), ...(s.mvp ? [card('Season MVP', s.mvp)] : [h('h2', {}, 'MVP race'), h('ol', { class: 'race' }, ...top.map((a) => h('li', { class: mine(a) }, photo(winnerOf(a), kitOf(a.team, true)), h('b', {}, name(a)), h('span', {}, `${perGame(a, 'points')} points, ${perGame(a, 'rebounds')} rebounds, ${perGame(a, 'assists')} assists`))))]),
      h('h2', {}, 'League leaders, per game'), h('div', { class: 'leaders' }, ...LEADERS.map(([title, key]) => h('div', {}, h('h3', {}, title), h('ol', {}, ...leaders(s.league, key).map((a) => h('li', { class: mine(a) }, h('span', {}, name(a)), h('b', {}, perGame(a, key)))))))),
      h('p', {}, `Regular season only. The MVP is named after game ${GAMES}; winning games helps.`),
      ...(s.history.length ? [h('h2', {}, 'Past seasons'), h('div', { class: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, ...['Season', 'Champions', 'MVP', 'Championship MVP'].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', {}, ...[...s.history].reverse().map((x) => h('tr', { class: x.champion === s.team ? 'mine' : null }, h('th', { scope: 'row' }, x.year), h('td', {}, nick(x.champion)), h('td', {}, name(x.mvp)), h('td', {}, name(x.finalsMvp)))))))] : []));
  }
  private bracket(s: Season): Node {
    const one = (x: Series) => { const w = seriesWinner(s, x), side = (id: number, n: number) => h('div', { class: `${w === id ? 'won' : w !== null ? 'lost' : ''}${id === s.team ? ' mine' : ''}` }, swatch(id), h('span', {}, nick(id)), h('b', {}, n)); return h('div', { class: 'series' }, side(x.a, x.wonA), side(x.b, x.wonB)); };
    return h('div', { class: 'bracket' }, ...ROUNDS.map((name, i) => h('div', { class: 'round' }, h('h2', {}, name), ...(s.playoffs![i] ?? []).flatMap((x, k, all) => (all.length > 1 && (k === 0 || k === all.length / 2) ? [h('small', {}, k ? 'West' : 'East'), one(x)] : [one(x)])), ...(s.playoffs![i] ? [] : [h('p', {}, 'Still to come')]))));
  }
}
