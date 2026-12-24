import './style.css';
import { ABILITIES, BONUS, clockText, clubFive, clubResult, gameCoins, MVP_COINS, TITLE_COINS, DIFFICULTY, finishDay, handler, nextRival, fielded, lineupOr, overall, matchWinner, periodName, seasonMatch, type Difficulty, type Season, TEAMS, USUAL, type Kind, type Outcome } from '@midnight-hoops/sim';
import { byId as $ } from './dom.ts';
import { Game } from './game.ts';
import { Gestures } from './input.ts';
import { MenuScene } from './menu.ts';
import { Renderer } from './render.ts';
import { scoresheet } from './scoresheet.ts';
import { bindSettings, loadSettings } from './settings.ts';
import { before, SeasonPage, type Before } from './seasonpage.ts';
import { ClubPage } from './clubpage.ts';
import { playReel, type Reel } from './reel.ts';
import { cue, listenForStart, setCrowd, setVolume } from './sound.ts';
import { playEntrance } from './entrance.ts';
import { playOpening } from './splash.ts';
import { credits } from './photo.ts';
import { Picker, type Choice } from './pick.ts';
import { floorOf } from './floors.ts';
import { lookOf } from './looks.ts';
import type { Look } from './sprites.ts';
import { club, kitOf, myClub, sides, type Club } from './teams.ts';

const canvas = $<HTMLCanvasElement>('court'), banner = $('banner'), next = $<HTMLButtonElement>('next'), shoot = $<HTMLButtonElement>('shoot'), pass = $<HTMLButtonElement>('pass'), power = $<HTMLButtonElement>('power'), skip = $<HTMLButtonElement>('skip'), dialog = $<HTMLDialogElement>('settings');
const seedParam = Number(new URLSearchParams(location.search).get('seed')), random = () => crypto.getRandomValues(new Uint32Array(1))[0]!, seed = Number.isSafeInteger(seedParam) && seedParam > 0 ? seedParam : random();
const settings = loadSettings(), options = () => ({ assist: settings.magnet, aimSpeed: settings.aimSpeed, quick: true });
let teams: [Club, Club] = [club(0, USUAL, true), club(1, USUAL, false)], choice: Choice | null = null;
const game = new Game(seed, options(), sides(...teams, 0), settings.quarter * 60), view = new Renderer(canvas), gestures = new Gestures();
const apply = () => { setVolume(settings.sound); gestures.aimSensitivity = settings.aim; view.showCircles = settings.circles; game.setOptions(options()); };
listenForStart(); apply(); bindSettings(dialog, settings, apply);

const touch = matchMedia('(pointer: coarse)').matches;
const text = (el: Node, s: string) => { if (el.textContent !== s) el.textContent = s; };
/** What to call out during your possession, then during theirs. */
const SAY: Partial<Record<Kind, readonly [string, string]>> = { perfect: ['Perfect release!', ''], early: ['Too early', ''], late: ['Too late', ''], crossed: ['Ankles!', 'They crossed you up!'], power: ['Bully ball!', ''], stopped: ['Stopped!', 'You held your ground!'], block: ['Blocked!', 'BLOCKED!'], rebound: ['Your rebound!', 'They got it back'], dunk: ['SLAM!', ''], reach: ['', 'Missed the steal'], spun: ['Spun past them!', 'They spun past you!'], faked: ['They bit on the fake!', 'You bit on the fake!'], cannot: ['Too far away for that', 'Get closer for that'] };
/** Whether the special key or button is down. */
let using = false;
/** The ability of whoever you control, if it is not spent. */
function gift() { const { play, side, mode } = game, p = mode !== 'live' ? null : side ? (play.guard ? play.players[play.guard.me]! : null) : handler(play); return p?.special && !p.spent && !play.free && !!ABILITIES[p.special].defense === (side === 1) ? ABILITIES[p.special] : null; }
const RESULT: Record<Exclude<Outcome['type'], 'made'>, readonly [string, string]> = { rebound: ['They got the rebound', 'Your rebound!'], stolen: ['Stolen!', 'You stole it!'], intercepted: ['Pass picked off', 'Picked off! Your ball'], charge: ['Charge! They were set', 'Charge! Your ball'], out: ['Out of bounds', 'Out! Your ball'], clock: ['Shot clock ran out', 'Shot clock! Your ball'], fouled: ['Fouled on the shot!', 'You fouled the shooter'], foul: ['They fouled you', 'Your foul'], missed: ['Missed it', 'They missed it'], horn: ['Horn!', 'Horn!'] };
let heard: unknown = null, until = 0;
function hint(words: string, now: number) { text($('hint'), words); until = now + 1100; }
function outcome(): string {
  const { play, side, match } = game, o = play.outcome!, r = game.report!;
  if (o.type !== 'made') { const kept = o.type === 'out' && o.by >= 5, said = kept ? (side ? 'Out off you. Their ball' : 'Out off them. Your ball') : RESULT[o.type][side]; return r.free && !play.free ? `${said} ${r.free} free throws` : said; }
  if (play.free) return side ? 'They made it' : 'Good!';
  const what = play.shot!.kind === 'dunk' ? 'Dunk' : play.shot!.kind === 'layup' ? 'Layup' : o.points === 3 ? 'Three' : 'Jumper';
  return `${side ? `${what} by ${teams[1].five[o.by]!.last}` : `${what}! ${teams[0].five[o.by]!.last} +${o.points}`}${r.free && match.free ? ', and a foul!' : ''}`;
}
const lesson: readonly (readonly [string, string])[] = touch
  ? [['Shoot', 'Hold the button, let go in the green. Close to the hoop, just tap'], ['Pass', 'Tap Pass, or pull back from your player and let go'], ['Swipe', 'Up or down crosses over, right drives, left steps back'], ['Spin, Fake', 'Roll round a defender, or make them jump'], ['\u2605 Special', 'Some stars have one, once a possession. For shots, hold and let go in the green'], ['Power', 'Bump through a defender. Jump for a rebound'], ['On defense', 'Jump to block, Steal, or Switch to another player']]
  : [['W A S D', 'Dribble: hold to move your player anywhere'], ['\u2190', 'Shoot: hold, and let go in the green. Close to the hoop, just tap'], ['\u2192', 'Pass to an open teammate'], ['\u2191 \u2193', 'Crossover, to get past your defender'], ['Shift', 'Burst to the hoop'], ['Q', 'Spin round a defender'], ['F', 'Pump fake, to make them jump'], ['E', 'Special ability \u2605 of some stars, once a possession. For shots, hold and let go in the green'], ['T', 'Power through a defender. Jump for a rebound'], ['Defense', 'W A S D moves, T jumps to block, \u2190 steals, \u2192 switches player']];
const fillKeys = (list: HTMLElement, on: boolean) => list.replaceChildren(...(on ? lesson : []).flatMap(([k, what]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = what; return [a, b]; }));
const showLesson = (on: boolean) => fillKeys($('controls'), on);
fillKeys($('help-keys'), true);

/** The name of whoever you control, under their feet. */
function tag() {
  const { play, side, mode } = game, p = mode !== 'live' ? null : side ? (play.guard ? play.players[play.guard.me]! : null) : handler(play), el = $('tag'); el.hidden = !p; if (!p) return;
  const own = gift(); text(el, own ? `${teams[0].five[p.slot]!.last} \u2605 ${own.name}${touch ? '' : ' (E)'}` : teams[0].five[p.slot]!.last); el.classList.toggle('gifted', !!own); const at = view.spot(p, side === 1); el.style.transform = `translate(-50%, 0) translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)`;
}
/** Threes made, so that the celebrations take turns. */
let threes = 0;
/** Plays whatever just happened. */
let lastPlay: unknown = null, lastEvent: unknown = null, lastBounce = 0, lastBall = '', lastMode = '';
function listen() {
  const { play, side, mode, match, report } = game, e = play.event, ball = play.ball.state;
  if (play !== lastPlay) { lastPlay = play; view.party = null; lastBounce = Math.floor((play.time * 7) / Math.PI); lastBall = ball; if (play.carried) { cue('steal'); cue('cheer', 0.05); hint('You stole it! Go!', performance.now()); } }
  // The drawn ball meets the floor each time this sine wave crosses zero.
  const bounce = Math.floor((play.time * 7) / Math.PI); if (bounce !== lastBounce) { lastBounce = bounce; if (mode === 'live' && ball === 'held' && !play.meter && !play.finish && !play.free) cue('bounce'); }
  if (ball !== lastBall) { if (ball === 'pass') cue('pass'); if (ball === 'loose' && play.shot && !play.outcome && mode === 'live') hint(matchMedia('(pointer: coarse)').matches ? 'Rebound! Tap Jump' : 'Rebound! Press T', performance.now()); lastBall = ball; }
  if (e && e !== lastEvent) { lastEvent = e; if (e.kind === 'swish' || e.kind === 'rim' || e.kind === 'dunk' || e.kind === 'block' || e.kind === 'steal') cue(e.kind); else if (e.kind === 'foul') cue('whistle'); else if (e.kind === 'power' || e.kind === 'stopped') cue('block'); if (!side && (e.kind === 'dunk' || e.kind === 'crossed') || side && (e.kind === 'block' || e.kind === 'steal')) cue('cheer', 0.05); }
  if (mode !== lastMode) {
    if (mode === 'result') { const o = play.outcome!; if (o.type === 'fouled' || o.type === 'charge') cue('whistle'); if (report!.ended !== null || o.type === 'clock') cue('horn'); if (o.type === 'made' && !play.free) cue(side ? 'groan' : 'cheer', 0.1); if (!side && o.type === 'made' && o.points === 3) { view.party = { slot: o.by, style: threes++ % 3, since: performance.now() }; cue('shine', 0.05); } }
    if (mode === 'over' && matchWinner(match) === 0) { cue('shine'); cue('cheer', 0.2); }
    setCrowd(mode === 'live' || mode === 'result' ? 0.55 : mode === 'break' || mode === 'over' ? 0.35 : 0.1); lastMode = mode;
  }
}
let shown = '';
function hud(now: number) {
  const { mode, play, side, match: m, report } = game, live = mode === 'live', held = play.ball.state === 'held' && !play.finish, defending = side === 1;
  // The clock belongs to the possession on screen until it has been counted.
  const counting = live || mode === 'ready' || (mode === 'paused' && !play.outcome), done = !counting && report?.ended != null;
  text($('period'), m.over ? '' : periodName(done ? report!.ended! : m.period)); text($('clock'), m.over ? 'Final' : done ? '0.0' : clockText(m, counting ? play : undefined));
  text($('shot-clock'), play.free || m.over || mode === 'break' ? '' : String(Math.ceil(play.shotClock))); $('shot-clock').classList.toggle('low', play.shotClock <= 5);
  teams.forEach((t, i) => {
    const el = $(i ? 'away' : 'home-side'), n = i as 0 | 1, fouls = el.querySelector('.fouls')!;
    text(el.querySelector('.code')!, t.short); el.title = t.name; el.querySelector<HTMLElement>('.swatch')!.style.background = t.color; text(el.querySelector('.score')!, String(m.score[n]));
    text(fouls, m.fouls[n] >= BONUS ? 'Bonus' : `Fouls ${m.fouls[n]}`); fouls.classList.toggle('bonus', m.fouls[n] >= BONUS); (fouls as HTMLElement).title = 'After 4 fouls in a quarter, every foul means free throws'; el.classList.toggle('ball', !m.over && side === n);
  });
  if (play.event && play.event !== heard) { heard = play.event; const said = play.free ? '' : play.event.kind === 'special' && play.gift ? `${teams[play.gift.by > 4 ? 1 - side : side]!.five[play.gift.by % 5]!.last}: ${ABILITIES[play.gift.kind].name}!` : SAY[play.event.kind]?.[side]; if (said) hint(said, now); }
  if (mode === 'result') { text($('hint'), outcome()); until = now + 200; }
  else if (live && play.free && !play.meter && held) { text($('hint'), `${defending ? 'Their free throw' : touch ? 'Free throw: hold Shoot' : 'Free throw: hold \u2190'} (${m.free!.of - m.free!.left + 1} of ${m.free!.of})`); until = now + 100; }
  else if (now > until || !live) text($('hint'), '');
  const loose = live && play.ball.state === 'loose';
  $('moves').hidden = !live || (play.free && defending);
  text(shoot, defending ? 'Steal' : 'Shoot'); text(pass, defending ? 'Switch' : 'Pass'); text(power, defending || loose ? 'Jump' : 'Power');
  shoot.disabled = defending ? (play.guard?.rest ?? 0) > 0 : !held; pass.disabled = play.free || (!defending && !held); power.disabled = play.free || (!defending && !loose && (!held || play.powerCooldown > 0));
  { const own = gift(); $('special').hidden = !own && !using; /* Hiding it while held would let the shot go. */ if (own) text($('special'), own.name); for (const id of ['spin', 'fake'] as const) { const b = $<HTMLButtonElement>(id); b.hidden = defending || play.free; b.disabled = !held || (id === 'spin' ? play.spinCooldown : play.fakeCooldown) > 0; } }
  skip.hidden = !game.skippable;
  banner.hidden = live || mode === 'result';
  const key = `${mode}/${m.period}/${m.over}`;
  if (key === shown) return;
  shown = key;
  // Counted at the final horn, so that closing the page cannot undo it.
  if (mode === 'over' && !counted) {
    counted = true; const won = matchWinner(m) === 0;
    if (inSeason) { const was = before(inSeason); finishDay(inSeason, m.score, m.lines[0], m.lines[1]); seasons.save(); seasons.forget(); earned = pay(inSeason.level, won, true, inSeason, was); }
    else if (inClub) { const extra = clubResult(clubs.club, inClub.rival, won); earned = pay(inClub.level, won, true) + extra; clubs.earn(extra); }
    else earned = pay(choice!.level, won, true);
  }
  const sheet = mode === 'break' || mode === 'over';
  banner.dataset.kind = sheet ? 'sheet' : ''; $('sheet').replaceChildren(...(sheet ? [scoresheet(m, teams)] : [])); showLesson(mode === 'ready' || mode === 'paused');
  const first = m.turn === 0 ? 'You have the ball first.' : 'They have the ball first.';
  const [title, detail, button] = mode === 'paused' ? ['Paused', '', 'Resume'] : mode === 'ready' ? [m.tip === 0 ? 'You win the tip' : 'They win the tip', first, 'Start'] : mode === 'over' ? [matchWinner(m) === 0 ? 'You win!' : 'You lose', `${m.period > 4 ? 'Final, in overtime.' : 'Final.'} You earned ${earned} coins.`, inSeason ? 'Continue the season' : inClub ? 'Back to my team' : 'Play again'] : mode === 'break' ? [m.period > 4 ? 'Tied! Overtime' : m.period === 3 ? 'Halftime' : `End of the ${periodName(m.period - 1)} quarter`, first, m.period > 4 ? 'Start overtime' : `Start the ${periodName(m.period)} quarter`] : ['', '', ''];
  $('quit').hidden = mode === 'break' || (mode === 'over' && !!(inSeason || inClub)); text($('quit'), inSeason || inClub ? 'Leave this game' : 'Main menu');
  text($('title'), title!); text($('detail'), detail!); text(next, button!);
  if (!banner.hidden) { banner.scrollTop = 0; next.focus({ preventScroll: true }); }
}

/** Starts a new game with the ball already in play. */
function fresh(from: number, again = false) {
  const c = choice!, others = TEAMS.filter((t) => t.id !== c.team), rival = c.rival ?? others[from % others.length]!.id;
  dress(club(c.team, lineupOr(c.lineups[c.team]), true), club(rival, USUAL, false)); kickOff(() => game.begin(from, sides(...teams, DIFFICULTY[c.level]), settings.quarter * 60), again);
}
/** The game being played with your own team. */
let inClub: { rival: number; level: Difficulty } | null = null, earned = 0;
/** Pays for a finished game, and for awards it won. Those pay a fifth when the game was skipped. */
function pay(level: Difficulty, won: boolean, played: boolean, s?: Season, was?: Before): number {
  const prize = s && was ? (s.mvp && !was.mvp && s.mvp.team === s.team ? MVP_COINS : 0) + (s.champion === s.team && !was.champion ? TITLE_COINS : 0) : 0, n = gameCoins({ won, level, minutes: settings.quarter, played }) + (played ? prize : prize / 5);
  clubs.earn(n); return n;
}
function dress(us: Club, them: Club) {
  view.lay(floorOf(us.id < 0 ? them.id : us.id));
  teams = [us, them]; view.numbers = [teams[0].five.map((p) => p.no), teams[1].five.map((p) => p.no)]; view.people = [0, 1].map((i) => teams[i]!.five.map((p) => ({ ...lookOf(p.name), inches: p.inches }))) as [Look[], Look[]];
}
/** Whether the walk-out is on screen. Nothing moves in the game until it is over. */
let arriving = false;
function kickOff(set: () => void, again = false) {
  if (again || !settings.entrance || matchMedia('(prefers-reduced-motion: reduce)').matches) { tipOff(set); return; }
  arriving = true; void playEntrance(...teams, () => { arriving = false; tipOff(set); });
}
function tipOff(set: () => void) {
  then = performance.now(); gestures.cancel(); gestures.poll(0); stand(); set(); game.setOptions(options()); counted = false; game.advance(); shown = ''; heard = null; side = game.side; view.snap(); }
const begin = () => { gestures.cancel(); gestures.poll(0); if (game.mode === 'over') { if (inSeason) { inSeason = null; show('pick'); seasons.finished(); } else if (inClub) { inClub = null; show('pick'); clubs.home('games'); } else fresh(random(), true); } else { const was = game.play; game.advance(); if (game.play !== was) view.snap(); } next.blur(); };
next.addEventListener('click', begin);
const skipIt = () => { skip.blur(); game.skip(); };
skip.addEventListener('click', skipIt);
$('open-settings').addEventListener('click', () => { gestures.cancel(); stand(); game.pause(); dialog.showModal(); });
/** Whether the shoot key or button is down. */
let holding = false;
const windUp = () => { if (game.mode === 'live' && !holding) { holding = true; gestures.act('gather'); } };
const letGo = () => { if (holding) { holding = false; gestures.act('release'); } };
shoot.addEventListener('pointerdown', (e) => { shoot.setPointerCapture(e.pointerId); windUp(); });
shoot.addEventListener('pointerup', letGo); shoot.addEventListener('pointercancel', letGo); addEventListener('blur', () => { letGo(); stand(); });
/** Abilities that are shots are held and let go, like any other. */
const useGift = () => { if (game.mode === 'live' && !using) { using = true; gestures.act('special'); } }, endGift = () => { if (using) { using = false; if (game.side === 0 && ABILITIES[game.play.gift?.kind ?? 'wall'].hold) gestures.act('release'); } };
$('special').addEventListener('pointerdown', (e) => { $('special').setPointerCapture(e.pointerId); useGift(); }); for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) $('special').addEventListener(end, endGift); addEventListener('blur', endGift);
for (const id of ['spin', 'fake'] as const) $(id).addEventListener('click', () => { $(id).blur(); gestures.act(id); });
pass.addEventListener('click', () => { pass.blur(); gestures.act('pass'); }); power.addEventListener('click', () => { power.blur(); gestures.act('power'); });

canvas.addEventListener('pointerdown', (e) => { if (game.mode !== 'live' || e.button !== 0) return; canvas.setPointerCapture(e.pointerId); gestures.down(e.pointerId, e.clientX, e.clientY, performance.now(), game.side === 1 || game.play.free ? undefined : view.grab(game.play, e.clientX, e.clientY)); });
canvas.addEventListener('pointermove', (e) => gestures.move(e.pointerId, e.clientX, e.clientY));
canvas.addEventListener('pointerup', (e) => gestures.up(e.pointerId, e.clientX, e.clientY, performance.now()));
canvas.addEventListener('pointercancel', () => gestures.cancel());
const KEYS: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ShiftLeft: [1, 0], ShiftRight: [1, 0] };
/** Held to walk your player around. */
const WALK: Record<string, [number, number]> = { KeyW: [0, -1], KeyS: [0, 1], KeyD: [1, 0], KeyA: [-1, 0] }, walking = new Set<string>();
function walk() { let x = 0, y = 0; for (const k of walking) { x += WALK[k]![0]; y += WALK[k]![1]; } const l = Math.hypot(x, y) || 1; game.steer = { x: x / l, y: y / l }; }
const stand = () => { walking.clear(); walk(); };
addEventListener('keydown', (e) => {
  if (screen !== 'game' || arriving || document.getElementById('lift') || dialog.open || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (game.mode === 'paused') begin(); else { gestures.cancel(); game.pause(); } return; }
  if (WALK[e.code]) { e.preventDefault(); walking.add(e.code); walk(); return; }
  if (game.mode !== 'live') return; // Enter and Space press the focused button
  if (e.code === 'ArrowLeft' || e.code === 'Space') { e.preventDefault(); windUp(); }
  else if (e.code === 'ArrowRight') { e.preventDefault(); gestures.act('pass'); }
  else if (e.code === 'KeyT') gestures.act('power');
  else if (e.code === 'KeyQ') gestures.act('spin');
  else if (e.code === 'KeyF') gestures.act('fake');
  else if (e.code === 'KeyE') useGift();
  else if (e.code === 'KeyN') skipIt();
  else if (KEYS[e.code]) { e.preventDefault(); gestures.key(...KEYS[e.code]!); }
});
addEventListener('keyup', (e) => { if (walking.delete(e.code)) walk(); if (e.code === 'ArrowLeft' || e.code === 'Space') letGo(); if (e.code === 'KeyE') endGift(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { holding = false; stand(); gestures.cancel(); game.pause(); } });
addEventListener('resize', () => { gestures.cancel(); view.resize(); });

/** The intro comes first, then the main menu, and a game only when it is asked for. */
type Screen = 'opening' | 'menu' | 'pick' | 'game';
let screen: Screen = 'opening';
const scene = new MenuScene($<HTMLCanvasElement>('menu-scene'));
function show(to: Screen) { screen = to; document.body.dataset.screen = to; $('menu').hidden = to !== 'menu' && to !== 'pick'; $('menu-box').hidden = to !== 'menu'; $('pick').hidden = to !== 'pick'; then = performance.now(); lastMode = ''; if (to !== 'game') setCrowd(0); if (to === 'menu') $('play').focus({ preventScroll: true }); }
function watch() {
  show('opening'); document.body.append($<HTMLTemplateElement>('opening-parts').content.cloneNode(true));
  playOpening($<HTMLCanvasElement>('splash'), $<HTMLCanvasElement>('splash3d'), $('skip-intro'), () => { $('opening').remove(); show('menu'); });
}
/** A seed in the address gives the same first game every time. */
let first = true;
const picker = new Picker($('pick'), (c) => { choice = c; show('game'); inSeason = inClub = null; fresh(first ? seed : random()); first = false; }, () => show('menu'));
$('play').addEventListener('click', () => { show('pick'); picker.open(); });
$('quit').addEventListener('click', () => { letGo(); stand(); gestures.cancel(); if (inSeason) { inSeason = null; show('pick'); seasons.home(); } else if (inClub) { inClub = null; show('pick'); clubs.home('games'); } else show('menu'); });
/** The season game being played, if it is one, and whether it has been counted. */
let inSeason: Season | null = null, counted = false;
const seasons = new SeasonPage($('pick'), {
  random, back: () => show('menu'), lift, paid: (was, played) => { const s = seasons.season!, last = s.results.at(-1)!; return pay(s.level, last.us > last.them, played, s, was); },
  play(s) { const rival = nextRival(s)!; inSeason = s; inClub = null; show('game'); dress(club(s.team, s.lineup, true), club(rival, USUAL, false)); kickOff(() => game.beginWith(seasonMatch(s, settings.quarter * 60))); },
});
const clubs = new ClubPage($('pick'), {
  random, back: () => show('menu'),
  play(rival, level) { inClub = { rival, level }; inSeason = null; show('game'); dress(myClub(clubFive(clubs.club)), club(rival, USUAL, false)); kickOff(() => game.begin(random(), sides(...teams, DIFFICULTY[level]), settings.quarter * 60)); },
});
$('club').addEventListener('click', () => { show('pick'); clubs.open(); });
$('season').addEventListener('click', () => { show('pick'); seasons.open(); });
/** The trophy ceremony. Without 3D, the words alone. */
async function lift(s: Season) {
  document.body.append($<HTMLTemplateElement>('lift-parts').content.cloneNode(true));
  const box = $('lift'), picture = box.querySelector('canvas')!, words = $('lift-words'), t = TEAMS[s.team]!, still = matchMedia('(prefers-reduced-motion: reduce)').matches; let reel: Reel | null = null, over = false;
  words.querySelector('p')!.textContent = `${t.name}, season ${s.year}`; const fit = () => reel?.resize(); addEventListener('resize', fit);
  $('lift-done').addEventListener('click', () => { over = true; removeEventListener('resize', fit); reel?.dispose(); box.remove(); setCrowd(0); seasons.honor('finals'); }); $('lift-done').focus({ preventScroll: true }); setCrowd(0.8);
  try {
    const m = await import('./trophy3d.ts'); if (over) return; const kit = kitOf(s.team, true), stars = [...fielded(s.team, s.lineup)].sort((a, b) => overall(b) - overall(a)); let sung = false;
    reel = m.ceremony(picture, stars.map((p) => ({ ...kit, ...lookOf(p.name), inches: p.inches, number: Number(p.no) })), floorOf(s.team)); reel.resize();
    playReel(reel, Infinity, (now) => { if (!sung && (still || now >= m.LIFT)) { sung = true; words.hidden = false; cue('horn'); cue('cheer', 0.1); cue('shine', 0.3); } }, () => over, () => {}, still ? 6 : undefined);
  } catch { words.hidden = false; }
}
const help = $<HTMLDialogElement>('help');
$('how').addEventListener('click', () => help.showModal()); $('help-done').addEventListener('click', () => help.close());
const thanks = $<HTMLDialogElement>('credits'); $('open-credits').addEventListener('click', () => { if (!$('credit-list').firstChild) $('credit-list').append(credits()); thanks.showModal(); }); $('credits-done').addEventListener('click', () => thanks.close());
$('menu-settings').addEventListener('click', () => dialog.showModal()); $('watch').addEventListener('click', watch);

addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('#menu, #banner, dialog') && e.target.closest('button')) cue('tap'); });
let then = performance.now(), side = game.side;
function frame(now: number) {
  requestAnimationFrame(frame);
  if (screen !== 'game') { if (screen === 'menu' || screen === 'pick') scene.draw(now); return; }
  if (arriving) { then = now; return; }
  game.frame((now - then) / 1000, gestures.poll(now)); then = now;
  // The ball changing ends: look at the other half straight away.
  if (side !== game.side) { side = game.side; if (!game.play.carried) view.snap(); }
  view.pull = game.mode === 'live' ? gestures.pull() : null;
  const [us, them] = [teams[0].kit, teams[1].kit]; view.draw(game.play, game.side ? them : us, game.side ? us : them, game.side === 1); tag(); listen(); hud(now);
}
watch();
requestAnimationFrame(frame);
if (import.meta.env.DEV) Object.assign(window, { hoops: { game, view } });
