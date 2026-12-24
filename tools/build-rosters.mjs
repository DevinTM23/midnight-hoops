/**
 * Builds packages/sim/src/rosters.ts from what fetch-rosters.mjs gathered.
 * Usage: node tools/build-rosters.mjs nba.json
 * Ratings are our own estimates, worked out from published career averages; none are copied from another game.
 */
import { readFileSync, writeFileSync } from 'node:fs';
const teams = JSON.parse(readFileSync(process.argv[2], 'utf8')), THIS_YEAR = 2026;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), NBA = Object.keys(teams);
/** By hand, where averages miss something well known: name, then what to add. */
const NUDGE = { 'Stephen Curry': { shooting: 1 }, 'Klay Thompson': { shooting: 0.8 }, "De'Aaron Fox": { speed: 1.2 }, 'Ja Morant': { speed: 1.5, inside: 0.8 }, 'Tyrese Maxey': { speed: 1.2 }, 'Giannis Antetokounmpo': { speed: 1.5, inside: 1 }, 'Luka Dončić': { speed: -0.5, defense: -1 }, 'Nikola Jokić': { defense: -1 }, 'Draymond Green': { defense: 1.6 }, 'Rudy Gobert': { defense: 1.2 }, 'Victor Wembanyama': { defense: 1, speed: 0.8 }, 'Bam Adebayo': { defense: 1 }, 'Lu Dort': { defense: 1.8 }, 'Luguentz Dort': { defense: 1.8 }, 'Amen Thompson': { speed: 1.3, defense: 1 }, 'Jrue Holiday': { defense: 1 }, 'Trae Young': { defense: -1.5 }, 'Russell Westbrook': { speed: 1 }, 'Zion Williamson': { inside: 1, speed: 0.6 }, 'Anthony Edwards': { speed: 1 }, 'LeBron James': { speed: 0.8 } };
/** Threes over 47% only happen on a handful of tries, so they are left out. The last three seasons, recent ones counting most and short ones less. */
function average(p) {
  const last = Math.max(...p.seasons.map((s) => s[0])), rows = p.seasons.filter((s) => s[0] > last - 3), total = rows.reduce((n, s) => n + s[1] * [1, 0.6, 0.35][last - s[0]], 0);
  const of = (i, usual, weight = 0) => { let n = usual * weight, w = weight; for (const s of rows) if (s[i] !== null && !(i === 5 && s[i] > 0.47)) { const k = s[1] * [1, 0.6, 0.35][last - s[0]]; n += s[i] * k; w += k; } return w ? n / w : usual; };
  return { games: total, min: of(3, 12, 8), fg: of(4, 0.46, 15), three: of(5, 0.31, 25), ft: of(6, 0.74, 15), reb: of(7, 3, 5), ast: of(8, 2, 5), stl: of(9, 0.6, 5), blk: of(10, 0.4, 5), pts: of(11, 6, 8) };
}
/** Point guard 1 to center 5, from the listed position, height and passing. */
const natural = (p, ast) => clamp(({ G: 1.7, GF: 2.5, FG: 2.7, F: 3.5, FC: 4.4, CF: 4.6, C: 5 }[p.pos] ?? 3) + (p.pos.includes('C') ? 0 : (p.inches - { G: 76, GF: 78, FG: 78, F: 80 }[p.pos]) * 0.14) - (p.pos.includes('C') ? 0 : (ast - 3) * 0.09), 1, 5);
function rate(p) {
  const age = THIS_YEAR - (p.born ?? 2002), tall = p.inches - 78; let s;
  const speed = 6.7 - tall * 0.33 - Math.max(0, age - 30) * 0.22 + (age <= 24 ? 0.4 : 0) - (p.pounds - 215 - tall * 7) * 0.012;
  if (p.seasons.length) {
    const a = average(p), per = 36 / Math.max(14, a.min);
    s = { shooting: 5.1 + (a.three - 0.34) * 24 + (a.ft - 0.76) * 7 + (a.pts - 10) * 0.12, inside: 5.3 + clamp((a.fg - 0.46) * 14, -1.2, 2) + (a.pts - 10) * 0.12 + tall * 0.18, passing: 2.9 + a.ast * per * 0.55 + a.ast * 0.22, defense: 3.5 + a.stl * per * 0.8 + a.blk * per * 0.95 + a.reb * per * 0.1 + (a.min - 20) * 0.04, speed };
    // Somebody who rarely shoots is not among the very best shooters, however good the percentages look.
    s.shooting = Math.min(s.shooting, 7 + a.pts * 0.13);
    // How much a coach trusts them says as much as the averages do.
    const trust = clamp((a.min - 22) * 0.05, -0.7, 0.6) - (a.games < 40 ? 0.4 : 0); for (const k of ['shooting', 'inside', 'passing', 'defense']) s[k] += trust;
    p.value = a.min * 0.09 + a.pts * 0.16 + a.reb * 0.08 + a.ast * 0.14 + (a.stl + a.blk) * 0.3; p.ast = a.ast; if (p.twoWay) p.value -= 1;
  } else {
    // No NBA games yet: judged by where they were drafted.
    const pick = p.draft.year >= THIS_YEAR - 1 ? p.draft.pick ?? 65 : 65, base = 6.7 - Math.min(2.3, Math.sqrt(pick - 1) * 0.33), big = natural(p, 2) - 3;
    s = { shooting: base - big * 0.5, inside: base + big * 0.6, passing: base - 0.6 - big * 0.6, defense: base - 0.4 + big * 0.25, speed: speed + 0.2 }; p.value = 4.9 - Math.sqrt(pick) * 0.42 - (p.twoWay ? 1 : 0); p.ast = 2;
  }
  for (const [k, v] of Object.entries(NUDGE[p.name] ?? {})) s[k] += v;
  for (const k of Object.keys(s)) s[k] = Math.round(clamp(s[k], 1.5, 9.9) * 10);
  p.rating = s; p.slot = natural(p, p.ast);
  return p;
}
const orders = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r]))), ORDERS = orders([0, 1, 2, 3, 4]);
const choose = (l, k) => (k === 0 ? [[]] : l.flatMap((x, i) => choose(l.slice(i + 1), k - 1).map((r) => [x, ...r])));
/** The best five from a list, each near their own position, in position order. */
function five(list) {
  let best = null, top = -Infinity;
  for (const c of choose(list, Math.min(5, list.length))) for (const o of ORDERS) { const line = o.map((i) => c[i]); let n = 0; line.forEach((p, i) => { const off = Math.abs(p.slot - (i + 1)); n += p.value - (off > 0.6 ? (off - 0.6) ** 2 * 1.6 : 0); }); if (n > top) { top = n; best = line; } }
  return best;
}
const lines = NBA.map((t) => {
  const all = teams[t].map(rate).sort((a, b) => b.value - a.value), first = five(all.slice(0, 9)), rest = all.filter((p) => !first.includes(p)), second = five(rest.slice(0, 7)), ten = [...first, ...second];
  if (ten.length !== 10 || ten.some((p) => !p)) throw new Error(`${t} has too few players`);
  return ten.map((p) => [p.name.replace(/[|;]/g, ' '), p.no, p.pos, p.inches, p.born ?? '', ...['shooting', 'inside', 'passing', 'defense', 'speed'].map((k) => p.rating[k])].join('|')).join(';');
});
writeFileSync(new URL('../packages/sim/src/rosters.ts', import.meta.url), `/**
 * Players as listed on English Wikipedia in December 2026 (names, numbers, positions, heights, birth years; CC BY-SA 4.0).
 * Ratings are our own estimates from published averages. Generated by tools/build-rosters.mjs; do not edit by hand.
 * One string per team, in teams.ts order, starting five first, each five in position order:
 * name|number|listed position|height in inches|birth year|shooting|inside|passing|defense|speed (ratings out of 100)
 */
export const ROSTERS: readonly string[] = ${JSON.stringify(lines).replace(/","/g, '",\n"')};
`);
