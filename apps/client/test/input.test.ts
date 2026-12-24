import { describe, expect, it } from 'vitest';
import { Gestures } from '../src/input.ts';
import { DEFAULTS, parseSettings } from '../src/settings.ts';

describe('gestures', () => {
  it('pull back and release kicks the opposite way', () => {
    const g = new Gestures(); g.down(1, 100, 100, 0, { x: 100, y: 100 }); g.move(1, 40, 100);
    expect(g.poll(10)[0]).toMatchObject({ action: 'aim' });
    g.up(1, 40, 100, 300);
    const [k] = g.poll(310); expect(k!.action).toBe('kick'); expect(k!.x).toBeGreaterThan(0.3);
  });
  it('a quick swipe away from the player dekes', () => {
    const g = new Gestures(); g.down(1, 300, 100, 0); g.up(1, 300, 40, 90);
    expect(g.poll(100)).toEqual([{ action: 'dodge', x: 0, y: -1 }]);
  });
  it('a cancelled touch never kicks', () => {
    const g = new Gestures(); g.down(1, 100, 100, 0, { x: 100, y: 100 }); g.move(1, 40, 100); g.poll(10); g.cancel(); g.up(1, 40, 100, 300);
    expect(g.poll(310).map((x) => x.action)).toEqual(['cancel']);
  });
});
describe('settings', () => {
  it('survive damaged storage', () => {
    for (const t of [null, '', '{', '[]', '"x"']) expect(parseSettings(t)).toEqual(DEFAULTS);
    expect(parseSettings('{"magnet":99,"aimSpeed":"x","circles":false}')).toEqual({ ...DEFAULTS, magnet: 2.5, circles: false });
  });
});
