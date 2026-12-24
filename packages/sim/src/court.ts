/** The court, in metres. Every attack goes towards larger x. */
export const COURT = { length: 28.65, width: 15.24, half: 14.325 } as const;
export const MID = COURT.width / 2;
export const HOOP = { x: 27.075, y: MID, z: 3.05, radius: 0.23 } as const;
export const BOARD = { x: 27.45, halfWidth: 0.9, bottom: 2.9, top: 3.95 } as const;
/** Three-point line: an arc, and straight lines near the corners. */
export const ARC = { radius: 7.24, corner: 6.71 } as const;
export const PAINT = { from: COURT.length - 5.8, halfWidth: 2.44 } as const;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
export const toHoop = (p: { x: number; y: number }) => dist(p.x, p.y, HOOP.x, HOOP.y);
export const isThree = (p: { x: number; y: number }) => toHoop(p) > ARC.radius || Math.abs(p.y - MID) > ARC.corner;
/** Keeps somebody on the court. */
export function confine(p: { x: number; y: number }, r = 0.3) { p.x = clamp(p.x, r, COURT.length - r); p.y = clamp(p.y, r, COURT.width - r); }
export const isOut = (p: { x: number; y: number }) => p.x < 0 || p.x > COURT.length || p.y < 0 || p.y > COURT.width;
