import { describe, expect, it } from 'vitest';
import { createMatch, DIFFICULTY, fielded, lineupOr, matchWinner, nextPlay, overall, playFinished, sideOf, simulate, squad, strength, TEAMS, USUAL } from '../src/index.ts';

describe('NBA teams', () => {
  it('has 30, 15 in each conference, all different', () => { expect(TEAMS).toHaveLength(30); expect(TEAMS.filter((t) => t.east)).toHaveLength(15); expect(new Set(TEAMS.map((t) => t.short)).size).toBe(30); TEAMS.forEach((t, i) => { expect(t.id).toBe(i); for (const c of [t.color, t.accent, t.dark]) expect(c).toMatch(/^#[0-9a-f]{6}$/); }); });
  it('has ten complete players on every team, and nobody on two', () => {
    const names: string[] = [];
    for (const t of TEAMS) { const s = squad(t.id); expect(s, t.name).toHaveLength(10); for (const p of s) { names.push(p.name); expect(p.name.length).toBeGreaterThan(3); expect(p.no, p.name).toMatch(/^\d{1,2}$/); expect(p.inches).toBeGreaterThan(66); for (const v of Object.values(p.skill)) { expect(v, p.name).toBeGreaterThanOrEqual(1); expect(v, p.name).toBeLessThanOrEqual(10); } } }
    expect(new Set(names).size).toBe(300);
  });
  it('puts players with the right team, matching the order of the list', () => { const has = (short: string, name: string) => expect(squad(TEAMS.find((t) => t.short === short)!.id).some((p) => p.name === name), name).toBe(true); has('LAL', 'Luka Dončić'); has('DEN', 'Nikola Jokić'); has('GSW', 'Stephen Curry'); has('SAS', 'Victor Wembanyama'); has('WAS', 'Trae Young'); });
  it('knows a last name without its suffix lost', () => { const p = TEAMS.flatMap((t) => squad(t.id)); expect(p.find((x) => x.name === 'Michael Porter Jr.')!.last).toBe('Porter Jr.'); expect(p.find((x) => x.name === 'Stephen Curry')!.last).toBe('Curry'); });
  it('rates stars above the rest', () => { const p = TEAMS.flatMap((t) => squad(t.id)), best = [...p].sort((a, b) => overall(b) - overall(a)).slice(0, 12).map((x) => x.name); expect(best).toContain('Nikola Jokić'); for (const x of p) { expect(overall(x)).toBeGreaterThan(25); expect(overall(x)).toBeLessThanOrEqual(99); } });
});
describe('lineups and difficulty', () => {
  it('falls back to the usual five when a saved lineup is damaged', () => { for (const bad of [null, 'x', [0, 1, 2], [0, 0, 1, 2, 3], [0, 1, 2, 3, 10], [0, 1, 2, 3, 1.5]]) expect(lineupOr(bad)).toBe(USUAL); expect(lineupOr([9, 1, 2, 3, 4])).toEqual([9, 1, 2, 3, 4]); });
  it('keeps ratings between 1 and 10', () => { for (const d of Object.values(DIFFICULTY)) for (const p of sideOf(fielded(0), d * 4).players) for (const v of Object.values(p)) { expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(10); } });
  const wins = (a: number, b: number, more: number) => { let n = 0; const games = 40; for (let i = 1; i <= games; i++) { const m = createMatch(i, [sideOf(fielded(a)), sideOf(fielded(b), more)], 60); while (!m.over) { const s = nextPlay(m, { assist: 2, aimSpeed: 1 }); simulate(m, s); playFinished(m, s); } if (matchWinner(m) === 0) n++; } return n / games; };
  it('makes harder levels harder', () => { const [easy, , , pro] = Object.values(DIFFICULTY).map((d) => wins(1, 27, d)) as [number, number, number, number]; expect(easy).toBeGreaterThan(pro + 0.25); });
  it('lets the stronger team win more often, but not always', () => { const order = [...TEAMS].sort((a, b) => strength(b.id) - strength(a.id)), w = wins(order[0]!.id, order[29]!.id, 0); expect(w).toBeGreaterThan(0.55); expect(w).toBeLessThan(1); });
});
