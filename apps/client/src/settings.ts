/** Player preferences. Kept on this device; nothing sensitive is stored. */
export interface Settings { aim: number; magnet: number; aimSpeed: number; circles: boolean; entrance: boolean; quarter: number; sound: number }
export const DEFAULTS: Settings = { aim: 1, magnet: 2, aimSpeed: 0.25, circles: true, entrance: true, quarter: 2, sound: 0.6 };
export const LIMITS = { aim: { min: 0.5, max: 2, step: 0.1 }, magnet: { min: 0, max: 2.5, step: 0.5 }, aimSpeed: { min: 0.05, max: 1, step: 0.05 }, quarter: { min: 1, max: 3, step: 1 }, sound: { min: 0, max: 1, step: 0.1 } } as const;
const SWITCHES = ['circles', 'entrance'] as const;
type SliderKey = keyof typeof LIMITS;
const SLIDERS = Object.keys(LIMITS) as SliderKey[];
const KEY = 'midnight-hoops.settings.v1';

export function parseSettings(text: string | null): Settings {
  let raw: unknown;
  try { raw = JSON.parse(text ?? 'null'); } catch { raw = null; }
  const out = { ...DEFAULTS };
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as Record<string, unknown>;
  for (const k of SLIDERS) { const v = r[k]; if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(LIMITS[k].max, Math.max(LIMITS[k].min, v)); }
  for (const k of SWITCHES) { const v = r[k]; if (typeof v === 'boolean') out[k] = v; }
  return out;
}
// Storage can be blocked in private windows; settings then last for the visit.
export function loadSettings(): Settings { try { return parseSettings(localStorage.getItem(KEY)); } catch { return { ...DEFAULTS }; } }
function saveSettings(s: Settings) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* see above */ } }

const percent = (v: number) => `${Math.round(v * 100)}%`;
const LABELS: Record<SliderKey, (v: number) => string> = { aim: percent, magnet: (v) => (v === 0 ? 'Off' : `${v} m`), aimSpeed: percent, quarter: (v) => `${v} ${v === 1 ? 'minute' : 'minutes'}`, sound: (v) => (v === 0 ? 'Off' : percent(v)) };

/** Connects the settings dialog. `changed` runs on every adjustment. */
export function bindSettings(dialog: HTMLDialogElement, settings: Settings, changed: () => void) {
  const input = (k: string) => dialog.querySelector<HTMLInputElement>(`#set-${k}`)!;
  const show = () => {
    for (const k of SLIDERS) { const text = LABELS[k](settings[k]); input(k).value = String(settings[k]); input(k).setAttribute('aria-valuetext', text); dialog.querySelector(`#out-${k}`)!.textContent = text; }
    for (const k of SWITCHES) input(k).checked = settings[k];
  };
  const commit = () => { saveSettings(settings); show(); changed(); };
  for (const k of SLIDERS) { Object.assign(input(k), LIMITS[k]); input(k).addEventListener('input', () => { settings[k] = Number(input(k).value); commit(); }); }
  for (const k of SWITCHES) input(k).addEventListener('change', () => { settings[k] = input(k).checked; commit(); });
  dialog.querySelector('#set-reset')!.addEventListener('click', () => { Object.assign(settings, DEFAULTS); commit(); });
  dialog.querySelector('#set-done')!.addEventListener('click', () => dialog.close());
  show();
}
