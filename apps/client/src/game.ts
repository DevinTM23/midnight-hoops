import { botInputs, createBot, createMatch, nextPlay, playFinished, simulate, stepMatch, TICK, type Bot, type Match, type PlayInput, type PlayOptions, type PlayReport, type PlayState, type Side } from '@midnight-hoops/sim';
import type { Gesture } from './input.ts';
import { PX, PY } from './render.ts';

/** `result` is a short look at what just happened, `break` is between quarters, `over` is the final score. */
export type Mode = 'ready' | 'live' | 'result' | 'break' | 'over' | 'paused';
/** Runs a game: your possessions, theirs, and everything in between. Holds no browser state. */
export class Game {
  mode: Mode = 'ready';
  match!: Match;
  play!: PlayState;
  /** Who has the ball on screen. Side 0 is the player. */
  side: 0 | 1 = 0;
  report: PlayReport | null = null;
  private resume: Mode = 'live';
  private bot: Bot | null = null;
  private debt = 0; private wait = 0;
  /** The direction being held, on screen: 1 is right and down. */
  steer = { x: 0, y: 0 };
  /** Actions from a frame too short to advance a tick. */
  private held: PlayInput[] = [];

  constructor(seed: number, private options: PlayOptions, sides: [Side, Side], seconds: number) { this.begin(seed, sides, seconds); }
  begin(seed: number, sides: [Side, Side], seconds: number) { this.match = createMatch(seed, sides, seconds); this.report = null; this.newPlay(); this.mode = 'ready'; }
  /** Starts a game that is already set up. */
  beginWith(m: Match) { this.match = m; this.report = null; this.newPlay(); this.mode = 'ready'; }
  private newPlay() {
    this.side = this.match.turn;
    // The computer needs no time to think.
    this.play = nextPlay(this.match, this.side === 0 ? this.options : { ...this.options, assist: 2, aimSpeed: 1 });
    this.bot = this.side === 1 ? createBot(this.play.rng.s) : null;
    this.debt = 0; this.held = [];
  }
  setOptions(o: PlayOptions) { this.options = o; if (this.side === 0) Object.assign(this.play, { assist: o.assist, aimSpeed: o.aimSpeed }); }
  /** The main button: start, resume, or the next quarter. */
  advance() {
    if (this.mode === 'paused') this.mode = this.resume;
    else if (this.mode === 'ready') this.mode = 'live';
    else if (this.mode === 'break') { this.newPlay(); this.mode = 'live'; }
    this.debt = 0; this.held = [];
  }
  pause() { this.play.aim = null; if (this.mode === 'live' || this.mode === 'result') { this.resume = this.mode; this.mode = 'paused'; } }
  get skippable() { return this.mode === 'live' && this.side === 1 && !this.play.outcome; }
  /** Leaves the rest of their possession, free throws included, to the computer. */
  skip() {
    if (!this.skippable) return;
    simulate(this.match, this.play, this.bot!); this.settle();
    while (this.match.free && this.match.turn === 1) { this.newPlay(); simulate(this.match, this.play); this.settle(); }
  }
  private settle() { this.report = playFinished(this.match, this.play); this.mode = 'result'; const three = this.side === 0 && this.play.outcome!.type === 'made' && this.play.outcome!.points === 3; this.wait = this.play.free ? 0.9 : three ? 2 : 1.4; }
  frame(seconds: number, gestures: readonly Gesture[]) {
    if (this.mode === 'result') {
      this.wait -= seconds;
      if (this.wait > 0) return;
      if (this.report!.ended !== null) { this.mode = this.match.over ? 'over' : 'break'; return; }
      // Play carries on by itself.
      this.newPlay(); this.mode = 'live'; return;
    }
    if (this.mode !== 'live') return;
    this.debt += Math.min(seconds, 0.1);
    let inputs = [...this.held, ...gestures.map(toInput)];
    // Their attack is shown the other way round.
    if (this.debt >= TICK) inputs.unshift({ tick: 0, action: 'steer', x: this.side ? -this.steer.x : this.steer.x, y: this.steer.y });
    while (this.debt >= TICK && !this.play.outcome) {
      const mine = inputs.map((i) => ({ ...i, tick: this.play.tick }));
      if (this.bot) stepMatch(this.match, this.play, botInputs(this.bot, this.play), mine); else stepMatch(this.match, this.play, mine);
      inputs = []; this.debt -= TICK;
    }
    this.held = inputs;
    if (!this.play.outcome) return;
    this.settle();
    // Your steal: straight on, from where everybody is.
    if (this.match.carry) { const debt = this.debt; this.newPlay(); this.debt = debt; this.mode = 'live'; }
  }
}
/** Screen directions to court directions: the view is squashed, so undo that. */
function toInput(g: Gesture): PlayInput {
  if (g.action !== 'aim' && g.action !== 'kick') return { tick: 0, action: g.action, x: g.x, y: g.y };
  const power = Math.hypot(g.x, g.y), wx = g.x / PX, wy = g.y / PY, l = Math.hypot(wx, wy) || 1;
  return { tick: 0, action: g.action, x: (wx / l) * power, y: (wy / l) * power };
}
