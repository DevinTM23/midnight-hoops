import type { Person } from '@midnight-hoops/sim';
import { h } from './dom.ts';
import LIST from './photos.json';
import { portraitOf } from './portrait.ts';
import type { Kit } from './sprites.ts';

/** Openly licensed photos from Wikimedia Commons, cropped to the face: file name, who took it, licence, and its page there. */
const PHOTOS = LIST as unknown as Record<string, readonly [file: string, by: string, licence: string, page: string]>;
/** A real photo of the player; their pixel portrait when there is none, or it will not load. */
export function photo(p: Person, kit: Kit): HTMLElement {
  const found = PHOTOS[p.name]; if (!found) return portraitOf(p, kit);
  const img = h('img', { class: 'photo', src: `/players/${found[0]}.webp`, alt: p.name, width: 200, height: 230, loading: 'lazy', decoding: 'async' }); img.addEventListener('error', () => img.replaceWith(portraitOf(p, kit)), { once: true }); return img;
}
/** Who to thank for each photo, as their licences ask. */
export const credits = () => h('ul', { class: 'credits' }, ...Object.entries(PHOTOS).sort(([a], [b]) => a.localeCompare(b)).map(([name, [, by, licence, page]]) => h('li', {}, h('a', { href: `https://commons.wikimedia.org/wiki/${page}`, target: '_blank', rel: 'noopener noreferrer' }, name), ` ${by}, ${licence}`)));
