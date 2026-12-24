import { describe, expect, it } from 'vitest';
import { CARDS, chanceOf, clubResult, clubSide, clubStrength, FIRST_WIN, gameCoins, inTier, LADDER, newClub, openPack, PACKS, parseClub, SPARE, strength, TIERS, tierOf, type PackKind } from '../src/index.ts';
const kinds = Object.keys(PACKS) as PackKind[], rich = (seed = 1) => ({ ...newClub(seed), coins: 1e8 });
describe('a new club', () => {
  it('starts with five different, modest players and coins for one pack', () => { for (let i = 1; i < 200; i++) { const c = newClub(i); expect(new Set(c.cards).size).toBe(5); expect(clubStrength(c)).toBeGreaterThan(59); expect(clubStrength(c)).toBeLessThan(69); expect(c.coins).toBeGreaterThanOrEqual(PACKS.rookie.price); expect(clubSide(c).players).toHaveLength(5); } });
});
describe('packs', () => {
  it('cost coins, and cannot be opened without enough', () => { const c = newClub(1); c.coins = 199; const was = JSON.stringify(c); expect(openPack(c, 'rookie')).toBeNull(); expect(JSON.stringify(c)).toBe(was); c.coins = 200; expect(openPack(c, 'rookie')).toHaveLength(3); expect(c.coins).toBeLessThan(200); });
  it('have odds that add up to 100', () => { for (const k of kinds) for (const o of PACKS[k].cards) expect(TIERS.reduce((n, t) => n + o[t], 0)).toBe(100); });
  it('keep to the odds they show', () => { for (const k of kinds) { const c = rich(3), n = 4000, seen = { bronze: 0, silver: 0, gold: 0, star: 0 }; for (let i = 0; i < n; i++) { const got = new Set(openPack(c, k)!.map((p) => { expect(tierOf(p.person)).toBe(p.tier); return p.tier; })); for (const t of got) seen[t]++; } for (const t of TIERS) expect(Math.abs((seen[t] / n) * 100 - chanceOf(k, t)), `${k} ${t}`).toBeLessThan(2.5); } });
  it('never hold the same player twice, and turn spares into coins', () => { const c = rich(5); let spares = 0; for (let i = 0; i < 400; i++) { const had = new Set(c.cards), before = c.coins, got = openPack(c, 'pro')!; expect(new Set(got.map((g) => g.person.name)).size).toBe(3); for (const g of got) { expect(g.spare).toBe(had.has(g.person.name) ? SPARE[g.tier] : 0); if (g.spare) spares++; } expect(c.coins).toBe(before - 500 + got.reduce((n, g) => n + g.spare, 0)); } expect(spares).toBeGreaterThan(50); expect(new Set(c.cards).size).toBe(c.cards.length); });
  it('cannot be opened again and again for profit', () => { for (const k of kinds) { const back = PACKS[k].cards.reduce((n, o) => n + TIERS.reduce((m, t) => m + (o[t] / 100) * SPARE[t], 0), 0); expect(back).toBeLessThan(PACKS[k].price * 0.6); } });
  it('hold the same players after a reload', () => { const a = rich(9), b = parseClub(JSON.stringify(a))!; expect(openPack(a, 'allstar')).toEqual(openPack(b, 'allstar')); });
  it('can fill the whole album', () => { expect(TIERS.reduce((n, t) => n + inTier(t).length, 0)).toBe(CARDS); const c = rich(2); for (let i = 0; i < 6000 && c.cards.length < CARDS; i++) openPack(c, kinds[i % 3]!); expect(c.cards.length).toBe(CARDS); });
});
describe('coins', () => {
  it('pay more for winning, harder and longer games, and little for skipping', () => { const g = { won: true, level: 'normal', minutes: 2, played: true } as const; expect(gameCoins(g)).toBe(150); expect(gameCoins({ ...g, won: false })).toBe(60); expect(gameCoins({ ...g, level: 'pro' })).toBeGreaterThan(gameCoins({ ...g, level: 'hard' })); expect(gameCoins({ ...g, minutes: 3 })).toBeGreaterThan(150); expect(gameCoins({ ...g, minutes: 1 })).toBeLessThan(150); expect(gameCoins({ ...g, played: false })).toBeLessThan(gameCoins({ won: false, level: 'easy', minutes: 1, played: true })); });
  it('pay extra the first time you beat a team, once', () => { const c = newClub(1); expect(clubResult(c, 4, false)).toBe(0); expect(clubResult(c, 4, true)).toBe(FIRST_WIN); expect(clubResult(c, 4, true)).toBe(0); expect(c).toMatchObject({ won: 2, lost: 1, beaten: [4] }); });
  it('the ladder has every team once, weakest first', () => { expect(new Set(LADDER).size).toBe(30); expect(strength(LADDER[0]!)).toBeLessThan(strength(LADDER[29]!)); });
});
describe('saved clubs', () => {
  it('come back the same', () => { const c = rich(4); openPack(c, 'pro'); clubResult(c, 3, true); expect(parseClub(JSON.stringify(c))).toEqual(c); });
  it('refuse damage, and mend what can be mended', () => { const c = newClub(1); for (const bad of ['', 'null', '{', '{"v":1}', ...[{ coins: -5 }, { coins: 1.5 }, { coins: '9' }, { cards: [] }, { line: 3 }, { seed: -1 }].map((x) => JSON.stringify({ ...c, ...x }))]) expect(parseClub(bad)).toBeNull(); const m = parseClub(JSON.stringify({ ...c, cards: [...c.cards, 'Nobody At All', c.cards[0]], line: ['Nobody At All', c.line[1], c.line[1]] }))!; expect(m.cards).toEqual(c.cards); expect(new Set(m.line).size).toBe(5); });
});
