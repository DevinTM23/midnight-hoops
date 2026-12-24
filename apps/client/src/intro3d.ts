import * as THREE from 'three';
import { BOARD, COURT } from '@midnight-hoops/sim';
import { arena, BALL, ballMesh, Bits, engine, follow, RIM, scatter } from './arena3d.ts';
import { arm, figure, legs, mix, reach, relax, run, scrap, settle, side, smooth, type Figure } from './body3d.ts';
import { cells } from './glyphs.ts';
import { CREATOR } from './name.ts';
import type { Reel } from './reel.ts';

/**
 * The opening: a dark arena wakes up one bounce at a time, then one player goes through everybody and breaks the backboard.
 * The action has its own clock, which runs slower for the best moves. All times are on that clock, apart from WORDS.
 */
const GO = 2.2, CROSS = 3.25, SPIN = 4.25, GATHER = 4.9, LEAP = 5.2, DUNK = 6.05;
/** Seconds on screen, and where the action has got to. */
const CLOCK = [[0, 0], [2.3, 2.3], [3.0, 3.0], [3.8, 3.45], [4.3, 3.95], [5.1, 4.55], [5.65, 5.15], [7.6, 5.95], [7.8, 6.05], [9.5, 6.55], [19.5, 16.55]] as const;
const WORDS = 9.5;
export const OPENING_SECONDS = 13.2;
const between = (keys: readonly (readonly number[])[], t: number, k = 1) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1]![0]!) i++; const p = keys[i]!, q = keys[i + 1]!; return mix(p[k]!, q[k]!, Math.min(1, Math.max(0, (t - p[0]!) / (q[0]! - p[0]!)))); };
const START = COURT.half, FOE = [18.0, 21.4, 25.3] as const, END = RIM.x - 0.6;
/** The player's path: time, x, z. */
const PATH = [[0, START, 0], [GO, START, 0], [2.6, START + 1.1, 0], [3.1, 17.0, -0.15], [3.4, 17.9, 0.75], [3.8, 19.4, 0.8], [4.1, 20.5, 0.2], [4.5, 21.8, -0.75], [GATHER, 23.1, -0.3], [LEAP, 24.0, 0.05], [DUNK, END, 0.2], [20, END, 0.2]] as const;
/** The same path with its corners rounded off. */
const path = (a: number) => { let x = 0, z = 0; for (let i = -3; i <= 3; i++) { const t = a > LEAP ? a : Math.min(LEAP, a + i * 0.045); x += between(PATH, t, 1); z += between(PATH, t, 2); } return { x: x / 7, z: z / 7 }; };
/** When the ball meets the floor. */
const BOUNCE = [-0.55, 0.45, 1.15, 1.75, 2.25, 2.72, CROSS, 3.7, 4.12, 4.6, 5.05] as const;
/** House lights after each of the first bounces. */
const LIGHTS = [[-1, 0.0], [0.45, 0.05], [1.15, 0.16], [1.75, 0.38], [2.25, 1]] as const;
const HANG = 1.18;
const jump = (a: number) => (a < LEAP ? 0 : a < DUNK ? (HANG / Math.sin(Math.PI * 0.7)) * Math.sin(((a - LEAP) / (DUNK - LEAP)) * Math.PI * 0.7) : HANG);
const rnd = (i: number, n: number) => scatter(i * 7.3 + n * 91.7);

export function opening(canvas: HTMLCanvasElement): Reel {
  const { gl, camera, resize } = engine(canvas, true), world = arena(), { scene } = world, bits = new Bits(700); scene.add(bits.mesh);
  const star = figure({ shirt: '#4a30b0', shade: '#ffd23f', shorts: '#2b1b78', skin: '#8a5a3a', number: 1 }, true), ball = ballMesh(); scene.add(star.root, ball);
  const foes = [[2, '#c98d5e'], [11, '#e8b88f'], [50, '#5e3a25']].map(([number, skin]) => { const f = figure({ shirt: '#f4f1e8', shade: '#c8323c', shorts: '#e4dfd2', skin: skin as string, number: number as number }); scene.add(f.root); return f; });
  // The credits. Every letter block starts out as a piece of the backboard.
  const small = cells('MADE BY').map((c) => ({ y: 1.35 - c.y * 0.09, z: c.x * 0.09, s: 0.084, gold: false })), big = cells(CREATOR).map((c) => ({ y: 0.45 - c.y * 0.235, z: c.x * 0.235, s: 0.222, gold: true })), letters = [...small, ...big], EXTRA = 200, PIECES = letters.length + EXTRA;
  const glass = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, emissive: 0x2c3440, fog: false, toneMapped: false }), PIECES), o = new THREE.Object3D(), tint = new THREE.Color(), ICE = new THREE.Color('#cfe8ff'), GOLD = new THREE.Color('#ffc21f'), WHITE = new THREE.Color('#ffffff'); glass.frustumCulled = false; glass.visible = false; scene.add(glass);
  for (let i = 0; i < PIECES; i++) glass.setColorAt(i, ICE);
  const flash = new THREE.PointLight(0xfff0c0, 0, 18, 1.5); flash.position.set(RIM.x - 0.5, RIM.y + 0.4, 0); scene.add(flash);
  /** Lights the credits from the front. */
  const shine = new THREE.DirectionalLight(0xfff6e0, 0); shine.position.set(10, 9, -7); shine.target.position.set(24, 1, 0); scene.add(shine, shine.target);
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), done = new Set<string>(), was = new THREE.Vector3(), point = new THREE.Vector3();
  const once = (k: string, when: boolean, act: () => void) => { if (when && !done.has(k)) { done.add(k); act(); } };
  const local = (f: Figure, x: number, y: number, z: number) => f.root.localToWorld(new THREE.Vector3(x, y, z));
  let before = 0;

  function player(a: number) {
    const p = path(a), q = path(a + 0.05), going = smooth((a - GO) / 0.35), spin = smooth((a - SPIN + 0.28) / 0.55) * Math.PI * 2, air = a > LEAP, up = jump(a), face = air ? 0 : -Math.atan2(q.z - p.z, Math.max(0.05, q.x - p.x)) * 0.6 * going;
    relax(star); star.root.position.set(p.x, 0, p.z); star.root.rotation.y = face + spin; star.root.updateMatrixWorld(true);
    let i = 0; while (i < BOUNCE.length - 2 && a > BOUNCE[i + 1]!) i++;
    const f = Math.min(1, (a - BOUNCE[i]!) / (BOUNCE[i + 1]! - BOUNCE[i]!)), low = 1 - smooth(1 - Math.abs(a - CROSS) / 0.4) * 0.45;
    // Which hand: right, across to the left on the crossover, back to the right after the spin
    const wide = -mix(mix(0.36, -0.4, smooth((a - CROSS + 0.2) / 0.36)), 0.36, smooth((a - 4.45) / 0.25)), hand = wide < 0 ? 0 : 1;
    if (!air) {
      if (going > 0.02) run(star, a * 11, going * mix(0.95, 0.75, smooth(1 - Math.abs(a - CROSS) / 0.4)));
      if (going < 1) { const k = 1 - going; for (const j of [0, 1]) { legs(star, j, mix(star.hips[j]!.rotation.z, 0.55, k), mix(-star.knees[j]!.rotation.z, 0.85, k), 0.22 * k); } star.body.rotation.z = mix(star.body.rotation.z, -0.18, k); star.chest.rotation.z = mix(star.chest.rotation.z, -0.22, k); star.head.rotation.z = mix(star.head.rotation.z, 0.42, k); arm(star, 1, 0.5, 0.45, 1.2, 0.4, k); }
      const sway = smooth(1 - Math.abs(a - CROSS + 0.12) / 0.4); star.body.rotation.x += sway * 0.3; star.chest.rotation.x -= sway * 0.12;
      settle(star, a, 26);
      const high = 0.86 * low, hold = smooth((a - GATHER) / 0.18), y = BALL + 4 * f * (1 - f) * (high - BALL);
      const at = local(star, 0.46, y, wide), kept = local(star, 0.34, 1.02, -0.05); ball.position.copy(at).lerp(kept, hold);
      if (hold > 0.1) for (const j of [0, 1]) reach(star, j, local(star, 0.33, 1.03, side(j) * 0.13 - 0.05)); else reach(star, hand, local(star, 0.44, Math.max(y, high * 0.72) + 0.16, wide));
      ball.rotation.set(0, 0, -a * 9); return;
    }
    // In the air: the ball goes all the way round before it comes down
    const u = Math.min(1, (a - LEAP) / (DUNK - LEAP)), hang = smooth((a - DUNK) / 0.25), swing = Math.sin(Math.max(0, a - DUNK) * 5) * 0.35 * Math.exp(-Math.max(0, a - DUNK));
    legs(star, 0, mix(0.55, -0.15, u) + hang * (0.5 + swing), mix(0.9, 1.5, smooth(u * 1.6)) - hang * 0.7, 0.32); legs(star, 1, mix(1.35, 0.75, u) - hang * (0.1 - swing), mix(1.5, 1.1, u), 0.3);
    star.body.rotation.z = mix(-0.15, 0.12, smooth(u * 2)) - smooth((u - 0.75) / 0.25) * 0.3 + hang * 0.3; star.chest.rotation.set(0, mix(0, 0.45, Math.sin(u * Math.PI)), mix(-0.1, 0.15, u) - smooth((u - 0.75) / 0.25) * 0.25); star.head.rotation.z = 0.25; arm(star, 1, mix(0.9, 1.5, u), 0.75, 0.6, 0, 1);
    settle(star, a, 26); star.body.position.y = mix(star.body.position.y, up, smooth(u * 5)); star.root.updateMatrixWorld(true);
    const s = star.shoulders[0]!.getWorldPosition(new THREE.Vector3()), turn = mix(-0.7, -Math.PI * 2 + 0.7, smooth((u - 0.1) / 0.9)), round = point.set(s.x + Math.cos(turn) * 0.64, s.y + Math.sin(turn) * 0.64, s.z - 0.04), rim = new THREE.Vector3(RIM.x - 0.1, RIM.y + 0.2, 0);
    if (a < DUNK) { ball.position.lerpVectors(local(star, 0.34, 1.02 + up, -0.05), round, smooth(u / 0.18)).lerp(rim, smooth((u - 0.86) / 0.14)); ball.rotation.z = -turn; reach(star, 0, ball.position.clone().add(new THREE.Vector3(-0.03, 0.05, 0))); if (u < 0.16) reach(star, 1, ball.position.clone().add(new THREE.Vector3(0, 0, 0.12))); }
    else { const v = a - DUNK; ball.position.set(RIM.x - 0.02, Math.max(BALL, RIM.y + 0.12 - 5 * v - 4.9 * v * v), 0); reach(star, 0, new THREE.Vector3(RIM.x - 0.22, RIM.y + 0.06, 0)); reach(star, 1, new THREE.Vector3(RIM.x - 0.12, RIM.y + 0.06, 0.2)); }
  }
  /** One is crossed over, one is spun past, and the center goes up to stop it. */
  function defenders(a: number) {
    const [one, two, three] = foes as [Figure, Figure, Figure], crouch = (f: Figure, k = 1) => { for (const j of [0, 1]) { legs(f, j, 0.75 * k, 1.05 * k, 0.4 * k); arm(f, j, 0.55, 0.95, 0.5, 0, k); } f.body.rotation.z = -0.22 * k; f.chest.rotation.z = -0.12 * k; f.head.rotation.z = 0.3 * k; };
    { const t = a - CROSS, fall = smooth((t - 0.02) / 0.4), slide = 1 - Math.exp(-Math.max(0, t) * 3); relax(one); one.root.position.set(FOE[0] + Math.min(0, t) * -0.5 + slide * 0.5, 0, -0.35 - smooth((t + 0.3) / 0.3) * 0.55 - slide * 0.4); one.root.rotation.y = Math.PI - fall * 0.7; crouch(one, 1 - fall * 0.4);
      one.body.position.y = Math.sin(fall * Math.PI) * 0.12; one.body.rotation.z = mix(-0.22, 1.2, fall); for (const j of [0, 1]) { legs(one, j, mix(0.75, 1.15, fall) + (j ? 0.25 : 0) * fall, mix(1.05, 0.5, fall), 0.4); arm(one, j, mix(0.55, 2.1, fall), mix(0.95, 1.0, fall), 0.3, 0, 1); } settle(one, a); }
    { const t = a - SPIN, late = smooth(t / 0.45); relax(two); two.root.position.set(FOE[1] - Math.max(0, -t) * -0.3 - smooth((t + 0.35) / 0.5) * 0.5, 0, 0.3 + smooth((t + 0.3) / 0.4) * 0.35); two.root.rotation.y = Math.PI + late * 1.7; crouch(two); two.chest.rotation.y = smooth((t + 0.3) / 0.35) * 0.7 - late * 0.4; two.head.rotation.y = late * 0.8; arm(two, 0, 1.35, 0.4, 0.15, 0, 1 - late); settle(two, a); }
    { const t = a - LEAP, leap = Math.min(1, Math.max(0, (t - 0.12) / 0.78)), up = Math.sin(leap * Math.PI) * 0.55, hit = smooth((t - 0.55) / 0.5); relax(three); three.root.position.set(FOE[2] + 0.25 + hit * 0.5, 0, 0.9 + hit * 0.7); three.root.rotation.y = Math.PI + 0.35 + hit * 0.5; crouch(three, 1 - smooth(t / 0.2));
      const high = smooth(t / 0.25); for (const j of [0, 1]) arm(three, j, mix(0.55, 2.85, high), 0.2 + hit * 0.6, 0.12, 0, 1); if (up > 0) for (const j of [0, 1]) legs(three, j, 0.15 + j * 0.2, 0.5, 0.15); three.body.rotation.z = -0.05 + hit * 0.45; three.head.rotation.z = 0.35; three.body.position.y = up; settle(three, a); if (up > 0) { three.body.position.y = Math.max(three.body.position.y, up); three.root.updateMatrixWorld(true); } }
  }
  const pieceAt = (i: number, v: number, out: THREE.Vector3) => { const y = mix(BOARD.bottom, BOARD.top, rnd(i, 1)), z = (rnd(i, 2) * 2 - 1) * BOARD.halfWidth, blast = 1.5 + rnd(i, 3) * 4, way = rnd(i, 4) < 0.62 ? 1 : -1; return out.set(BOARD.x + way * blast * v, Math.max(0.03, y + (rnd(i, 5) * 3.4 + (y - 3.2) * 1.5) * v - 4.9 * v * v), z + (z * 2.2 + (rnd(i, 6) - 0.5) * 3) * v); };
  const TEXT = 22.6;
  function pieces(a: number, t: number) {
    const v = a - DUNK; glass.visible = v >= 0; world.pane.visible = v < 0; if (v < 0) return;
    // Seen by the clock on screen, so that the letters arrive at the same pace whatever the action does
    const held = Math.min(v, 0.5), wide = camera.aspect < 1 ? 0.62 : 1;
    for (let i = 0; i < PIECES; i++) {
      const c = letters[i], k = c ? 1 - (1 - Math.min(1, Math.max(0, (t - WORDS - rnd(i, 7) * 0.55) / 0.95))) ** 3 : 0, size = 0.025 + rnd(i, 8) * 0.065, spin = (1 - k) * v * 9;
      pieceAt(i, c ? held : v, o.position); o.rotation.set(spin * (rnd(i, 9) - 0.3), spin * rnd(i, 10), spin * (rnd(i, 11) - 0.5)); o.scale.set(0.014, size, size * (0.5 + rnd(i, 12)));
      if (c) { const swirl = Math.sin(k * Math.PI), y = 2.05 + c.y * wide, z = c.z * wide, s = c.s * wide; o.position.lerp(point.set(TEXT, y, z), k); o.position.y += swirl * (rnd(i, 13) - 0.2) * 1.6; o.position.z += swirl * (rnd(i, 14) - 0.5) * 3.4; o.scale.lerp(point.set(s, s, s), k);
        const sweep = c.gold ? Math.max(0, 1 - Math.abs(c.z - c.y * 0.4 - mix(-5, 5, (t - WORDS - 1.7) / 0.9)) / 0.5) : 0; glass.setColorAt(i, tint.copy(ICE).lerp(c.gold ? GOLD : WHITE, k).lerp(WHITE, sweep)); }
      o.updateMatrix(); glass.setMatrixAt(i, o.matrix);
    }
    glass.instanceMatrix.needsUpdate = true; glass.instanceColor!.needsUpdate = true;
  }
  return {
    resize,
    draw(t) {
      const a = between(CLOCK, t), da = Math.min(0.06, Math.max(0, a - before)), narrow = camera.aspect < 1 ? 1.5 : 1, credits = t >= WORDS, v = a - DUNK; before = a;
      was.copy(ball.position); player(a); defenders(a); pieces(a, t); const p = star.root.position;
      let on = 0; for (const [at, k] of LIGHTS) if (a >= at) on = k;
      const hum = LIGHTS.reduce((n, [at]) => (a >= at && a < at + 0.12 ? n + 0.25 * (1 - (a - at) / 0.12) : n), 0);
      world.dim(credits ? mix(1, 0.1, smooth((t - WORDS) / 0.5)) : on + hum * (on < 1 ? 1 : 0.3)); world.spot(credits ? 0 : 1 - smooth((a - 2.25) / 0.3) * 0.9, p.x + 0.15, p.z);
      BOUNCE.forEach((b, i) => { if (i && b < 5) once(`b${i}`, a >= b, () => { for (let j = 0; j < 26; j++) { const r = (j / 26) * 6.283; bits.add(new THREE.Vector3(ball.position.x, 0.03, ball.position.z), new THREE.Vector3(Math.cos(r) * 2.4, 0.25 + Math.random() * 0.5, Math.sin(r) * 2.4), i < 5 ? '#ffd23f' : '#fff2d0', i < 5 ? 0.03 : 0.02, 0.45, 2); } }); });
      if (a > LEAP && v < 0) for (let i = 0; i < 4; i++) bits.add(was.clone().lerp(ball.position, i / 4).add(new THREE.Vector3((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12)), new THREE.Vector3(0, 0.5, 0), ['#ffd23f', '#ff8a1f', '#ff4a1f', '#fff2b0'][i]!, 0.075, 0.28, -1);
      once('leap', a >= LEAP, () => bits.burst(new THREE.Vector3(p.x - 0.2, 0.05, p.z), 40, 2.4, ['#fff2d0', '#e8c890'], 0.03, 0.6, 5));
      once('slam', v >= 0, () => { bits.burst(new THREE.Vector3(RIM.x + 0.3, RIM.y + 0.3, 0), 160, 7, ['#ffffff', '#cfe8ff', '#ffd23f'], 0.035, 0.9, 6); });
      once('cheer', v >= 0.15, () => { for (const z of [-4, 4]) bits.burst(new THREE.Vector3(23, 5, z), 130, 5, ['#ffd23f', '#7a5cff', '#ffffff'], 0.07, 1.8, 3); });
      shine.intensity = credits ? 3.1 * smooth((t - WORDS) / 0.6) : 0; flash.intensity = v >= 0 ? 260 * Math.exp(-v * 14) : 0; world.net(v < 0 ? 0 : Math.exp(-v * 4) * Math.abs(Math.cos(v * 12)), v < 0 ? 0 : 0.12 * Math.exp(-v * 3) * Math.sin(v * 14));
      for (const thing of [star.root, ball, ...foes.map((f) => f.root)]) thing.visible = !credits; world.basket.visible = !credits;

      if (a < 1.15) { const k = a / 1.15; eye.set(p.x + mix(1.5, 1.8, k) * narrow, 0.28, mix(-1.05, -0.8, k)); look.set(p.x + 0.25, mix(0.4, 0.55, k), -0.22); }
      else if (a < GO + 0.1) { const k = smooth((a - 1.15) / 1.1); eye.set(p.x + mix(4.2, 3.3, k) * narrow, mix(0.45, 0.7, k), mix(1.7, 1.1, k)); look.set(p.x, 1.05, -0.05); }
      else if (a < 2.95) { eye.set(p.x - 3.3 * narrow, 1.5, p.z + 1.5); look.set(p.x + 2.4, 1.0, p.z); }
      else if (a < 3.85) { eye.set(mix(FOE[0], p.x, 0.35) + 2.6 * narrow, 0.6, 2.9 * narrow); look.set(mix(FOE[0], p.x, 0.6), 0.85, -0.1); }
      else if (a < 4.62) { eye.set(p.x + 3.5 * narrow, 1.25, p.z - 2.0 * narrow); look.set(p.x + 0.4, 1.0, p.z + 0.1); }
      else if (a < LEAP) { eye.set(p.x - 3.7 * narrow, 0.9, p.z - 1.7); look.set(p.x + 2.6, 1.6, 0); }
      else if (a < 5.93) { const k = (a - LEAP) / 0.73, r = mix(2.35, 0.75, smooth(k)), far = 4.1 * narrow, y = star.body.position.y; eye.set(p.x + Math.cos(r) * far, mix(0.55, 1.5, k), p.z - Math.sin(r) * far); look.set(p.x + 0.25, 1.25 + y, p.z); }
      else if (!credits) { const shake = v > 0 ? 0.09 * Math.exp(-v * 9) : 0; eye.set(RIM.x + mix(3.0, 3.5, smooth(v / 0.5)) * (narrow > 1 ? 1.25 : 1) + Math.sin(t * 91) * shake, 2.35 + Math.sin(t * 77) * shake, -1.75 + Math.sin(t * 63) * shake); look.set(RIM.x - 0.3, 2.75, 0); }
      else { const k = t - WORDS; eye.set(TEXT - (narrow > 1 ? 6.9 : 5.9) - k * 0.1, 1.75, mix(-0.9, 0.35, smooth(k / 3.5))); look.set(TEXT, 2.25, 0); }
      bits.step(credits ? 0.016 : da); camera.position.copy(eye); camera.lookAt(look); follow(scene, p.x + 1, 0); gl.render(scene, camera);
    },
    dispose() { scrap(scene, gl); },
  };
}
