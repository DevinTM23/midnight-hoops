import { TEAMS } from '@midnight-hoops/sim';
import type { Near } from './around3d.ts';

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
  /** The city's own light and streets, how tall it is (1 is a big downtown), its neighbours to each side, and what fills the square in front. */
  around: { sky: string; haze: string; ground: string; street: string; walls: readonly string[]; tall: number; left: Near; right: Near; square: 'trees' | 'snow' | 'cabs' | 'lights' | 'balls' | 'palms' | 'pines' | 'blossom' };
}
const LIST: Record<string, Arena> = {
  ATL: { name: 'State Farm Arena', city: 'Atlanta', plan: 6, size: [140, 112, 34], wall: '#b9bec6', roof: '#7e8794', top: 'swoop', rise: 13, glass: 0.45, sights: ['towers', 'spire', 'star-stadium'],
    around: { sky: '#1a1440', haze: '#3a2a5c', ground: '#2f4a38', street: '#5a5670', walls: ['#8a7a88','#a08074','#6a7494'], tall: 0.9, left: 'big-wheel', right: 'rail-yard', square: 'trees' } },
  BOS: { name: 'TD Garden', city: 'Boston', plan: 9, size: [128, 108, 42], wall: '#c9b98f', roof: '#6f7682', top: 'flat', glass: 0.2, sights: ['harbor', 'cable-bridge', 'towers'],
    around: { sky: '#0c1838', haze: '#24365c', ground: '#33404a', street: '#4e5264', walls: ['#8e4e3e','#9a6450','#7a7480'], tall: 0.6, left: 'rowhouses', right: 'el-train', square: 'trees' } },
  BKN: { name: 'Barclays Center', city: 'Brooklyn', plan: 3, size: [146, 112, 30], wall: '#7a4128', roof: '#4d7a52', top: 'ring', rise: 9, glass: 0.4, sights: ['brownstones', 'stone-bridge', 'empire'],
    around: { sky: '#121230', haze: '#3a2c4c', ground: '#2c3040', street: '#565468', walls: ['#7a4a38','#8a5844','#6a4a44'], tall: 0.6, left: 'brownstones', right: 'rail-yard', square: 'cabs' } },
  CHA: { name: 'Spectrum Center', city: 'Charlotte', plan: 5, size: [130, 108, 32], wall: '#a2604a', roof: '#9aa3ad', top: 'swoop', rise: 9, glass: 0.4, sights: ['towers', 'crown'],
    around: { sky: '#101c44', haze: '#2a4a6c', ground: '#2f5240', street: '#5a6276', walls: ['#7484a4','#a2806c','#8a94ac'], tall: 0.75, left: 'light-rail', right: 'lake-park', square: 'trees' } },
  CHI: { name: 'United Center', city: 'Chicago', plan: 6, size: [150, 124, 40], wall: '#cfc6b4', roof: '#8d939c', top: 'dome', rise: 10, glass: 0.22, sights: ['black-tower', 'towers', 'lake'],
    around: { sky: '#0a1026', haze: '#28344c', ground: '#cfd8e6', street: '#444a5c', walls: ['#6a5048','#5a6078','#7c5a4a'], tall: 1, left: 'el-train', right: 'car-park', square: 'snow' } },
  CLE: { name: 'Rocket Arena', city: 'Cleveland', plan: 5, size: [132, 112, 34], wall: '#d2d6dc', roof: '#80868f', top: 'flat', glass: 0.6, sights: ['terminal', 'towers', 'lake'],
    around: { sky: '#0e1430', haze: '#34364c', ground: '#c4cedc', street: '#484c60', walls: ['#8a6a58','#6c7088','#a08468'], tall: 0.65, left: 'ballpark', right: 'warehouses', square: 'snow' } },
  DAL: { name: 'American Airlines Center', city: 'Dallas', plan: 8, size: [146, 112, 34], wall: '#a35a40', roof: '#a9afb5', top: 'barrel', rise: 20, glass: 0.35, sights: ['ball-tower', 'towers'],
    around: { sky: '#141848', haze: '#40366c', ground: '#4a5444', street: '#6a6a80', walls: ['#6c84b4','#8a94b0','#5a6c9c'], tall: 0.8, left: 'screens', right: 'flyover', square: 'lights' } },
  DEN: { name: 'Ball Arena', city: 'Denver', plan: 3.4, size: [136, 114, 34], wall: '#b06a4c', roof: '#c9ced4', top: 'dome', rise: 12, glass: 0.4, sights: ['snow-mountains', 'towers'],
    around: { sky: '#101a4a', haze: '#4a4a80', ground: '#d4deec', street: '#5a5e74', walls: ['#9a6a54','#7a80a0','#a88468'], tall: 0.65, left: 'coaster', right: 'rail-yard', square: 'snow' } },
  DET: { name: 'Little Caesars Arena', city: 'Detroit', plan: 7, size: [156, 124, 30], wall: '#8e4b38', roof: '#59606c', top: 'step', rise: 12, glass: 0.4, sights: ['five-cylinders', 'towers', 'harbor'],
    around: { sky: '#0c1024', haze: '#30303c', ground: '#b8c0cc', street: '#444450', walls: ['#7e4a3c','#8e5c48','#5c6070'], tall: 0.65, left: 'marquee', right: 'car-park', square: 'snow' } },
  GSW: { name: 'Chase Center', city: 'San Francisco', plan: 2.2, size: [138, 122, 38], wall: '#e9edf0', roof: '#c4cbd2', top: 'flat', glass: 0.4, ribs: true, sights: ['harbor', 'red-bridge', 'pyramid-tower'],
    around: { sky: '#16284c', haze: '#5a6c8c', ground: '#3a4c48', street: '#5c667c', walls: ['#d8d0c4','#c4ccd8','#e0c8b8'], tall: 0.6, left: 'silver-balls', right: 'sailboats', square: 'balls' } },
  HOU: { name: 'Toyota Center', city: 'Houston', plan: 4, size: [138, 118, 32], wall: '#c3b7a6', roof: '#7f8893', top: 'dome', rise: 8, glass: 0.5, sights: ['many-towers'],
    around: { sky: '#1a1c48', haze: '#5a4468', ground: '#36543a', street: '#66647a', walls: ['#8094b8','#a8a4a0','#6c80a4'], tall: 0.95, left: 'flyover', right: 'lake-park', square: 'trees' } },
  IND: { name: 'Gainbridge Fieldhouse', city: 'Indianapolis', plan: 9, size: [142, 106, 28], wall: '#a3533a', roof: '#8a949b', top: 'barrel', rise: 24, glass: 0.4, sights: ['monument', 'towers'],
    around: { sky: '#12163a', haze: '#343c60', ground: '#40523c', street: '#50546a', walls: ['#9a5844','#a87458','#7a7888'], tall: 0.55, left: 'warehouses', right: 'rail-yard', square: 'lights' } },
  LAC: { name: 'Intuit Dome', city: 'Inglewood', plan: 2.4, size: [150, 124, 22], wall: '#dfe5ea', roof: '#eef3f7', top: 'net', rise: 26, glass: 0.45, sights: ['palms', 'hills', 'big-canopy'],
    around: { sky: '#2c1c50', haze: '#c05a58', ground: '#5a5a44', street: '#6a6478', walls: ['#d8c4a8','#c8a88c','#b8b4b4'], tall: 0.32, left: 'car-park', right: 'lake-park', square: 'palms' } },
  LAL: { name: 'Crypto.com Arena', city: 'Los Angeles', plan: 3, size: [142, 118, 36], wall: '#c8cdd2', roof: '#e3e6e8', top: 'saddle', rise: 9, glass: 0.5, sights: ['palms', 'many-towers', 'hills'],
    around: { sky: '#241a4c', haze: '#a84a68', ground: '#4a4a48', street: '#706478', walls: ['#b8a898','#8a90a8','#d0b89c'], tall: 0.7, left: 'screens', right: 'flyover', square: 'palms' } },
  MEM: { name: 'FedExForum', city: 'Memphis', plan: 4, size: [136, 114, 32], wall: '#a4583c', roof: '#7d8791', top: 'dome', rise: 9, glass: 0.4, sights: ['steel-pyramid', 'harbor', 'arch-bridge'],
    around: { sky: '#141034', haze: '#4a2c50', ground: '#3c4c38', street: '#50485c', walls: ['#a05c44','#8a5040','#b08060'], tall: 0.4, left: 'neon-street', right: 'riverboat', square: 'lights' } },
  MIA: { name: 'Kaseya Center', city: 'Miami', plan: 2.3, size: [138, 118, 36], wall: '#f2f4f4', roof: '#dfe5e8', top: 'dome', rise: 9, glass: 0.45, ribs: true, sights: ['palms', 'sea', 'white-towers'],
    around: { sky: '#1c2060', haze: '#e0607c', ground: '#4a7a5c', street: '#7a7488', walls: ['#f0e4dc','#d8ecec','#f4d0c8'], tall: 0.85, left: 'cruise-ships', right: 'flyover', square: 'palms' } },
  MIL: { name: 'Fiserv Forum', city: 'Milwaukee', plan: 5, size: [136, 114, 30], wall: '#b98a4e', roof: '#8b6238', top: 'swoop', rise: 24, glass: 0.55, sights: ['lake', 'towers'],
    around: { sky: '#0c142c', haze: '#2c3c50', ground: '#c8d2de', street: '#464c5c', walls: ['#b88a5c','#a86c4c','#8a7a70'], tall: 0.5, left: 'beer-garden', right: 'warehouses', square: 'snow' } },
  MIN: { name: 'Target Center', city: 'Minneapolis', plan: 9, size: [128, 112, 36], wall: '#d8dade', roof: '#5f7d5c', top: 'flat', glass: 0.4, sights: ['glass-towers', 'towers'],
    around: { sky: '#0c1640', haze: '#344c80', ground: '#e0e8f4', street: '#4c566e', walls: ['#7a94bc','#8c8c9c','#6078a4'], tall: 0.75, left: 'ballpark', right: 'skyways', square: 'snow' } },
  NOP: { name: 'Smoothie King Center', city: 'New Orleans', plan: 4, size: [132, 110, 32], wall: '#4f8d9a', roof: '#c5cdd2', top: 'saddle', rise: 8, glass: 0.35, sights: ['superdome', 'towers', 'harbor'],
    around: { sky: '#1c1040', haze: '#6a3468', ground: '#3c5440', street: '#5a4c64', walls: ['#d8906c','#6cb0a8','#d8b870','#b87894'], tall: 0.4, left: 'balconies', right: 'riverboat', square: 'lights' } },
  NYK: { name: 'Madison Square Garden', city: 'New York', plan: 2, size: [130, 130, 44], wall: '#cbb489', roof: '#8c8677', top: 'flat', glass: 0.12, ribs: true, sights: ['slab-tower', 'empire', 'many-towers'],
    around: { sky: '#10142c', haze: '#38406a', ground: '#303444', street: '#5c5c6c', walls: ['#8a8478','#6c7488','#a08c74','#5a6078'], tall: 1.7, left: 'canyon', right: 'canyon', square: 'cabs' } },
  OKC: { name: 'Paycom Center', city: 'Oklahoma City', plan: 6, size: [136, 114, 32], wall: '#b9a182', roof: '#8a919a', top: 'flat', glass: 0.55, sights: ['lone-tower', 'low'],
    around: { sky: '#1c2458', haze: '#b06a5c', ground: '#8a5038', street: '#6c5c5c', walls: ['#b08a6c','#a07a68','#8a8c9c'], tall: 0.35, left: 'canal', right: 'derricks', square: 'lights' } },
  ORL: { name: 'Kia Center', city: 'Orlando', plan: 5, size: [138, 116, 36], wall: '#dfe3e6', roof: '#aab3ba', top: 'swoop', rise: 7, glass: 0.65, sights: ['palms', 'lakes', 'wheel', 'towers'],
    around: { sky: '#1a2260', haze: '#8a5a94', ground: '#3f7050', street: '#6c6c88', walls: ['#e8e0d4','#c8d8e4','#f0d4bc'], tall: 0.42, left: 'castle', right: 'flyover', square: 'palms' } },
  PHI: { name: 'Xfinity Mobile Arena', city: 'Philadelphia', plan: 2.6, size: [140, 120, 34], wall: '#b7a690', roof: '#6d7681', top: 'dome', rise: 9, glass: 0.35, sights: ['ball-parks', 'far-towers'],
    around: { sky: '#0e1432', haze: '#363c58', ground: '#4a4c50', street: '#4c4e60', walls: ['#8e5444','#a06a54','#74788c'], tall: 0.4, left: 'car-park', right: 'car-park', square: 'lights' } },
  PHX: { name: 'Mortgage Matchup Center', city: 'Phoenix', plan: 4, size: [130, 112, 32], wall: '#c98f62', roof: '#d9d4c8', top: 'dome', rise: 9, glass: 0.4, sights: ['red-mountains', 'palms', 'towers'],
    around: { sky: '#2c1848', haze: '#e8703c', ground: '#a86a42', street: '#806058', walls: ['#d8a87c','#c89068','#e0bc94'], tall: 0.4, left: 'cacti', right: 'light-rail', square: 'palms' } },
  POR: { name: 'Moda Center', city: 'Portland', plan: 3, size: [134, 116, 32], wall: '#b9b3a6', roof: '#6f7f86', top: 'saddle', rise: 13, glass: 0.45, sights: ['one-peak', 'harbor', 'steel-bridge', 'pines'],
    around: { sky: '#1c2c3c', haze: '#56707c', ground: '#2c5040', street: '#4c5a60', walls: ['#8a7a6c','#7c8c90','#a08870'], tall: 0.55, left: 'silos', right: 'rose-garden', square: 'pines' } },
  SAC: { name: 'Golden 1 Center', city: 'Sacramento', plan: 7, size: [128, 110, 34], wall: '#dfe2e2', roof: '#9da6ac', top: 'step', rise: 6, glass: 0.7, sights: ['gold-bridge', 'harbor', 'towers', 'pines'],
    around: { sky: '#1c1448', haze: '#7a4a80', ground: '#4a5c40', street: '#5c5870', walls: ['#c8b498','#a8a0a4','#b88c70'], tall: 0.45, left: 'light-beam', right: 'canal', square: 'trees' } },
  SAS: { name: 'Frost Bank Center', city: 'San Antonio', plan: 6, size: [138, 118, 32], wall: '#c7a981', roof: '#8d8f8f', top: 'barrel', rise: 9, glass: 0.35, sights: ['needle', 'low', 'palms'],
    around: { sky: '#201440', haze: '#c0604c', ground: '#6c5c40', street: '#6c5a58', walls: ['#d8b488','#c89870','#b08474'], tall: 0.35, left: 'old-mission', right: 'canal', square: 'palms' } },
  TOR: { name: 'Scotiabank Arena', city: 'Toronto', plan: 9, size: [134, 108, 34], wall: '#c9bda2', roof: '#7d858e', top: 'step', rise: 10, glass: 0.3, sights: ['tall-needle', 'glass-towers', 'lake'],
    around: { sky: '#0a1434', haze: '#2c4468', ground: '#c4d0e0', street: '#465068', walls: ['#7c98bc','#94a4bc','#6880a8'], tall: 1.15, left: 'dome-stadium', right: 'rail-yard', square: 'snow' } },
  UTA: { name: 'Delta Center', city: 'Salt Lake City', plan: 10, size: [116, 116, 36], wall: '#8fb0c0', roof: '#a9b3ba', top: 'step', rise: 7, glass: 0.8, sights: ['snow-mountains', 'temple', 'low'],
    around: { sky: '#141c54', haze: '#6a5c94', ground: '#e4ecf8', street: '#5c6078', walls: ['#a89888','#8890a8','#b8a48c'], tall: 0.4, left: 'ski-slope', right: 'light-rail', square: 'snow' } },
  WAS: { name: 'Capital One Arena', city: 'Washington, D.C.', plan: 9, size: [132, 112, 34], wall: '#a9765c', roof: '#7a828b', top: 'barrel', rise: 9, glass: 0.4, sights: ['obelisk', 'capitol', 'low'],
    around: { sky: '#141a3c', haze: '#4a4870', ground: '#44583f', street: '#5a5a6c', walls: ['#e0d8c8','#ccc0ac','#a87860'], tall: 0.3, left: 'gate', right: 'pool', square: 'blossom' } },
};
export const arenaOf = (team: number): Arena => LIST[TEAMS[team]!.short]!;
