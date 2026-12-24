import * as THREE from 'three';
import { ARC, BOARD, COURT, HOOP, MID, PAINT } from '@midnight-hoops/sim';

/** The arena in metres: the court runs along x, and z is zero in the middle. The basket is at x = RIM.x. */
export const RIM = new THREE.Vector3(HOOP.x, HOOP.z, 0);
export const scatter = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export interface Arena { scene: THREE.Scene; /** House lights, 0 to 1. */ dim: (k: number) => void; /** The one spotlight: how bright, and where it points. */ spot: (k: number, x: number, z: number) => void; pane: THREE.Object3D; basket: THREE.Object3D; net: (pull: number, sway: number) => void }

function floorMap(): THREE.CanvasTexture {
  const c = document.createElement('canvas'), k = 56; c.width = COURT.length * k; c.height = COURT.width * k;
  const g = c.getContext('2d')!;
  for (let y = 0, r = 0; y < c.height; y += 9, r++) for (let x = -scatter(r) * 130; x < c.width; x += 130) { const n = scatter(r * 41 + Math.round(x)); g.fillStyle = `hsl(${30 + n * 4} ${52 + n * 8}% ${52 + n * 8}%)`; g.fillRect(x, y, 130, 9); g.fillStyle = 'rgba(80,40,10,.25)'; g.fillRect(x, y, 1, 9); g.fillRect(x, y, 130, 0.7); }
  g.strokeStyle = '#ffffff'; g.lineWidth = 0.06 * k;
  const arc = (x: number, r: number, a = 0, b = Math.PI * 2) => { g.beginPath(); g.arc(x * k, MID * k, r * k, a, b); g.stroke(); }, turn = Math.asin(ARC.corner / ARC.radius), bend = HOOP.x - Math.sqrt(ARC.radius ** 2 - ARC.corner ** 2);
  g.fillStyle = '#3b2a8c'; g.beginPath(); g.arc(COURT.half * k, MID * k, 1.83 * k, 0, 7); g.fill();
  for (const right of [true, false]) {
    const X = (x: number) => (right ? x : COURT.length - x), base = right ? Math.PI : 0, x = Math.min(X(PAINT.from), X(COURT.length)) * k, w = (COURT.length - PAINT.from) * k;
    g.fillStyle = '#3b2a8c'; g.fillRect(x, (MID - PAINT.halfWidth) * k, w, PAINT.halfWidth * 2 * k); g.strokeRect(x, (MID - PAINT.halfWidth) * k, w, PAINT.halfWidth * 2 * k);
    arc(X(PAINT.from), 1.83); arc(X(HOOP.x), 1.22, base - Math.PI / 2, base + Math.PI / 2); arc(X(HOOP.x), ARC.radius, base - turn, base + turn);
    for (const y of [MID - ARC.corner, MID + ARC.corner]) { g.beginPath(); g.moveTo(X(bend) * k, y * k); g.lineTo(X(COURT.length) * k, y * k); g.stroke(); }
  }
  g.beginPath(); g.moveTo(COURT.half * k, 0); g.lineTo(COURT.half * k, c.height); g.stroke(); arc(COURT.half, 1.83); g.lineWidth = 0.1 * k; g.strokeRect(0, 0, c.width, c.height);
  // A crescent moon at half court
  g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(COURT.half * k, MID * k, 1.1 * k, 0, 7); g.fill(); g.fillStyle = '#3b2a8c'; g.beginPath(); g.arc((COURT.half + 0.45) * k, (MID - 0.2) * k, 0.95 * k, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function crowdMap(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d')!, coats = ['#3b2a8c', '#5a3fc0', '#ffd23f', '#3a4474', '#1b2350', '#e8e8f0'], skins = ['#f1c29a', '#c98d5e', '#8a5a3a', '#5e3a25'];
  g.fillStyle = '#0a0f2b'; g.fillRect(0, 0, 512, 128);
  for (let y = 2, n = 0; y < 128; y += 9) for (let x = ((y / 9) % 2) * 4; x < 512; x += 8, n++) { g.fillStyle = coats[Math.floor(scatter(n) * coats.length)]!; g.fillRect(x, y + 3, 6, 5); g.fillStyle = skins[Math.floor(scatter(n + 900) * 4)]!; g.fillRect(x + 1.5, y - 1, 3, 4); if (scatter(n + 50) > 0.75) { g.fillRect(x - 1, y - 2, 1.5, 6); g.fillRect(x + 5.5, y - 2, 1.5, 6); } }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function arena(): Arena {
  const scene = new THREE.Scene(), night = 0x070b24; scene.background = new THREE.Color(night); scene.fog = new THREE.Fog(night, 24, 70);
  const sky = new THREE.HemisphereLight(0xe6ebff, 0xb08a60, 1.7), key = new THREE.DirectionalLight(0xfff4e0, 2.4); scene.add(sky, key, key.target);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02; scene.userData.key = key;
  const lamp = new THREE.SpotLight(0xfff0cf, 0, 26, 0.17, 0.45, 1); scene.add(lamp, lamp.target);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.1, 12, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0cf, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(beam);
  const around = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshStandardMaterial({ color: 0x141a40, roughness: 0.7 })); around.rotation.x = -Math.PI / 2; around.position.set(COURT.half, -0.01, 0); around.receiveShadow = true; scene.add(around);
  const wood = new THREE.Mesh(new THREE.PlaneGeometry(COURT.length, COURT.width), new THREE.MeshStandardMaterial({ map: floorMap(), roughness: 0.28, metalness: 0.05 })); wood.rotation.x = -Math.PI / 2; wood.position.set(COURT.half, 0, 0); wood.receiveShadow = true; scene.add(wood);
  // Two banks of seats on all four sides
  const map = crowdMap(), seats: THREE.MeshBasicMaterial[] = [];
  for (const [len, away, turn] of [[46, COURT.width / 2 + 3.2, 0], [46, COURT.width / 2 + 3.2, Math.PI], [34, COURT.half + 5.2, Math.PI / 2], [34, COURT.half + 5.2, -Math.PI / 2]] as const) for (const [low, high, near, far] of [[0.7, 6.6, 0, 5.5], [8, 15, 6.5, 12.5]] as const) {
    const slope = Math.hypot(high - low, far - near), m = map.clone(); m.repeat.set(len / 26, slope / 6.5); const mat = new THREE.MeshBasicMaterial({ map: m, side: THREE.DoubleSide }); seats.push(mat);
    const bank = new THREE.Group(), face = new THREE.Mesh(new THREE.PlaneGeometry(len, slope), mat); face.position.set(0, (low + high) / 2, away + (near + far) / 2); face.rotation.x = -Math.PI / 2 - Math.atan2(high - low, far - near) + Math.PI; face.rotation.z = Math.PI;
    bank.add(face); bank.rotation.y = turn; bank.position.x = COURT.half; scene.add(bank);
  }
  const bulb = new THREE.MeshBasicMaterial({ color: 0xfff6dc, fog: false }), lights = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 0.2, 0.6), bulb, 15), at = new THREE.Matrix4();
  for (let i = 0; i < 15; i++) lights.setMatrixAt(i, at.makeTranslation(4 + (i % 5) * 5.2, 14, (Math.floor(i / 5) - 1) * 6)); lights.frustumCulled = false; scene.add(lights);

  // The basket: post, arm, glass with its frame, rim and net
  const basket = new THREE.Group(); scene.add(basket);
  const solid = (color: number, more: object = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...more }), add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; basket.add(o); return o; };
  const navy = solid(0x2a2f58), high = BOARD.top - BOARD.bottom, mid = (BOARD.top + BOARD.bottom) / 2, bx = BOARD.x + 0.03;
  add(new THREE.BoxGeometry(0.28, 3.3, 0.28), navy, COURT.length + 1.4, 1.65, 0); add(new THREE.BoxGeometry(0.9, 0.9, 1), solid(0x3b2a8c), COURT.length + 1.4, 0.45, 0);
  const arm = add(new THREE.BoxGeometry(2.7, 0.16, 0.16), navy, (COURT.length + 1.4 + bx) / 2, 3.25, 0); arm.rotation.z = 0;
  const pane = add(new THREE.BoxGeometry(0.02, high, BOARD.halfWidth * 2), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false }), bx, mid, 0); pane.castShadow = false;
  const white = solid(0xffffff); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.05, high + 0.06, 0.05), white, bx, mid, s * BOARD.halfWidth); add(new THREE.BoxGeometry(0.05, 0.05, BOARD.halfWidth * 2), white, bx, mid + (s * high) / 2, 0); }
  for (const s of [-1, 1]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.45, 0.05), white); v.position.set(-0.014, -0.12, s * 0.3); const w = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.65), white); w.position.set(-0.014, -0.12 + s * 0.225, 0); pane.add(v, w); }
  const orange = solid(0xff5a1f, { emissive: 0x501400 }), rim = add(new THREE.TorusGeometry(HOOP.radius, 0.014, 10, 36), orange, RIM.x, RIM.y, 0); rim.rotation.x = Math.PI / 2; add(new THREE.BoxGeometry(BOARD.x - HOOP.x - HOOP.radius + 0.02, 0.04, 0.16), orange, (BOARD.x + HOOP.x + HOOP.radius) / 2, RIM.y - 0.01, 0);
  const strings = new THREE.BufferGeometry(), RINGS = 6, ROUND = 12, spots = new Float32Array(RINGS * ROUND * 2 * 2 * 3); strings.setAttribute('position', new THREE.BufferAttribute(spots, 3)); const web = new THREE.LineSegments(strings, new THREE.LineBasicMaterial({ color: 0xffffff })); web.frustumCulled = false; basket.add(web);
  const net = (pull: number, sway: number) => {
    const p = (j: number, i: number) => { const d = j / RINGS, a = ((i + (j % 2) / 2) / ROUND) * Math.PI * 2, r = HOOP.radius * (1 - 0.5 * d + 0.25 * d * d) * (1 + pull * 0.35 * Math.sin(d * Math.PI)); return [RIM.x + Math.cos(a) * r + sway * d * d, RIM.y - d * 0.45 * (1 + pull * 0.3), Math.sin(a) * r] as const; }; let n = 0;
    for (let j = 0; j < RINGS; j++) for (let i = 0; i < ROUND; i++) for (const k of [0, 1]) { const next = j % 2 ? i + k : i - k; for (const v of [...p(j, i), ...p(j + 1, next)]) spots[n++] = v; }
    strings.attributes.position!.needsUpdate = true;
  };
  net(0, 0); const far = basket.clone(); far.rotation.y = Math.PI; far.position.x = COURT.length; scene.add(far);
  return {
    scene, pane, basket, net,
    dim(k) { sky.intensity = 0.05 + 1.65 * k; key.intensity = 2.4 * k; bulb.color.setHex(0xfff6dc).multiplyScalar(0.04 + 0.96 * k); for (const s of seats) s.color.setHex(0x7a80a8).multiplyScalar(0.02 + 0.98 * k * Math.sqrt(k)); },
    spot(k, x, z) { lamp.intensity = 210 * k; lamp.position.set(x - 1, 12, z + 0.5); lamp.target.position.set(x, 0, z); beam.position.set(x, 6, z); (beam.material as THREE.MeshBasicMaterial).opacity = 0.055 * k; },
  };
}
/** Moves the main light so that its shadows stay sharp around whatever is being watched. */
export function follow(scene: THREE.Scene, x: number, z: number) { const k = scene.userData.key as THREE.DirectionalLight; k.position.set(x - 4, 13, z + 5); k.target.position.set(x, 0, z); }

/** Dust, sparks and confetti: little cubes that fly, fall and fade. */
export class Bits {
  readonly mesh: THREE.InstancedMesh;
  private list: { p: THREE.Vector3; v: THREE.Vector3; size: number; life: number; age: number; drag: number; fall: number }[] = [];
  private next = 0; private spot = new THREE.Object3D(); private tint = new THREE.Color();
  constructor(private max: number, basic = true) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), basic ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : new THREE.MeshStandardMaterial({ color: 0xffffff }), max); this.mesh.frustumCulled = false;
    this.spot.scale.setScalar(0); this.spot.updateMatrix();
    for (let i = 0; i < max; i++) { this.list.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), size: 0, life: 0, age: 1, drag: 0, fall: 0 }); this.mesh.setMatrixAt(i, this.spot.matrix); this.mesh.setColorAt(i, this.tint.set('#ffffff')); }
  }
  add(p: THREE.Vector3, v: THREE.Vector3, color: string, size = 0.03, life = 0.8, fall = 9.8, drag = 0.5) {
    const i = this.next; this.next = (i + 1) % this.max; const b = this.list[i]!; b.p.copy(p); b.v.copy(v); Object.assign(b, { size, life, age: 0, fall, drag });
    this.mesh.setColorAt(i, this.tint.set(color)); this.mesh.instanceColor!.needsUpdate = true;
  }
  /** Throws a handful outwards from one spot. */
  burst(p: THREE.Vector3, n: number, speed: number, colors: readonly string[], size = 0.03, life = 0.8, fall = 9.8, aim = new THREE.Vector3()) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), s = speed * (0.3 + Math.random() * 0.7); this.add(p, new THREE.Vector3(Math.cos(a) * r * s, u * s, Math.sin(a) * r * s).add(aim), colors[Math.floor(Math.random() * colors.length)]!, size * (0.6 + Math.random() * 0.8), life * (0.6 + Math.random() * 0.6), fall); }
  }
  step(dt: number) {
    this.list.forEach((b, i) => {
      if (b.age >= b.life && b.size === 0) return;
      b.age += dt; b.v.y -= b.fall * dt; b.v.multiplyScalar(Math.max(0, 1 - b.drag * dt)); b.p.addScaledVector(b.v, dt); if (b.p.y < 0.01) { b.p.y = 0.01; b.v.set(b.v.x * 0.4, 0, b.v.z * 0.4); }
      const k = Math.max(0, 1 - b.age / b.life); if (k === 0) b.size = 0;
      this.spot.position.copy(b.p); this.spot.rotation.set(b.age * 7, b.age * 5, i); this.spot.scale.setScalar(b.size * Math.min(1, k * 2)); this.spot.updateMatrix(); this.mesh.setMatrixAt(i, this.spot.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
export const BALL = 0.122;
export function ballMesh(): THREE.Group {
  const ball = new THREE.Group(), skin = new THREE.Mesh(new THREE.SphereGeometry(BALL, 28, 20), new THREE.MeshStandardMaterial({ color: '#e0701f', roughness: 0.7 })), seam = new THREE.MeshStandardMaterial({ color: '#26120a', roughness: 0.8 }); skin.castShadow = true; ball.add(skin);
  const ring = (r: number, off: number, turn: 'x' | 'y' | '') => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0035, 6, 40), seam); if (turn) o.rotation[turn] = Math.PI / 2; if (turn === 'y') o.position.x = off; ball.add(o); };
  ring(BALL, 0, ''); ring(BALL, 0, 'x'); for (const s of [-1, 1]) ring(Math.sqrt(BALL ** 2 - 0.07 ** 2), s * 0.07, 'y'); return ball;
}
export function engine(canvas: HTMLCanvasElement, sharp: boolean): { gl: THREE.WebGLRenderer; camera: THREE.PerspectiveCamera; resize: () => void } {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: sharp, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.95;
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 140);
  return { gl, camera, resize() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(sharp ? Math.min(devicePixelRatio || 1, 1.5) : Math.min(1, 460 / Math.min(w, h))); gl.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 66 : 45; camera.updateProjectionMatrix(); } };
}
