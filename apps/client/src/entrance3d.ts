import * as THREE from 'three';
import type { Arena } from './arenas.ts';
import type { Floor } from './floors.ts';
import { arena, BALL, ballMesh, Bits, engine, follow } from './arena3d.ts';
import { board, city } from './city3d.ts';
import { arm, figure, legs, mix, reach, relax, run, scrap, settle, side, smooth, type Dress, type Figure } from './body3d.ts';
import type { Reel } from './reel.ts';

/** Before a game: down from the sky to the arena, the five in their dressing room, the tunnel, and out onto the court. */
export interface Guest extends Dress { last: string }
export interface Visit { arena: Arena; floor: Floor; /** The colour the building is lit in. */ lights: string; five: readonly Guest[]; team: string }
/** When each part begins, in seconds. */
export const ROOM = 6.2, HALL = 13, COURT = 16.2, ENTRANCE_SECONDS = 21;
const HUDDLE = 4.3, HANDS = 5.2, BREAK = 6.1;

const std = (color: string, roughness = 0.8, more: object = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
function walk(f: Figure, stride: number, k = 1) {
  f.chest.rotation.y = Math.sin(stride) * 0.12 * k; f.head.rotation.y = -Math.sin(stride) * 0.1 * k;
  for (const i of [0, 1]) { const s = Math.sin(stride + i * Math.PI), c = Math.cos(stride + i * Math.PI); legs(f, i, s * 0.42 * k + 0.05, (0.12 + Math.max(0, c) * 0.65) * k, 0.03); arm(f, i, -s * 0.45 * k, 0.12, 0.3, 0, 1); }
}
/** Sitting on the bench, each busy with something else. */
function sit(f: Figure, i: number, t: number, ball: THREE.Object3D, bottle: THREE.Object3D) {
  for (const j of [0, 1]) legs(f, j, 1.5, 1.45, 0.14); const at = (x: number, y: number, z: number) => f.root.localToWorld(new THREE.Vector3(x, y, z));
  const lean = [-0.45, -0.95, -0.2, -0.15, 0.02][i]!; f.chest.rotation.z = lean; f.head.rotation.z = [0.15, -0.1, 0, 0.1, 0.25][i]!;
  if (i === 2) { f.head.rotation.z = Math.sin(t * 9) * 0.16; legs(f, 0, 1.5 + Math.max(0, Math.sin(t * 9)) * 0.1, 1.5, 0.14); }
  if (i === 4) f.head.rotation.z = 0.35 + Math.sin(t * 2) * 0.05;
  settle(f, t);
  if (i === 0) { ball.position.copy(at(0.56, 0.78 + Math.abs(Math.sin(t * 3)) * 0.2, 0)); ball.rotation.set(t * 5, t * 2, 0); for (const j of [0, 1]) reach(f, j, at(0.54, 0.74, side(j) * 0.13)); }
  if (i === 1) for (const j of [0, 1]) reach(f, j, at(0.55, 0.2 + Math.abs(Math.sin(t * 5)) * 0.06, 0.14 + side(j) * 0.06));
  if (i === 2) for (const j of [0, 1]) reach(f, j, at(0.42, 0.62 + Math.max(0, Math.sin(t * 9 + j * Math.PI)) * 0.08, side(j) * 0.16));
  if (i === 3) { reach(f, 0, at(0.38, 0.95, 0.02)); reach(f, 1, at(0.36 + Math.cos(t * 8) * 0.05, 0.97 + Math.sin(t * 8) * 0.05, -0.02)); }
  if (i === 4) { const sip = smooth(Math.sin(t * 1.3 + 0.3) * 1.5 + 0.4); reach(f, 0, at(mix(0.42, 0.2, sip), mix(0.68, 1.12, sip), -0.06)); f.hands[0]!.localToWorld(bottle.position.set(0.04, -0.08, 0)); bottle.rotation.z = mix(0, 1.9, sip); reach(f, 1, at(0.42, 0.62, 0.16)); }
}

function dressingRoom(v: Visit) {
  const scene = new THREE.Scene(), color = v.five[0]!.shirt, trim = v.five[0]!.shade; scene.background = new THREE.Color('#0a0c18');
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x8a7670, 2.6)); const key = new THREE.DirectionalLight(0xfff2dd, 2.2); key.position.set(2, 6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 5, bottom: -4, near: 1, far: 20 }); key.shadow.normalBias = 0.02; scene.add(key);
  const wood = std('#c08a58'), dark = std('#94643e'), carpet = std(color, 0.95), pale = std('#cfc9be'), glow = new THREE.MeshBasicMaterial({ color: '#fff0c8' });
  box(13, 0.1, 9, std('#4a5070', 0.95), 0, -0.05, 1.5); box(13, 3.4, 0.1, pale, 0, 1.7, -2.45); for (const s of [-1, 1]) box(0.1, 3.4, 9, pale, s * 6.4, 1.7, 1.5); box(13, 0.1, 9, std('#3a3f55'), 0, 3.4, 1.5);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), carpet); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, 0.9); rug.receiveShadow = true; const hoop = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.82, 48), std(trim)); hoop.rotation.x = -Math.PI / 2; hoop.position.set(0, 0.014, 0.9); scene.add(rug, hoop);
  for (let i = -1; i < 7; i++) {
    const x = (i - 2) * 1.5, p = v.five[i]; box(0.07, 2.5, 0.75, wood, x - 0.75, 1.25, -2.05); box(1.43, 2.5, 0.04, dark, x, 1.25, -2.38); box(1.43, 0.06, 0.75, wood, x, 2.5, -2.05); box(1.43, 0.05, 0.6, wood, x, 1.98, -2.1); box(1.3, 0.05, 0.06, glow, x, 1.93, -1.84);
    if (!p) continue; const plate = board(p.last, 1.2, 0.26, '#ffffff', '#14172a'); plate.position.set(x, 2.3, -1.66); scene.add(plate);
    // Their shirt on a hanger, and shoes on the shelf
    const shirt = box(0.52, 0.62, 0.1, std(p.shirt), x + 0.1, 1.5, -2.2); shirt.rotation.y = 0.1; const no = board(String(p.number), 0.32, 0.28, p.shade, p.shirt); no.position.set(x + 0.11, 1.53, -2.13); no.rotation.y = 0.1; scene.add(no); for (const s of [0, 0.16]) box(0.11, 0.09, 0.28, std(i % 2 ? '#ffffff' : trim), x - 0.45 + s, 2.05, -1.95);
  }
  box(9.5, 0.08, 0.5, wood, 0, 0.4, -1.45); for (let i = 0; i < 6; i++) box(0.08, 0.38, 0.4, dark, -4.5 + i * 1.8, 0.19, -1.45);
  const name = board(v.team, 4.4, 0.5, '#ffffff', color); name.position.set(0, 2.93, -2.36); scene.add(name); for (const x of [-3, 0, 3]) box(1.6, 0.05, 0.3, glow, x, 3.33, 0.8).castShadow = false;
  const bottle = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 14), std('#58b8f0', 0.3)), cap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.05, 12), std('#ffffff')); cap.position.y = 0.11; bottle.add(body, cap); scene.add(bottle);
  return { scene, bottle };
}
function hallway(v: Visit) {
  const scene = new THREE.Scene(), color = v.five[0]!.shirt; scene.background = new THREE.Color('#06070f'); scene.fog = new THREE.Fog('#06070f', 9, 26);
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.receiveShadow = true; scene.add(o); return o; };
  scene.add(new THREE.HemisphereLight(0xe4e8ff, 0x50404c, 1.3)); const key = new THREE.DirectionalLight(0xfff4e0, 1.8); key.castShadow = true; Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 }); key.shadow.normalBias = 0.02; scene.add(key, key.target); scene.userData.key = key;
  box(40, 0.1, 3.4, std('#3a3f52', 0.45), 0, -0.05, 0); for (const s of [-1, 1]) { box(40, 3, 0.1, std('#aeb2be'), 0, 1.5, s * 1.7); box(40, 0.5, 0.12, std(color), 0, 1.25, s * 1.68); } box(40, 0.1, 3.4, std('#2a2e3e'), 0, 3, 0);
  for (let i = 0; i < 12; i++) { box(1.5, 0.05, 0.35, new THREE.MeshBasicMaterial({ color: '#fff4d8' }), -18 + i * 3.2, 2.94, 0); for (const s of [-1, 1]) box(0.12, 3, 0.16, std('#7d8294'), -19.5 + i * 3.2, 1.5, s * 1.64); }
  for (const x of [-9, -1.5]) for (const s of [-1, 1]) { const o = board(v.team, 3, 0.42, '#ffffff', color); o.position.set(x, 2.1, s * 1.62); if (s > 0) o.rotation.y = Math.PI; scene.add(o); }
  // Daylight-bright doorway at the end
  const door = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3), new THREE.MeshBasicMaterial({ color: '#fff6e0', fog: false })); door.rotation.y = -Math.PI / 2; door.position.set(9.5, 1.5, 0); scene.add(door); return scene;
}
export function entrance(canvas: HTMLCanvasElement, v: Visit): Reel {
  const { gl, camera, resize: fit } = engine(canvas, true), town = city(v.arena, v.lights), room = dressingRoom(v), hall = hallway(v), world = arena(v.floor), bits = new Bits(1300), colors = [v.five[0]!.shirt, v.five[0]!.shade, '#ffffff', '#ffd23f'];
  const team = v.five.map((d, i) => figure(d, i === 0)), ball = ballMesh(); world.scene.add(bits.mesh);
  { // Headphones for the one with the music on
    const h = team[2]!.head, m = std('#f4f4f8', 0.4), band = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.012, 8, 24, Math.PI), m); band.position.set(0, 0.13, 0); band.rotation.y = Math.PI / 2; band.name = 'phones'; for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 16), m); c.rotation.x = Math.PI / 2; c.position.set(0, 0.1, s * 0.115); c.name = 'phones'; h.add(c); } h.add(band); }
  const phones = team[2]!.head.children.filter((o) => o.name === 'phones');
  // The way out onto the court, beside the far basket
  const Z = 4.6, gate = std('#1b1f3c'), wall = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); world.scene.add(o); }; for (const s of [-1, 1]) { wall(1.6, 3.2, 0.35, gate, -4.4, 1.6, Z + s * 1.75); wall(0.06, 3.2, 0.1, new THREE.MeshBasicMaterial({ color: colors[0] }), -3.57, 1.6, Z + s * 1.62); } wall(1.6, 0.9, 3.85, gate, -4.4, 3.6, Z); wall(0.05, 3.2, 3.5, new THREE.MeshBasicMaterial({ color: '#04050c' }), -5.1, 1.6, Z);
  const sign = board(v.arena.name, 3.6, 0.62, '#ffffff', v.lights); sign.rotation.y = Math.PI / 2; sign.position.set(-3.58, 3.6, Z); world.scene.add(sign);
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), [, ad, ah] = v.arena.size, path = new THREE.CatmullRomCurve3([[-380, 1250, 640], [-330, 760, 620], [-170, 270, 500], [40, 80, ad / 2 + 215], [10, 30, ad / 2 + 95], [0, 13, ad / 2 + 62]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const lens = (near: number, far: number) => { if (camera.near !== near) { camera.near = near; camera.far = far; camera.updateProjectionMatrix(); } };
  const stage = (s: THREE.Scene) => { if (team[0]!.root.parent !== s) { s.add(...team.map((f) => f.root), ball); for (const f of team) f.last = null; } return s; };
  // Everything is prepared up front, so that no cut stutters
  gl.compile(town.scene, camera); for (const s of [world.scene, hall, room.scene]) gl.compile(stage(s), camera);
  let before = 0, fired = 0;

  function sky(t: number) { lens(1, 5000); const k = Math.min(1, t / ROOM), u = 1 - (1 - k) ** 1.7; path.getPoint(u, eye); look.set(0, mix(0, ah * 0.55, smooth(u * 1.4)), mix(-140, ad / 2, smooth(u * 1.3))); town.move(t); return town.scene; }
  function inside(u: number) {
    lens(0.05, 140); const narrow = camera.aspect < 1 ? 1.35 : 1, gather = smooth((u - HUDDLE) / 0.95), up = smooth((u - HUDDLE) / 0.4), hands = smooth((u - HANDS + 0.15) / 0.35), burst = smooth((u - BREAK) / 0.25);
    ball.visible = true; for (const p of phones) p.visible = u < HUDDLE; if (u > HUDDLE) { ball.position.set(-3, 0.44 + BALL, -1.45); room.bottle.position.set(3, 0.53, -1.4); room.bottle.rotation.z = 0; }
    team.forEach((f, i) => {
      const seat = [(i - 2) * 1.5, -1.42] as const, a = [Math.PI, 2.5, -Math.PI / 2, 0.64, 0][i]!, spot = [Math.cos(a) * 0.82, 0.75 + Math.sin(a) * 0.72] as const; relax(f);
      if (u <= HUDDLE) { f.root.position.set(seat[0], 0, seat[1]); f.root.rotation.y = -Math.PI / 2; sit(f, i, u, ball, room.bottle); return; }
      f.root.position.set(mix(seat[0], spot[0], gather), 0, mix(seat[1], spot[1], gather)); const face = Math.atan2(-(0.75 - f.root.position.z), 0 - f.root.position.x), turn = Math.atan2(Math.sin(face + Math.PI / 2), Math.cos(face + Math.PI / 2)); f.root.rotation.y = -Math.PI / 2 + turn * smooth((u - HUDDLE) / 0.5);
      if (gather < 1) walk(f, u * 10 + i, Math.sin(gather * Math.PI)); for (const j of [0, 1]) if (up < 1) legs(f, j, 1.5 * (1 - up), 1.45 * (1 - up), 0.1);
      const beat = Math.sin((u - HANDS) * 14) * 0.05 * hands * (1 - burst); f.chest.rotation.z = -0.22 * hands * (1 - burst); f.head.rotation.z = 0.25 * burst; f.body.position.y = Math.max(0, Math.sin((u - BREAK) * 8)) * 0.18 * burst; settle(f, u, 16);
      if (hands > 0) { f.root.updateMatrixWorld(true); reach(f, 0, f.root.localToWorld(new THREE.Vector3(mix(0.35, 0.68, hands), 1.12 + beat + i * 0.025, -0.04)).lerp(f.root.localToWorld(new THREE.Vector3(0.3, 2.15, -0.16)), burst)); }
    });
    const k = smooth(u / HUDDLE), g = smooth((u - HUDDLE) / 1.1); eye.set(mix(mix(-3.9, 2.9, k), 1.7, g), mix(1.0, 1.65, g), mix(mix(0.95, 1.25, k) * (narrow > 1 ? 1.15 : 1), 3.9 * narrow, g)); look.set(mix(mix(-2.9, 2.5, k), 0, g), mix(0.98, 1.15, g), mix(-1.5, 0.5, g)); return stage(room.scene);
  }
  /** Down the tunnel: from the front, then from behind as the light gets closer. */
  function tunnel(u: number) {
    lens(0.05, 140); ball.visible = true; const narrow = camera.aspect < 1 ? 1.3 : 1, lead = -4 + u * 1.75; for (const p of phones) p.visible = false;
    team.forEach((f, i) => { relax(f); f.root.position.set(lead - i * 0.85, 0, i ? (i % 2 ? -0.55 : 0.5) : 0); f.root.rotation.y = 0; walk(f, u * 6.4 + i * 1.9); if (i === 1) f.head.rotation.y = 0.5; if (i === 3) { arm(f, 0, 0.5 + Math.sin(u * 9) * 0.3, 0.3, 1.2, 0.2, 1); } settle(f, u); if (!i) { ball.position.copy(f.root.localToWorld(new THREE.Vector3(0.06, 0.98, 0.34))); arm(f, 1, 0.1, 0.5, 0.7, 0.3, 1); reach(f, 1, ball.position.clone().add(new THREE.Vector3(0.02, -0.04, 0.09))); } });
    if (u < 1.9) { eye.set(lead + mix(2.7, 2.1, u / 1.9) * narrow, 1.25, 0.62); look.set(lead - 1.2, 1.25, -0.05); } else { const k = (u - 1.9) / 1.3; eye.set(lead - 5.6 + k * 0.7, 1.75, -0.12); look.set(lead + 4, 1.4, 0); } const key = hall.userData.key as THREE.DirectionalLight; key.position.set(lead + 5, 6, 2.5); key.target.position.set(lead, 0, 0); return stage(hall);
  }
  function court(u: number) {
    lens(0.05, 140); const narrow = camera.aspect < 1 ? 1.35 : 1, x0 = -6 + u * 3.1; ball.visible = false; world.dim(mix(0.22, 1, smooth((u - 1.8) / 1.2)));
    team.forEach((f, i) => { relax(f); const x = x0 - i * 1.15; f.root.position.set(x, 0, Z + (i ? (i % 2 ? -0.6 : 0.55) : 0) - smooth((x - 1) / 9) * (3 + i * 0.6)); f.root.rotation.y = smooth((x - 1) / 4) * 0.35; run(f, u * 9.5 + i * 1.3, 0.55); if (i % 2 === 0) arm(f, 1 - (i % 4) / 2, 2.7 + Math.sin(u * 8 + i) * 0.2, -0.05, 0.2, 0, smooth((u - 0.9 - i * 0.3) / 0.4)); f.head.rotation.z += 0.12; settle(f, u); });
    const star = team[0]!.root.position; world.spot(1 - smooth((u - 2) / 1.2) * 0.6, star.x, star.z); follow(world.scene, star.x - 1, star.z); world.net(0, 0);
    if (u >= fired * 0.45 && fired < 9) { fired++; for (const s of [-1, 1]) bits.burst(new THREE.Vector3(-3.1, 0.2, Z + s * 2.3), 70, 1.5, fired % 2 ? ['#ffd23f', '#ff8a1f', '#fff2c0'] : colors, 0.06, 1.3, 5, new THREE.Vector3(0.4, 7, 0)); }
    if (u > 1.4) for (let i = 0; i < 3; i++) bits.add(new THREE.Vector3((Math.random() - 0.2) * 14, 7, (Math.random() - 0.4) * 10), new THREE.Vector3((Math.random() - 0.5) * 0.8, -0.9, (Math.random() - 0.5) * 0.8), colors[i]!, 0.06, 5, 0.7);
    const k = smooth((u - 1.7) / 2.4), low = Math.max(star.x, -3.6); eye.set(mix(low + 3.4 * narrow, 15.5, k), mix(0.95, 5.6, k), mix(Z + 1.1, -4.6, k)); look.set(mix(low - 0.6, star.x - 3.5, k), mix(1.45, 1.4, k), mix(Z, star.z, k)); return stage(world.scene);
  }
  return {
    resize() { fit(); camera.updateProjectionMatrix(); },
    draw(t) {
      const dt = Math.min(0.05, Math.max(0, t - before)); before = t; const scene = t < ROOM ? sky(t) : t < HALL ? inside(t - ROOM) : t < COURT ? tunnel(t - HALL) : court(t - COURT);
      if (t >= COURT) bits.step(dt); camera.position.copy(eye); camera.lookAt(look); gl.render(scene, camera);
    },
    dispose() { const all = new THREE.Scene(); for (const s of [town.scene, room.scene, hall, world.scene]) all.add(...s.children.slice()); scrap(all, gl); },
  };
}
