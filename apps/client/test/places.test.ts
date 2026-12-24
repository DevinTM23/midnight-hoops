import { expect, test } from 'vitest';
import { TEAMS } from '@midnight-hoops/sim';
import { arenaOf } from '../src/arenas.ts';
import { floorOf, MIDNIGHT } from '../src/floors.ts';
import PHOTOS from '../src/photos.json';

test('every team has its own floor, and the letters can be read on it', () => {
  const seen = new Set<string>();
  for (const t of TEAMS) { const f = floorOf(t.id); expect(f, t.name).not.toBe(MIDNIGHT); seen.add(JSON.stringify([f.wood, f.key, f.ends, f.sides, f.mark])); if (f.ends) expect(f.words, t.name).not.toBe(f.ends); if (f.disc) expect(f.ink, t.name).not.toBe(f.disc); }
  expect(seen.size).toBe(30);
});
test('no two cities share the same surroundings', () => {
  expect(new Set(TEAMS.map((t) => { const { left, right, square, sky } = arenaOf(t.id).around; return [left, right, square, sky].join(); })).size).toBe(30);
});
test('every photo is credited, with a licence', () => {
  for (const [name, [file, by, licence, page]] of Object.entries(PHOTOS as unknown as Record<string, string[]>)) { expect(file, name).toMatch(/^[a-z0-9-]+$/); expect(by, name).toBeTruthy(); expect(licence, name).toMatch(/^(CC|Public domain|PD)/i); expect(page, name).toMatch(/^File:/); }
});
