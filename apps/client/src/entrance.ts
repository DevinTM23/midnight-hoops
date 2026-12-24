import { TEAMS } from '@midnight-hoops/sim';
import { arenaOf } from './arenas.ts';
import { byId as $ } from './dom.ts';
import { floorOf } from './floors.ts';
import { lookOf } from './looks.ts';
import { playReel, type Reel } from './reel.ts';
import { cue, setCrowd, type Cue } from './sound.ts';
import type { Club } from './teams.ts';

/** Plays the way in before a game, then calls `done` once: at the end, when skipped, or at once if 3D will not start. */
export async function playEntrance(us: Club, them: Club, done: () => void) {
  // Your own collected team has no home, so it visits.
  const host = us.id < 0 ? them.id : us.id, place = arenaOf(host);
  document.body.append($<HTMLTemplateElement>('entrance-parts').content.cloneNode(true));
  const box = $('entrance'), picture = box.querySelector('canvas')!, title = box.querySelector('h1')!, line = box.querySelector('p')!, black = $('entrance-black'), skip = $('skip-entrance'); let reel: Reel | null = null, over = false, part = -1;
  const fit = () => reel?.resize(), finish = () => { if (over) return; over = true; clearTimeout(patience); removeEventListener('resize', fit); removeEventListener('keydown', key, true); reel?.dispose(); box.remove(); done(); };
  const key = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) finish(); } };
  const patience = setTimeout(finish, 6000); addEventListener('resize', fit); addEventListener('keydown', key, true); skip.addEventListener('click', finish); skip.focus({ preventScroll: true });
  try {
    const m = await import('./entrance3d.ts'); if (over) return; clearTimeout(patience);
    const dress = (p: Club['five'][number]) => { const l = lookOf(p.name); return { ...us.home, ...l, inches: p.inches, number: Number(p.no), last: p.last }; };
    const cuts = [0, m.ROOM, m.HALL, m.COURT, m.ENTRANCE_SECONDS], words = [[place.name, place.city], ['', `${us.name}: the dressing room`], ['', ''], [us.name, `against the ${TEAMS[them.id]!.name}`]] as const, crowd = [0.12, 0.05, 0.35, 0.95];
    const heard: (readonly [number, Cue])[] = [[0.2, 'shine'], [m.ROOM + 5.2, 'tap'], [m.ROOM + 5.65, 'tap'], [m.ROOM + 6.1, 'cheer'], [m.COURT, 'cheer'], [m.COURT + 0.1, 'horn'], [m.COURT + 2, 'cheer']];
    reel = m.entrance(picture, { arena: place, floor: floorOf(host), lights: TEAMS[host]!.color, team: us.name, five: us.five.map(dress) }); reel.resize();
    playReel(reel, m.ENTRANCE_SECONDS, (t) => {
      const now = t >= m.COURT ? 3 : t >= m.HALL ? 2 : t >= m.ROOM ? 1 : 0; if (now !== part) { part = now; title.textContent = words[now]![0]; line.textContent = words[now]![1]; setCrowd(crowd[now]!); }
      while (heard.length && t >= heard[0]![0]) cue(heard.shift()![1]);
      // Dips to black between parts, except out of the tunnel, which is a flash of light
      const near = Math.min(...cuts.map((c) => Math.abs(t - c))), flash = Math.abs(t - m.COURT) < 0.4; black.style.background = flash ? '#fff6e0' : '#070b24'; black.style.opacity = String(Math.max(0, 1 - near / 0.32));
    }, () => over, finish);
  } catch { finish(); }
}
