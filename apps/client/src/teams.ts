import { flat, type Skill } from '@midnight-hoops/sim';
import { DEMO_KITS, type Kit } from './sprites.ts';

/** Stand-in teams until the real ones arrive. */
export interface Team { name: string; short: string; kit: Kit; players: readonly Skill[]; names: readonly string[] }
const five: readonly Skill[] = [{ ...flat(6), passing: 8, speed: 8, inside: 4 }, { ...flat(6), shooting: 8, speed: 7, inside: 5 }, { ...flat(6), speed: 7 }, { ...flat(6), inside: 7, defense: 7, speed: 5 }, { ...flat(5), inside: 9, defense: 8, shooting: 3, speed: 4 }], names = ['Point guard', 'Shooting guard', 'Small forward', 'Power forward', 'Center'];
export const TEAMS: readonly [Team, Team] = [{ name: 'Midnight', short: 'MID', kit: DEMO_KITS.home, players: five, names }, { name: 'Visitors', short: 'VIS', kit: DEMO_KITS.away, players: five, names }];
