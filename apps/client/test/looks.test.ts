import { expect, it } from 'vitest';
import { squad, TEAMS } from '@midnight-hoops/sim';
import { known, lookOf } from '../src/looks.ts';
it('every real player has a look set by hand', () => { const names = TEAMS.flatMap((t) => squad(t.id).map((p) => p.name)); expect(names.filter((n) => !known(n))).toEqual([]); for (const n of names) { const l = lookOf(n); expect(l.skin && l.hair, n).toMatch(/^#/); expect('nscatlbumw', n).toContain(l.style); expect(l.pounds, n).toBeGreaterThan(149); expect(l.pounds, n).toBeLessThan(321); } });
