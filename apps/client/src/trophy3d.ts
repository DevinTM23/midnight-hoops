import * as THREE from 'three';
import { COURT } from '@midnight-hoops/sim';
import type { Floor } from './floors.ts';
import { arena, type Arena, BALL, Bits, engine, follow } from './arena3d.ts';
import { arm, figure, legs, mix, reach, relax, scrap, settle, side, smooth, type Dress, type Figure } from './body3d.ts';
import type { Reel } from './reel.ts';

/** An original trophy: a gold ball held up by a crescent moon, on a tall fluted stem. The base is the origin. */
function trophy() {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: '#ffc21f', roughness: 0.22, metalness: 0.55, emissive: 0x4a3000, side: THREE.DoubleSide }), dark = new THREE.MeshStandardMaterial({ color: '#2b1b78', roughness: 0.4 });
  const put = (shape: THREE.BufferGeometry, m: THREE.Material, y: number) => { const o = new THREE.Mesh(shape, m); o.position.y = y; o.castShadow = true; g.add(o); return o; };
  put(new THREE.CylinderGeometry(0.13, 0.15, 0.09, 32), dark, 0.045); put(new THREE.LatheGeometry([[0, 0.09], [0.115, 0.09], [0.1, 0.12], [0.045, 0.17], [0.032, 0.26], [0.045, 0.34], [0.07, 0.38], [0, 0.39]].map(([x, y]) => new THREE.Vector2(x, y)), 28), gold, 0);
  const moon = new THREE.Shape(); moon.absarc(0, 0, 0.17, Math.PI * 1.08, Math.PI * 1.92, false); moon.absarc(0, 0.075, 0.155, Math.PI * 1.86, Math.PI * 1.14, true); const m = put(new THREE.ExtrudeGeometry(moon, { depth: 0.05, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), gold, 0.54); m.rotation.y = Math.PI / 2; m.position.x = -0.025;
  put(new THREE.SphereGeometry(BALL * 0.95, 28, 20), gold, 0.6); for (const [x, y] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]] as const) put(new THREE.TorusGeometry(BALL * 0.95, 0.004, 6, 40), dark, 0.6).rotation.set(x, y, 0);
  return g;
}
/** Seconds until the words appear over the scene. */
export const LIFT = 2.6;
/** The champions at half court: the star raises the trophy while the others jump around. `team` has the star first. */
export function podium(world: Arena, team: readonly Figure[], bits: Bits, colors: readonly string[], camera: THREE.PerspectiveCamera) {
  const { scene } = world, star = team[0]!, cup = trophy(), at = COURT.half; scene.add(cup);
  const glow = new THREE.PointLight(0xffe2a0, 0, 7, 1.5); scene.add(glow);
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), low = new THREE.Vector3(), high = new THREE.Vector3(); let next = LIFT;
  return { cup, draw(t: number) {
      const up = smooth((t - 1.6) / 0.9), pump = up * Math.max(0, Math.sin((t - LIFT) * 3.4)) * 0.09 * (t > LIFT ? 1 : 0), narrow = camera.aspect < 1 ? 1.75 : 1;
      relax(star); star.root.position.set(at, 0, 0); star.root.rotation.y = 0; for (const j of [0, 1]) legs(star, j, 0.12, 0.2 - pump, 0.16); star.chest.rotation.z = mix(-0.25, 0.1, up); star.head.rotation.z = mix(-0.35, 0.35, up); star.chest.rotation.y = Math.sin(t * 0.9) * 0.25 * up; settle(star, t);
      const hand = (y: number, x: number, out: THREE.Vector3) => star.root.localToWorld(out.set(x, y, 0)); hand(0.98, 0.36, low); hand(1.92 + pump, 0.1, high); cup.position.lerpVectors(low, high, up); cup.position.x += Math.sin(up * Math.PI) * 0.22; cup.rotation.y = Math.sin(t * 0.9) * 0.25 * up;
      for (const j of [0, 1]) reach(star, j, cup.position.clone().add(new THREE.Vector3(0, 0.07, side(j) * 0.15)));
      glow.position.copy(cup.position).add(new THREE.Vector3(0.8, 0.5, 0)); glow.intensity = up * 5;
      team.slice(1).forEach((f, i) => {
        const a = [-0.95, 0.95, -1.75, 1.75][i]!, wild = smooth((t - 1.9 - i * 0.12) / 0.4), hop = Math.max(0, Math.sin(t * (5.2 + i * 0.35) + i * 1.7)) * wild; relax(f); f.root.position.set(at - 0.25 - Math.abs(a) * 0.22, 0, a); f.root.rotation.y = (a > 0 ? 0.35 : -0.35) * (1 - wild * 0.5);
        for (const j of [0, 1]) { legs(f, j, 0.15 + hop * 0.5, 0.25 + hop * 0.9, 0.14); arm(f, j, mix(0.7, 2.75 + Math.sin(t * 7 + i + j) * 0.2, wild), mix(0.15, -0.38, wild), mix(2.1, 0.25, wild), 0, 1); } f.head.rotation.z = 0.15 + wild * 0.2; f.head.rotation.y = a > 0 ? 0.5 * (1 - wild) : -0.5 * (1 - wild); f.body.position.y = hop * 0.34; settle(f, t);
      });
      if (t >= next) { next += 1.1; for (const z of [-3.4, 3.4]) bits.burst(new THREE.Vector3(at + 0.5, 0.4, z), 90, 3.4, colors, 0.055, 3, 3.2, new THREE.Vector3(0, 6.5, -z * 0.5)); }
      if (t > 2.2) for (let i = 0; i < 2; i++) bits.add(new THREE.Vector3(at + (Math.random() - 0.4) * 7, 6, (Math.random() - 0.5) * 9), new THREE.Vector3((Math.random() - 0.5) * 0.8, -0.6, (Math.random() - 0.5) * 0.8), colors[Math.floor(Math.random() * 4)]!, 0.05, 4.5, 0.7);
      world.dim(mix(0.14, 1, smooth((t - 1.5) / 0.8))); world.spot(1 - smooth((t - 1.8) / 1.2) * 0.6, at + 0.1, 0);
      // Close on the trophy, then back and slowly round
      const k = smooth((t - 1.2) / 2), r = mix(1.9, 4.7, k) * narrow, turn = Math.sin((t - 1) * 0.22) * 0.55 * k; eye.set(at + Math.cos(turn) * r, mix(1.25, 1.15, k), Math.sin(turn) * r); look.set(at, mix(1.25, narrow > 1 ? 1.7 : 1.62, k), 0);
      camera.position.copy(eye); camera.lookAt(look); follow(scene, at, 0);
  } };
}
/** The ceremony on its own. It runs until it is closed. */
export function ceremony(canvas: HTMLCanvasElement, five: readonly Dress[], floor: Floor): Reel {
  const { gl, camera, resize } = engine(canvas, true), world = arena(floor), { scene } = world, bits = new Bits(1100); scene.add(bits.mesh);
  const team = five.map((d, i) => { const f = figure(d, i === 0); scene.add(f.root); return f; }), show = podium(world, team, bits, [five[0]!.shirt, five[0]!.shade, '#ffd23f', '#ffffff'], camera); let before = 0;
  return { resize, draw(t) { const dt = Math.min(0.05, Math.max(0, t - before)); before = t; show.draw(t); bits.step(dt); gl.render(scene, camera); }, dispose() { scrap(scene, gl); } };
}
