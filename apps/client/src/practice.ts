import { createPlay, stepPlay, TICK, type PlayInput, type PlayState } from '@midnight-hoops/sim';
import type { Gesture } from './input.ts';
import { PX, PY } from './render.ts';

export type Mode = 'ready' | 'live' | 'result' | 'paused';
export interface Options { assist: number; aimSpeed: number }
/** Possession after possession with your team. Holds no browser state. */
export class Practice {
  mode: Mode = 'ready';
  play!: PlayState;
  tally = { points: 0, possessions: 0, made: 0, shots: 0 };
  private resume: Mode = 'live'; private debt = 0; private held: PlayInput[] = []; private wait = 0;
  constructor(private seed: number, private options: Options) { this.next(); }
  private next() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; this.play = createPlay({ seed: this.seed, assist: this.options.assist, aimSpeed: this.options.aimSpeed, quick: true }); this.debt = 0; this.held = []; }
  setOptions(o: Options) { this.options = o; Object.assign(this.play, o); }
  start() { if (this.mode === 'ready') this.mode = 'live'; else if (this.mode === 'paused') { this.mode = this.resume; this.debt = 0; this.held = []; } }
  pause() { this.play.aim = null; if (this.mode === 'live' || this.mode === 'result') { this.resume = this.mode; this.mode = 'paused'; } }
  frame(seconds: number, gestures: readonly Gesture[]) {
    // Play carries on by itself after a short look at what happened.
    if (this.mode === 'result') { this.wait -= seconds; if (this.wait <= 0) { this.next(); this.mode = 'live'; } return; }
    if (this.mode !== 'live') return;
    this.debt += Math.min(seconds, 0.1);
    let inputs = [...this.held, ...gestures.map(toInput)];
    while (this.debt >= TICK && !this.play.outcome) { stepPlay(this.play, inputs.map((i) => ({ ...i, tick: this.play.tick }))); inputs = []; this.debt -= TICK; }
    this.held = inputs;
    const o = this.play.outcome;
    if (o) { const t = this.tally; t.possessions++; t.points += o.points; t.shots += this.play.shots.length; if (o.type === 'made') t.made++; this.mode = 'result'; this.wait = 1.5; }
  }
}
/** Screen directions to court directions: the view is squashed, so undo that. */
function toInput(g: Gesture): PlayInput {
  if (g.action !== 'aim' && g.action !== 'kick') return { tick: 0, action: g.action, x: g.x, y: g.y };
  const power = Math.hypot(g.x, g.y), wx = g.x / PX, wy = g.y / PY, l = Math.hypot(wx, wy) || 1;
  return { tick: 0, action: g.action, x: (wx / l) * power, y: (wy / l) * power };
}
