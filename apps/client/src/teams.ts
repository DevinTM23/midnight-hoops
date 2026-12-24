import { fielded, sideOf, TEAMS, type Lineup, type Person, type Side } from '@midnight-hoops/sim';
import { DEMO_KITS, type Kit } from './sprites.ts';

/** One side of a game as it is shown: colors, names and numbers for the five on the court. */
export interface Club { id: number; name: string; short: string; color: string; kit: Kit; /** In their own color, for pictures of them. */ home: Kit; five: readonly Person[]; names: readonly string[] }
export const kitOf = (id: number, home: boolean): Kit => { const t = TEAMS[id]!; return home ? { shirt: t.color, shade: t.accent, shorts: t.dark } : { shirt: '#f4f1e6', shade: t.id === 13 ? t.accent : t.color, shorts: '#d8d3c0' }; };
/** You wear your colors; the computer's team is in white. */
export function club(id: number, lineup: Lineup, home: boolean): Club { const t = TEAMS[id]!, five = fielded(id, lineup); return { id, name: t.name, short: t.short, color: t.color, kit: kitOf(id, home), home: kitOf(id, true), five, names: five.map((p) => p.name) }; }
/** Your own team, in Midnight purple. */
export function myClub(five: readonly Person[]): Club { const kit = DEMO_KITS.home; return { id: -1, name: 'My team', short: 'YOU', color: kit.shirt, kit, home: kit, five, names: five.map((p) => p.name) }; }
export const sides = (a: Club, b: Club, more: number): [Side, Side] => [sideOf(a.five), sideOf(b.five, more)];
