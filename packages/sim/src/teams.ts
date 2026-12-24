import { abilityOf } from './abilities.ts';
import type { Skill } from './play.ts';
import type { Side } from './match.ts';
import { clamp } from './court.ts';
import { ROSTERS } from './rosters.ts';

/** NBA teams: names and colors as text only, no logos. Ids will be in saved games, so never reorder this list. */
export interface Team { id: number; name: string; /** The part after the city. */ nick: string; short: string; east: boolean; color: string; accent: string; dark: string }
const LIST: readonly (readonly [city: string, nick: string, short: string, side: 'E' | 'W', color: string, accent: string, dark: string])[] = [
  ['Atlanta', 'Hawks', 'ATL', 'E', '#d9303b', '#fdd23a', '#26282a'], ['Boston', 'Celtics', 'BOS', 'E', '#0a7a3c', '#ffffff', '#065427'], ['Brooklyn', 'Nets', 'BKN', 'E', '#26262b', '#ffffff', '#111114'], ['Charlotte', 'Hornets', 'CHA', 'E', '#1a8ca3', '#ffffff', '#281c6e'], ['Chicago', 'Bulls', 'CHI', 'E', '#cc1a3c', '#ffffff', '#1a1012'],
  ['Cleveland', 'Cavaliers', 'CLE', 'E', '#7e0a35', '#fdbb30', '#4c0620'], ['Dallas', 'Mavericks', 'DAL', 'W', '#1a5bc0', '#dfe4e8', '#0a2342'], ['Denver', 'Nuggets', 'DEN', 'W', '#16294f', '#fec524', '#8b2131'], ['Detroit', 'Pistons', 'DET', 'E', '#1f48b4', '#ffffff', '#c8102e'], ['Golden State', 'Warriors', 'GSW', 'W', '#1f4a9c', '#ffc72c', '#142f66'],
  ['Houston', 'Rockets', 'HOU', 'W', '#ce1141', '#ffffff', '#5e0a20'], ['Indiana', 'Pacers', 'IND', 'E', '#0a2d62', '#fdbb30', '#061c3e'], ['Los Angeles', 'Clippers', 'LAC', 'W', '#c8102e', '#ffffff', '#1d428a'], ['Los Angeles', 'Lakers', 'LAL', 'W', '#fdb927', '#552583', '#d99a12'], ['Memphis', 'Grizzlies', 'MEM', 'W', '#5d76a9', '#ffffff', '#12173f'],
  ['Miami', 'Heat', 'MIA', 'E', '#1c1a1e', '#f9a01b', '#98002e'], ['Milwaukee', 'Bucks', 'MIL', 'E', '#0c5a2c', '#eee1c6', '#07371b'], ['Minnesota', 'Timberwolves', 'MIN', 'W', '#143463', '#78be20', '#0c2340'], ['New Orleans', 'Pelicans', 'NOP', 'W', '#13315f', '#d9b777', '#c8102e'], ['New York', 'Knicks', 'NYK', 'E', '#1a6ec0', '#f58426', '#0e4a86'],
  ['Oklahoma City', 'Thunder', 'OKC', 'W', '#1689cf', '#ffffff', '#ef3b24'], ['Orlando', 'Magic', 'ORL', 'E', '#0f78c4', '#ffffff', '#15171a'], ['Philadelphia', '76ers', 'PHI', 'E', '#1468b8', '#ffffff', '#ed174c'], ['Phoenix', 'Suns', 'PHX', 'W', '#33206f', '#f59b1f', '#1d1160'], ['Portland', 'Trail Blazers', 'POR', 'W', '#26262a', '#ffffff', '#e03a3e'],
  ['Sacramento', 'Kings', 'SAC', 'W', '#5a2d81', '#dfe4e8', '#351a4e'], ['San Antonio', 'Spurs', 'SAS', 'W', '#2b2e32', '#dfe4e8', '#111315'], ['Toronto', 'Raptors', 'TOR', 'E', '#ce1141', '#ffffff', '#1c1a1e'], ['Utah', 'Jazz', 'UTA', 'W', '#4b2a86', '#ffffff', '#2a1550'], ['Washington', 'Wizards', 'WAS', 'E', '#0f2f63', '#ffffff', '#e31837'],
];
export const TEAMS: readonly Team[] = LIST.map(([city, nick, short, side, color, accent, dark], id) => ({ id, name: `${city} ${nick}`, nick, short, east: side === 'E', color, accent, dark }));

export const SLOTS = ['Point guard', 'Shooting guard', 'Small forward', 'Power forward', 'Center'] as const;
export const SLOT_CODES = ['PG', 'SG', 'SF', 'PF', 'C'] as const;
export interface Person { name: string; /** For the scoreboard and calls. */ last: string; no: string; /** As listed: G, GF, F, FC or C. */ pos: string; inches: number; born: number | null; skill: Skill }
const SUFFIX = /^(?:Jr\.|Sr\.|II|III|IV)$/;
function person(line: string): Person {
  const [name = '', no = '', pos = '', inches = '', born = '', ...r] = line.split('|'), words = name.split(' '), end = SUFFIX.test(words.at(-1)!) ? -2 : -1, [shooting, inside, passing, defense, speed] = r.map((v) => Number(v) / 10) as [number, number, number, number, number];
  return { name, last: words.length > 1 ? words.slice(end).join(' ') : name, no, pos, inches: Number(inches), born: Number(born) || null, skill: { shooting, inside, passing, defense, speed } };
}
const SQUADS = ROSTERS.map((t) => t.split(';').map(person));
/** Ten players: the usual starting five in position order, then the bench the same way. */
export const squad = (team: number): readonly Person[] => SQUADS[team]!;
/** One number out of 99. What somebody is best at counts extra. */
export function overall(p: Person): number { const v = Object.values(p.skill).sort((a, b) => b - a); return Math.min(99, Math.round((v.reduce((n, x) => n + x, 0) / 5) * 5.5 + ((v[0]! + v[1]!) / 2) * 4.5)); }

/** Five places in the squad, in position order. */
export type Lineup = readonly number[];
export const USUAL: Lineup = [0, 1, 2, 3, 4];
/** Five different players who exist; anything else gives the usual five. */
export const lineupOr = (l: unknown): Lineup => (Array.isArray(l) && l.length === 5 && new Set(l).size === 5 && l.every((n) => Number.isInteger(n) && n >= 0 && n < 10) ? (l as number[]) : USUAL);
export const fielded = (team: number, l: Lineup = USUAL): Person[] => l.map((i) => squad(team)[i]!);
export const strength = (team: number, l: Lineup = USUAL) => Math.round(fielded(team, l).reduce((n, p) => n + overall(p), 0) / 5);

/** How much better or worse the computer's players are than their ratings, out of 10. */
export const DIFFICULTY = { easy: -1.5, normal: 0, hard: 1, pro: 2 } as const;
export type Difficulty = keyof typeof DIFFICULTY;
export function sideOf(people: readonly Person[], more = 0): Side { return { players: people.map(({ skill }) => { const out = { ...skill }; for (const k of Object.keys(out) as (keyof Skill)[]) out[k] = clamp(out[k] + more, 1, 10); return out; }), special: people.map((p) => abilityOf(p.name)) }; }
