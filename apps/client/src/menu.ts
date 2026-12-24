import { box, disc, ring, stroke } from './pixels.ts';

/** The picture behind the main menu: an empty street court at midnight, with a ball that keeps bouncing. */
export class MenuScene {
  private sheet = document.createElement('canvas'); private g = this.sheet.getContext('2d')!; private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  constructor(private canvas: HTMLCanvasElement) {}
  draw(now: number) {
    const dpr = devicePixelRatio || 1, W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr), zoom = Math.max(1, Math.round(Math.min(W / 300, H / 180))), w = Math.ceil(W / zoom), h = Math.ceil(H / zoom), { g, sheet, canvas } = this, t = this.still ? 0.3 : now / 1000;
    if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; }
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const n = (i: number) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); }, ground = Math.round(h * 0.8), wide = w > h;
    ['#0b0a24', '#100e30', '#17133d', '#20194c', '#2b205c'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, Math.round((ground * i) / 5), w, ground); });
    for (let i = 0; i < 70; i++) { g.fillStyle = Math.sin(t * 1.5 + i * 2) > 0.2 ? '#ffffff' : '#6a66a8'; box(g, n(i) * w, n(i + 90) * ground * 0.7, 1, 1); }
    const mx = w * (wide ? 0.16 : 0.2), my = h * (wide ? 0.24 : 0.12), r = 16; g.fillStyle = '#ffe28a'; disc(g, mx, my, r, r); g.fillStyle = '#17133d'; disc(g, mx + 7, my - 3, r - 2, r - 2);
    // The city, two rows deep
    for (const [row, color, tall] of [[0, '#1a1440', 0.42], [1, '#120e30', 0.28]] as const) for (let x = -10, i = row * 50; x < w; i++) { const bw = 16 + Math.floor(n(i) * 20), bh = Math.round(ground * tall * (0.45 + n(i + 7) * 0.55)); g.fillStyle = color; g.fillRect(x, ground - bh, bw, bh); for (let y = ground - bh + 4; y < ground - 10; y += 6) for (let q = x + 3; q < x + bw - 3; q += 5) if (n(q * 3 + y * 7 + i) > 0.72) { g.fillStyle = row ? '#ffd23f' : '#8a6fd0'; g.fillRect(q, y, 2, 2); } x += bw + 1; }
    // Chain fence and court
    g.fillStyle = 'rgba(150,150,210,.16)'; for (let x = 0; x < w + 60; x += 7) { stroke(g, x, ground - 34, x - 34, ground); stroke(g, x - 34, ground - 34, x, ground); } g.fillStyle = '#4a4680'; g.fillRect(0, ground - 35, w, 1); for (let x = 20; x < w; x += 58) g.fillRect(x, ground - 38, 2, 38);
    g.fillStyle = '#24505c'; g.fillRect(0, ground, w, h); g.fillStyle = '#2c6270'; g.fillRect(0, ground, w, 3); g.fillStyle = '#e8e8f4'; g.fillRect(0, ground + 7, w, 1);
    // The hoop, under its own lamp
    const px = Math.round(w * (wide ? 0.9 : 0.88)), rim = ground - 78;
    g.fillStyle = 'rgba(255,240,190,.055)'; for (let i = 0; i < 6; i++) g.fillRect(px - 34 - i * 8, rim - 44 + i * 21, 44 + i * 14, 21);
    g.fillStyle = '#2a2f58'; g.fillRect(px, rim - 44, 4, ground - rim + 46); g.fillRect(px - 22, rim - 46, 26, 3); g.fillStyle = '#fff6c8'; g.fillRect(px - 24, rim - 43, 12, 3); g.fillStyle = '#2a2f58'; g.fillRect(px - 9, rim - 8, 10, 3);
    g.fillStyle = '#e8f2ff'; g.fillRect(px - 12, rim - 28, 3, 32); const hx = px - 22; g.fillStyle = '#ffffff'; for (let i = 0; i <= 4; i++) stroke(g, hx - 8 + i * 4, rim, hx - 4 + i * 2, rim + 13); for (const y of [5, 9]) stroke(g, hx - 7 + y / 3, rim + y, hx + 7 - y / 3, rim + y); g.fillStyle = '#ff5a1f'; ring(g, hx, rim, 8, 2, 2);
    const f = (t * 0.95) % 1, up = 4 * f * (1 - f), bx = Math.round(hx - 26), by = Math.round(ground + 8 - up * 46); g.fillStyle = 'rgba(0,0,0,.35)'; disc(g, bx, ground + 14, 6 - up * 2, 1); g.fillStyle = '#4a1c08'; disc(g, bx, by, 6, 6); g.fillStyle = '#f0822c'; disc(g, bx, by, 5, 5); g.fillStyle = '#4a1c08'; g.fillRect(bx - 5, by, 11, 1); g.fillRect(bx, by - 5, 1, 11);
    const out = canvas.getContext('2d')!; out.imageSmoothingEnabled = false; out.drawImage(sheet, 0, 0, w * zoom, h * zoom);
  }
}
