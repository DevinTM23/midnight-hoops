/**
 * Gathers NBA rosters and career statistics from English Wikipedia into one JSON file.
 * Usage: node tools/fetch-rosters.mjs out.json
 * Requests use a generic client name and hold nothing but team and player names.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
export const NBA = ['Atlanta Hawks', 'Boston Celtics', 'Brooklyn Nets', 'Charlotte Hornets', 'Chicago Bulls', 'Cleveland Cavaliers', 'Dallas Mavericks', 'Denver Nuggets', 'Detroit Pistons', 'Golden State Warriors', 'Houston Rockets', 'Indiana Pacers', 'Los Angeles Clippers', 'Los Angeles Lakers', 'Memphis Grizzlies', 'Miami Heat', 'Milwaukee Bucks', 'Minnesota Timberwolves', 'New Orleans Pelicans', 'New York Knicks', 'Oklahoma City Thunder', 'Orlando Magic', 'Philadelphia 76ers', 'Phoenix Suns', 'Portland Trail Blazers', 'Sacramento Kings', 'San Antonio Spurs', 'Toronto Raptors', 'Utah Jazz', 'Washington Wizards'];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
/** Pages already fetched are kept beside the output, so a rerun asks only for what is missing. */
const keep = process.argv[2] ? `${process.argv[2]}.pages` : null, kept = new Map(keep && existsSync(keep) ? JSON.parse(readFileSync(keep, 'utf8')) : []);
/** Asks once, and when told to slow down, waits for as long as Wikipedia says. */
async function ask(body) {
  for (let n = 0; n < 5; n++) {
    let r;
    try { r = await fetch('https://en.wikipedia.org/w/api.php', { method: 'POST', headers: { 'User-Agent': 'roster-lookup/1.0' }, body, signal: AbortSignal.timeout(20000) }); if (r.ok) return await r.json(); }
    catch (e) { console.log(`connection trouble (${e.name}), trying again`); await wait(3000); continue; }
    if (r.status !== 429 && r.status !== 503) throw new Error(`Wikipedia answered ${r.status}`);
    const s = Number(r.headers.get('retry-after')) || 10 * (n + 1); console.log(`asked to wait ${s} s`); if (s > 90) break; await wait(s * 1000 + 500);
  }
  throw new Error('Wikipedia is busy; run this again later. What was fetched is kept.');
}
/** Page text by the title asked for, following redirects. */
async function pages(titles) {
  const out = kept, need = titles.filter((t) => !kept.has(t));
  for (let i = 0; i < need.length; i += 25) {
    const some = need.slice(i, i + 25), body = new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', format: 'json', formatversion: '2', redirects: '1', titles: some.join('|') });
    let more = {};
    do {
      const j = await ask(new URLSearchParams({ ...Object.fromEntries(body), ...more })), to = new Map([...(j.query.normalized ?? []), ...(j.query.redirects ?? [])].map((x) => [x.from, x.to])), text = new Map(j.query.pages.map((p) => [p.title, p.revisions?.[0].slots.main.content]));
      for (const t of some) { let at = t; for (let n = 0; n < 4 && to.has(at); n++) at = to.get(at); if (text.get(at)) out.set(t, text.get(at)); }
      more = j.continue ?? null; if (keep) writeFileSync(keep, JSON.stringify([...out])); await wait(1500);
    } while (more);
  }
  return out;
}
/** Splits a template at its top-level pipes. */
function fields(body) {
  const out = []; let depth = 0, cur = '';
  for (let i = 0; i < body.length; i++) { const two = body.slice(i, i + 2); if (two === '{{' || two === '[[') { depth++; cur += two; i++; } else if (two === '}}' || two === ']]') { depth--; cur += two; i++; } else if (body[i] === '|' && !depth) { out.push(cur); cur = ''; } else cur += body[i]; }
  out.push(cur); return Object.fromEntries(out.slice(1).map((f) => { const i = f.indexOf('='); return [f.slice(0, i).trim().toLowerCase(), f.slice(i + 1).trim()]; }));
}
function roster(text) {
  const out = [];
  for (const m of text.replace(/<!--[\s\S]*?-->/g, '').matchAll(/\{\{\s*player2?\s*\|/gi)) {
    let depth = 0, i = m.index; for (; i < text.length; i++) { const two = text.slice(i, i + 2); if (two === '{{') { depth++; i++; } else if (two === '}}') { depth--; i++; if (!depth) break; } }
    const f = fields(text.replace(/<!--[\s\S]*?-->/g, '').slice(m.index + 2).split(/\}\}\s*(?=\n|$)/)[0]), name = `${f.first ?? ''} ${f.last ?? ''}`.replace(/\s+/g, ' ').trim();
    if (!name) continue;
    out.push({ name, last: f.last ?? name, page: f.link || (f.dab ? `${name} (${f.dab})` : name), no: f.num ?? '', pos: (f.pos ?? '').toUpperCase().replace(/[^GFC]/g, ''), inches: (Number(f.ft) || 6) * 12 + (Number.parseFloat(f.in) || 0), pounds: Number.parseInt(f.lbs, 10) || 210, born: Number((f.dob ?? '').slice(0, 4)) || null, twoWay: /TW/.test(f.note ?? '') });
  }
  return out;
}
/** NBA regular seasons: year, games, starts, minutes, FG%, 3P%, FT%, rebounds, assists, steals, blocks, points. */
export function seasons(text) {
  const nba = text.search(/==\s*NBA(?: career)?(?: statistics)?\s*==/i), from = text.slice(nba < 0 ? text.search(/career statistics/i) : nba), reg = from.search(/=+\s*Regular season\s*=+/i), part = from.slice(Math.max(0, reg)), stop = part.slice(20).search(/\n=+[^=\n]+=+/), rows = [];
  for (const row of part.slice(0, stop < 0 ? undefined : stop + 20).split(/\n\|-[^\n]*/)) {
    const year = row.match(/nbay\s*\|\s*(\d{4})/i) ?? row.match(/((?:19|20)\d\d)[–-]\d\d/); if (!year) continue;
    const cells = row.replace(/<ref[\s\S]*?(?:<\/ref>|\/>)/g, '').replace(/\{\{\s*(?:sort|n\/a)[^{}]*\}\}/gi, '\u2014').replace(/\{\{[^{}]*\}\}/g, 'T').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').split(/\|\||\n\s*[|!]/).map((c) => c.replace(/^\s*(?:style|align|class|bgcolor|scope)[^|]*\|/i, '').replace(/['*†‡]/g, '').trim());
    const nums = cells.filter((c) => /^-?(?:\d+\.?\d*|\.\d+|—|–|-)$/.test(c) || c === '').map((c) => (/\d/.test(c) ? Number(c) : null)), last = nums.slice(-11); if (last.length < 11 || last[0] === null || last[10] === null) continue;
    rows.push([Number(year[1]), ...last]);
  }
  return rows;
}
if (process.argv[2]) {
  const lists = await pages(NBA.map((t) => `Template:${t} roster`)), teams = Object.fromEntries(NBA.map((t) => [t, roster(lists.get(`Template:${t} roster`) ?? '')]));
  const all = Object.values(teams).flat(), text = await pages([...new Set(all.map((p) => p.page))]);
  for (const p of all) { const t = text.get(p.page); p.found = !!t && /basketball/i.test(t); p.seasons = p.found ? seasons(t) : []; const drafted = (k) => Number(t?.match(new RegExp(`\\|\\s*draft_${k}\\s*=\\s*(\\d+)`))?.[1]) || null; p.draft = { year: drafted('year'), pick: drafted('pick') }; }
  writeFileSync(process.argv[2], JSON.stringify(teams));
  for (const [t, l] of Object.entries(teams)) console.log(t.padEnd(24), l.length, 'players,', l.filter((p) => p.seasons.length).length, 'with NBA numbers; no page:', l.filter((p) => !p.found).map((p) => p.page).join(', '));
}
