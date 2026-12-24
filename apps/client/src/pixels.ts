/** Shapes drawn in whole pixels. The browser's own curves have soft edges, which look blurry when enlarged. */
type G = CanvasRenderingContext2D;
export const box = (g: G, x: number, y: number, w: number, h: number) => g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
export function disc(g: G, cx: number, cy: number, rx: number, ry: number) {
  const x0 = Math.round(cx), y0 = Math.round(cy), high = Math.max(1, Math.round(ry));
  for (let y = -high; y <= high; y++) { const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (high + 0.5)) ** 2))); if (half > 0) g.fillRect(x0 - half, y0 + y, half * 2 + 1, 1); }
}
/** Part of an oval's edge, `wide` pixels thick. Angles run clockwise from the right. */
export function ring(g: G, cx: number, cy: number, rx: number, ry: number, wide = 1, from = 0, to = Math.PI * 2) {
  const steps = Math.ceil((to - from) * Math.max(rx, ry) * 1.5), off = Math.floor(wide / 2), done = new Set<number>();
  for (let i = 0; i <= steps; i++) { const a = from + ((to - from) * i) / steps, x = Math.round(cx + Math.cos(a) * rx) - off, y = Math.round(cy + Math.sin(a) * ry) - off, key = x * 65536 + y; if (!done.has(key)) { done.add(key); g.fillRect(x, y, wide, wide); } }
}
export function stroke(g: G, x0: number, y0: number, x1: number, y1: number, wide = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), wide, wide);
}
const ROWS = [[7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7], [5, 5, 7, 1, 1], [7, 4, 7, 1, 7], [7, 4, 7, 5, 7], [7, 1, 1, 2, 2], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7]];
/** A number in 3 by 5 pixel digits, centred. */
export function digits(g: G, text: string, cx: number, cy: number, size = 1) {
  const left = Math.round(cx - ((text.length * 4 - 1) * size) / 2), top = Math.round(cy - 2.5 * size);
  [...text].forEach((ch, i) => ROWS[Number(ch)]?.forEach((bits, y) => { for (let x = 0; x < 3; x++) if (bits & (4 >> x)) g.fillRect(left + (i * 4 + x) * size, top + y * size, size, size); }));
}
