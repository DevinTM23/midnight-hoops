import { cells } from './glyphs.ts';
import { CREATOR } from './name.ts';
import { playReel, type Reel } from './reel.ts';
import { cue, type Cue } from './sound.ts';
import { disc } from './pixels.ts';
import { EXTRAS } from './looks.ts';
import { DEMO_KITS, sprite } from './sprites.ts';

/** Opening animation: a player runs in, throws the ball at the screen, and it bursts into the credits. */
interface Dot { x: number; y: number; size: number; big: boolean; a: number; r: number; lag: number }
const letters = (text: string, cx: number, top: number, size: number, big: boolean): Dot[] => cells(text).map((c) => ({
  x: Math.round(cx + c.x * size), y: top + c.y * size, size, big, a: Math.random() * Math.PI * 2, r: 60 + Math.random() * 260, lag: Math.random() * 0.35,
}));
const ease = (t: number) => 1 - (1 - t) ** 3;
const unit = (t: number) => Math.min(1, Math.max(0, t));
const RUN = 1.3, STRIKE = 0.55, BURST = RUN + STRIKE, GATHER = 1.1, HOLD = 1.6, FADE = 0.4, TOTAL = BURST + GATHER + HOLD + FADE;

/** The 3D opening. Browsers without 3D, or a slow download, get the flat one. */
/** Seconds into the 3D opening, and what is heard. Silent the first time, until something is clicked: browsers insist. */
const HEARD: readonly (readonly [number, Cue])[] = [[0.1, 'tap'], [0.6, 'tap'], [1.15, 'bounce'], [1.65, 'bounce'], [3.05, 'pass'], [3.42, 'horn'], [6.9, 'swish'], [7.0, 'cheer'], [7.9, 'cheer'], [9.6, 'cheer'], [12.7, 'shine'], [12.9, 'cheer'], [14.6, 'shine']];
export async function playOpening(canvas: HTMLCanvasElement, canvas3d: HTMLCanvasElement, button: HTMLElement, done: () => void) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { playSplash(canvas, button, done); return; }
  let over = false, begun = false, heard = 0, scene: Reel | null = null;
  const fit = () => scene?.resize();
  const close = () => { over = true; clearTimeout(patience); removeEventListener('resize', fit); removeEventListener('keydown', skip); for (const c of [canvas, canvas3d]) c.removeEventListener('pointerdown', finish); button.removeEventListener('click', finish); scene?.dispose(); canvas3d.hidden = true; };
  const finish = () => { if (!over) { close(); done(); } };
  const flat = () => { if (!over && !begun) { close(); playSplash(canvas, button, done); } };
  const skip = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); finish(); } };
  const patience = setTimeout(flat, 4000);
  addEventListener('resize', fit); addEventListener('keydown', skip); for (const c of [canvas, canvas3d]) c.addEventListener('pointerdown', finish); button.addEventListener('click', finish);
  try {
    const m = await import('./intro3d.ts');
    if (over) return;
    scene = m.opening(canvas3d); scene.resize();
    playReel(scene, m.OPENING_SECONDS, (t) => { begun = true; while (heard < HEARD.length && t >= HEARD[heard]![0]) cue(HEARD[heard++]![1]); clearTimeout(patience); canvas3d.hidden = false; canvas3d.style.opacity = String(Math.min(1, t / 0.4, (m.OPENING_SECONDS - t) / 0.35)); }, () => over, finish);
  } catch { begun = false; flat(); }
}

export function playSplash(canvas: HTMLCanvasElement, button: HTMLElement, done: () => void) {
  const g = canvas.getContext('2d')!, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, dots: Dot[] = [], stars: [number, number, number][] = [], over = false;
  const size = () => {
    const scale = Math.max(1, Math.min(innerWidth / 200, innerHeight / 130));
    w = canvas.width = Math.ceil(innerWidth / scale); h = canvas.height = Math.ceil(innerHeight / scale);
    g.imageSmoothingEnabled = false;
    const big = w >= 270 ? 3 : 2, mid = Math.round(h * 0.42);
    dots = [...letters('MADE BY', w / 2, mid - 24, 1, false), ...letters(CREATOR, w / 2, mid - 6, big, true)];
    stars = Array.from({ length: 40 }, () => [Math.random() * w, Math.random() * h * 0.55, Math.random() * 6]);
  };
  size();
  const finish = () => {
    if (over) return;
    over = true;
    removeEventListener('resize', size); removeEventListener('keydown', skip); canvas.removeEventListener('pointerdown', finish); button.removeEventListener('click', finish);
    done();
  };
  const skip = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); finish(); } };
  addEventListener('resize', size); addEventListener('keydown', skip); canvas.addEventListener('pointerdown', finish); button.addEventListener('click', finish);

  const scene = (t: number) => {
    const ground = Math.round(h * 0.78), spot = Math.round(w * 0.5);
    g.fillStyle = '#0a1030'; g.fillRect(0, 0, w, h);
    for (const [x, y, p] of stars) { g.fillStyle = Math.sin(t * 3 + p) > 0.4 ? '#ffffff' : '#55608f'; g.fillRect(x, y, 1, 1); }
    g.fillStyle = '#ffffff'; g.fillRect(0, ground - 8, w, 1); g.fillStyle = '#d9a35f'; g.fillRect(0, ground - 7, w, h); g.fillStyle = '#c98f4a'; for (let i = 0; i < 24; i++) g.fillRect((i * 53) % w, ground - 4 + ((i * 17) % Math.max(1, h - ground)), 9, 1);
    for (const x of [w * 0.12, w * 0.88]) {
      g.fillStyle = '#2b3566'; g.fillRect(x, ground - 72, 2, 56); g.fillStyle = '#fff6c8'; g.fillRect(x - 6, ground - 78, 14, 6);
      g.fillStyle = 'rgba(255,246,200,.07)'; for (let i = 0; i < 5; i++) g.fillRect(x - 10 - i * 7, ground - 72 + i * 12, 22 + i * 14, 12);
    }
    if (t >= BURST) return;
    const x = Math.round(-10 + (spot + 4) * unit(t / RUN)), shot = unit((t - RUN) / STRIKE), img = sprite(DEMO_KITS.home, EXTRAS[0]!, shot > 0 ? 'up' : Math.floor(t * 8) % 2 ? 'ballA' : 'ballB', false);
    g.drawImage(img, x - img.width, ground - img.height * 2 + 2, img.width * 2, img.height * 2);
    const bx = shot > 0 ? spot + 10 + (w / 2 - spot - 10) * shot : x + 14, by = shot > 0 ? ground + (h * 0.42 - ground) * ease(shot) : ground, r = 3 + shot * shot * h * 0.4;
    g.fillStyle = '#4a1c08'; disc(g, bx, by, r, r); g.fillStyle = '#f0822c'; disc(g, bx, by, r - 1, r - 1); g.fillStyle = '#4a1c08'; const seam = Math.max(1, r * 0.08); g.fillRect(bx - r, by - seam / 2, r * 2, seam); g.fillRect(bx - seam / 2, by - r, seam, r * 2);
  };
  /** Pixels burst out of the shot and settle into the names. */
  const credits = (u: number) => {
    const sweep = ((u - GATHER) / 0.8) * (w + 40) - 20;
    for (const shade of [true, false]) for (const d of dots) {
      const k = still ? 1 : ease(unit((u - d.lag) / (GATHER - 0.35))), away = (1 - k) * d.r, spin = d.a + (1 - k) * 2.4;
      const x = Math.round(d.x + Math.cos(spin) * away), y = Math.round(d.y + Math.sin(spin) * away * 0.7);
      if (shade) { if (d.big && k === 1) { g.fillStyle = '#a87b12'; g.fillRect(x, y + d.size, d.size, d.size); } continue; }
      g.fillStyle = (!still && Math.abs(d.x + d.y * 0.5 - sweep) < 9) || !d.big ? '#ffffff' : '#ffd23f';
      g.fillRect(x, y, d.size, d.size);
    }
    const flash = 1 - unit(u / 0.3);
    if (!still && flash > 0) { g.fillStyle = `rgba(255,255,255,${flash * 0.55})`; g.fillRect(0, 0, w, h); }
  };
  const start = performance.now();
  const frame = (now: number) => {
    if (over) return;
    const t = (still ? BURST + GATHER : 0) + Math.max(0, now - start) / 1000;
    if (t >= TOTAL) { finish(); return; }
    scene(t);
    if (t >= BURST) credits(t - BURST);
    const out = unit((t - (TOTAL - FADE)) / FADE);
    if (out > 0) { g.fillStyle = `rgba(10,16,48,${out})`; g.fillRect(0, 0, w, h); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
