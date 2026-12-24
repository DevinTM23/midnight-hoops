import * as THREE from 'three';
import { BOARD } from '@midnight-hoops/sim';
import { arena, BALL, ballMesh, Bits, engine, follow, RIM, scatter } from './arena3d.ts';
import { arm, figure, legs, mix, reach, relax, run, scrap, settle, side, smooth, type Figure } from './body3d.ts';
import { cells } from './glyphs.ts';
import { EXTRAS } from './looks.ts';
import { CREATOR } from './name.ts';
import type { Reel } from './reel.ts';
import { podium } from './trophy3d.ts';

/**
 * The opening: three seconds left, a shot from under his own basket goes in as time runs out, his team mobs him,
 * and he lifts the championship trophy over "Made by Devin".
 */
const GAME = 2.9, RELEASE = 2.72, SCORE = 5.0;
/** Seconds on screen, and where the action has got to: slower for the release and for the ball going in. */
const CLOCK = [[0, 0], [2.2, 2.2], [3.1, 2.72], [3.6, 3.0], [6.3, 4.75], [7.2, 5.1], [7.75, 5.6]] as const;
/** On screen: the mob, the ceremony and the credits. */
const MOB = 7.75, CUP = 11.2, WORDS = 13.6;
export const OPENING_SECONDS = 17.4;
const at = (t: number) => { let i = 0; while (i < CLOCK.length - 2 && t > CLOCK[i + 1]![0]) i++; const p = CLOCK[i]!, q = CLOCK[i + 1]!; return mix(p[1], q[1], Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0])))); };
const FROM = 2.1, LANE = 0.25, HUG = 9.6;
const rnd = (i: number, n: number) => scatter(i * 7.3 + n * 91.7);

export function opening(canvas: HTMLCanvasElement): Reel {
  const { gl, camera, resize } = engine(canvas, true), world = arena(), { scene } = world, bits = new Bits(1300); scene.add(bits.mesh, camera);
  const HOME = { shirt: '#4a30b0', shade: '#ffd23f', shorts: '#2b1b78' }, AWAY = { shirt: '#f4f1e8', shade: '#c8323c', shorts: '#e4dfd2' }, man = (kit: typeof HOME, i: number, number: number, band = false) => { const f = figure({ ...kit, ...EXTRAS[i]!, number }, band); scene.add(f.root); return f; };
  const star = man(HOME, 0, 1, true), mates = [man(HOME, 1, 12), man(HOME, 2, 23), man(HOME, 3, 7), man(HOME, 4, 44)], foes = [man(AWAY, 5, 2), man(AWAY, 6, 11), man(AWAY, 8, 50)], ball = ballMesh(); scene.add(ball);
  const show = podium(world, [star, ...mates], bits, [HOME.shirt, '#7a5cff', '#ffd23f', '#ffffff'], camera);

  // The game clock over the backboard, and the red lights around the glass
  const face = document.createElement('canvas'); face.width = 256; face.height = 104; const g = face.getContext('2d')!, map = new THREE.CanvasTexture(face); map.colorSpace = THREE.SRGBColorSpace; let shown = '';
  const clock = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.55), new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false })); clock.position.set(BOARD.x - 0.03, BOARD.top + 0.42, 0); clock.rotation.y = -Math.PI / 2; scene.add(clock);
  const tell = (left: number) => { const text = `0:0${left.toFixed(1)}`; if (text === shown) return; shown = text; g.fillStyle = '#10121c'; g.fillRect(0, 0, 256, 104); g.strokeStyle = '#4a5078'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 96); g.fillStyle = '#ff3b2f'; g.font = '900 70px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.fillText(text, 128, 77); map.needsUpdate = true; };
  const red = new THREE.MeshBasicMaterial({ color: 0xff2418, toneMapped: false, fog: false }), edge = new THREE.Group(), high = BOARD.top - BOARD.bottom; scene.add(edge);
  for (const s of [-1, 1]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.03, high, 0.06), red), w = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, BOARD.halfWidth * 2), red); v.position.set(BOARD.x - 0.01, BOARD.bottom + high / 2, s * (BOARD.halfWidth - 0.05)); w.position.set(BOARD.x - 0.01, BOARD.bottom + high / 2 + s * (high / 2 - 0.05), 0); edge.add(v, w); }
  const alarm = new THREE.PointLight(0xff3020, 0, 9, 1.4); alarm.position.set(BOARD.x - 0.8, BOARD.top, 0); scene.add(alarm);

  // The credits: gold blocks, each with a dark copy behind it, fixed in front of the camera
  const small = cells('MADE BY').map((c) => ({ x: c.x * 0.03, y: 0.33 - c.y * 0.03, s: 0.028, gold: false })), big = cells(CREATOR).map((c) => ({ x: c.x * 0.062, y: 0.06 - c.y * 0.062, s: 0.059, gold: true })), letters = [...small, ...big], n = letters.length;
  const block = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false }), n * 2), o = new THREE.Object3D(), tint = new THREE.Color(), GOLD = new THREE.Color('#ffc928'), WHITE = new THREE.Color('#ffffff'), INK = new THREE.Color('#0b0f2e'); block.frustumCulled = false; block.visible = false; camera.add(block);
  for (let i = 0; i < n * 2; i++) block.setColorAt(i, i < n ? INK : letters[i - n]!.gold ? GOLD : WHITE);

  const eye = new THREE.Vector3(), look = new THREE.Vector3(), done = new Set<string>(), once = (k: string, when: boolean, act: () => void) => { if (when && !done.has(k)) { done.add(k); act(); } };
  const local = (f: Figure, x: number, y: number, z: number) => f.root.localToWorld(new THREE.Vector3(x, y, z)), left = new THREE.Vector3(FROM + 0.85, 2.45, LANE - 0.15), IN = new THREE.Vector3(RIM.x, RIM.y, 0);
  /** The shot, 0 at his hand and 1 in the hoop. */
  const flight = (u: number, out: THREE.Vector3) => { out.lerpVectors(left, IN, u); out.y += 4 * 5.4 * u * (1 - u); return out; };
  const crouch = (f: Figure, k: number) => { for (const j of [0, 1]) legs(f, j, 0.7 * k, 1.0 * k, 0.1 + 0.25 * k); f.body.rotation.z = -0.2 * k; f.chest.rotation.z = -0.12 * k; f.head.rotation.z = 0.35 * k; };
  let before = 0;

  function shooter(a: number) {
    const wind = smooth((a - 2.05) / 0.35), go = smooth((a - 2.44) / 0.28), after = smooth((a - RELEASE) / 0.5), hop = a > 2.5 && a < 3.05 ? Math.sin(((a - 2.5) / 0.55) * Math.PI) * 0.28 : 0;
    relax(star); star.root.position.set(FROM + wind * 0.15 + go * 0.4, 0, LANE); star.root.rotation.y = 0;
    crouch(star, (0.75 + wind * 0.3) * (1 - go)); if (go > 0) { legs(star, 0, mix(0.6, -0.35, go), mix(0.9, 0.5, go), 0.1); legs(star, 1, mix(0.6, 0.55, go), mix(0.9, 0.55, go) * (1 - after * 0.6), 0.12); }
    star.chest.rotation.y = wind * -0.75 * (1 - go) + go * 0.5 * (1 - after); star.chest.rotation.z += wind * 0.3 * (1 - go) - go * 0.3 * (1 - after); star.head.rotation.z = mix(star.head.rotation.z, 0.35, after); star.body.position.y = hop; arm(star, 1, 1.5, 0.35, 0.2, 0, wind * (1 - after)); settle(star, a, 24);
    if (a < RELEASE) {
      // One hard dribble, then the ball goes back behind his ear and forward
      const beat = Math.min(1, Math.max(0, (a - 0.95) / 1.0)), y = Math.abs(Math.cos(beat * Math.PI * 2)) * 0.8 + BALL, held = smooth((a - 1.85) / 0.15);
      ball.position.copy(local(star, 0.42, y, -0.34)).lerp(local(star, 0.34, 1.12, 0), held).lerp(local(star, -0.2, 1.72, -0.24), wind).lerp(left, go);
      reach(star, 0, ball.position.clone().add(new THREE.Vector3(-0.06, held > 0.5 ? -0.05 : 0.13, -0.05))); if (held > 0.5 && go < 0.2) reach(star, 1, ball.position.clone().add(new THREE.Vector3(0.05, 0, 0.12)));
      ball.rotation.z = -a * 7;
    } else {
      reach(star, 0, new THREE.Vector3(star.root.position.x + 0.75, 1.95 + hop - after * 0.1, LANE - 0.2)); const u = (a - RELEASE) / (SCORE - RELEASE);
      if (u < 1) flight(u, ball.position); else { const v = a - SCORE; ball.position.set(RIM.x + v * 0.15, Math.max(BALL, RIM.y - 4.6 * v - 4.9 * v * v), 0); }
      ball.rotation.z = a * 11;
    }
  }
  /** Everybody else stands and watches the ball. */
  function others(a: number) {
    foes.forEach((f, i) => { const late = smooth((a - RELEASE + 0.25) / 0.35), up = i < 2 && a > 2.5 && a < 3.1 ? Math.sin(((a - 2.5) / 0.6) * Math.PI) * 0.35 : 0; relax(f); f.root.position.set([4.35 - smooth(a / 2.4) * 0.6, 5.2 - smooth(a / 2.4) * 0.8, 20.5][i]!, 0, [0.95, -0.85, 1.4][i]!); f.root.rotation.y = i < 2 ? Math.PI + (i ? -0.3 : 0.3) + smooth((a - 3.0) / 0.4) * 2.8 : 0.4; crouch(f, i < 2 ? 1 - late * 0.8 : 0.2); for (const j of [0, 1]) arm(f, j, mix(0.7, 2.7, i < 2 ? late * (1 - smooth((a - 3.2) / 0.4)) : 0), 0.5 - late * 0.4, 0.4, 0, 1); if (a > 3.2) f.head.rotation.z = 0.45; f.body.position.y = up; settle(f, a); });
    mates.forEach((f, i) => { relax(f); f.root.position.set([8.5, 12, 17.5, 22.5][i]!, 0, [3.4, -3.2, 3.6, -2.8][i]!); f.root.rotation.y = i % 2 ? -0.2 : 0.2; crouch(f, 0.35); for (const j of [0, 1]) arm(f, j, 0.5, 0.3, 1.0, 0.3, 1); f.head.rotation.z = 0.5; settle(f, a); });
  }
  /** He runs up the court with his arms out, and the other four crash into him. */
  function mob(m: number) {
    const near = smooth(m / 1.0), x = mix(HUG - 4.2, HUG, 1 - (1 - Math.min(1, m / 1.05)) ** 1.6), wild = smooth((m - 0.95) / 0.3), beat = m * 7.6; relax(star); star.root.position.set(x, 0, 0); star.root.rotation.y = wild * 1.35;
    if (wild < 1) run(star, m * 11, 1 - wild); const hop = Math.max(0, Math.sin(beat)) * 0.3 * wild; for (const j of [0, 1]) arm(star, j, mix(1.5, 2.8, wild), mix(1.0, -0.45, wild), 0.25, 0, 1); star.head.rotation.z = 0.35; star.body.position.y = hop; settle(star, m);
    mates.forEach((f, i) => {
      const a = [0.55, -0.6, 2.35, -2.25][i]!, far = mix(5.6, 0.62, 1 - (1 - Math.min(1, m / (1.05 + i * 0.1))) ** 1.5), hit = smooth((m - 0.95 - i * 0.1) / 0.25), up = Math.max(0, Math.sin(beat - 0.35 - i * 0.25)) * 0.3 * hit, dir = i < 2 ? a : a * 0.6;
      relax(f); const px = HUG + Math.cos(mix(dir, a, near)) * far, pz = Math.sin(mix(dir, a, near)) * far; f.root.position.set(px, 0, pz); f.root.rotation.y = Math.atan2(pz, HUG - px); if (hit < 1) run(f, m * 11.5 + i, 1 - hit);
      f.chest.rotation.z -= hit * 0.12; f.head.rotation.z = 0.2; f.body.position.y = up; for (const j of [0, 1]) arm(f, j, 1.9, 0.5, 0.5, 0, 1 - hit); settle(f, m);
      if (hit > 0.3) { reach(f, i % 2, new THREE.Vector3(star.root.position.x, 1.42 + hop, 0).add(new THREE.Vector3(Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16))); arm(f, 1 - (i % 2), 2.75, -0.2, 0.3 + Math.max(0, Math.sin(m * 9 + i)) * 0.5, 0, 1); f.root.updateMatrixWorld(true); }
    });
    foes.forEach((f, i) => { relax(f); f.root.position.set(HUG + [-3.6, 3.4, 5.4][i]!, 0, [-3.0, -3.8, 2.8][i]!); f.root.rotation.y = 1.2 + i; f.head.rotation.z = -0.45; f.chest.rotation.z = -0.25; settle(f, m); for (const j of [0, 1]) reach(f, j, f.head.localToWorld(new THREE.Vector3(-0.02, 0.24, side(j) * 0.1))); });
  }
  function credits(t: number) {
    const v = t - WORDS; block.visible = v > 0; if (v <= 0) return; const k0 = camera.aspect < 1 ? 0.62 : 1, base = camera.aspect < 1 ? -0.95 : -0.56;
    letters.forEach((c, i) => {
      const k = 1 - (1 - Math.min(1, Math.max(0, (v - rnd(i, 7) * 0.5) / 0.8))) ** 3, x = c.x * k0 + (1 - k) * (rnd(i, 2) - 0.5) * 4, y = base + c.y * k0 + (1 - k) * (1.4 + rnd(i, 3) * 1.4), s = c.s * k0 * mix(0.3, 1, k), turn = (1 - k) * 9;
      const sweep = c.gold ? Math.max(0, 1 - Math.abs(c.x - c.y * 0.4 - mix(-1.6, 1.6, (v - 1.6) / 0.8)) / 0.16) : 0; block.setColorAt(n + i, tint.copy(c.gold ? GOLD : WHITE).lerp(WHITE, sweep));
      for (const back of [true, false]) { const d = back ? c.s * k0 * 0.28 : 0; o.position.set(x + d, y - d, -2.4 - (back ? 0.05 : 0)); o.rotation.set(turn * rnd(i, 4), turn * rnd(i, 5), turn * (rnd(i, 6) - 0.5)); o.scale.set(s * 1.04, s * 1.04, s * 0.5); if (back) o.scale.multiplyScalar(k > 0.98 ? 1.12 : 0); o.updateMatrix(); block.setMatrixAt((back ? 0 : n) + i, o.matrix); }
    });
    block.instanceMatrix.needsUpdate = true; block.instanceColor!.needsUpdate = true;
  }
  return {
    resize,
    draw(t) {
      const dt = Math.min(0.05, Math.max(0, t - before)), narrow = camera.aspect < 1 ? 1.45 : 1; before = t;
      const lifting = t >= CUP; ball.visible = t < MOB; show.cup.visible = lifting; for (const f of foes) f.root.visible = !lifting; clock.visible = edge.visible = !lifting; block.visible = false;
      if (lifting) { alarm.intensity = 0; show.draw(t - CUP + 0.75); credits(t); bits.step(dt); gl.render(scene, camera); return; }
      const a = at(t), over = a >= GAME; tell(Math.max(0, GAME - a)); edge.visible = over; alarm.intensity = over ? 14 : 0; world.dim(1); world.spot(0, 0, 0);
      if (t < MOB) {
        shooter(a); others(a); const v = a - SCORE, u = (a - RELEASE) / (SCORE - RELEASE), p = ball.position; world.net(v < -0.02 ? 0 : Math.exp(-Math.max(0, v) * 5), v < 0 ? 0 : 0.1 * Math.exp(-v * 4) * Math.sin(v * 18));
        if (u > 0.02 && u < 1) for (let i = 0; i < 2; i++) bits.add(p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.1)), new THREE.Vector3(), i ? '#ffd23f' : '#ff8a1f', 0.028, 0.4, 0);
        once('in', v >= 0, () => { bits.burst(IN.clone(), 90, 3.2, ['#ffffff', '#ffd23f'], 0.03, 0.9, 5); for (const z of [-5, 5]) bits.burst(new THREE.Vector3(RIM.x - 3, 5, z), 120, 5, ['#ffd23f', '#7a5cff', '#ffffff'], 0.07, 2, 3); });
        if (t < 0.95) { eye.set(BOARD.x - mix(3.7, 3.0, t / 0.95) * narrow, 3.35, 0.9); look.set(BOARD.x, BOARD.top + 0.12, 0); }
        else if (a < 2.12) { const k = (t - 0.95) / 1.2; eye.set(FROM + mix(1.7, 1.35, k), 0.7, LANE - mix(2.5, 1.95, k) * narrow); look.set(FROM + 0.2, 0.98, LANE); }
        else if (u < 0.05) { eye.set(FROM - 2.5 * narrow, 1.05, LANE - 1.15); look.set(FROM + 4, 2.25, 0); }
        else if (u < 0.86) { const k = smooth((u - 0.05) / 0.2); eye.set(p.x - mix(2.6, 1.75, k), p.y + mix(-0.5, 0.45, k), p.z - 0.55); look.set(p.x + 5, mix(p.y + 0.3, mix(p.y, RIM.y, 0.55), k), 0); }
        else { const k = smooth((u - 0.86) / 0.3); eye.set(RIM.x - mix(2.3, 1.9, k) * narrow, 2.15, 1.9 * narrow); look.set(RIM.x + 0.1, RIM.y + mix(0.45, 0.05, k), 0); }
        follow(scene, u > 0.6 ? RIM.x - 3 : FROM + 2, 0);
      } else {
        const m = t - MOB; mob(m); world.net(0, 0); const turn = mix(-1.05, -1.75, smooth(m / 3.4)), r = mix(5.4, 3.7, smooth(m / 1.4)) * narrow; eye.set(HUG + Math.cos(turn) * r, mix(0.8, 1.55, smooth(m / 1.6)), Math.sin(turn) * r); look.set(mix(HUG - 1.2, HUG, smooth(m / 0.9)), 1.3, 0);
        once('mob', m > 1.05, () => { for (const z of [-3.5, 3.5]) bits.burst(new THREE.Vector3(HUG, 0.6, z), 150, 4, ['#ffd23f', '#7a5cff', '#ffffff'], 0.06, 3, 3.4, new THREE.Vector3(0, 6, 0)); });
        for (let i = 0; i < 3; i++) bits.add(new THREE.Vector3(HUG + (Math.random() - 0.5) * 9, 6, (Math.random() - 0.5) * 9), new THREE.Vector3((Math.random() - 0.5) * 0.8, -0.8, (Math.random() - 0.5) * 0.8), ['#ffd23f', '#7a5cff', '#ffffff'][i]!, 0.05, 4, 0.8); follow(scene, HUG, 0);
      }
      bits.step(dt); camera.position.copy(eye); camera.lookAt(look); gl.render(scene, camera);
    },
    dispose() { scrap(scene, gl); },
  };
}
