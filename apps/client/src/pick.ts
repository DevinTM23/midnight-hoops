import { ABILITIES, abilityOf, DIFFICULTY, lineupOr, overall, SLOT_CODES, squad, strength, TEAMS, USUAL, type Difficulty, type Lineup, type Person } from '@midnight-hoops/sim';
import { h } from './dom.ts';
import { photo } from './photo.ts';
import { DEMO_KITS } from './sprites.ts';

/** What was chosen last time. Kept on this device. */
export interface Choice { team: number; /** Null is a surprise. */ rival: number | null; level: Difficulty; lineups: Record<number, Lineup> }
const KEY = 'midnight-hoops.choice.v1', isTeam = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < TEAMS.length;
export function parseChoice(text: string | null): Choice | null {
  let r: Record<string, unknown>; try { r = JSON.parse(text ?? 'null') as Record<string, unknown>; } catch { return null; }
  if (typeof r !== 'object' || r === null || !isTeam(r.team)) return null;
  const lineups: Record<number, Lineup> = {}; if (typeof r.lineups === 'object' && r.lineups !== null) for (const [k, v] of Object.entries(r.lineups)) if (isTeam(Number(k))) lineups[Number(k)] = lineupOr(v);
  return { team: r.team, rival: isTeam(r.rival) && r.rival !== r.team ? r.rival : null, level: typeof r.level === 'string' && Object.hasOwn(DIFFICULTY, r.level) ? (r.level as Difficulty) : 'normal', lineups };
}
const load = () => { try { return parseChoice(localStorage.getItem(KEY)); } catch { return null; } };
const save = (c: Choice) => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* Private windows can block this; the choice then lasts for the visit. */ } };
const BY_NAME = [...TEAMS].sort((a, b) => a.name.localeCompare(b.name)), LEVELS: readonly [Difficulty, string][] = [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['pro', 'Pro']];
export const swatch = (id: number) => { const t = TEAMS[id]!, el = h('span', { class: 'patch', 'aria-hidden': 'true' }); el.style.background = `linear-gradient(135deg, ${t.color} 62%, ${t.accent} 62%)`; return el; };
const height = (n: number) => `${Math.floor(n / 12)}'${Math.round(n % 12)}"`;

/** All 30 teams as buttons. */
export const teamGrid = (chosen: number | null, pick: (id: number) => void) => h('div', { class: 'grid' }, ...BY_NAME.map((t) => h('button', { type: 'button', class: 'team', 'aria-pressed': String(t.id === chosen), onclick: () => pick(t.id) }, swatch(t.id), h('span', {}, t.name), h('b', { title: 'Team rating' }, strength(t.id)))));
/** A row of buttons, one of them pressed. */
export function options<T>(name: string, list: readonly (readonly [T, string])[], chosen: T, pick: (v: T) => void) { const row = h('div', { class: 'levels', role: 'group', 'aria-label': name }, ...list.map(([v, words]) => h('button', { type: 'button', 'aria-pressed': String(v === chosen), onclick: (e: Event) => { pick(v); for (const b of row.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, words))); return row; }
export const levels = (chosen: Difficulty, pick: (d: Difficulty) => void) => options('Difficulty', LEVELS, chosen, pick);
/** A team's players: pick two and they trade places. */
/** Their special ability, with what it does on hover. */
export const giftOf = (p: Person) => { const k = abilityOf(p.name); return k && h('small', { class: 'gift', title: ABILITIES[k].about }, `\u2605 ${ABILITIES[k].name}`); };
export function lineupEditor(people: readonly Person[], from: Lineup, changed: (l: Lineup) => void) {
  const list = h('div', { class: 'squad' }), note = h('p', { role: 'status' }); let line = [...from], held: number | null = null;
  const tap = (i: number) => {
    if (held === null) held = i; else {
      const a = line.indexOf(held), b = line.indexOf(i);
      if (held !== i && (a >= 0 || b >= 0)) { const was = held; line = line.map((p) => (p === was ? i : p === i ? was : p)); held = null; changed(line); } else held = held === i ? null : i;
    }
    draw(); list.querySelector<HTMLElement>(`[data-i="${i}"]`)?.focus({ preventScroll: true });
  };
  const row = (p: Person, i: number, slot: string) => h('button', { type: 'button', class: 'person', 'data-i': i, 'aria-pressed': String(held === i), onclick: () => tap(i) }, h('span', { class: 'slot' }, slot), h('span', { class: 'who' }, photo(p, DEMO_KITS.home), h('span', {}, p.name, h('small', {}, `#${p.no}  ${height(p.inches)}`), giftOf(p))), ...(['shooting', 'inside', 'passing', 'defense', 'speed'] as const).map((k) => h('span', { class: 'stat' }, h('small', {}, k.slice(0, 3).toUpperCase()), Math.min(99, Math.round(p.skill[k] * 10)))), h('b', { title: 'Overall' }, overall(p)));
  const draw = () => {
    list.replaceChildren(h('h2', {}, 'Starting five'), ...line.map((i, s) => row(people[i]!, i, SLOT_CODES[s]!)), h('h2', {}, 'Bench'), ...people.flatMap((p, i) => (line.includes(i) ? [] : [row(p, i, p.pos)])));
    note.textContent = held === null ? 'To make a change, tap a player, then who they swap with.' : `Now tap who ${people[held]!.name} swaps with.`;
  };
  draw(); return h('div', {}, list, note);
}

/** The two pages before a game: pick a team, then set up the game. */
export class Picker {
  choice = load();
  constructor(private root: HTMLElement, private play: (c: Choice) => void, private back: () => void) {}
  open() { if (this.choice) this.setup(this.choice); else this.teams(); }
  private put(...nodes: Node[]) { this.root.replaceChildren(h('div', { class: 'page' }, ...nodes)); this.root.scrollTop = 0; }
  private teams() {
    const pick = (id: number) => { this.choice = { level: 'normal', lineups: {}, ...this.choice, team: id, rival: this.choice?.rival === id ? null : this.choice?.rival ?? null }; save(this.choice); this.setup(this.choice); };
    this.put(h('h1', {}, 'Pick your team'), teamGrid(this.choice?.team ?? null, pick),
      h('div', { class: 'foot' }, h('button', { type: 'button', class: 'quiet', onclick: () => (this.choice ? this.setup(this.choice) : this.back()) }, 'Back')));
    this.root.querySelector<HTMLElement>('.team[aria-pressed="true"], .team')!.focus({ preventScroll: true });
  }
  private setup(c: Choice) {
    const t = TEAMS[c.team]!, total = h('b', {}, strength(c.team, c.lineups[c.team] ?? USUAL)), go = h('button', { type: 'button', id: 'tip-off', onclick: () => this.play(c) }, 'Tip off');
    const five = lineupEditor(squad(c.team), c.lineups[c.team] ?? USUAL, (line) => { c.lineups[c.team] = line; save(c); total.textContent = String(strength(c.team, line)); });
    const rival = h('select', { id: 'rival', onchange: () => { c.rival = rival.value === '' ? null : Number(rival.value); save(c); } }, h('option', { value: '' }, 'Surprise me'), ...BY_NAME.filter((x) => x.id !== c.team).map((x) => h('option', { value: x.id, selected: x.id === c.rival }, `${x.name} (${strength(x.id)})`)));
    const level = levels(c.level, (k) => { c.level = k; save(c); });
    this.put(h('div', { class: 'title' }, swatch(c.team), h('h1', {}, t.name), total, h('button', { type: 'button', class: 'quiet', onclick: () => this.teams() }, 'Change team')),
      h('div', { class: 'setup' }, five, h('div', { class: 'side-panel' }, h('label', { for: 'rival' }, 'Opponent'), rival, h('span', { class: 'label' }, 'Difficulty'), level, go, h('button', { type: 'button', class: 'quiet', onclick: this.back }, 'Main menu'))));
    go.focus({ preventScroll: true });
  }
}
