/** Every sound is made here from tones and noise, so there are no audio files. Browsers allow sound only after a click or key. */
export type Cue = 'bounce' | 'swish' | 'rim' | 'dunk' | 'block' | 'steal' | 'whistle' | 'horn' | 'pass' | 'cheer' | 'groan' | 'smash' | 'shine' | 'tap';
let ctx: AudioContext | null = null, out: GainNode | null = null, noise: AudioBuffer | null = null, crowd: GainNode | null = null, volume = 0.6;
const wake = () => {
  if (!ctx) {
    try { ctx = new AudioContext(); } catch { return; }
    out = ctx.createGain(); out.gain.value = volume; const squash = ctx.createDynamicsCompressor(); out.connect(squash); squash.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // The murmur of the crowd, always there and turned up or down
    const hum = ctx.createBufferSource(), soft = ctx.createBiquadFilter(); hum.buffer = noise; hum.loop = true; soft.type = 'bandpass'; soft.frequency.value = 480; soft.Q.value = 0.5; crowd = ctx.createGain(); crowd.gain.value = 0; hum.connect(soft); soft.connect(crowd); crowd.connect(out); hum.start();
  }
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
};
/** Call once. Sound starts with the first click or key press, and rests while the page is hidden. */
export function listenForStart() {
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) void ctx.suspend(); else void ctx.resume(); });
}
export function setVolume(v: number) { volume = v; if (ctx && out) out.gain.setTargetAtTime(v, ctx.currentTime, 0.02); }
/** How loud the crowd is, 0 to 1. */
export function setCrowd(k: number) { if (ctx && crowd) crowd.gain.setTargetAtTime(k * 0.16, ctx.currentTime, 0.4); }

function tone(at: number, from: number, to: number, long: number, loud: number, type: OscillatorType = 'sine') {
  const o = ctx!.createOscillator(), g = ctx!.createGain(); o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + long);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + long); o.connect(g); g.connect(out!); o.start(at); o.stop(at + long + 0.02);
}
function hiss(at: number, pitch: number, long: number, loud: number, sharp = 1, rise = 0.004, type: BiquadFilterType = 'bandpass') {
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = noise; f.type = type; f.frequency.value = pitch; f.Q.value = sharp;
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + rise); g.gain.exponentialRampToValueAtTime(0.0001, at + long); s.connect(f); f.connect(g); g.connect(out!); s.start(at, Math.random()); s.stop(at + long + 0.02);
}
const CUES: Record<Cue, (t: number) => void> = {
  bounce: (t) => { tone(t, 165, 70, 0.11, 0.4); hiss(t, 900, 0.03, 0.09); },
  pass: (t) => hiss(t, 1300, 0.12, 0.1, 1.2, 0.03),
  swish: (t) => { hiss(t, 5200, 0.3, 0.32, 0.8, 0.05); hiss(t + 0.07, 3400, 0.26, 0.2, 0.9, 0.04); },
  rim: (t) => { tone(t, 430, 405, 0.32, 0.17, 'triangle'); tone(t, 1130, 1080, 0.2, 0.09); hiss(t, 2200, 0.03, 0.15); },
  dunk: (t) => { tone(t, 130, 42, 0.42, 0.75); tone(t, 390, 330, 0.45, 0.18, 'triangle'); hiss(t, 1500, 0.12, 0.35); hiss(t + 0.06, 4600, 0.25, 0.2, 0.8, 0.04); },
  block: (t) => { tone(t, 230, 80, 0.13, 0.6); hiss(t, 1900, 0.06, 0.45); },
  steal: (t) => { hiss(t, 2600, 0.05, 0.3); tone(t + 0.03, 520, 780, 0.09, 0.12, 'triangle'); },
  whistle: (t) => { for (let i = 0; i < 9; i++) tone(t + i * 0.045, i % 2 ? 2350 : 2180, i % 2 ? 2180 : 2350, 0.055, 0.12, 'triangle'); },
  horn: (t) => { for (const f of [220, 277, 331]) tone(t, f, f * 0.995, 1.05, 0.13, 'sawtooth'); },
  cheer: (t) => { hiss(t, 900, 1.9, 0.38, 0.4, 0.25); hiss(t + 0.05, 1900, 1.4, 0.16, 0.6, 0.3); },
  groan: (t) => hiss(t, 330, 1.1, 0.3, 0.8, 0.2),
  smash: (t) => { CUES.dunk(t); hiss(t, 5200, 0.9, 0.5, 0.3, 0.004, 'highpass'); for (let i = 0; i < 16; i++) tone(t + 0.05 + Math.random() * 0.9, 2200 + Math.random() * 3800, 2000 + Math.random() * 3000, 0.12, 0.05); CUES.cheer(t + 0.15); },
  shine: (t) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(t + i * 0.09, f, f, 0.7, 0.12, 'triangle')),
  tap: (t) => tone(t, 620, 480, 0.05, 0.1, 'triangle'),
};
export function cue(name: Cue, wait = 0) { if (ctx?.state === 'running' && volume > 0) CUES[name](ctx.currentTime + 0.002 + wait); }
