import { clamp, confine, COURT, dist, HOOP, MID, toHoop } from './court.ts';
import { landing, type Player, type PlayState } from './play.ts';
import { TUNE } from './tuning.ts';

function runTo(p: Player, x: number, y: number, speed: number, dt: number) {
  const d = dist(p.x, p.y, x, y), want = d < 0.12 ? 0 : Math.min(speed, d * 4), k = Math.min(1, TUNE.glide * dt);
  p.vx += ((d > 0 ? ((x - p.x) / d) * want : 0) - p.vx) * k; p.vy += ((d > 0 ? ((y - p.y) / d) * want : 0) - p.vy) * k;
  p.x += p.vx * dt; p.y += p.vy * dt; confine(p, 0.35);
}
/** Places to stand around the arc and by the basket, as distances from the hoop: back up the court, and across. */
const SPOTS: readonly (readonly [number, number])[] = [[8.2, 0], [5.4, -5.7], [5.4, 5.7], [0.2, -6.95], [0.2, 6.95], [1.6, -2.7], [1.6, 2.7]];
/** Which spots suit each position, best first. */
const LIKES: readonly (readonly number[])[] = [[0, 1, 2, 3, 4], [1, 3, 2, 4, 0], [2, 4, 1, 3, 0], [3, 4, 1, 2, 5], [6, 5, 6, 5, 6]];
const at = (i: number) => ({ x: HOOP.x - SPOTS[i]![0], y: MID + SPOTS[i]![1] });

export function moveSupport(s: PlayState, dt: number) {
  const b = s.ball, c = s.players[b.owner] ?? s.players[b.target], land = b.state === 'loose' || b.state === 'shot' ? (b.state === 'shot' ? { x: HOOP.x - 2.2, y: MID } : landing(s)) : null;
  const mates = s.players.filter((p) => p.team === 0 && p.id !== b.owner && p.stun <= 0), taken = new Set<number>(), speed = (p: Player) => TUNE.mate + TUNE.matePer * p.skill.speed;
  if (land && b.state === 'loose') { const go = mates.slice().sort((p, q) => dist(p.x, p.y, land.x, land.y) - dist(q.x, q.y, land.x, land.y) || p.id - q.id).slice(0, 2); for (const p of go) { runTo(p, land.x, land.y, speed(p) + (s.quick ? TUNE.crash : 0.2), dt); if (!s.quick && p.z <= 0 && b.vz < 0 && b.z < 3.1 && dist(p.x, p.y, b.x, b.y) < 1.4) p.vz = 3.4; } }
  // Every few seconds somebody cuts to the basket, or the big man comes up to set a screen.
  const beat = Math.floor(s.time / 2.6), phase = s.time / 2.6 - beat, cutter = 1 + ((beat * 2 + 1) % 3), screening = c && beat % 2 === 1 && toHoop(c) > 6 && c.id !== 4;
  for (const p of mates) {
    if (b.state === 'loose' && land && dist(p.x, p.y, land.x, land.y) < 2.6 && p.slot >= 3) continue;
    if (land && p.slot >= 3) { runTo(p, land.x + (p.slot === 3 ? -0.6 : 0.4), land.y + (p.slot === 3 ? -1.6 : 1.6), speed(p) + 0.8, dt); continue; }
    if (p.id === b.target) { const t = Math.min(0.4, dist(b.x, b.y, p.x, p.y) / 14); runTo(p, b.x + b.vx * t, b.y + b.vy * t, speed(p) + 0.8, dt); continue; }
    if (c && p.slot === 4 && screening && phase < 0.85) {
      const d = s.players[5 + c.slot]!;
      runTo(p, d.x + 0.15, d.y + (c.y > MID ? -0.75 : 0.75), speed(p), dt); continue;
    }
    if (c && p.slot === cutter && beat % 2 === 0 && beat > 0 && phase < 0.75 && toHoop(c) > 4) { runTo(p, HOOP.x - 1.1, MID + (p.y < MID ? -0.8 : 0.8), speed(p) + 1, dt); continue; }
    // Otherwise, the best free spot away from the ball.
    const home = LIKES[p.slot]!.find((i) => !taken.has(i) && (!c || dist(at(i).x, at(i).y, c.x, c.y) > 3.2)) ?? LIKES[p.slot]![0]!;
    taken.add(home);
    const spot = at(home), late = Math.min(spot.x, b.x + 9);
    runTo(p, late, spot.y, speed(p), dt);
  }
}

export function moveDefense(s: PlayState, dt: number) {
  const b = s.ball, line = s.players.filter((p) => p.team === 1 && p.stun <= 0), c = s.players[b.owner], speed = (p: Player) => TUNE.defender + TUNE.defenderPer * p.skill.defense;
  const busy = new Set<number>(), me = s.guard ? s.players[s.guard.me]! : null;
  // Walked by a person for as long as they hold a direction; otherwise this one plays by themselves too.
  if (me && me.stun <= 0 && (s.steer.x || s.steer.y)) { runTo(me, me.x + s.steer.x * 3, me.y + s.steer.y * 3, speed(me) * TUNE.playerEdge, dt); busy.add(me.id); }
  if (b.state === 'loose' || b.state === 'shot') {
    const land = b.state === 'shot' ? { x: HOOP.x - 1.2, y: MID } : landing(s);
    line.filter((p) => !busy.has(p.id)).sort((p, q) => dist(p.x, p.y, land.x, land.y) - dist(q.x, q.y, land.x, land.y) || p.id - q.id).slice(0, 3).forEach((p, i) => { runTo(p, land.x + (b.state === 'shot' ? -i * 0.5 : 0), land.y + (b.state === 'shot' ? (i - 1) * 1.5 : 0), speed(p) + 1, dt); if (b.state === 'loose' && p.z <= 0 && b.vz < 0 && b.z < 3.1 && dist(p.x, p.y, b.x, b.y) < 1.4) p.vz = 3.4; busy.add(p.id); });
  } else if (c) {
    const own = s.players[5 + c.slot]!, beaten = own.stun > 0 || toHoop(own) > toHoop(c) + 0.3;
    // Somebody leaves their own player to stop a clear run at the basket.
    if (beaten && toHoop(c) < 7.5) {
      const help = line.filter((p) => p !== own && !busy.has(p.id)).sort((p, q) => dist(p.x, p.y, (c.x + HOOP.x) / 2, (c.y + HOOP.y) / 2) - dist(q.x, q.y, (c.x + HOOP.x) / 2, (c.y + HOOP.y) / 2) || p.id - q.id)[0];
      if (help) { const l = toHoop(c) || 1, off = Math.min(1, l * 0.5); runTo(help, c.x + ((HOOP.x - c.x) / l) * off, c.y + ((HOOP.y - c.y) / l) * off, speed(help) + 0.3, dt); busy.add(help.id); }
    }
  }
  for (const d of line) {
    if (busy.has(d.id)) continue;
    const m = s.players[d.slot]!, l = toHoop(m) || 1, ball = m.id === b.owner, late = s.shotClock < 5 ? 0.3 : 0;
    // On the ball stay close; off it sag towards the basket, more on the far side.
    const gap = ball ? clamp(1.25 - 0.025 * d.skill.defense - late + (s.meter ? -0.45 : 0) + Math.max(0, l - 9) * 0.25, 0.6, 3) : clamp(0.9 + dist(m.x, m.y, b.x, b.y) * 0.2, 1, 3.6);
    let x = m.x + ((HOOP.x - m.x) / l) * Math.min(gap, l * 0.7), y = m.y + ((HOOP.y - m.y) / l) * Math.min(gap, l * 0.7);
    if (!ball) { x += (b.x - x) * 0.06; y += (b.y - y) * 0.1; }
    // Running into a screen slows them down.
    const held = ball && s.players.some((p) => p.team === 0 && p.id !== m.id && dist(p.x, p.y, d.x, d.y) < 0.85) ? 0.5 : 1;
    runTo(d, clamp(x, 1, COURT.length - 0.5), y, speed(d) * held, dt);
  }
}
