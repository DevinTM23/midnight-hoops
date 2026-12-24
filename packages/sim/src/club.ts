import { clamp } from './court.ts';
import { createRng, nextFloat, type Rng } from './rng.ts';
import { overall, sideOf, squad, strength, TEAMS, type Difficulty, type Person } from './teams.ts';
import type { Side } from './match.ts';

/** Your own team, built from packs. Coins come from playing and are never sold. Players are kept by name, so new rosters do not mix them up. */
export type Tier = 'bronze' | 'silver' | 'gold' | 'star';
export const TIERS: readonly Tier[] = ['star', 'gold', 'silver', 'bronze'];
export const tierOf = (p: Person): Tier => { const o = overall(p); return o >= 85 ? 'star' : o >= 75 ? 'gold' : o >= 65 ? 'silver' : 'bronze'; };
/** What a card you already have turns into. */
export const SPARE: Record<Tier, number> = { bronze: 20, silver: 50, gold: 250, star: 600 };
export interface Card { person: Person; team: number; i: number }
const ALL: readonly Card[] = TEAMS.flatMap((t) => squad(t.id).map((person, i) => ({ person, team: t.id, i }))), BY_NAME = new Map(ALL.map((c) => [c.person.name, c]));
export const CARDS = ALL.length;
export const cardOf = (name: string) => BY_NAME.get(name);
export const inTier = (t: Tier) => ALL.filter((c) => tierOf(c.person) === t);

type Odds = Record<Tier, number>;
/** Chances in percent for each of the three cards. */
export const PACKS = {
  rookie: { name: 'Rookie pack', price: 200, cards: [{ bronze: 68, silver: 29, gold: 3, star: 0 }, { bronze: 68, silver: 29, gold: 3, star: 0 }, { bronze: 68, silver: 29, gold: 3, star: 0 }] },
  pro: { name: 'Pro pack', price: 500, cards: [{ bronze: 0, silver: 85, gold: 14, star: 1 }, { bronze: 45, silver: 47, gold: 8, star: 0 }, { bronze: 45, silver: 47, gold: 8, star: 0 }] },
  allstar: { name: 'All-Star pack', price: 1200, cards: [{ bronze: 0, silver: 0, gold: 90, star: 10 }, { bronze: 0, silver: 74, gold: 24, star: 2 }, { bronze: 0, silver: 74, gold: 24, star: 2 }] },
} as const satisfies Record<string, { name: string; price: number; cards: readonly Odds[] }>;
export type PackKind = keyof typeof PACKS;
/** The chance, in percent, of at least one card of a level in a pack. */
export const chanceOf = (kind: PackKind, t: Tier) => (1 - PACKS[kind].cards.reduce((n, o) => n * (1 - o[t] / 100), 1)) * 100;

export interface MyClub { v: 1; coins: number; cards: string[]; line: string[]; seed: number; opened: number; beaten: number[]; won: number; lost: number }
export interface Pull extends Card { tier: Tier; /** Coins for a card you had already, or 0. */ spare: number }
const pickFrom = <T>(rng: Rng, list: readonly T[]): T => list[Math.floor(nextFloat(rng) * list.length)]!;
const FITS = [['G'], ['G', 'GF'], ['F', 'GF'], ['F', 'FC'], ['C', 'FC']];
/** A new club: five modest players, one for each position, and enough coins for a first pack. */
export function newClub(seed: number): MyClub {
  const rng = createRng(seed), five: string[] = [];
  FITS.forEach((pos, slot) => { const good = slot === 1 || slot === 3; five.push(pickFrom(rng, ALL.filter(({ person: p }) => pos.includes(p.pos) && !five.includes(p.name) && (good ? overall(p) >= 65 && overall(p) < 70 : overall(p) >= 60 && overall(p) < 65))).person.name); });
  return { v: 1, coins: 250, cards: five, line: [...five], seed, opened: 0, beaten: [], won: 0, lost: 0 };
}
/** Buys and opens a pack. Null when there are not enough coins. What is inside is settled by the seed, so reloading cannot change it. */
export function openPack(c: MyClub, kind: PackKind): Pull[] | null {
  const pack = PACKS[kind]; if (c.coins < pack.price) return null;
  c.coins -= pack.price; const rng = createRng((c.seed + ++c.opened * 7907) >>> 0), got: Pull[] = [];
  for (const odds of pack.cards) {
    let r = nextFloat(rng) * 100, tier: Tier = 'silver'; for (const t of TIERS) { if (r < odds[t]) { tier = t; break; } r -= odds[t]; }
    const card = pickFrom(rng, inTier(tier).filter((x) => !got.some((g) => g.person === x.person))), had = c.cards.includes(card.person.name), spare = had ? SPARE[tier] : 0;
    if (had) c.coins += spare; else c.cards.push(card.person.name); got.push({ ...card, tier, spare });
  }
  return got;
}
export const clubFive = (c: MyClub): Person[] => c.line.map((n) => cardOf(n)!.person);
export const clubStrength = (c: MyClub) => Math.round(clubFive(c).reduce((n, p) => n + overall(p), 0) / 5);
export const clubSide = (c: MyClub): Side => sideOf(clubFive(c));
/** All 30 teams, weakest first: the order to beat them in. */
export const LADDER: readonly number[] = TEAMS.map((t) => t.id).sort((a, b) => strength(a) - strength(b) || a - b);

const TIMES: Record<Difficulty, number> = { easy: 0.75, normal: 1, hard: 1.4, pro: 1.8 };
export const FIRST_WIN = 100, MVP_COINS = 300, TITLE_COINS = 1000;
/** Coins for one game. Harder and longer games pay more; letting the computer play pays very little. */
export function gameCoins(o: { won: boolean; level: Difficulty; minutes: number; played: boolean }): number {
  if (!o.played) return o.won ? 20 : 10;
  return Math.round((o.won ? 150 : 60) * TIMES[o.level] * clamp(0.4 + 0.3 * o.minutes, 0.7, 1.3) / 5) * 5;
}
/** Counts a finished game for your own team. Gives the extra coins for beating somebody the first time. */
export function clubResult(c: MyClub, rival: number, won: boolean): number {
  if (!won) { c.lost++; return 0; } c.won++; if (c.beaten.includes(rival)) return 0; c.beaten.push(rival); return FIRST_WIN;
}

/** Reads a saved club. Anything that does not add up gives null; players no longer in the rosters are dropped. */
export function parseClub(text: string | null): MyClub | null {
  try {
    const r = JSON.parse(text ?? 'null') as MyClub, whole = (n: unknown, max: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;
    if (!r || r.v !== 1 || !whole(r.coins, 1e9) || !whole(r.seed, 0xffffffff) || !whole(r.opened, 1e7) || !whole(r.won, 1e7) || !whole(r.lost, 1e7) || !Array.isArray(r.cards) || !Array.isArray(r.line) || !Array.isArray(r.beaten)) return null;
    const cards = [...new Set(r.cards)].filter((n) => typeof n === 'string' && BY_NAME.has(n)); if (cards.length < 5) return null;
    const line = [...new Set(r.line)].filter((n) => cards.includes(n)).slice(0, 5); for (const n of cards) if (line.length < 5 && !line.includes(n)) line.push(n);
    return { v: 1, coins: r.coins, cards, line, seed: r.seed, opened: r.opened, beaten: [...new Set(r.beaten)].filter((n) => whole(n, TEAMS.length - 1)), won: r.won, lost: r.lost };
  } catch { return null; }
}
