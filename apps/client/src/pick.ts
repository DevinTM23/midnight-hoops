import { DIFFICULTY, lineupOr, overall, SLOT_CODES, squad, strength, TEAMS, USUAL, type Difficulty, type Lineup, type Person } from '@midnight-hoops/sim';
import { h } from './dom.ts';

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
const swatch = (id: number) => { const t = TEAMS[id]!, el = h('span', { class: 'patch', 'aria-hidden': 'true' }); el.style.background = `linear-gradient(135deg, ${t.color} 62%, ${t.accent} 62%)`; return el; };
const height = (n: number) => `${Math.floor(n / 12)}'${Math.round(n % 12)}"`;

/** The two pages before a game: pick a team, then set up the game. */
export class Picker {
  choice = load();
  constructor(private root: HTMLElement, private play: (c: Choice) => void, private back: () => void) {}
  open() { if (this.choice) this.setup(this.choice); else this.teams(); }
  private put(...nodes: Node[]) { this.root.replaceChildren(h('div', { class: 'page' }, ...nodes)); this.root.scrollTop = 0; }
  private teams() {
    const pick = (id: number) => { this.choice = { level: 'normal', lineups: {}, ...this.choice, team: id, rival: this.choice?.rival === id ? null : this.choice?.rival ?? null }; save(this.choice); this.setup(this.choice); };
    this.put(h('h1', {}, 'Pick your team'), h('div', { class: 'grid' }, ...BY_NAME.map((t) => h('button', { type: 'button', class: 'team', 'aria-pressed': String(t.id === this.choice?.team), onclick: () => pick(t.id) }, swatch(t.id), h('span', {}, t.name), h('b', { title: 'Team rating' }, strength(t.id))))),
      h('div', { class: 'foot' }, h('button', { type: 'button', class: 'quiet', onclick: () => (this.choice ? this.setup(this.choice) : this.back()) }, 'Back')));
    this.root.querySelector<HTMLElement>('.team[aria-pressed="true"], .team')!.focus({ preventScroll: true });
  }
  private setup(c: Choice) {
    const t = TEAMS[c.team]!, people = squad(c.team); let line = [...(c.lineups[c.team] ?? USUAL)], held: number | null = null;
    const list = h('div', { class: 'squad' }), total = h('b', {}), go = h('button', { type: 'button', id: 'tip-off', onclick: () => this.play(c) }, 'Tip off');
    /** Pick two players and they trade places. */
    const tap = (i: number) => {
      if (held === null) held = i; else {
        const a = line.indexOf(held), b = line.indexOf(i);
        if (held !== i && (a >= 0 || b >= 0)) { const was = held; line = line.map((p) => (p === was ? i : p === i ? was : p)); c.lineups[c.team] = line; save(c); held = null; } else held = held === i ? null : i;
      }
      draw(); list.querySelector<HTMLElement>(`[data-i="${i}"]`)?.focus({ preventScroll: true });
    };
    const row = (p: Person, i: number, slot: string) => h('button', { type: 'button', class: 'person', 'data-i': i, 'aria-pressed': String(held === i), onclick: () => tap(i) }, h('span', { class: 'slot' }, slot), h('span', { class: 'who' }, p.name, h('small', {}, `#${p.no}  ${height(p.inches)}`)), ...(['shooting', 'inside', 'passing', 'defense', 'speed'] as const).map((k) => h('span', { class: 'stat' }, h('small', {}, k.slice(0, 3).toUpperCase()), Math.min(99, Math.round(p.skill[k] * 10)))), h('b', { title: 'Overall' }, overall(p)));
    const draw = () => {
      total.textContent = String(strength(c.team, line));
      list.replaceChildren(h('h2', {}, 'Starting five'), ...line.map((i, s) => row(people[i]!, i, SLOT_CODES[s]!)), h('h2', {}, 'Bench'), ...people.flatMap((p, i) => (line.includes(i) ? [] : [row(p, i, p.pos)])));
      note.textContent = held === null ? 'To make a change, tap a player, then who they swap with.' : `Now tap who ${people[held]!.name} swaps with.`;
    };
    const note = h('p', { role: 'status' });
    const rival = h('select', { id: 'rival', onchange: () => { c.rival = rival.value === '' ? null : Number(rival.value); save(c); } }, h('option', { value: '' }, 'Surprise me'), ...BY_NAME.filter((x) => x.id !== c.team).map((x) => h('option', { value: x.id, selected: x.id === c.rival }, `${x.name} (${strength(x.id)})`)));
    const level = h('div', { class: 'levels', role: 'group', 'aria-label': 'Difficulty' }, ...LEVELS.map(([k, name]) => h('button', { type: 'button', 'aria-pressed': String(k === c.level), onclick: (e: Event) => { c.level = k; save(c); for (const b of level.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, name)));
    this.put(h('div', { class: 'title' }, swatch(c.team), h('h1', {}, t.name), total, h('button', { type: 'button', class: 'quiet', onclick: () => this.teams() }, 'Change team')),
      h('div', { class: 'setup' }, h('div', {}, list, note), h('div', { class: 'side-panel' }, h('label', { for: 'rival' }, 'Opponent'), rival, h('span', { class: 'label' }, 'Difficulty'), level, go, h('button', { type: 'button', class: 'quiet', onclick: this.back }, 'Main menu'))));
    draw(); go.focus({ preventScroll: true });
  }
}
