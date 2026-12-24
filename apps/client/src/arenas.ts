import { TEAMS } from '@midnight-hoops/sim';

/** Where a team plays. Names as listed on English Wikipedia in December 2026 (CC BY-SA 4.0); words only, no logos. The buildings are simple models of the real ones. */
export interface Arena {
  name: string; city: string;
  /** Outline: 2 is an oval, 8 nearly a rectangle. Width, depth and height in metres. */
  plan: number; size: readonly [number, number, number];
  wall: string; roof: string; top: 'flat' | 'dome' | 'barrel' | 'swoop' | 'saddle' | 'ring' | 'net' | 'step';
  /** How much of the wall is lit glass, 0 to 1. */
  glass: number; ribs?: boolean; rise?: number;
  /** What stands around it. */
  sights: readonly string[];
}
const LIST: Record<string, Arena> = {
  ATL: { name: 'State Farm Arena', city: 'Atlanta', plan: 6, size: [140, 112, 34], wall: '#b9bec6', roof: '#7e8794', top: 'swoop', rise: 13, glass: 0.45, sights: ['towers', 'spire', 'star-stadium'] },
  BOS: { name: 'TD Garden', city: 'Boston', plan: 9, size: [128, 108, 42], wall: '#c9b98f', roof: '#6f7682', top: 'flat', glass: 0.2, sights: ['harbor', 'cable-bridge', 'towers'] },
  BKN: { name: 'Barclays Center', city: 'Brooklyn', plan: 3, size: [146, 112, 30], wall: '#7a4128', roof: '#4d7a52', top: 'ring', rise: 9, glass: 0.4, sights: ['brownstones', 'stone-bridge', 'empire'] },
  CHA: { name: 'Spectrum Center', city: 'Charlotte', plan: 5, size: [130, 108, 32], wall: '#a2604a', roof: '#9aa3ad', top: 'swoop', rise: 9, glass: 0.4, sights: ['towers', 'crown'] },
  CHI: { name: 'United Center', city: 'Chicago', plan: 6, size: [150, 124, 40], wall: '#cfc6b4', roof: '#8d939c', top: 'dome', rise: 10, glass: 0.22, sights: ['black-tower', 'towers', 'lake'] },
  CLE: { name: 'Rocket Arena', city: 'Cleveland', plan: 5, size: [132, 112, 34], wall: '#d2d6dc', roof: '#80868f', top: 'flat', glass: 0.6, sights: ['terminal', 'towers', 'lake'] },
  DAL: { name: 'American Airlines Center', city: 'Dallas', plan: 8, size: [146, 112, 34], wall: '#a35a40', roof: '#a9afb5', top: 'barrel', rise: 20, glass: 0.35, sights: ['ball-tower', 'towers'] },
  DEN: { name: 'Ball Arena', city: 'Denver', plan: 3.4, size: [136, 114, 34], wall: '#b06a4c', roof: '#c9ced4', top: 'dome', rise: 12, glass: 0.4, sights: ['snow-mountains', 'towers'] },
  DET: { name: 'Little Caesars Arena', city: 'Detroit', plan: 7, size: [156, 124, 30], wall: '#8e4b38', roof: '#59606c', top: 'step', rise: 12, glass: 0.4, sights: ['five-cylinders', 'towers', 'harbor'] },
  GSW: { name: 'Chase Center', city: 'San Francisco', plan: 2.2, size: [138, 122, 38], wall: '#e9edf0', roof: '#c4cbd2', top: 'flat', glass: 0.4, ribs: true, sights: ['harbor', 'red-bridge', 'pyramid-tower'] },
  HOU: { name: 'Toyota Center', city: 'Houston', plan: 4, size: [138, 118, 32], wall: '#c3b7a6', roof: '#7f8893', top: 'dome', rise: 8, glass: 0.5, sights: ['many-towers'] },
  IND: { name: 'Gainbridge Fieldhouse', city: 'Indianapolis', plan: 9, size: [142, 106, 28], wall: '#a3533a', roof: '#8a949b', top: 'barrel', rise: 24, glass: 0.4, sights: ['monument', 'towers'] },
  LAC: { name: 'Intuit Dome', city: 'Inglewood', plan: 2.4, size: [150, 124, 22], wall: '#dfe5ea', roof: '#eef3f7', top: 'net', rise: 26, glass: 0.45, sights: ['palms', 'hills', 'big-canopy'] },
  LAL: { name: 'Crypto.com Arena', city: 'Los Angeles', plan: 3, size: [142, 118, 36], wall: '#c8cdd2', roof: '#e3e6e8', top: 'saddle', rise: 9, glass: 0.5, sights: ['palms', 'many-towers', 'hills'] },
  MEM: { name: 'FedExForum', city: 'Memphis', plan: 4, size: [136, 114, 32], wall: '#a4583c', roof: '#7d8791', top: 'dome', rise: 9, glass: 0.4, sights: ['steel-pyramid', 'harbor', 'arch-bridge'] },
  MIA: { name: 'Kaseya Center', city: 'Miami', plan: 2.3, size: [138, 118, 36], wall: '#f2f4f4', roof: '#dfe5e8', top: 'dome', rise: 9, glass: 0.45, ribs: true, sights: ['palms', 'sea', 'white-towers'] },
  MIL: { name: 'Fiserv Forum', city: 'Milwaukee', plan: 5, size: [136, 114, 30], wall: '#b98a4e', roof: '#8b6238', top: 'swoop', rise: 24, glass: 0.55, sights: ['lake', 'towers'] },
  MIN: { name: 'Target Center', city: 'Minneapolis', plan: 9, size: [128, 112, 36], wall: '#d8dade', roof: '#5f7d5c', top: 'flat', glass: 0.4, sights: ['glass-towers', 'towers'] },
  NOP: { name: 'Smoothie King Center', city: 'New Orleans', plan: 4, size: [132, 110, 32], wall: '#4f8d9a', roof: '#c5cdd2', top: 'saddle', rise: 8, glass: 0.35, sights: ['superdome', 'towers', 'harbor'] },
  NYK: { name: 'Madison Square Garden', city: 'New York', plan: 2, size: [130, 130, 44], wall: '#cbb489', roof: '#8c8677', top: 'flat', glass: 0.12, ribs: true, sights: ['slab-tower', 'empire', 'many-towers'] },
  OKC: { name: 'Paycom Center', city: 'Oklahoma City', plan: 6, size: [136, 114, 32], wall: '#b9a182', roof: '#8a919a', top: 'flat', glass: 0.55, sights: ['lone-tower', 'low'] },
  ORL: { name: 'Kia Center', city: 'Orlando', plan: 5, size: [138, 116, 36], wall: '#dfe3e6', roof: '#aab3ba', top: 'swoop', rise: 7, glass: 0.65, sights: ['palms', 'lakes', 'wheel', 'towers'] },
  PHI: { name: 'Xfinity Mobile Arena', city: 'Philadelphia', plan: 2.6, size: [140, 120, 34], wall: '#b7a690', roof: '#6d7681', top: 'dome', rise: 9, glass: 0.35, sights: ['ball-parks', 'far-towers'] },
  PHX: { name: 'Mortgage Matchup Center', city: 'Phoenix', plan: 4, size: [130, 112, 32], wall: '#c98f62', roof: '#d9d4c8', top: 'dome', rise: 9, glass: 0.4, sights: ['red-mountains', 'palms', 'towers'] },
  POR: { name: 'Moda Center', city: 'Portland', plan: 3, size: [134, 116, 32], wall: '#b9b3a6', roof: '#6f7f86', top: 'saddle', rise: 13, glass: 0.45, sights: ['one-peak', 'harbor', 'steel-bridge', 'pines'] },
  SAC: { name: 'Golden 1 Center', city: 'Sacramento', plan: 7, size: [128, 110, 34], wall: '#dfe2e2', roof: '#9da6ac', top: 'step', rise: 6, glass: 0.7, sights: ['gold-bridge', 'harbor', 'towers', 'pines'] },
  SAS: { name: 'Frost Bank Center', city: 'San Antonio', plan: 6, size: [138, 118, 32], wall: '#c7a981', roof: '#8d8f8f', top: 'barrel', rise: 9, glass: 0.35, sights: ['needle', 'low', 'palms'] },
  TOR: { name: 'Scotiabank Arena', city: 'Toronto', plan: 9, size: [134, 108, 34], wall: '#c9bda2', roof: '#7d858e', top: 'step', rise: 10, glass: 0.3, sights: ['tall-needle', 'glass-towers', 'lake'] },
  UTA: { name: 'Delta Center', city: 'Salt Lake City', plan: 10, size: [116, 116, 36], wall: '#8fb0c0', roof: '#a9b3ba', top: 'step', rise: 7, glass: 0.8, sights: ['snow-mountains', 'temple', 'low'] },
  WAS: { name: 'Capital One Arena', city: 'Washington, D.C.', plan: 9, size: [132, 112, 34], wall: '#a9765c', roof: '#7a828b', top: 'barrel', rise: 9, glass: 0.4, sights: ['obelisk', 'capitol', 'low'] },
};
export const arenaOf = (team: number): Arena => LIST[TEAMS[team]!.short]!;
