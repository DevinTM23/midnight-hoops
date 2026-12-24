import * as THREE from 'three';
import type { Look } from './sprites.ts';

/** Sculpted heads: one skull shape for everybody, bent to a wider or longer face, with painted skin and hair grown out from its surface. */
const AROUND = 132, UP = 92;
/** Columns are packed closer together across the face. */
const turn = (u: number) => { const v = u * 2 - 1; return Math.PI * (0.42 * v + 0.58 * v * v * v); };
type Shape = Pick<Look, 'face' | 'shape'>;
const bell = (x: number, at: number, wide: number) => Math.exp(-(((x - at) / wide) ** 2)), clamp = (v: number) => Math.min(1, Math.max(0, v)), ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const noise = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** A point on the head: `a` goes round from the nose, `e` up from the middle. Metres from the middle of the head. */
function skull(a: number, e: number, k: Shape, out: THREE.Vector3) {
  const { face } = k, [nose = 0, lips = 0, brows = 0, jaw = 0] = k.shape;
  const y = Math.sin(e), c = Math.max(0, Math.cos(e)) ** 0.84, f = Math.cos(a), s = Math.sin(a), front = clamp(f), side = Math.abs(s) * c;
  let X = f * c * (f > 0 ? 0.093 : 0.104), Y = y * 0.119, Z = s * c * 0.0755;
  // The jaw: narrower and flatter towards the chin
  const low = ease(-0.1, -0.95, y); Z *= 1 - low * (0.22 - jaw * 0.08) + bell(y, -0.55, 0.22) * (0.19 + jaw * 0.055); if (f > 0) X += low * front * 0.02; if (f < 0) X *= 1 - ease(-0.15, -0.9, y) * 0.45; if (y < -0.75) Y = -0.75 * 0.121 + (y + 0.75) * 0.121 * 0.75;
  Z *= 1 + face * 0.075; Y *= 1 - face * 0.03; if (y < 0) Y *= 1 - face * 0.04;
  if (f > 0) {
    const z = Math.atan2(s * c, f * c), n = bell(z, 0, 0.115 + nose * 0.022);
    X += bell(y, 0.235, 0.085) * bell(Math.abs(z), 0.34, 0.27) * (0.0058 + brows * 0.0012) - bell(y, 0.06, 0.1) * bell(Math.abs(z), 0.4, 0.17) * 0.0125 - bell(y, 0.24, 0.06) * n * 0.002;
    // The nose, its wings, and the lips
    X += n * ease(0.2, -0.24, y) * ease(-0.36, -0.27, y) * (0.0275 - nose * 0.003) + bell(y, -0.235, 0.05) * bell(z, 0, 0.1 + nose * 0.02) * 0.004 + bell(y, -0.262, 0.05) * bell(Math.abs(z), 0.165 + nose * 0.036, 0.062) * (0.0112 + nose * 0.0012);
    X += bell(z, 0, 0.33) * (bell(y, -0.455, 0.036 + lips * 0.007) * (0.0062 + lips * 0.0024) + bell(y, -0.567, 0.042 + lips * 0.008) * (0.0066 + lips * 0.0026) - bell(y, -0.51, 0.015) * 0.005) - bell(y, -0.375, 0.035) * bell(z, 0, 0.035) * 0.0018 - bell(y, -0.66, 0.05) * bell(z, 0, 0.2) * 0.003 + bell(z, 0, 0.26) * bell(y, -0.82, 0.1) * (0.007 + jaw * 0.0015);
    // The fold from the nose to the corner of the mouth
    X -= bell(Math.abs(z) - 0.27 - (-0.27 - y) * 0.52, 0, 0.035) * ease(-0.56, -0.45, y) * ease(-0.24, -0.32, y) * 0.0022;
    X += bell(y, -0.12, 0.17) * bell(Math.abs(z), 0.75, 0.24) * 0.004; Z += Math.sign(s) * bell(y, -0.08, 0.2) * bell(Math.abs(z), 0.95, 0.3) * 0.0035;
  }
  return out.set(X, Y, Z + (side > 0.9 ? Math.sign(s) * -0.002 : 0));
}
const LINE = [[0, 0.6], [0.45, 0.59], [0.75, 0.47], [0.98, 0.4], [1.12, 0.3], [1.22, -0.02], [1.5, -0.06], [1.62, 0.16], [1.86, 0.1], [2.05, -0.38], [Math.PI, -0.58]] as const;
/** How low the hair comes, by angle round the head. */
function hairline(a: number, high = 0) { const b = Math.abs(a), lift = high * ease(1.05, 0.7, b) * (0.055 + (high > 0 ? bell(b, 0.6, 0.25) * 0.1 : 0)); let i = 1; while (i < LINE.length - 1 && b > LINE[i]![0]) i++; const [p, q] = [LINE[i - 1]!, LINE[i]!]; return lift + p[1] + (q[1] - p[1]) * clamp((b - p[0]) / (q[0] - p[0])); }
const grown = (a: number, e: number, high: number, soft = 0.07) => ease(-soft, soft, Math.sin(e) - hairline(a, high));
/** Where a beard grows, 0 to 1. */
function whiskers(a: number, e: number, kind: Look['beard']) {
  const b = Math.abs(a), y = Math.sin(e), lips = ease(0.4, 0.27, b) * bell(y, -0.512, 0.088) * 1.5; if (!kind) return 0;
  const lip = ease(0.43, 0.33, b) * ease(-0.325, -0.365, y + b * b * 0.55) * ease(-0.47, -0.4, y + b * 0.07), chin = ease(0.36, 0.3, b) * ease(-0.63, -0.67, y), link = bell(b, 0.39 - Math.max(0, -0.5 - y) * 0.25, 0.062) * ease(-0.38, -0.44, y); if (kind === 'moustache') return lip;
  if (kind === 'goatee') return clamp(Math.max(lip, chin, link * 0.85) - lips * 0.9);
  const top = b < 0.42 ? -0.47 : b < 1.05 ? -0.47 + (b - 0.42) * 0.25 : -0.31 + (b - 1.05) * 1.35, jaw = ease(top + 0.025, top - 0.03, y) * ease(1.48, 1.4, b); return clamp(Math.max(lip, jaw) - lips * 1.3);
}
const cloth = (w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d', { willReadFrequently: true })!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const WIDE = 1024, HIGH = 512;
/** Things every painted face shares, worked out once: angle, height, grain and shading. */
let fields: { b: Float32Array; y: Float32Array; grain: Float32Array; shade: Float32Array } | null = null;
function shared() {
  if (fields) return fields; const n = WIDE * HIGH; fields = { b: new Float32Array(n), y: new Float32Array(n), grain: new Float32Array(n), shade: new Float32Array(n) };
  for (let py = 0, i = 0; py < HIGH; py++) for (let px = 0; px < WIDE; px++, i++) {
    const b = Math.abs(turn(px / WIDE)), y = Math.sin((0.5 - py / HIGH) * Math.PI), g = noise(px * 3.1 + py * 57.7); let s = 1 + (g - 0.5) * 0.04;
    if (b < 1.3) s += -bell(y, 0.07, 0.1) * bell(b, 0.4, 0.19) * 0.24 - bell(b, 0.25, 0.045) * bell(y, -0.23, 0.1) * 0.13 - bell(y, -0.325, 0.026) * bell(b, 0.095, 0.045) * 0.6 - bell(b - 0.28 - (-0.27 - y) * 0.52, 0, 0.03) * ease(-0.56, -0.45, y) * ease(-0.24, -0.32, y) * 0.17 - bell(y, -0.66, 0.045) * bell(b, 0, 0.2) * 0.12 - bell(y, 0.155 - (b - 0.4) ** 2 * 0.9, 0.012) * ease(0.18, 0.24, b) * ease(0.62, 0.52, b) * 0.22 - bell(y, -0.06 - (0.55 - b) * 0.12, 0.02) * bell(b, 0.36, 0.13) * 0.09 + bell(y, 0.42, 0.18) * bell(b, 0, 0.5) * 0.06 + bell(y, -0.12, 0.1) * bell(b, 0.62, 0.2) * 0.05 + bell(b, 0, 0.04) * bell(y, -0.1, 0.12) * 0.07;
    fields.b[i] = b; fields.y[i] = y; fields.grain[i] = g; fields.shade[i] = s;
  }
  return fields;
}
/** The skin laid flat, with brows, lips, stubble and the shadow of short hair painted on. */
function skinMap(k: Look): THREE.CanvasTexture {
  const { b: B, y: Y, grain, shade } = shared(), base = new THREE.Color(k.skin), hair = new THREE.Color(k.hair), lip = base.clone().lerp(new THREE.Color('#a8413f'), 0.36 + Math.max(0, base.g - 0.3) * 0.5).multiplyScalar(0.88), flush = Math.max(0, base.g - 0.25) * 0.42, rose = new THREE.Color('#c8604e'), [, lips = 0, brows = 0, , high = 0] = k.shape;
  const byte = new Uint8ClampedArray(4097); for (let i = 0; i <= 4096; i++) { const v = i / 4096; byte[i] = 255 * (v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); }
  return cloth(WIDE, HIGH, (g) => {
    const d = g.createImageData(WIDE, HIGH), thick = 0.03 + brows * 0.009;
    for (let i = 0; i < WIDE * HIGH; i++) {
      const b = B[i]!, y = Y[i]!, n = grain[i]!; let s = shade[i]!, r = base.r, gg = base.g, bl = base.b; const to = (c: THREE.Color, m: number) => { if (m > 0) { r += (c.r - r) * m; gg += (c.g - gg) * m; bl += (c.b - bl) * m; } };
      if (b < 1.6 && y < 0.5) {
        if (b < 0.4 && y < -0.35) { to(lip, clamp(bell(b, 0, 0.3) * Math.max(bell(y, -0.458 - bell(b, 0, 0.03) * 0.008, 0.032 + lips * 0.009), bell(y, -0.567, 0.04 + lips * 0.011)) * 1.8)); s *= 1 - bell(y, -0.511 + b * b * 0.12, 0.011) * ease(0.37, 0.3, b) * 0.72; }
        if (flush && y < 0.05 && y > -0.5) to(rose, flush * bell(y, -0.2, 0.14) * bell(b, 0.6, 0.22));
        if (y > 0.1 && b < 0.8) to(hair, clamp(bell(y - 0.265 + (b - 0.37) ** 2 * 0.62, 0, thick * (1.1 - b * 0.55)) * ease(0.155 - brows * 0.02, 0.22, b) * ease(0.68, 0.56, b) * 1.6) * (0.78 + n * 0.22));
        if (k.beard) { const w = whiskers(b, Math.asin(y), k.beard); if (w > 0) { const m = w * (k.beard === 'stubble' ? 0.2 + n * 0.25 : 0.82 + n * 0.18); to(hair, m); s += (1 - s) * m; } }
      }
      const top = ease(-0.07, 0.07, y - hairline(b, high)); if (top > 0) to(hair, top * (k.style === 'n' ? 0.1 : k.style === 'b' || k.style === 'u' ? 0.45 : 0.55 + ease(0.1, 0.65, y) * 0.35));
      const q = i * 4; d.data[q] = byte[Math.min(4096, Math.max(0, (r * s * 4096) | 0))]!; d.data[q + 1] = byte[Math.min(4096, Math.max(0, (gg * s * 4096) | 0))]!; d.data[q + 2] = byte[Math.min(4096, Math.max(0, (bl * s * 4096) | 0))]!; d.data[q + 3] = 255;
    }
    g.putImageData(d, 0, 0);
  });
}
/** Hair starts this far under the skin, so that its edge is a clean line where the two meet. */
const SINK = 0.0025;
/** A surface over the skull, `thick` metres out, and none where there is no hair. */
function shell(k: Shape, thick: (a: number, e: number, i: number) => number, skin = false): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], index: number[] = [], out: number[] = [], p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let j = 0; j <= UP; j++) for (let i = 0; i <= AROUND; i++) { const u = i / AROUND, a = turn(u), e = (0.5 - j / UP) * Math.PI, t = thick(a, e, j * (AROUND + 1) + (i % AROUND)) - (skin ? 0 : SINK); skull(a, e, k, p); n.copy(p).normalize(); p.addScaledVector(n, t); pos.push(p.x, p.y, p.z); uv.push(u, 1 - j / UP); out.push(t); }
  for (let j = 0; j < UP; j++) for (let i = 0; i < AROUND; i++) { const a = j * (AROUND + 1) + i, b = a + AROUND + 1; if (skin || Math.max(out[a]!, out[b]!, out[a + 1]!, out[b + 1]!) > -SINK * 0.95) index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/** Hair in strands: each hangs from a spot on the head. */
function strands(k: Look, hair: THREE.Material, long: number, many: number, wild: number): THREE.InstancedMesh {
  const o = new THREE.Object3D(), p = new THREE.Vector3(), list: THREE.Matrix4[] = [], down = new THREE.Vector3(0, -1, 0), aim = new THREE.Vector3();
  for (let i = 0; list.length < many && i < many * 6; i++) {
    const a = noise(i * 1.7) * Math.PI * 2 - Math.PI, y = 0.25 + noise(i * 2.9 + 4) * 0.72, e = Math.asin(y); if (y < hairline(a, k.shape[4]) + 0.04) continue; skull(a, e, k, p); const back = Math.cos(a) < 0.15, l = long * (back ? 1 : 0.5) * (0.75 + noise(i + 9) * 0.4);
    aim.copy(p).normalize(); const out = aim.clone().multiplyScalar(0.55 + wild); aim.set(out.x, -0.55 + wild * 1.6 + y * 0.4, out.z).normalize(); if (long > 0.12) aim.set(back ? -0.25 : -0.45, -1, Math.sign(p.z) * 0.22).normalize();
    o.quaternion.setFromUnitVectors(down, aim); o.position.copy(p).addScaledVector(aim, l * 0.42).addScaledVector(p.clone().normalize(), 0.012); o.scale.set(1, l / 0.1, 1); o.updateMatrix(); list.push(o.matrix.clone());
  }
  const m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(long > 0.12 ? 0.0085 : 0.0095, 0.085, 3, 7), hair, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = true; return m;
}
/** Everything above the neck. The origin is the top of the neck, facing +x. */
export function headOf(k: Look, band: string): THREE.Group {
  const root = new THREE.Group(), head = new THREE.Group(); head.position.set(0.008, 0.118, 0); root.add(head);
  const skin = new THREE.MeshStandardMaterial({ map: skinMap(k), roughness: 0.58 }), plain = new THREE.MeshStandardMaterial({ color: k.skin, roughness: 0.58 }), hair = new THREE.MeshStandardMaterial({ color: k.hair, roughness: 0.92, side: THREE.DoubleSide });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; head.add(o); return o; };
  add(shell(k, () => 0, true), skin); const wide = 1 + k.face * 0.075;
  // Eyes set into their sockets, with lids
  const white = new THREE.MeshStandardMaterial({ color: '#f1ece4', roughness: 0.25 }), iris = new THREE.MeshStandardMaterial({ color: ['#17120f', '#2f1e14'].includes(k.hair) ? '#3a2012' : '#5b7f9c', roughness: 0.15 }), rim0 = new THREE.MeshStandardMaterial({ color: '#120b08', roughness: 0.2 }), shine = new THREE.MeshBasicMaterial({ color: '#ffffff' }), black = new THREE.MeshStandardMaterial({ color: '#070506', roughness: 0.1 }), lid = new THREE.MeshStandardMaterial({ color: new THREE.Color(k.skin).multiplyScalar(0.82), roughness: 0.6, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const z = s * 0.0305 * wide, x = 0.0712, big = 1 + (k.shape[5] ?? 0) * 0.09 + 0.07; const eye = new THREE.Group(); eye.position.set(x, 0.009, z); eye.scale.setScalar(big); head.add(eye); const put = (g: THREE.BufferGeometry, m: THREE.Material, dx = 0, dz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(dx, 0, dz); eye.add(o); return o; }; put(new THREE.SphereGeometry(0.0126, 22, 16), white); put(new THREE.SphereGeometry(0.0072, 18, 12), rim0, 0.0074, -s * 0.0006).scale.set(0.75, 1, 1); put(new THREE.SphereGeometry(0.0062, 18, 12), iris, 0.0084, -s * 0.0006).scale.set(0.75, 1, 1); put(new THREE.SphereGeometry(0.003, 12, 8), black, 0.0118, -s * 0.0006).scale.set(0.6, 1, 1); const spark = put(new THREE.SphereGeometry(0.0011, 6, 5), shine, 0.0133, 0.0016); spark.position.y = 0.0022;
    // Upper lids carry the lashes, and close when they blink
    const upper = new THREE.Group(); upper.name = 'lid'; upper.rotation.z = -0.2; eye.add(upper); upper.add(new THREE.Mesh(new THREE.SphereGeometry(0.0139, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.335), lid)); const lash = new THREE.Mesh(new THREE.TorusGeometry(0.0121, 0.0009, 5, 30), black); lash.rotation.x = Math.PI / 2; lash.position.y = 0.0139 * Math.cos(Math.PI * 0.335); upper.add(lash);
    put(new THREE.SphereGeometry(0.0137, 22, 8, 0, Math.PI * 2, Math.PI * 0.7, Math.PI * 0.3), lid).rotation.z = 0.08;
    // Ears
    const ear = add(new THREE.SphereGeometry(0.03, 16, 12), plain, -0.008, 0.004, s * 0.0775 * wide); ear.scale.set(0.56, 0.94, 0.22); ear.rotation.set(0, s * 0.2, 0.12); const rim = add(new THREE.TorusGeometry(0.021, 0.0038, 8, 24), plain, -0.008, 0.005, s * 0.0815 * wide); rim.rotation.set(0, s * 0.2, 0.12); rim.scale.set(0.62, 1.04, 1);
  }
  const top = (a: number, e: number) => ease(0.35, 0.8, Math.sin(e)) * 0.75 + 0.25 * (Math.cos(a) < 0 ? 1 : 0.7), rough = (i: number, k2: number) => (noise(i) - 0.5) * k2, style = k.style;
  if (style !== 'n') {
    const tight = style === 'b' || style === 'u' || style === 'l', full = { s: 0.0095, c: 0.026, a: 0.07, t: 0.016, l: 0.009, b: 0.009, u: 0.009, m: 0.015, w: 0.023 }[style], bump = { s: 0.0012, c: 0.011, a: 0.017, t: 0.005, l: 0, b: 0, u: 0, m: 0.0025, w: 0.006 }[style];
    add(shell(k, (a, e, i) => {
      const g = grown(a, e, k.shape[4] ?? 0); if (g <= 0) return 0; const y = Math.sin(e);
      if (tight) { const row = Math.abs(Math.sin(Math.atan2(Math.sin(a) * Math.cos(e), Math.max(0.12, y)) * 9)); return g * (0.0025 + row * full); }
      const level = style === 'a' ? 0.45 + 0.55 * ease(-0.2, 0.5, y) : style === 'w' ? 0.45 + 0.55 * top(a, e) : ease(0.18, 0.72, y) * 0.86 + 0.14;
      // Straight hair is swept up at the front and to one side
      const sweep = style === 'm' || style === 'w' ? Math.max(0, Math.cos(a)) * ease(0.5, 0.8, y) * (1 - ease(0.85, 1, y)) * 0.012 + (Math.sin(a) > 0 ? 0.004 : 0) + Math.sin(a * 22 + y * 9) * 0.0016 : 0;
      return g * (full * level + sweep + rough(i, bump) * level);
    }), hair);
    if (style === 't') head.add(strands(k, hair, 0.075, 85, 0.32)); if (style === 'l') head.add(strands(k, hair, 0.26, 95, 0)); if (style === 'b') { const n = strands(k, hair, 0.11, 60, 0); n.count = Math.min(n.count, 60); for (let i = 0, o = new THREE.Object3D(); i < 60; i++) { const z = (noise(i) - 0.5) * 0.095, l = 0.55 + noise(i + 5) * 0.5; o.position.set(-0.083 - noise(i + 8) * 0.012, -0.055 - l * 0.035, z); o.rotation.set(0, 0, -0.12); o.scale.set(0.8, l, 0.8); o.updateMatrix(); if (i < n.count) n.setMatrixAt(i, o.matrix); } head.add(n); }
    if (style === 'u') { head.add(strands(k, hair, 0.2, 40, 0)); const o = new THREE.Object3D(), n = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0085, 0.085, 3, 7), hair, 42); for (let i = 0; i < 42; i++) { const a = noise(i) * 6.283, r = 0.35 + noise(i + 60) * 0.75, d = new THREE.Vector3(Math.cos(a) * r - 0.25, 1, Math.sin(a) * r).normalize(), l = 0.8 + noise(i + 30) * 0.7; o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); o.position.set(-0.03, 0.118, 0).addScaledVector(d, l * 0.05); o.scale.set(1, l, 1); o.updateMatrix(); n.setMatrixAt(i, o.matrix); } n.castShadow = true; head.add(n); }
    if (style === 'w') { const o = add(new THREE.SphereGeometry(0.05, 20, 14), hair, -0.07, -0.035, 0); o.scale.set(0.6, 1.15, 1.35); }
  }
  if (k.beard === 'big') add(shell(k, (a, e, i) => { const w = whiskers(a, e, k.beard), y = Math.sin(e); return w * (0.013 + ease(-0.35, -0.85, y) * 0.03 + rough(i, 0.006)); }), hair);
  if (band) { const inside = style === 'a' || style === 'c' ? 0.007 : { s: 0.009, t: 0.016, w: 0.03, m: 0.022 }[style as 's'] ?? 0.012, g = shell(k, (a, e) => { const y = Math.sin(e) - (0.52 - Math.max(0, -Math.cos(a)) * 0.22); return Math.abs(y) < 0.17 ? inside + 0.004 * (1 - (y / 0.17) ** 2) : 0; }); add(g, new THREE.MeshStandardMaterial({ color: band, roughness: 0.9, side: THREE.DoubleSide })); }
  if (k.glasses) { const m = new THREE.MeshStandardMaterial({ color: '#15151a', roughness: 0.4 }); for (const s of [-1, 1]) { const o = add(new THREE.TorusGeometry(0.021, 0.0024, 8, 28), m, 0.098, 0.006, s * 0.031); o.rotation.y = Math.PI / 2 - s * 0.18; add(new THREE.BoxGeometry(0.1, 0.004, 0.003), m, 0.045, 0.012, s * 0.079); } add(new THREE.BoxGeometry(0.003, 0.004, 0.018), m, 0.103, 0.01, 0); }
  return root;
}
