import type { Ability } from './abilities.ts';
import { botInputs, createBot, type Bot } from './bot.ts';
import { clamp, COURT, MID } from './court.ts';
import { createPlay, stepPlay, type Carry, type Outcome, type PlayInput, type PlayState, type Skill } from './play.ts';
import { createRng, nextFloat, range, type Rng } from './rng.ts';
import { TUNE } from './tuning.ts';

/** Five players: point guard, shooting guard, small forward, power forward, center. */
export interface Side { players: readonly Skill[]; /** Special abilities, in the same order. */ special?: readonly (Ability | null)[] }
/** What one player did. */
export interface Line { points: number; made: number; shots: number; threes: number; threeShots: number; free: number; freeShots: number; rebounds: number; assists: number; steals: number; blocks: number; turnovers: number; fouls: number }
export const newLine = (): Line => ({ points: 0, made: 0, shots: 0, threes: 0, threeShots: 0, free: 0, freeShots: 0, rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, fouls: 0 });
export const addLine = (a: Line, b: Line): Line => { const out = { ...a }; for (const k of Object.keys(out) as (keyof Line)[]) out[k] += b[k]; return out; };
export interface Match {
  rng: Rng; sides: [Side, Side];
  /** Length of a quarter in seconds. Overtime is half as long. */
  quarterSeconds: number;
  score: [number, number];
  /** Points in each quarter, then each overtime. */
  byPeriod: [number, number][];
  lines: [Line[], Line[]];
  /** Fouls by each side in this quarter. */
  fouls: [number, number];
  /** 1 to 4 are the quarters; 5 and up are overtimes. */
  period: number; clock: number;
  /** Who has the ball. Side 0 is the player. */
  turn: 0 | 1;
  /** Who won the opening tip. */
  tip: 0 | 1;
  start: { x: number; y: number; fast: boolean; shotClock: number };
  /** Set when a person steals the ball: the next possession starts from exactly here. */
  carry: Carry | null;
  /** Free throws still to be taken, before anything else happens. */
  free: { slot: number; left: number; of: number } | null;
  over: boolean;
}
export interface PlayOptions { assist: number; aimSpeed: number; /** A person is playing side 0. */ quick?: boolean }
export interface PlayReport {
  side: 0 | 1; outcome: Outcome['type']; points: number; /** Slot of whoever scored, missed or lost it. */ by: number;
  /** Free throws that follow. */ free: number;
  /** The quarter or overtime that just finished, if one did. */ ended: number | null;
}
/** Fouls in a quarter after which every foul means free throws. */
export const BONUS = 4;
const other = (s: 0 | 1): 0 | 1 => (s === 0 ? 1 : 0);
export const periodSeconds = (m: Match) => (m.period > 4 ? m.quarterSeconds / 2 : m.quarterSeconds);
const fresh = (m: Match) => ({ x: 13, y: MID + range(m.rng, -2, 2), fast: false, shotClock: TUNE.shotClock });

export function createMatch(seed: number, sides: [Side, Side], seconds = 120): Match {
  const rng = createRng(seed), tip: 0 | 1 = nextFloat(rng) < 0.5 ? 0 : 1, lines = () => Array.from({ length: 5 }, newLine);
  const m: Match = { rng, sides, quarterSeconds: seconds, score: [0, 0], byPeriod: [[0, 0]], lines: [lines(), lines()], fouls: [0, 0], period: 1, clock: 0, turn: tip, tip, start: { x: 9, y: MID, fast: false, shotClock: TUNE.shotClock }, carry: null, free: null, over: false };
  m.start = fresh(m);
  return m;
}
/** Sets up whatever comes next: a possession, or a free throw. */
export function nextPlay(m: Match, o: PlayOptions): PlayState {
  const carry = m.carry ?? undefined; m.carry = null;
  return createPlay({
    carry,
    seed: Math.floor(nextFloat(m.rng) * 0x7fffffff), offense: m.sides[m.turn].players, defense: m.sides[other(m.turn)].players, special: [m.sides[m.turn].special ?? [], m.sides[other(m.turn)].special ?? []], x: m.start.x, y: m.start.y, fast: m.start.fast, shotClock: m.start.shotClock,
    assist: o.assist, aimSpeed: o.aimSpeed, quick: m.turn === 0 && o.quick, defend: m.turn === 1 && o.quick, free: m.free?.slot,
  });
}
/** Seconds left in the quarter, with the possession on the court counted. The clock stands still for free throws. */
export const timeLeft = (m: Match, s?: PlayState) => Math.max(0, periodSeconds(m) - m.clock - (s && !s.free ? s.time : 0));
/** One tick. The horn ends a possession, unless a shot is already in the air. */
export function stepMatch(m: Match, s: PlayState, inputs: readonly PlayInput[], defending: readonly PlayInput[] = []) {
  stepPlay(s, inputs, defending);
  if (!s.outcome && !s.free && timeLeft(m, s) <= 0 && s.ball.state !== 'shot' && s.ball.state !== 'net') { s.aim = null; s.meter = null; s.outcome = { type: 'horn', points: 0, free: 0, fouler: -1, by: Math.max(0, s.ball.owner), x: s.ball.x, y: s.ball.y }; }
}

/** Records what happened: points, the box score, the clock, fouls, who gets the ball and whether the quarter is over. */
export function playFinished(m: Match, s: PlayState): PlayReport {
  const o = s.outcome!, side = m.turn, them = other(side), us = m.lines[side], foes = m.lines[them], by = o.by >= 5 ? s.ball.owner >= 0 && s.ball.owner < 5 ? s.ball.owner : s.chain.at(-1) ?? 0 : o.by;
  const foe = (id: number) => foes[id - 5], add = (slot: number, points: number) => { us[slot]!.points += points; m.score[side] += points; m.byPeriod[m.period - 1]![side] += points; };
  let free = 0;
  if (s.free) {
    const f = m.free!, line = us[f.slot]!;
    line.freeShots++; f.left--;
    if (o.type === 'made') { line.free++; add(f.slot, 1); }
    free = f.left;
    if (!f.left) {
      m.free = null;
      // A miss on the last one is usually the defense's ball.
      if (o.type === 'missed' && nextFloat(m.rng) < 0.18) { us[4]!.rebounds++; m.start = { x: 18, y: MID + range(m.rng, -3, 3), fast: false, shotClock: TUNE.secondClock }; }
      else { if (o.type === 'missed') foes[3 + Math.floor(nextFloat(m.rng) * 2)]!.rebounds++; m.turn = them; m.start = fresh(m); }
    }
  } else {
    for (const t of s.shots) {
      const line = us[t.by]!;
      if (t.blocked) foe(t.foe)!.blocks++;
      // A miss on which the shooter was fouled is not a shot.
      if (t.fouled && !t.good) continue;
      line.shots++; if (t.points === 3) line.threeShots++;
      if (t.good) { line.made++; if (t.points === 3) line.threes++; if (t.from >= 0) us[t.from]!.assists++; }
    }
    for (const id of s.boards) us[id]!.rebounds++;
    m.clock += s.time;
    if (o.type === 'made') add(o.by, o.points);
    if (o.type === 'rebound') foe(s.taker)!.rebounds++;
    // Knocked out by the defense: the ball stays here. Off the rim and out is nobody's mistake.
    const kept = o.type === 'out' && o.by >= 5;
    if (['stolen', 'intercepted', 'charge', 'clock'].includes(o.type) || (o.type === 'out' && !kept && !s.shot)) us[by]!.turnovers++;
    if ((o.type === 'stolen' || o.type === 'intercepted') && s.taker >= 5) foe(s.taker)!.steals++;
    if (o.type === 'charge') us[by]!.fouls++;
    if (o.fouler >= 5) { foe(o.fouler)!.fouls++; m.fouls[them]++; }
    free = o.type === 'foul' ? (m.fouls[them] > BONUS ? 2 : 0) : o.free;
    if (free) m.free = { slot: by, left: free, of: free };
    else if (o.type === 'foul' || kept) m.start = { x: 17, y: clamp(o.y, 3, COURT.width - 3), fast: false, shotClock: kept ? Math.max(3, s.shotClock) : Math.max(TUNE.secondClock, s.shotClock) };
    else {
      m.turn = them;
      // The other side attacks the other way, so the court turns round.
      if (s.guard && s.taker >= 5 && (o.type === 'stolen' || o.type === 'intercepted')) m.carry = { owner: s.taker - 5, players: s.players.map((_, i) => { const p = s.players[(i + 5) % 10]!; return { x: COURT.length - p.x, y: p.y, vx: -p.vx, vy: p.vy, stun: p.stun }; }) };
      const taken = o.type === 'stolen' || o.type === 'intercepted';
      m.start = taken || o.type === 'rebound' ? { x: clamp(COURT.length - o.x, 4, 16), y: clamp(o.y, 3, COURT.width - 3), fast: taken && nextFloat(m.rng) < 0.6, shotClock: TUNE.shotClock } : fresh(m);
    }
  }
  const report = (ended: number | null): PlayReport => ({ side, outcome: o.type, points: o.points, by, free, ended });
  if (m.free || timeLeft(m) > 0.3) return report(null);
  const ended = m.period; m.carry = null;
  if (ended >= 4 && m.score[0] !== m.score[1]) { m.over = true; return report(ended); }
  m.period++; m.clock = 0; m.fouls = [0, 0]; m.byPeriod.push([0, 0]);
  // The side that lost the tip starts the second and third quarters; overtime takes turns.
  m.turn = m.period === 2 || m.period === 3 ? other(m.tip) : m.period === 4 ? m.tip : (m.period + m.tip) % 2 ? 1 : 0;
  m.start = fresh(m);
  return report(ended);
}
/** Lets the computer finish a possession straight away. Pass the bot already playing it, so a shot being wound up is still let go on time. */
export function simulate(m: Match, s: PlayState, bot: Bot = createBot(Math.floor(nextFloat(m.rng) * 0x7fffffff))) {
  s.aimSpeed = 1; s.guard = null;
  while (!s.outcome) stepMatch(m, s, botInputs(bot, s));
}
export function clockText(m: Match, s?: PlayState): string {
  const left = timeLeft(m, s);
  // Tenths in the last ten seconds, as on a real scoreboard
  if (left < 10) return (Math.floor(left * 10) / 10).toFixed(1);
  const whole = Math.ceil(left - 1e-9);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
export const periodName = (p: number) => (p <= 4 ? ['1st', '2nd', '3rd', '4th'][p - 1]! : p === 5 ? 'OT' : `${p - 4}OT`);
export const matchWinner = (m: Match): 0 | 1 | null => (!m.over ? null : m.score[0] > m.score[1] ? 0 : 1);
export const totals = (m: Match, side: 0 | 1): Line => m.lines[side].reduce(addLine, newLine());
