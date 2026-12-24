export interface Reel { resize(): void; draw(t: number): void; dispose(): void }

/**
 * Plays a scene from start to end. The first picture is drawn before the clock starts, because preparing it can take a
 * moment, and a slow frame holds the action back instead of making it skip.
 */
export function playReel(scene: Reel, seconds: number, step: (t: number) => void, stopped: () => boolean, end: () => void, still?: number) {
  scene.draw(still ?? 0);
  let t = 0, last: number | null = null;
  const frame = (now: number) => {
    if (stopped()) return;
    if (last !== null) t += Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (still === undefined) scene.draw(t);
    step(t);
    if (t >= seconds) end(); else requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
