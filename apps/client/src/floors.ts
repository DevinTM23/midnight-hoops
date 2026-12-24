import { ARC, COURT, HOOP, MID, PAINT, TEAMS } from '@midnight-hoops/sim';

/** What a home court looks like. Colors and words only: no team's logo is drawn. */
export interface Floor {
  /** The boards, and how they are laid. */
  wood: string; laid?: 'parquet' | 'herringbone';
  /** Inside the three-point line, when it is stained another shade. */
  arc?: string;
  /** The lane, the strips behind the hoops and the strips along the sides. Left out, they are bare wood. */
  key?: string; ends?: string; sides?: string;
  lines: string;
  /** The middle: a disc, its rim and the letters on it. */
  disc?: string; rim?: string; mark: string; ink: string;
  /** Words behind the hoops, and along the sides. */
  end: string; side: string; words: string; sideWords?: string;
  /** A picture in the grain of the wood. */
  grain?: 'mountains' | 'skyline' | 'claws' | 'pinwheel' | 'honeycomb' | 'pines' | 'peaks';
}
const PALE = '#ecd3a6', LIGHT = '#e4bd82', WARM = '#dba968', DEEP = '#b98249', GREY = '#cfc3ae';
/**
 * The regular courts, as near as we could find for 2026-27. Checked against photographs or reports of the new season:
 * ATL BOS CHI CLE DAL DEN DET GSW HOU IND LAC LAL MEM MIA MIN NYK OKC ORL PHI PHX SAC TOR WAS. The others are from general knowledge, and may be a season behind.
 */
const LIST: Record<string, Floor> = {
  ATL: { wood: DEEP, key: '#c8202f', ends: '#17171a', sides: '#17171a', lines: '#ffffff', disc: '#c8202f', rim: '#fdd23a', mark: 'ATL', ink: '#ffffff', end: 'ATLANTA', side: 'HAWKS', words: '#fdd23a' },
  BOS: { wood: '#d9a04e', laid: 'parquet', key: '#0a7a3c', ends: '#0a7a3c', sides: '#0a7a3c', lines: '#ffffff', disc: '#0a7a3c', rim: '#ffffff', mark: 'BOS', ink: '#ffffff', end: 'BOSTON', side: 'CELTICS', words: '#ffffff' },
  BKN: { wood: GREY, laid: 'herringbone', key: '#1b1b1f', ends: '#1b1b1f', sides: '#1b1b1f', lines: '#ffffff', disc: '#1b1b1f', rim: '#ffffff', mark: 'BKN', ink: '#ffffff', end: 'BROOKLYN', side: 'NETS', words: '#ffffff' },
  CHA: { wood: LIGHT, grain: 'honeycomb', key: '#1a8ca3', ends: '#281c6e', sides: '#281c6e', lines: '#ffffff', disc: '#281c6e', rim: '#1a8ca3', mark: 'CHA', ink: '#ffffff', end: 'CHARLOTTE', side: 'HORNETS', words: '#ffffff' },
  CHI: { wood: PALE, key: '#cc1a2c', ends: '#cc1a2c', lines: '#16161a', mark: 'BULLS', ink: '#cc1a2c', end: 'CHICAGO', side: 'BULLS', words: '#ffffff', sideWords: '#16161a' },
  CLE: { wood: PALE, key: '#6f1233', ends: '#6f1233', sides: '#6f1233', lines: '#2a0c16', mark: 'CLE', ink: '#6f1233', rim: '#fdbb30', end: 'CLEVELAND', side: 'CAVALIERS', words: '#fdbb30' },
  DAL: { wood: PALE, grain: 'skyline', key: '#1558c0', ends: '#1558c0', sides: '#1558c0', lines: '#1a2440', disc: '#1558c0', rim: '#1a2440', mark: 'DAL', ink: '#ffffff', end: 'DALLAS', side: 'MAVERICKS', words: '#ffffff' },
  DEN: { wood: LIGHT, grain: 'mountains', key: '#12264a', lines: '#12264a', disc: '#12264a', rim: '#fec524', mark: 'DEN', ink: '#fec524', end: 'DENVER', side: 'NUGGETS', words: '#12264a' },
  DET: { wood: '#e2c08e', ends: '#1d48a8', sides: '#cc1f33', lines: '#1d48a8', disc: '#cc1f33', rim: '#1d48a8', mark: 'DETROIT', ink: '#ffffff', end: 'DETROIT', side: 'PISTONS', words: '#ffffff' },
  GSW: { wood: LIGHT, ends: '#fdc021', sides: '#fdc021', lines: '#1d428a', disc: '#1d428a', rim: '#fdc021', mark: 'GS', ink: '#fdc021', end: 'GOLDEN STATE', side: 'WARRIORS', words: '#1d428a' },
  HOU: { wood: PALE, key: '#ce1130', ends: '#ce1130', lines: '#ce1130', disc: '#ce1130', rim: '#f6b81c', mark: 'HOU', ink: '#f6b81c', end: 'HOUSTON', side: 'ROCKETS', words: '#f6b81c', sideWords: '#ce1130' },
  IND: { wood: '#ecc795', key: '#14305f', ends: '#14305f', lines: '#14305f', disc: '#14305f', rim: '#fdbb30', mark: 'IND', ink: '#fdbb30', end: 'INDIANA', side: 'PACERS', words: '#ffffff', sideWords: '#14305f' },
  LAC: { wood: PALE, key: '#12264a', ends: '#12264a', sideWords: '#12264a', lines: '#12264a', disc: '#12264a', rim: '#c8102e', mark: 'LAC', ink: '#ffffff', end: 'LOS ANGELES', side: 'CLIPPERS', words: '#ffffff' },
  LAL: { wood: '#e9b445', key: '#552583', ends: '#552583', sides: '#552583', lines: '#552583', disc: '#fdb927', rim: '#552583', mark: 'LA', ink: '#552583', end: 'LOS ANGELES', side: 'LAKERS', words: '#fdb927' },
  MEM: { wood: LIGHT, arc: 'rgba(70,96,150,.16)', key: '#1c3568', ends: '#12173f', sides: '#12173f', lines: '#12173f', disc: '#12173f', rim: '#5d76a9', mark: 'MEM', ink: '#ffffff', end: 'MEMPHIS', side: 'GRIZZLIES', words: '#f5b112' },
  MIA: { wood: LIGHT, key: '#f0a22a', ends: '#7e0f26', sides: '#17151a', lines: '#8a1028', disc: '#17151a', rim: '#f9a01b', mark: 'MIA', ink: '#f9a01b', end: 'MIAMI', side: 'HEAT', words: '#ffffff' },
  MIL: { wood: '#ead0a0', arc: 'rgba(120,72,24,.24)', key: '#0c5a2c', ends: '#0c5a2c', sides: '#0c5a2c', lines: '#0c4a26', disc: '#0c5a2c', rim: '#eee1c6', mark: 'MKE', ink: '#eee1c6', end: 'MILWAUKEE', side: 'BUCKS', words: '#eee1c6' },
  MIN: { wood: LIGHT, grain: 'pines', key: '#8b929c', ends: '#143463', sides: '#143463', lines: '#143463', disc: '#143463', rim: '#5fae2e', mark: 'MIN', ink: '#ffffff', end: 'TIMBERWOLVES', side: 'MINNESOTA', words: '#78be20' },
  NOP: { wood: WARM, key: '#13315f', ends: '#13315f', sides: '#13315f', lines: '#ffffff', disc: '#13315f', rim: '#d9b777', mark: 'NOLA', ink: '#d9b777', end: 'NEW ORLEANS', side: 'PELICANS', words: '#d9b777' },
  NYK: { wood: '#d9ad72', key: '#1a5cb4', ends: '#1a5cb4', lines: '#ffffff', disc: '#1a5cb4', rim: '#f58426', mark: 'NY', ink: '#f58426', end: 'NEW YORK', side: 'KNICKS', words: '#f58426', sideWords: '#1a5cb4' },
  OKC: { wood: LIGHT, key: '#2a94d6', ends: '#2a94d6', sides: '#2a94d6', lines: '#12325c', disc: '#2a94d6', rim: '#12325c', mark: 'OKC', ink: '#ffffff', end: 'OKLAHOMA CITY', side: 'THUNDER', words: '#ffffff' },
  ORL: { wood: '#dcab68', laid: 'parquet', key: '#0f6cc4', ends: '#0f6cc4', sides: '#0f6cc4', lines: '#ffffff', disc: '#0f6cc4', rim: '#15171a', mark: 'ORL', ink: '#ffffff', end: 'ORLANDO', side: 'MAGIC', words: '#ffffff' },
  PHI: { wood: '#dcb57c', key: '#1457b0', ends: '#1457b0', sides: '#1457b0', lines: '#ffffff', mark: 'PHILA', ink: '#d0203c', rim: '#1457b0', end: 'PHILADELPHIA', side: '76ERS', words: '#ffffff' },
  PHX: { wood: '#a97642', key: '#4a2596', ends: '#19142a', sides: '#19142a', lines: '#ffffff', disc: '#19142a', rim: '#f0801f', mark: 'PHX', ink: '#f59b1f', end: 'PHOENIX', side: 'SUNS', words: '#f59b1f' },
  POR: { wood: WARM, grain: 'pinwheel', key: '#cf2a30', ends: '#17171a', sides: '#17171a', lines: '#ffffff', disc: '#17171a', rim: '#cf2a30', mark: 'RIP CITY', ink: '#ffffff', end: 'PORTLAND', side: 'TRAIL BLAZERS', words: '#ffffff' },
  SAC: { wood: PALE, key: '#5a2d81', ends: '#5a2d81', sides: '#5a2d81', lines: '#ffffff', disc: '#5a2d81', rim: '#ffffff', mark: 'SAC', ink: '#ffffff', end: 'SACRAMENTO', side: 'KINGS', words: '#ffffff' },
  SAS: { wood: '#d8b182', key: '#a9afb5', ends: '#141518', sides: '#141518', lines: '#141518', disc: '#141518', rim: '#c4ced4', mark: 'SA', ink: '#c4ced4', end: 'SAN ANTONIO', side: 'SPURS', words: '#c4ced4' },
  TOR: { wood: PALE, arc: 'rgba(120,72,30,.26)', grain: 'claws', ends: '#ce1130', sides: '#ce1130', lines: '#17151a', disc: '#ce1130', rim: '#17151a', mark: 'TOR', ink: '#ffffff', end: 'TORONTO', side: 'RAPTORS', words: '#ffffff' },
  UTA: { wood: LIGHT, grain: 'peaks', key: '#4b2a86', ends: '#4b2a86', sides: '#4b2a86', lines: '#2a1550', disc: '#4b2a86', rim: '#79c4e6', mark: 'UTAH', ink: '#ffffff', end: 'UTAH', side: 'JAZZ', words: '#ffffff' },
  WAS: { wood: LIGHT, key: '#d0203c', ends: '#0f2f63', sides: '#0f2f63', lines: '#0f2f63', disc: '#0f2f63', rim: '#d0203c', mark: 'DC', ink: '#ffffff', end: 'WASHINGTON', side: 'WIZARDS', words: '#ffffff' },
};
/** The game's own floor, for the opening. */
export const MIDNIGHT: Floor = { wood: '#d9a864', key: '#3b2a8c', ends: '#3b2a8c', sides: '#3b2a8c', lines: '#ffffff', disc: '#3b2a8c', rim: '#ffd23f', mark: 'MH', ink: '#ffd23f', end: 'MIDNIGHT', side: 'HOOPS', words: '#ffd23f' };
export const floorOf = (team: number): Floor => LIST[TEAMS[team]?.short ?? ''] ?? MIDNIGHT;

/** Draws on a canvas in metres. `rect`, `arc` and `disc` come from whoever is drawing: smooth for 3D, whole pixels on the pixel court. */
export interface Brush {
  g: CanvasRenderingContext2D; /** Canvas units to a metre, along and across. */ kx: number; ky: number; /** Strips outside the lines, in metres. */ endOut: number; sideOut: number;
  rect(x: number, y: number, w: number, h: number, color: string): void; arc(x: number, y: number, r: number, color: string, from?: number, to?: number, thick?: number): void; disc(x: number, y: number, r: number, color: string): void;
  /** Centered on x, y. `turn` is -1, 0 or 1 quarter turns. */
  text(words: string, x: number, y: number, tall: number, wide: number, color: string, turn?: -1 | 0 | 1): void;
  /** One board of wood: how light it is, from 0 to 1. */ grainOf(i: number): number; /** Size of a board in metres. */ board: readonly [number, number];
}
const tone = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16), f = (s: number) => Math.min(255, Math.round(((n >> s) & 255) * k)); return `rgb(${f(16)},${f(8)},${f(0)})`; };
export function paint(b: Brush, f: Floor) {
  const { g, kx, ky, endOut: eo, sideOut: so } = b, L = COURT.length, W = COURT.width, [bw, bh] = b.board;
  // Boards, out to the edge
  g.save(); g.beginPath(); g.rect(-eo * kx, -so * ky, (L + eo * 2) * kx, (W + so * 2) * ky); g.clip();
  if (f.laid === 'parquet') { const s = 1.5; for (let i = 0, x = -Math.ceil(eo / s) * s; x < L + eo; x += s, i++) for (let j = 0, y = -s; y < W + so; y += s, j++) for (let n = 0; n < 5; n++) { const c = tone(f.wood, 0.9 + b.grainOf(i * 91 + j * 17 + n) * 0.17); if ((i + j) % 2) b.rect(x, y + (n * s) / 5, s, s / 5 + 0.02, c); else b.rect(x + (n * s) / 5, y, s / 5 + 0.02, s, c); } }
  else for (let y = -so, r = 0; y < W + so; y += bh, r++) for (let x = -eo - b.grainOf(r) * bw, i = 0; x < L + eo; x += bw, i++) { b.rect(x, y, bw + 0.02, bh + 0.02, tone(f.wood, 0.95 + b.grainOf(r * 41 + i * 7) * 0.08)); b.rect(x, y, 1 / kx, bh, tone(f.wood, 0.87)); }
  if (f.laid === 'herringbone') { g.strokeStyle = 'rgba(40,34,30,.16)'; g.lineWidth = Math.max(1, 0.04 * kx); g.beginPath(); for (let x = -eo; x < L + eo; x += 1.2) for (let y = -so - 1; y < W + so; y += 0.4) { g.moveTo(x * kx, (y + 0.6) * ky); g.lineTo((x + 0.6) * kx, y * ky); g.lineTo((x + 1.2) * kx, (y + 0.6) * ky); } g.stroke(); }
  if (f.sides) { b.rect(-eo, -so, L + eo * 2, so, f.sides); b.rect(-eo, W, L + eo * 2, so, f.sides); }
  if (f.ends) { b.rect(-eo, f.sides ? 0 : -so, eo, f.sides ? W : W + so * 2, f.ends); b.rect(L, f.sides ? 0 : -so, eo, f.sides ? W : W + so * 2, f.ends); }
  g.restore();
  g.save(); g.beginPath(); g.rect(0, 0, L * kx, W * ky); g.clip();
  const bend = HOOP.x - Math.sqrt(ARC.radius ** 2 - ARC.corner ** 2), turn = Math.asin(ARC.corner / ARC.radius), ends = [true, false].map((right) => ({ right, X: (x: number) => (right ? x : L - x), base: right ? Math.PI : 0 }));
  if (f.arc) for (const { X, base, right } of ends) { g.fillStyle = f.arc; g.beginPath(); g.moveTo(X(L) * kx, (MID - ARC.corner) * ky); for (let i = 0; i <= 40; i++) { const a = base + (right ? 1 : -1) * (turn - (turn * 2 * i) / 40); g.lineTo((X(HOOP.x) + Math.cos(a) * ARC.radius) * kx, (MID + Math.sin(a) * ARC.radius * 1) * ky); } g.lineTo(X(L) * kx, (MID + ARC.corner) * ky); g.closePath(); g.fill(); }
  // Pictures in the grain, a little darker than the wood
  const dark = 'rgba(84,46,14,.17)', shape = (list: readonly (readonly [number, number])[], c = dark) => { g.fillStyle = c; g.beginPath(); list.forEach(([x, y], i) => (i ? g.lineTo(x * kx, y * ky) : g.moveTo(x * kx, y * ky))); g.closePath(); g.fill(); };
  if (f.grain === 'mountains' || f.grain === 'peaks') { const tops: [number, number][] = [[0, W]]; for (let i = 0; i <= 14; i++) tops.push([(L * i) / 14, W - (i % 2 ? 4.4 + b.grainOf(i) * 2.4 : 1.8 + b.grainOf(i) * 1.3)]); tops.push([L, W]); shape(tops); if (f.grain === 'peaks') shape(tops.map(([x, y]) => [L - x, W - y] as const)); }
  if (f.grain === 'skyline' || f.grain === 'mountains') for (let i = 0; i < 22; i++) { const h = 0.9 + b.grainOf(i + 60) * 2.4 * (1 - Math.abs(i - 10.5) / 16), x = L / 2 - 8.2 + i * 0.75; shape([[x, W], [x, W - h], [x + 0.62, W - h], [x + 0.62, W]]); }
  if (f.grain === 'claws') for (const { X, right } of ends) for (let i = 0; i < 3; i++) { const x = X(L - 6.9 - i * 0.62), d = right ? 1 : -1; shape([[x, 3.2 + i * 0.5], [x - d * 0.32, 7.6], [x - d * 1.2, 12 - i * 0.5], [x - d * 0.75, 7.6]]); }
  if (f.grain === 'pinwheel') for (let i = 0; i < 5; i++) for (const s of [0, Math.PI]) { g.strokeStyle = s ? 'rgba(190,30,36,.36)' : 'rgba(20,16,16,.3)'; g.lineWidth = 0.24 * kx; g.beginPath(); g.ellipse((L / 2) * kx, MID * ky, (3 + i * 0.62) * kx, (3 + i * 0.62) * ky, 0, s + 0.25, s + 2.2); g.stroke(); }
  if (f.grain === 'honeycomb') { g.strokeStyle = 'rgba(84,46,14,.2)'; g.lineWidth = Math.max(1, 0.05 * kx); g.beginPath(); for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) { const x = i * 1.13, y = j * 1.3 + (i % 2) * 0.65; for (let n = 0; n <= 3; n++) { const a = (n * Math.PI) / 3; if (n) g.lineTo((x + Math.cos(a) * 0.75) * kx, (y + Math.sin(a) * 0.75) * ky); else g.moveTo((x + 0.75) * kx, y * ky); } } g.stroke(); }
  if (f.grain === 'pines') for (let i = 0; i < 26; i++) { const h = 1.1 + b.grainOf(i + 5) * 1.5, x = 0.5 + i * 1.1; shape([[x - 0.5, W], [x, W - h], [x + 0.5, W]]); shape([[x - 0.5, 0], [x, h], [x + 0.5, 0]]); }
  // Lanes and lines
  const half = PAINT.halfWidth, long = L - PAINT.from, t = 0.075;
  for (const { X, base } of ends) {
    const x = Math.min(X(PAINT.from), X(L)); if (f.key) b.rect(x, MID - half, long, half * 2, f.key);
    // On a painted lane the lines inside it must still show
    const inside = f.key && f.lines !== '#ffffff' ? '#ffffff' : f.lines;
    b.arc(X(HOOP.x), MID, 1.22, inside, base - Math.PI / 2, base + Math.PI / 2); b.rect(x, MID - half, long, t, f.lines); b.rect(x, MID + half - t, long, t, f.lines); b.rect(X(PAINT.from) - t / 2, MID - half, t, half * 2, f.lines);
    b.arc(X(PAINT.from), MID, 1.83, f.lines, base - Math.PI / 2, base + Math.PI / 2); if (!f.key) b.arc(X(PAINT.from), MID, 1.83, f.lines, base + Math.PI / 2, base + Math.PI * 1.5);
    b.arc(X(HOOP.x), MID, ARC.radius, f.lines, base - turn, base + turn); for (const y of [MID - ARC.corner, MID + ARC.corner]) b.rect(Math.min(X(bend), X(L)), y - t / 2, L - bend, t, f.lines);
  }
  b.rect(L / 2 - t / 2, 0, t, W, f.lines);
  const R = f.disc ? 1.83 : 2.5; if (f.disc) b.disc(L / 2, MID, R, f.disc); b.arc(L / 2, MID, 1.83, f.rim ?? f.lines, 0, Math.PI * 2, f.rim ? 2.4 : 1); b.text(f.mark, L / 2, MID, f.disc ? 1.5 : 2, f.disc ? 3 : 5.2, f.ink);
  b.rect(0, 0, L, t, f.lines); b.rect(0, W - t, L, t, f.lines); b.rect(0, 0, t, W, f.lines); b.rect(L - t, 0, t, W, f.lines); g.restore();
  // Words round the outside
  const low = f.sideWords ?? f.words; b.text(f.end, -eo / 2, MID, eo * 0.72, W * 0.72, f.words, -1); b.text(f.side, L + eo / 2, MID, eo * 0.72, W * 0.72, f.words, 1);
  for (const y of [-so / 2, W + so / 2]) { b.text(f.end, L * 0.27, y, so * 0.72, 9, low); b.text(f.side, L * 0.73, y, so * 0.72, 9, low); }
}
