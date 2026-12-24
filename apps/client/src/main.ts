import './style.css';
import type { Kind, Outcome } from '@midnight-hoops/sim';
import { byId as $ } from './dom.ts';
import { Gestures } from './input.ts';
import { Practice } from './practice.ts';
import { Renderer } from './render.ts';
import { bindSettings, loadSettings } from './settings.ts';
import { DEMO_KITS } from './sprites.ts';

const canvas = $<HTMLCanvasElement>('court'), banner = $('banner'), next = $<HTMLButtonElement>('next'), shoot = $<HTMLButtonElement>('shoot'), pass = $<HTMLButtonElement>('pass'), power = $<HTMLButtonElement>('power'), dialog = $<HTMLDialogElement>('settings');
const seedParam = Number(new URLSearchParams(location.search).get('seed')), seed = Number.isSafeInteger(seedParam) && seedParam > 0 ? seedParam : crypto.getRandomValues(new Uint32Array(1))[0]!;
const settings = loadSettings(), options = () => ({ assist: settings.magnet, aimSpeed: settings.aimSpeed });
const game = new Practice(seed, options()), view = new Renderer(canvas), gestures = new Gestures();
const apply = () => { gestures.aimSensitivity = settings.aim; view.showCircles = settings.circles; game.setOptions(options()); };
apply(); bindSettings(dialog, settings, apply);

const touch = matchMedia('(pointer: coarse)').matches;
const text = (el: Node, s: string) => { if (el.textContent !== s) el.textContent = s; };
const SAY: Partial<Record<Kind, string>> = { perfect: 'Perfect release!', early: 'Too early', late: 'Too late', crossed: 'Ankles!', power: 'Bully ball!', stopped: 'Stopped!', block: 'Blocked!', rebound: 'Your rebound!', dunk: 'SLAM!' };
const RESULT: Record<Outcome['type'], string> = { made: '', rebound: 'They got the rebound', stolen: 'Stolen!', intercepted: 'Pass picked off', charge: 'Charge! They were set', out: 'Out of bounds', clock: 'Shot clock ran out' };
let heard: unknown = null, until = 0;
function hint(words: string, now: number) { text($('hint'), words); until = now + 1100; }

function hud(now: number) {
  const { mode, play, tally } = game, held = play.ball.state === 'held' && !play.finish, live = mode === 'live';
  text($('points'), String(tally.points)); text($('trips'), `${tally.possessions} ${tally.possessions === 1 ? 'possession' : 'possessions'}`); text($('shooting'), `${tally.made} of ${tally.shots} shots`);
  text($('clock'), String(Math.ceil(play.shotClock))); $('clock').classList.toggle('low', play.shotClock <= 5);
  if (play.event && play.event !== heard) { heard = play.event; const said = SAY[play.event.kind]; if (said) hint(said, now); }
  if (mode === 'result') { const o = play.outcome!; text($('hint'), o.type === 'made' ? `${play.shot!.kind === 'dunk' ? 'Dunk' : play.shot!.kind === 'layup' ? 'Layup' : o.points === 3 ? 'Three' : 'Jumper'}! +${o.points}` : RESULT[o.type]); until = now + 200; }
  else if (now > until) text($('hint'), '');
  const loose = live && play.ball.state === 'loose';
  $('moves').hidden = !live; shoot.disabled = !held; pass.disabled = !held; power.disabled = !loose && (!held || play.powerCooldown > 0); text(power.firstChild!, loose ? 'Jump' : 'Power');
  banner.hidden = live || mode === 'result';
  if (banner.hidden) return;
  text($('title'), mode === 'paused' ? 'Paused' : 'Your ball');
  text(next, mode === 'paused' ? 'Resume' : 'Start');
}
const lesson: readonly (readonly [string, string])[] = touch
  ? [['Shoot', 'Hold the button, let go in the green. Close to the hoop, just tap'], ['Pass', 'Tap Pass, or pull back from your player and let go'], ['Swipe up or down', 'Crossover, to get past your defender'], ['Swipe right or left', 'Drive to the hoop, or step back'], ['Power', 'Bump through a defender. Jump for a rebound']]
  : [['\u2190', 'Shoot: hold, and let go in the green. Close to the hoop, just tap'], ['\u2192', 'Pass to an open teammate'], ['\u2191 \u2193', 'Crossover, to get past your defender'], ['D', 'Drive to the hoop'], ['A', 'Step back for space'], ['T', 'Power through a defender. Jump for a rebound']];
$('controls').replaceChildren(...lesson.flatMap(([k, what]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = what; return [a, b]; }));

const begin = () => { gestures.cancel(); gestures.poll(0); game.start(); next.blur(); };
next.addEventListener('click', begin);
$('open-settings').addEventListener('click', () => { gestures.cancel(); game.pause(); dialog.showModal(); });
/** Whether the shoot key or button is down. */
let holding = false;
const windUp = () => { if (game.mode === 'live' && !holding) { holding = true; gestures.act('gather'); } };
const letGo = () => { if (holding) { holding = false; gestures.act('release'); } };
shoot.addEventListener('pointerdown', (e) => { shoot.setPointerCapture(e.pointerId); windUp(); });
shoot.addEventListener('pointerup', letGo); shoot.addEventListener('pointercancel', letGo); addEventListener('blur', letGo);
pass.addEventListener('click', () => { pass.blur(); gestures.act('pass'); }); power.addEventListener('click', () => { power.blur(); gestures.act('power'); });

canvas.addEventListener('pointerdown', (e) => { if (game.mode !== 'live' || e.button !== 0) return; canvas.setPointerCapture(e.pointerId); gestures.down(e.pointerId, e.clientX, e.clientY, performance.now(), view.grab(game.play, e.clientX, e.clientY)); });
canvas.addEventListener('pointermove', (e) => gestures.move(e.pointerId, e.clientX, e.clientY));
canvas.addEventListener('pointerup', (e) => gestures.up(e.pointerId, e.clientX, e.clientY, performance.now()));
canvas.addEventListener('pointercancel', () => gestures.cancel());
const KEYS: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], KeyD: [1, 0], KeyA: [-1, 0] };
addEventListener('keydown', (e) => {
  if (dialog.open || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (game.mode === 'paused') begin(); else { gestures.cancel(); game.pause(); } return; }
  if (game.mode !== 'live') return; // Enter and Space press the focused button
  if (e.code === 'ArrowLeft' || e.code === 'Space') { e.preventDefault(); windUp(); }
  else if (e.code === 'ArrowRight') { e.preventDefault(); gestures.act('pass'); }
  else if (e.code === 'KeyT') gestures.act('power');
  else if (KEYS[e.code]) { e.preventDefault(); gestures.key(...KEYS[e.code]!); }
});
addEventListener('keyup', (e) => { if (e.code === 'ArrowLeft' || e.code === 'Space') letGo(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { holding = false; gestures.cancel(); game.pause(); } });
addEventListener('resize', () => { gestures.cancel(); view.resize(); });

let then = performance.now(), was = game.mode;
function frame(now: number) {
  requestAnimationFrame(frame);
  game.frame((now - then) / 1000, gestures.poll(now)); then = now;
  if (was !== game.mode) { was = game.mode; if (was === 'ready' || was === 'paused') next.focus({ preventScroll: true }); }
  view.pull = game.mode === 'live' ? gestures.pull() : null;
  view.draw(game.play, DEMO_KITS.home, DEMO_KITS.away); hud(now);
}
next.focus({ preventScroll: true });
requestAnimationFrame(frame);
if (import.meta.env.DEV) Object.assign(window, { hoops: { game, view } });
