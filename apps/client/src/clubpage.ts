import { cardOf, CARDS, chanceOf, clubStrength, inTier, LADDER, newClub, openPack, overall, PACKS, parseClub, SPARE, strength, TEAMS, tierOf, TIERS, type Card, type Difficulty, type MyClub, type PackKind, type Pull, type Tier } from '@midnight-hoops/sim';
import { h } from './dom.ts';
import { giftOf, levels, lineupEditor, swatch } from './pick.ts';
import { disc } from './pixels.ts';
import { photo } from './photo.ts';
import { kitOf } from './teams.ts';
import { cue } from './sound.ts';

const KEY = 'midnight-hoops.club.v1', NAMES: Record<Tier, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', star: 'Star' };
type Tab = 'team' | 'packs' | 'games' | 'album';
const button = (words: string, onclick: () => void, quiet = false, id?: string) => h('button', { type: 'button', class: quiet ? 'quiet' : null, id, onclick }, words);
const coin = () => { const c = h('canvas', { width: 9, height: 9, class: 'coin', 'aria-hidden': 'true' }), g = c.getContext('2d')!; g.fillStyle = '#a87b12'; disc(g, 4, 4, 4, 4); g.fillStyle = '#ffd23f'; disc(g, 4, 4, 3, 3); g.fillStyle = '#fff0a0'; g.fillRect(3, 2, 1, 4); return c; };
export const coins = (n: number) => h('span', { class: 'coins' }, coin(), n.toLocaleString('en-US'), h('span', { class: 'hidden-words' }, ' coins'));
const face = (c: Card, more: Node | null = null) => { const p = c.person, t = tierOf(p); return h('div', { class: `card ${t}` }, h('span', { class: 'rate' }, h('b', {}, overall(p)), h('small', {}, p.pos)), photo(p, kitOf(c.team, true)), h('span', { class: 'name' }, p.name), giftOf(p), h('small', {}, `${TEAMS[c.team]!.short}, ${NAMES[t]}`), more); };

/** Your own team: coins, packs, the album and games against all 30 teams. */
export class ClubPage {
  club: MyClub; level: Difficulty = 'normal'; private tab: Tab = 'team'; private isNew = false;
  constructor(private root: HTMLElement, private hooks: { play: (rival: number, level: Difficulty) => void; back: () => void; random: () => number }) {
    let saved: MyClub | null = null; try { saved = parseClub(localStorage.getItem(KEY)); } catch { /* Not allowed to look: a club for this visit. */ }
    this.club = saved ?? newClub(hooks.random()); this.isNew = !saved;
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.club)); } catch { /* Private windows can block this; the club then lasts for the visit. */ } }
  earn(n: number) { this.club.coins += n; this.save(); }
  private put(...nodes: Node[]) { this.root.replaceChildren(h('div', { class: 'page' }, ...nodes)); this.root.scrollTop = 0; }
  open() { if (this.isNew) { this.isNew = false; this.save(); this.reveal('Your first five', this.club.cards.map((n) => { const c = cardOf(n)!; return { ...c, tier: tierOf(c.person), spare: 0 }; }), null); } else this.home(); }
  home(tab = this.tab) {
    this.tab = tab; const c = this.club, tabs: [Tab, string][] = [['team', 'Team'], ['packs', 'Packs'], ['games', 'Games'], ['album', 'Album']];
    this.put(h('div', { class: 'title' }, h('h1', {}, 'My team'), h('b', { title: 'Team rating' }, clubStrength(c)), coins(c.coins), h('span', {}, `${c.won} won, ${c.lost} lost`), h('button', { type: 'button', class: 'quiet', onclick: this.hooks.back }, 'Main menu')),
      h('div', { class: 'tabs', role: 'group', 'aria-label': 'My team pages' }, ...tabs.map(([k, words]) => h('button', { type: 'button', 'aria-pressed': String(k === tab), onclick: () => this.home(k) }, words))),
      tab === 'team' ? this.team() : tab === 'packs' ? this.packs() : tab === 'games' ? this.games() : this.album());
    this.root.querySelector<HTMLElement>('.tabs [aria-pressed="true"]')!.focus({ preventScroll: true });
  }
  private team() {
    const c = this.club, people = [...c.cards].map((n) => cardOf(n)!.person).sort((a, b) => overall(b) - overall(a)), at = (n: string) => people.findIndex((p) => p.name === n);
    return h('div', {}, h('div', { class: 'row-buttons' }, button('Play a game', () => this.home('games')), button('Open packs', () => this.home('packs'), true)), lineupEditor(people, c.line.map(at), (l) => { c.line = l.map((i) => people[i]!.name); this.save(); this.root.querySelector('.title b')!.textContent = String(clubStrength(c)); }));
  }
  private packs() {
    const c = this.club;
    return h('div', {}, h('div', { class: 'packs' }, ...(Object.keys(PACKS) as PackKind[]).map((k) => { const p = PACKS[k], short = p.price - c.coins; return h('div', { class: `pack ${k}` }, this.art(k), h('h2', {}, p.name), h('p', {}, 'Three players. Chance of at least one:'), h('dl', {}, ...TIERS.map((t) => h('div', {}, h('dt', {}, NAMES[t]), h('dd', {}, `${chanceOf(k, t) >= 99.95 ? '100' : chanceOf(k, t).toFixed(chanceOf(k, t) < 10 ? 1 : 0)}%`)))), h('button', { type: 'button', disabled: short > 0, 'aria-label': `Open the ${p.name} for ${p.price} coins`, onclick: () => this.buy(k) }, coins(p.price)), h('small', {}, short > 0 ? `${short.toLocaleString('en-US')} more to go` : ' ')); })),
      h('p', {}, `Earn coins in any game you play: 150 for a win and 60 for a loss on Normal, more on Hard and Pro. A season MVP on your team and a championship pay extra. A player you already have turns into coins: ${TIERS.map((t) => `${NAMES[t]} ${SPARE[t]}`).join(', ')}.`));
  }
  private art(k: PackKind) {
    const c = h('canvas', { width: 44, height: 60, class: 'pack-art', 'aria-hidden': 'true' }), g = c.getContext('2d')!, [dark, mid, light] = { rookie: ['#7a4422', '#b5703c', '#e0a070'], pro: ['#56607e', '#98a4c0', '#dfe6f4'], allstar: ['#a87b12', '#ffc928', '#fff0a0'] }[k] as [string, string, string];
    g.fillStyle = '#0b0f2e'; g.fillRect(0, 2, 44, 56); for (let x = 0; x < 44; x += 4) { g.fillRect(x, 0, 2, 2); g.fillRect(x, 58, 2, 2); } g.fillStyle = mid; g.fillRect(2, 4, 40, 52); g.fillStyle = dark; g.fillRect(2, 4, 40, 5); g.fillRect(2, 51, 40, 5); g.fillStyle = light; for (let i = 0; i < 30; i++) g.fillRect(6 + i, 44 - i, 3, 1);
    g.fillStyle = '#0b0f2e'; disc(g, 22, 29, 13, 13); g.fillStyle = '#f0822c'; disc(g, 22, 29, 11, 11); g.fillStyle = '#4a1c08'; g.fillRect(11, 29, 23, 1); g.fillRect(22, 18, 1, 23); return c;
  }
  private buy(k: PackKind) { const got = openPack(this.club, k); if (!got) return; this.save(); cue('smash'); this.reveal(PACKS[k].name, got, k); }
  /** The cards face down; each turns over when it is pressed. They are already yours. */
  private reveal(title: string, got: Pull[], kind: PackKind | null) {
    let left = got.length; const foot = h('div', { class: 'row-buttons' }), shown = got.map(() => false), row = h('div', { class: 'reveal' });
    const note = h('p', { role: 'status' }, 'Press a card to turn it over.');
    const done = () => { note.textContent = got.some((g) => g.tier === 'star') ? 'A star!' : 'They are on your team now.'; const again = kind && this.club.coins >= PACKS[kind].price ? [button('Open another', () => this.buy(kind), true)] : []; const on = button(kind ? 'Done' : 'See my team', () => this.home(kind ? 'packs' : 'team')); foot.replaceChildren(on, ...again); on.focus({ preventScroll: true }); };
    const flip = (i: number) => { if (shown[i]) return; shown[i] = true; const c = got[i]!; row.children[i]!.replaceWith(face(c, h('em', {}, c.spare ? `Already yours: +${c.spare} coins` : kind ? 'New!' : ''))); cue(c.tier === 'star' ? 'smash' : c.tier === 'gold' ? 'shine' : 'pass'); if (c.tier === 'gold') cue('cheer', 0.1); if (--left === 0) done(); else row.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); };
    row.append(...got.map((_, i) => h('button', { type: 'button', class: 'card back', 'aria-label': `Turn over card ${i + 1}`, onclick: () => flip(i) }, this.art(kind ?? 'rookie')))); foot.append(button('Turn them all over', () => got.forEach((_, i) => flip(i)), true));
    this.put(h('h1', {}, title), note, row, foot); row.querySelector<HTMLElement>('button')!.focus({ preventScroll: true });
  }
  private games() {
    const c = this.club, next = LADDER.find((id) => !c.beaten.includes(id));
    return h('div', {}, h('p', {}, `You have beaten ${c.beaten.length} of 30 teams. The first win against each pays 100 extra coins.`), h('div', { class: 'side-panel narrow' }, h('span', { class: 'label' }, 'Difficulty'), levels(this.level, (d) => { this.level = d; })),
      ...(next === undefined ? [h('h2', {}, 'You have beaten everybody!')] : [h('div', { class: 'next-game' }, h('h2', {}, 'Next up'), h('div', { class: 'match-up' }, swatch(next), h('span', {}, TEAMS[next]!.name), h('b', { title: 'Team rating' }, strength(next))), h('div', { class: 'row-buttons' }, button('Play', () => this.hooks.play(next, this.level), false, 'club-play')))]),
      h('div', { class: 'grid' }, ...LADDER.map((id) => h('button', { type: 'button', class: 'team', onclick: () => this.hooks.play(id, this.level) }, swatch(id), h('span', {}, TEAMS[id]!.name, h('small', {}, c.beaten.includes(id) ? ' Beaten' : '')), h('b', {}, strength(id))))));
  }
  private album() {
    const c = this.club; return h('div', {}, h('p', {}, `${c.cards.length} of ${CARDS} players`), ...TIERS.flatMap((t) => { const all = inTier(t), mine = all.filter((x) => c.cards.includes(x.person.name)).sort((a, b) => overall(b.person) - overall(a.person)); return [h('h2', {}, `${NAMES[t]}: ${mine.length} of ${all.length}`), mine.length ? h('div', { class: 'album' }, ...mine.map((x) => face(x))) : h('p', { class: 'none' }, 'None yet.')]; }));
  }
}
