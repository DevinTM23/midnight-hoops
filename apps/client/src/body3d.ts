import * as THREE from 'three';
import { headOf } from './head3d.ts';
import type { Look } from './sprites.ts';

/** How one player looks in 3D. */
export interface Dress extends Look { shirt: string; shade: string; shorts: string; number: number; name?: string; /** Height in inches. */ inches?: number }
/** Joints: index 0 is the player's right side, 1 their left. They face +x. */
export interface Figure { /** Upper eyelids, and seconds between blinks. */ lids: THREE.Object3D[]; beat: number; /** Scale of the whole body. */ size: number; root: THREE.Group; body: THREE.Group; chest: THREE.Object3D; head: THREE.Object3D; shoulders: THREE.Object3D[]; elbows: THREE.Object3D[]; hands: THREE.Object3D[]; hips: THREE.Object3D[]; knees: THREE.Object3D[]; ankles: THREE.Object3D[]; joints: THREE.Object3D[]; touch: [THREE.Object3D, number, number, number][]; /** Hands are carrying weight, as in a push-up. */ press: boolean; last: { t: number; turns: THREE.Quaternion[] } | null }

export const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const side = (i: number) => (i ? 1 : -1);
const HIP = 0.92, THIGH = 0.43, SHIN = 0.42;
/** Upper arm, and forearm to the middle of the hand. */
const UPPER = 0.285, FORE = 0.33;

const hash = (t: string) => { let h = 11; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const cloth = (w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** Soft creases, so that fabric does not look like plastic. */
const creases = (g: CanvasRenderingContext2D, w: number, h: number, n: number, seed: number) => { const r = (i: number) => { const s = Math.sin((i + seed) * 57.3) * 43758.5; return s - Math.floor(s); }; g.lineCap = 'round'; g.filter = 'blur(3px)'; for (let i = 0; i < n; i++) { const x = r(i) * w, y = h * (0.25 + r(i + 50) * 0.8), dx = (r(i + 90) - 0.5) * w * 0.12, dy = h * (0.1 + r(i + 130) * 0.16); g.lineWidth = 3 + r(i + 7) * 5; g.strokeStyle = 'rgba(0,0,0,.17)'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx, y + dy * 0.4, x + dx * 0.4, y + dy); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(x + 5, y); g.quadraticCurveTo(x + dx + 5, y + dy * 0.4, x + dx * 0.4 + 5, y + dy); g.stroke(); } g.filter = 'none'; };

/** The jersey laid flat: a quarter of the way across is the chest, three quarters is the back. */
function jerseyMap(d: Dress) {
  return cloth(512, 256, (g) => {
    const W = 512, H = 256;
    g.fillStyle = d.shirt; g.fillRect(0, 0, W, H); g.fillStyle = d.shade; for (const x of [0, W / 2]) g.fillRect(x - 13, 0, 26, H); g.fillRect(W - 13, 0, 13, H);
    creases(g, W, H, 26, hash(String(d.number)) % 97);
    g.fillStyle = d.shade; g.textAlign = 'center'; g.font = '900 92px sans-serif'; g.fillText(String(d.number), W * 0.25, 170); g.font = '900 112px sans-serif'; g.fillText(String(d.number), W * 0.75, 180);
  });
}
/** Arms with tattoos: dark, soft shapes over the skin. */
function inkMap(skin: string, seed: number) { return cloth(256, 256, (g) => { g.fillStyle = skin; g.fillRect(0, 0, 256, 256); g.strokeStyle = g.fillStyle = 'rgba(22,24,34,.5)'; const r = (i: number) => { const s = Math.sin((i + seed * 3.7) * 78.23) * 43758.5; return s - Math.floor(s); }; g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = r(i) * 256, y = r(i + 70) * 236, k = 7 + r(i + 140) * 15; g.lineWidth = 1.5 + r(i + 9) * 3; g.beginPath(); if (i % 3 === 0) g.arc(x, y, k, r(i + 5) * 6, r(i + 5) * 6 + 4); else if (i % 3 === 1) { g.moveTo(x - k, y); g.bezierCurveTo(x - k / 2, y - k * 1.5, x + k / 2, y + k * 1.5, x + k, y); } else { for (let q = 0; q < 5; q++) g.lineTo(x + Math.cos(q * 2.51) * k * 0.7, y + Math.sin(q * 2.51) * k * 0.7); } g.stroke(); } }); }
/** One slice through a shape: height, depth front to back, width side to side, and where its middle sits. */
type Slice = readonly [y: number, deep: number, wide: number, forward?: number, sideways?: number];
/** Skins a stack of slices. `square` above 2 makes them boxier than an ellipse, and `loose` ripples the surface like cloth. */
function loft(slices: readonly Slice[], around: number, square = 2, loose = 0, rows = 3): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], index: number[] = [], line: Slice[] = [];
  for (let i = 0; i < slices.length - 1; i++) for (let r = 0; r < rows; r++) { const at = (k: number) => { const get = (q: number) => slices[Math.min(slices.length - 1, Math.max(0, q))]![k] ?? 0, [a, b, c, e] = [get(i - 1), get(i), get(i + 1), get(i + 2)], t = r / rows; return k === 0 ? mix(b, c, t) : 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t); }; line.push([at(0), at(1), at(2), at(3), at(4)]); }
  const end = slices.at(-1)!; line.push([end[0], end[1], end[2], end[3] ?? 0, end[4] ?? 0]);
  line.forEach(([y, deep, wide, fx = 0, fz = 0], j) => { for (let i = 0; i <= around; i++) { const u = i / around, a = Math.PI / 2 - u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), p = 2 / square, k = 1 + loose * (Math.sin(a * 5 + y * 31) * 0.55 + Math.sin(a * 9 - y * 47) * 0.45); pos.push(fx + deep * k * Math.sign(c) * Math.abs(c) ** p, y, fz + wide * k * Math.sign(s) * Math.abs(s) ** p); uv.push(u, 1 - j / (line.length - 1)); } });
  for (let j = 0; j < line.length - 1; j++) for (let i = 0; i < around; i++) { const a = j * (around + 1) + i, b = a + around + 1; if (slices[0]![0] > end[0]) index.push(a, b, a + 1, a + 1, b, b + 1); else index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  // Join the shading where the two edges meet
  const n = g.getAttribute('normal') as THREE.BufferAttribute, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let j = 0; j < line.length; j++) { const a = j * (around + 1), b = a + around; v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

/** A basketball player: sleeveless jersey, long shorts, bare arms, high socks and sneakers. */
export function figure(d: Dress, star = false): Figure {
  // Taller and heavier players are drawn that way
  const size = Math.min(1.24, Math.max(0.96, (d.inches ?? 79) / 72.5)), build = Math.min(1.16, Math.max(0.9, 1 + ((d.pounds / 215) / (((d.inches ?? 79) / 79) ** 2) - 1) * 0.6)), band = d.band || (star && d.inches === undefined ? d.shade : ''), thick = (s: readonly Slice[], k = build): Slice[] => s.map(([y, a, b, x = 0, z = 0]) => [y, a * k, b * k, x, z]);
  const root = new THREE.Group(), body = new THREE.Group(), n = 22, m = 14, rows = 3; root.add(body); root.scale.setScalar(size);
  const std = (color: string, roughness = 0.9, more: object = {}) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide, ...more });
  const put = (p: THREE.Object3D, g: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; };
  const joint = (p: THREE.Object3D, x: number, y: number, z: number) => { const j = new THREE.Object3D(); j.position.set(x, y, z); p.add(j); return j; };
  const skin = std(d.skin, 0.6), inked = d.ink ? std('#ffffff', 0.6, { map: inkMap(d.skin, d.number) }) : skin, jersey = std('#ffffff', 0.8, { map: jerseyMap(d) }), shorts = std(d.shorts, 0.8), trim = std(d.shade, 0.6), white = std('#f6f3ec', 0.8), sole = std('#ffffff', 0.5);
  put(body, loft(thick([[HIP + 0.12, 0.112, 0.15], [HIP + 0.02, 0.135, 0.172], [HIP - 0.08, 0.14, 0.185], [HIP - 0.15, 0.03, 0.06]]), n, 2.3, 0, rows), shorts); put(body, loft(thick([[HIP + 0.125, 0.122, 0.16], [HIP + 0.085, 0.127, 0.165]]), n, 2.3, 0, 1), trim);
  const chest = joint(body, 0, HIP + 0.06, 0);
  put(chest, loft(thick([[0.51, 0.066, 0.078], [0.49, 0.088, 0.122], [0.45, 0.112, 0.158], [0.35, 0.134, 0.182], [0.22, 0.122, 0.166], [0.06, 0.112, 0.15], [-0.06, 0.128, 0.165]]), n, 2.4, 0.012, rows), jersey);
  put(chest, loft(thick([[0.62, 0.05, 0.048, 0.004], [0.55, 0.052, 0.054], [0.515, 0.058, 0.075], [0.488, 0.058, 0.1], [0.455, 0.06, 0.145], [0.4, 0.05, 0.14]], (1 + build) / 2), m + 6, 2, 0, rows), skin); put(chest, new THREE.TorusGeometry(0.071, 0.008, 8, n), trim, 0.004, 0.51, 0).rotation.set(Math.PI / 2, 0.16, 0);
  const head = joint(chest, 0.012, 0.55, 0), hood = headOf(d, band); hood.scale.setScalar(1.02 / Math.sqrt(size)); head.add(hood);
  const shoulders: THREE.Object3D[] = [], elbows: THREE.Object3D[] = [], hands: THREE.Object3D[] = [], hips: THREE.Object3D[] = [], knees: THREE.Object3D[] = [], ankles: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const a = joint(chest, 0, 0.43, s * 0.2);
    put(a, loft(thick([[0.05, 0.001, 0.001, 0, -s * 0.02], [0.045, 0.024, 0.028, 0, -s * 0.018], [0.031, 0.045, 0.044, 0, -s * 0.012], [0.004, 0.061, 0.056, 0, -s * 0.003], [-0.045, 0.069, 0.063], [-0.1, 0.06, 0.056], [-0.16, 0.057, 0.053, 0.004], [-0.22, 0.05, 0.047, 0.002], [-UPPER, 0.041, 0.04]]), m + 4, 2, 0, rows), inked);
    const e = joint(a, 0, -UPPER, 0); put(e, new THREE.SphereGeometry(0.0395 * build, m, 10), skin); put(e, loft(thick([[0.01, 0.038, 0.038], [-0.05, 0.047, 0.043, 0.002], [-0.1, 0.045, 0.04], [-0.18, 0.034, 0.032], [-0.26, 0.026, 0.031]]), m + 4, 2, 0, rows), inked); if (star) put(e, new THREE.CylinderGeometry(0.04, 0.038, 0.05, m), trim, 0, -0.21, 0);
    const w = joint(e, 0, -0.25, 0); put(w, new THREE.SphereGeometry(0.045, 12, 10), skin, 0, -0.05, 0, 0.6, 1.1, 1); for (let i = 0; i < 4; i++) put(w, new THREE.CapsuleGeometry(0.0105, 0.055, 3, 6), skin, 0.004, -0.115, (i - 1.5) * 0.022); put(w, new THREE.CapsuleGeometry(0.012, 0.035, 3, 6), skin, 0.03, -0.05, -s * 0.035).rotation.z = 0.6;
    const l = joint(body, 0, HIP, s * 0.1);
    put(l, loft(thick([[0.05, 0.11, 0.08], [-0.08, 0.125, 0.105], [-0.24, 0.13, 0.115, 0.004], [-0.4, 0.128, 0.116, 0.006]]), m + 4, 2.3, 0.03, rows), shorts); put(l, loft(thick([[-0.385, 0.131, 0.119, 0.006], [-0.41, 0.131, 0.119, 0.006]]), m + 4, 2.3, 0.03, 1), trim); put(l, new THREE.BoxGeometry(0.05, 0.36, 0.01), trim, 0, -0.19, s * 0.112 * build);
    put(l, loft(thick([[-0.2, 0.085, 0.08], [-0.33, 0.07, 0.066, 0.004], [-THIGH, 0.056, 0.054, 0.004]]), m + 4, 2, 0, rows), skin);
    const k = joint(l, 0, -THIGH, 0); put(k, new THREE.SphereGeometry(0.058, m, 10), skin, 0.006, 0, 0); put(k, loft([[0, 0.056, 0.054, 0.004], [-0.12, 0.062, 0.057, -0.014], [-0.26, 0.044, 0.042, -0.006], [-0.36, 0.036, 0.034, 0]], m + 4, 2, 0, rows), skin); put(k, loft([[-0.24, 0.053, 0.05, -0.008], [-0.38, 0.042, 0.04, 0]], m, 2, 0, rows), white);
    const f = joint(k, 0, -SHIN, 0); put(f, loft([[0.075, 0.054, 0.05, -0.012], [0, 0.062, 0.05, 0], [-0.045, 0.075, 0.047, 0.02]], m, 2.3, 0, 2), trim); put(f, new THREE.SphereGeometry(0.06, 14, 10), trim, 0.1, -0.05, 0, 1.75, 0.8, 0.82); put(f, new THREE.BoxGeometry(0.3, 0.03, 0.1), sole, 0.055, -0.086, 0);
    shoulders.push(a); elbows.push(e); hands.push(w); hips.push(l); knees.push(k); ankles.push(f);
  }
  const touch: Figure['touch'] = [[body, 0, HIP - 0.15, 0], [chest, 0.13, 0.35, 0], [chest, -0.13, 0.35, 0], [head, 0.12, 0.1, 0], [head, -0.12, 0.14, 0], [head, 0, 0.26, 0]];
  for (const i of [0, 1]) touch.push([knees[i]!, 0.06, 0, 0], [ankles[i]!, 0.2, -0.1, 0], [ankles[i]!, -0.09, -0.1, 0], [hands[i]!, 0, -0.14, 0]);
  const lids: THREE.Object3D[] = []; hood.traverse((o) => { if (o.name === 'lid') lids.push(o); });
  return { lids, beat: 2.3 + (d.number % 7) * 0.31, size, root, body, chest, head, shoulders, elbows, hands, hips, knees, ankles, joints: [body, chest, head, ...shoulders, ...elbows, ...hands, ...hips, ...knees, ...ankles], touch, press: false, last: null };
}

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), Q = new THREE.Quaternion(), P = new THREE.Quaternion();
/** Bends one arm so that the hand reaches a point in the world, elbow falling out and down. */
export function reach(f: Figure, i: number, to: THREE.Vector3) {
  const s = f.shoulders[i]!, e = f.elbows[i]!;
  f.root.updateMatrixWorld(true);
  const from = s.getWorldPosition(new THREE.Vector3()); A.copy(to).sub(from);
  const d = Math.min(UPPER + FORE - 0.004, Math.max(0.12, A.length() / f.size)); A.normalize();
  // Elbow out to the side and down, never up past the shoulder
  B.set(-0.35, -0.8, side(i) * 0.75).applyQuaternion(f.chest.getWorldQuaternion(Q)); B.addScaledVector(A, -B.dot(A)).normalize();
  const along = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d), off = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
  C.copy(A).multiplyScalar(along).addScaledVector(B, off);
  const upper = new THREE.Quaternion().setFromUnitVectors(DOWN, C.clone().normalize());
  s.quaternion.copy(s.parent!.getWorldQuaternion(P).invert().multiply(upper));
  C.multiplyScalar(-1).addScaledVector(A, d).normalize();
  const fore = new THREE.Quaternion().setFromUnitVectors(DOWN, C);
  e.quaternion.copy(upper.clone().invert().multiply(fore)); f.hands[i]!.quaternion.identity();
  f.root.updateMatrixWorld(true);
}
/** Running: leaning forward, knees high, arms pumping. */
export function run(f: Figure, stride: number, effort: number) {
  f.body.rotation.set(0, 0, -0.2 * effort); f.chest.rotation.set(0, Math.sin(stride) * 0.25 * effort, -0.1 * effort); f.head.rotation.set(0, -Math.sin(stride) * 0.2 * effort, 0.22 * effort);
  for (const i of [0, 1]) { const s = Math.sin(stride + i * Math.PI), c = Math.cos(stride + i * Math.PI); legs(f, i, (0.35 + s * 0.85) * effort + 0.1, (0.75 + Math.max(0, c) * 1.0) * effort + 0.15, 0.06); arm(f, i, -s * 0.9 * effort, 0.18, 1.35 * effort + 0.15, 0.2, 1); }
}
export function relax(f: Figure) { f.press = false; f.body.position.set(0, 0, 0); for (const j of f.joints) j.rotation.set(0, 0, 0); }

const spot = new THREE.Vector3();
/**
 * Finishes a pose: eases every joint towards it, as muscle would, then sets the lowest part of the body on the floor.
 * A positive body height is a jump and is kept.
 */
export function settle(f: Figure, t: number, quick = 20) {
  const blink = Math.max(0, 1 - Math.abs((t % f.beat) - 0.12) / 0.09); for (const l of f.lids) l.rotation.z = -0.2 - blink * 0.95;
  const dt = f.last ? t - f.last.t : -1, k = dt >= 0 && dt < 0.2 ? 1 - Math.exp(-dt * quick) : 1;
  const turns = f.joints.map((j, i) => (k < 1 ? f.last!.turns[i]!.slerp(j.quaternion, k) : j.quaternion.clone()));
  f.joints.forEach((j, i) => j.quaternion.copy(turns[i]!)); f.last = { t, turns };
  const air = Math.max(0, f.body.position.y); f.body.position.y = 0; f.root.updateMatrixWorld(true);
  let low = Infinity; for (const [o, x, y, z] of f.touch) if (f.press || !f.hands.includes(o)) low = Math.min(low, o.localToWorld(spot.set(x, y, z)).y);
  f.body.position.y = air + (f.root.position.y - low) / f.size; f.root.updateMatrixWorld(true);
}

/** Arm angles: forward and up, outward, then the forearm's bend and how far it crosses the chest. */
export const arm = (f: Figure, i: number, forward: number, out: number, bend: number, across: number, k: number) => {
  const s = f.shoulders[i]!, e = f.elbows[i]!;
  s.rotation.set(mix(s.rotation.x, -side(i) * out, k), 0, mix(s.rotation.z, forward, k)); e.rotation.set(0, mix(e.rotation.y, side(i) * across, k), mix(e.rotation.z, bend, k));
};
export const arms = (f: Figure, forward: number, out: number, bend: number, across: number, k: number) => { arm(f, 0, forward, out, bend, across, k); arm(f, 1, forward, out, bend, across, k); };
export const legs = (f: Figure, i: number, lift: number, bend: number, out = 0) => { f.hips[i]!.rotation.set(-side(i) * out, 0, lift); f.knees[i]!.rotation.z = -bend; f.ankles[i]!.rotation.z = Math.max(-0.7, Math.min(0.5, bend - lift)); };

/** Frees everything a scene holds on the graphics card. */
export function scrap(scene: THREE.Scene, gl: THREE.WebGLRenderer) {
  scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.Sprite) { o.geometry.dispose(); for (const m of [o.material].flat()) { (m as THREE.MeshStandardMaterial).map?.dispose(); (m as THREE.Material).dispose(); } } }); gl.dispose(); gl.forceContextLoss();
}
