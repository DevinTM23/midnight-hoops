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
const SKIN = ['#f0c39c', '#c98d5c', '#9a633a', '#7a4a2c', '#5a3520'] as const, HAIR = ['#17120f', '#2a1c14', '#17120f', '#4a2f1c'] as const;
export const skinOf = (person: number) => SKIN[(person * 3 + 2) % SKIN.length]!;
/** Doubles a drawing while rounding its corners, for finer pixels (the Scale2x rule). */
function double(a: string[][]): string[][] {
  const at = (y: number, x: number) => a[y]?.[x] ?? '.', out: string[][] = [];
  a.forEach((row, y) => { const up: string[] = [], low: string[] = []; row.forEach((e, x) => { const b = at(y - 1, x), d = at(y, x - 1), f = at(y, x + 1), h = at(y + 1, x), turn = b !== h && d !== f; up.push(turn && d === b ? d : e, turn && b === f ? f : e); low.push(turn && d === h ? d : e, turn && h === f ? f : e); }); out.push(up, low); });
  return out;
}
/** Empty border around each drawing, for the outline. */
const EDGE = 1;
const cache = new Map<string, HTMLCanvasElement>();
export function sprite(k: Kit, person: number, pose: Pose, flip: boolean, number = ''): HTMLCanvasElement {
  const skin = skinOf(person), hair = HAIR[person % HAIR.length]!, key = [k.shirt, k.shade, k.shorts, skin, hair, pose, flip, number].join(), hit = cache.get(key);
  if (hit) return hit;
  const rows: string[] = [...POSES[pose]], width = 11 + EDGE * 2, blank = '.'.repeat(width), padded = [blank, ...rows.map((row) => `.${row}.`), blank].map((row) => (flip ? [...row].reverse() : [...row]));
  // The middle of the chest, where the number goes
  let cx = 0, cy = 0, n = 0; padded.forEach((row, y) => row.forEach((ch, x) => { if (ch === 'd') { cx += x + 0.5; cy += y + 0.5; n++; } }));
  const art = double(padded.map((row) => row.map((ch) => (ch === 'd' && pose !== 'down' ? 'k' : ch))));
  const c = document.createElement('canvas'); c.width = art[0]!.length; c.height = art.length;
  const g = c.getContext('2d')!, colors: Record<string, string> = { h: hair, s: skin, k: k.shirt, d: k.shade, p: k.shorts, o: '#ffffff', b: '#c8323c' };
  const paint = (dx: number, dy: number, only?: string) => art.forEach((row, y) => row.forEach((ch, x) => { const fill = colors[ch]; if (fill) { g.fillStyle = only ?? fill; g.fillRect(x + dx, y + dy, 1, 1); } }));
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) paint(dx, dy, '#160f1e');
  paint(0, 0);
  if (number && n && pose !== 'down') { g.fillStyle = k.shade; digits(g, number, (cx / n) * 2, (cy / n) * 2); }
  cache.set(key, c);
  return c;
}
