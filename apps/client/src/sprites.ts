import { digits } from './pixels.ts';

/** Original pixel art, drawn from text, facing right. h hair, s skin, k jersey, d stripe, p shorts, o socks, b shoes. */
const HEAD = ['....hhh....', '...hhhhh...', '...hsss....', '....sss....'];
const LEGS = ['...ppppp...', '...ppppp...', '...pp.pp...', '...ss.ss...', '...ss.ss...', '...oo.oo...', '...bbbbbb..'];
const LEGS_A = ['...ppppp...', '..pppppp...', '..pp..pp...', '..ss...ss..', '.ss....ss..', '.oo....oo..', 'bb.....bbb.'];
const LEGS_B = ['...ppppp...', '...ppppp...', '...pppp....', '....ssss...', '....ssss...', '...oo.oo...', '..bbb.bbb..'];
const LEGS_WIDE = ['..ppppppp..', '..ppppppp..', '.ppp...ppp.', '.ss.....ss.', '.ss.....ss.', '.oo.....oo.', '.bbb....bbb'];
const LEGS_UP = ['...ppppp...', '...pppppp..', '...pp.ppss.', '...ss..oss.', '..ss...bb..', '..oo.......', '.bbb.......'];
const BODY = ['...kkkkk...', '..kkkkkkk..', '..skdddks..', '..skkkkks..', '..s.kkk.s..'];
const BODY_RUN = ['...kkkkk...', '..kkkkkkk..', '.sskdddks..', '.s.kkkk.ss.', '...kkkk....'];
/** One arm down in front, on the ball. */
const BODY_BALL = ['...kkkkk...', '..kkkkkks..', '.sskdddkss.', '.s.kkkk..ss', '...kkkk...s'];
const BODY_GUARD = ['s..kkkkk..s', 'ss.kkkkk.ss', '.sskdddkss.', '...kkkkk...', '...kkkkk...'];
const BODY_HOLD = ['...kkkkkss.', '..kkkkkssss', '..kkdddkks.', '...kkkkk...', '...kkkkk...'];
/** Arms straight up: shooting and blocking. */
const ARMS_UP = ['......ss.ss', '......ss.ss', '....hhhs.s.', '...hhhhhss.', '...hsssss..', '....sss.s..', '...kkkkkk..', '..kkkkkkk..', '..kkdddk...', '...kkkkk...', '...kkkkk...'];
/** One hand up over the rim. */
const REACH = ['.........ss', '.........ss', '....hhh.ss.', '...hhhhhss.', '...hsssss..', '....sssks..', '...kkkkkk..', '.skkkkkkk..', 'ss.kdddk...', '...kkkkk...', '...kkkkk...'];
const DOWN = [...Array(11).fill('...........'), '...........', '.......pp..', 'hh..kkkppss', 'hsskkddppos', '.sskkkkssbb'];
export const POSES = {
  stand: [...HEAD, ...BODY, ...LEGS], runA: [...HEAD, ...BODY_RUN, ...LEGS_A], runB: [...HEAD, ...BODY_RUN, ...LEGS_B],
  ball: [...HEAD, ...BODY_BALL, ...LEGS], ballA: [...HEAD, ...BODY_BALL, ...LEGS_A], ballB: [...HEAD, ...BODY_BALL, ...LEGS_B],
  guard: [...HEAD, ...BODY_GUARD, ...LEGS_WIDE], hold: [...HEAD, ...BODY_HOLD, ...LEGS], up: [...ARMS_UP, ...LEGS], reach: [...REACH, ...LEGS_UP], down: DOWN,
} as const;
export type Pose = keyof typeof POSES;
export interface Kit { shirt: string; shade: string; shorts: string }
export const DEMO_KITS = { home: { shirt: '#5b34b8', shade: '#ffd23f', shorts: '#3a1f80' }, away: { shirt: '#f4f1e6', shade: '#d2372f', shorts: '#d8d3c0' } } as const satisfies Record<string, Kit>;
/** What the letters mean is in `looks.ts`. `band` is a headband's color, `ink` tattooed arms, and `face` 1 for round and -1 for long. */
export interface Look { skin: string; hair: string; style: 'n' | 's' | 'c' | 'a' | 't' | 'l' | 'b' | 'u' | 'm' | 'w'; beard: '' | 'stubble' | 'moustache' | 'goatee' | 'full' | 'big'; band: string; ink: boolean; face: -1 | 0 | 1; glasses: boolean; /** Nose, lips, brows, jaw, forehead, eyes: -1 for little, 1 for a lot. */ shape: readonly number[]; pounds: number; inches?: number }
/** Gives a drawing somebody's own hair and beard. */
function groom(rows: readonly string[], look: Look): string[] {
  const out = rows.map((r) => [...r]), top = rows.findIndex((r) => r.includes('h')), put = (y: number, x: number, ch: string, over = '.') => { const row = out[top + y]; if (row && over.includes(row[x] ?? '#')) row[x] = ch; };
  // Every standing pose has its head in the same columns
  if (rows[top]!.slice(4, 7) === 'hhh') {
    const grow: Partial<Record<Look['style'], readonly (readonly [number, number])[]>> = { a: [[0, 3], [0, 7], [1, 2], [1, 8], [2, 2]], c: [[0, 3], [0, 7]], t: [[1, 2], [2, 2], [3, 3]], l: [[2, 2], [3, 2], [3, 3], [4, 2]], b: [[3, 3]], u: [[0, 3], [0, 7], [1, 2], [2, 2], [3, 2], [3, 3]], m: [[0, 7]], w: [[0, 3], [2, 2], [3, 3]] }, hairy: Partial<Record<Look['beard'], readonly number[]>> = { goatee: [6], full: [5, 6], big: [4, 5, 6] };
    for (const [y, x] of grow[look.style] ?? []) put(y, x, 'h');
    for (const x of hairy[look.beard] ?? []) put(3, x, 'e', 's'); if (look.beard === 'big') for (const x of [5, 6]) put(4, x, 'e', 'k');
    if (look.band) for (const x of [3, 4, 5, 6, 7]) put(1, x, 'r', 'h');
  }
  return out.map((r) => r.join('').replaceAll('h', look.style === 'n' ? 's' : 'h'));
}
/** Doubles a drawing while rounding its corners, for finer pixels (the Scale2x rule). */
function double(a: string[][]): string[][] {
  const at = (y: number, x: number) => a[y]?.[x] ?? '.', out: string[][] = [];
  a.forEach((row, y) => { const up: string[] = [], low: string[] = []; row.forEach((e, x) => { const b = at(y - 1, x), d = at(y, x - 1), f = at(y, x + 1), h = at(y + 1, x), turn = b !== h && d !== f; up.push(turn && d === b ? d : e, turn && b === f ? f : e); low.push(turn && d === h ? d : e, turn && h === f ? f : e); }); out.push(up, low); });
  return out;
}
/** Empty border around each drawing, for the outline. */
const EDGE = 1;
const cache = new Map<string, HTMLCanvasElement>();
export function sprite(k: Kit, look: Look, pose: Pose, flip: boolean, number = ''): HTMLCanvasElement {
  const { skin, hair, inches = 79 } = look, tall = inches >= 83 ? 1 : inches <= 74 ? -1 : 0, key = [k.shirt, k.shade, k.shorts, skin, hair, look.style, look.beard, look.band, tall, pose, flip, number].join(), hit = cache.get(key);
  if (hit) return hit;
  const rows = groom(POSES[pose], look);
  // The tallest get a row more of leg and of body, and the shortest a row less of leg
  if (pose !== 'down') { const leg = rows.length - 4, body = rows.length - 8; if (tall > 0) { rows.splice(leg, 0, rows[leg]!); rows.splice(body, 0, rows[body]!); } else if (tall < 0) rows.splice(leg, 1); }
  const width = 11 + EDGE * 2, blank = '.'.repeat(width), padded = [blank, ...rows.map((row) => `.${row}.`), blank].map((row) => (flip ? [...row].reverse() : [...row]));
  // The middle of the chest, where the number goes
  let cx = 0, cy = 0, n = 0; padded.forEach((row, y) => row.forEach((ch, x) => { if (ch === 'd') { cx += x + 0.5; cy += y + 0.5; n++; } }));
  const art = double(padded.map((row) => row.map((ch) => (ch === 'd' && pose !== 'down' ? 'k' : ch))));
  const c = document.createElement('canvas'); c.width = art[0]!.length; c.height = art.length;
  const g = c.getContext('2d')!, colors: Record<string, string> = { h: hair, e: hair, r: look.band, s: skin, k: k.shirt, d: k.shade, p: k.shorts, o: '#ffffff', b: '#c8323c' };
  const paint = (dx: number, dy: number, only?: string) => art.forEach((row, y) => row.forEach((ch, x) => { const fill = colors[ch]; if (fill) { g.fillStyle = only ?? fill; g.fillRect(x + dx, y + dy, 1, 1); } }));
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) paint(dx, dy, '#160f1e');
  paint(0, 0);
  if (number && n && pose !== 'down') { g.fillStyle = k.shade; digits(g, number, (cx / n) * 2, (cy / n) * 2); }
  cache.set(key, c);
  return c;
}
