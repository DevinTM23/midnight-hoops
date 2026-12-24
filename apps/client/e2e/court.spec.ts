import { expect, test, type Page } from '@playwright/test';

const state = (page: Page) => page.evaluate(() => { const g = (window as any).hoops.game; return { mode: g.mode, side: g.side, period: g.match.period, over: g.match.over, x: g.play.players[0].x }; });
/** Has the computer play on until something is true. `where` is run in the page. */
const playOn = (page: Page, where: string) => page.evaluate((test) => { const g = (window as any).hoops.game, done = new Function('g', `return ${test}`); for (let i = 0; i < 400000 && !done(g); i++) g.frame(1 / 60, []); return done(g); }, where);
const skipIntro = async (page: Page) => { await page.getByRole('button', { name: 'Skip intro' }).click(); await expect(page.locator('#opening')).toHaveCount(0); };
const skipWalkOut = async (page: Page) => { await page.getByRole('button', { name: 'Skip to the game' }).click(); await expect(page.locator('#entrance')).toHaveCount(0); };
let errors: string[] = [];
test.beforeEach(async ({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); await page.goto('/?seed=7'); await skipIntro(page); });
test.afterEach(() => { expect(errors).toEqual([]); });
/** From the menu into a game, as the Lakers the first time. */
const begin = async (page: Page) => { await page.getByRole('button', { name: 'Play a game' }).click(); const lakers = page.getByRole('button', { name: /Los Angeles Lakers/ }); if (await lakers.isVisible()) await lakers.click(); await page.getByRole('button', { name: 'Tip off' }).click(); await skipWalkOut(page); };

test('hold and let go takes a jump shot', async ({ page }) => {
  await begin(page); expect(await playOn(page, "g.side === 0 && g.mode === 'live' && g.play.ball.state === 'held' && g.play.players[g.play.ball.owner].x > 17.5")).toBe(true);
  await page.keyboard.down('ArrowLeft'); await page.waitForFunction(() => ((window as any).hoops.game.play.meter?.t ?? 0) > 0.5); await page.keyboard.up('ArrowLeft');
  await expect.poll(() => page.evaluate(() => (window as any).hoops.game.play.shots.length)).toBeGreaterThan(0);
});
test('on defense the keys jump and switch, and the possession can be skipped', async ({ page }) => {
  await begin(page); expect(await playOn(page, "g.side === 1 && g.mode === 'live' && g.play.guard && g.play.time > 1")).toBe(true);
  await page.keyboard.press('t'); await page.waitForFunction(() => (window as any).hoops.game.play.players.some((p: any) => p.team === 1 && p.z > 0));
  const skip = page.getByRole('button', { name: 'Skip their possession' }); await expect(skip).toBeInViewport({ ratio: 1 }); await skip.click(); expect((await state(page)).mode).toBe('result');
});
test('a whole game, from the tip to the box score and a new game', async ({ page }) => {
  await begin(page);
  for (let i = 0; i < 12; i++) { expect(await playOn(page, "g.mode === 'break' || g.mode === 'over' || (g.play.free && g.side === 0 && g.mode === 'live')")).toBe(true); const s = await state(page); if (s.mode === 'over') break; if (s.mode === 'live') { await page.evaluate(() => { const g = (window as any).hoops.game; g.play.players[g.play.ball.owner]; g.frame(1 / 60, [{ action: 'gather', x: 0, y: 0 }]); }); i--; continue; } const go = page.getByRole('button', { name: /^Start (the|overtime)/ }); await expect(go).toBeVisible(); await expect(page.locator('#sheet table')).toHaveCount(3); await go.click(); }
  expect((await state(page)).over).toBe(true); await expect(page.locator('#clock')).toHaveText('Final'); await expect(page.locator('#title')).toHaveText(/You (win!|lose)/);
  const again = page.getByRole('button', { name: 'Play again' }); await again.scrollIntoViewIfNeeded(); await again.click(); expect((await state(page)).mode).toBe('live'); await expect(page.locator('#home-side .score')).toHaveText('0');
});
test('before a game: the arena, the dressing room and the walk-out, unless turned off', async ({ page }) => {
  await page.getByRole('button', { name: 'Play a game' }).click(); await page.getByRole('button', { name: /Boston Celtics/ }).click(); await page.getByRole('button', { name: 'Tip off' }).click();
  await expect(page.locator('#entrance h1')).toHaveText('TD Garden'); await expect(page.getByRole('button', { name: 'Skip to the game' })).toBeInViewport({ ratio: 1 }); await expect(page.locator('#entrance p')).toContainText('dressing room', { timeout: 20000 });
  await page.keyboard.press('Enter'); await expect(page.locator('#entrance')).toHaveCount(0); expect((await state(page)).mode).toBe('live');
  await page.evaluate(() => localStorage.setItem('midnight-hoops.settings.v1', '{"entrance":false}')); await page.reload(); await skipIntro(page); await page.getByRole('button', { name: 'Play a game' }).click(); await page.getByRole('button', { name: 'Tip off' }).click();
  await expect(page.locator('#hud')).toBeVisible(); await expect(page.locator('#entrance')).toHaveCount(0); expect((await state(page)).mode).toBe('live');
});
test('W A S D walks the ball handler, and letting go stops them', async ({ page }) => {
  await begin(page); expect(await playOn(page, "g.side === 0 && g.mode === 'live' && g.play.ball.state === 'held' && g.play.time > 0.5")).toBe(true);
  const where = () => page.evaluate(() => { const s = (window as any).hoops.game.play, p = s.players[Math.max(0, s.ball.owner)]; return { x: p.x, y: p.y, steer: s.steer }; });
  const a = await where(); await page.keyboard.down('w'); await page.waitForTimeout(500); const b = await where(); await page.keyboard.up('w'); expect(b.y).toBeLessThan(a.y - 0.5);
  await page.waitForTimeout(100); expect((await where()).steer).toEqual({ x: 0, y: 0 });
});
test('the spin and the pump fake work from the keyboard, and stars show their ability', async ({ page }) => {
  await page.getByRole('button', { name: 'Play a game' }).click(); await page.getByRole('button', { name: /New York Knicks/ }).click(); await expect(page.locator('.gift').first()).toContainText('Ankle breaker'); await page.getByRole('button', { name: 'Tip off' }).click(); await skipWalkOut(page);
  for (const k of ['q', 'f', 'e']) { await page.keyboard.press(k); await page.waitForTimeout(150); } await expect(page.locator('#hud')).toContainText('NYK');
});
test('a special shot on a touch screen waits until the button is let go', async ({ page }, info) => {
  test.skip(info.project.name === 'laptop', 'touch only');
  await page.getByRole('button', { name: 'Play a game' }).click(); await page.getByRole('button', { name: /Golden State/ }).click(); await page.getByRole('button', { name: 'Tip off' }).click(); await skipWalkOut(page);
  const button = page.locator('#special'); await expect(button).toHaveText('Deep three'); await page.waitForTimeout(1500); await button.hover(); await page.mouse.down(); await page.waitForTimeout(350); await expect(button).toBeVisible(); await expect(page.locator('#hint')).toContainText('Deep three'); await page.mouse.up(); await expect(button).toBeHidden();
});
test('escape pauses, and nothing moves until resumed', async ({ page }) => {
  await begin(page); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  const a = await state(page); await page.waitForTimeout(300); expect((await state(page)).x).toBe(a.x); await page.getByRole('button', { name: 'Resume' }).click(); expect((await state(page)).mode).toBe('live');
});
test('settings pause the game and are remembered', async ({ page }) => {
  await begin(page); await page.getByRole('button', { name: 'Settings' }).click(); expect((await state(page)).mode).toBe('paused'); await page.getByLabel('Show magnet circles').uncheck(); await page.getByRole('button', { name: 'Done' }).click();
  await page.reload(); await skipIntro(page); await page.locator('#menu').getByRole('button', { name: 'Settings' }).click(); await expect(page.getByLabel('Show magnet circles')).not.toBeChecked();
});
test('the menu fits on the screen, and the scoreboard waits for a game', async ({ page }) => {
  await expect(page.locator('#hud')).toBeHidden(); for (const name of ['Play a game', 'Season', 'My team and packs', 'How to play', 'Settings', 'Watch the intro']) await expect(page.locator('#menu').getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'How to play' }).click(); await expect(page.locator('#help')).toBeVisible(); await page.getByRole('button', { name: 'Done' }).click();
  await begin(page); await expect(page.locator('#hud')).toBeVisible(); expect((await state(page)).mode).toBe('live'); await expect(page.locator('#open-settings')).toBeInViewport({ ratio: 1 });
});
test('a paused game can be left for the menu, and the next one starts fresh', async ({ page }) => {
  await begin(page); await page.keyboard.press('Escape'); await page.getByRole('button', { name: 'Main menu' }).click(); await expect(page.locator('#menu')).toBeVisible(); await expect(page.locator('#hud')).toBeHidden();
  await begin(page); const s = await state(page); expect(s.mode).toBe('live'); expect(s.period).toBe(1);
});
test('the intro can be watched again, and any key skips it', async ({ page }) => {
  await page.getByRole('button', { name: 'Watch the intro' }).click(); await expect(page.locator('#splash3d')).toBeVisible({ timeout: 8000 }); await page.waitForTimeout(500);
  await page.keyboard.press('Enter'); await expect(page.locator('#opening')).toHaveCount(0); await expect(page.locator('#menu')).toBeVisible();
});
test('a team, a changed lineup, an opponent and a level are played and remembered', async ({ page }) => {
  await page.getByRole('button', { name: 'Play a game' }).click(); await expect(page.locator('#pick .team')).toHaveCount(30); await page.getByRole('button', { name: /Denver Nuggets/ }).click();
  const people = page.locator('#pick .person'); await expect(people).toHaveCount(10); const starter = await people.nth(0).locator('.who').innerText(), sub = await people.nth(5).locator('.who').innerText();
  await people.nth(0).click(); await people.nth(5).click(); await expect(people.nth(0).locator('.who')).toHaveText(sub.replace(/\n/g, '')); expect(starter).not.toBe(sub);
  await page.getByLabel('Opponent').selectOption({ label: await page.locator('#rival option', { hasText: 'Boston Celtics' }).innerText() }); await page.getByRole('button', { name: 'Hard' }).click();
  expect(await page.evaluate(() => { const p = document.getElementById('pick')!; return p.scrollWidth <= p.clientWidth; })).toBe(true);
  await page.getByRole('button', { name: 'Tip off' }).click(); await skipWalkOut(page); await expect(page.locator('#home-side .code')).toHaveText('DEN'); await expect(page.locator('#away .code')).toHaveText('BOS');
  await page.reload(); await skipIntro(page); await page.getByRole('button', { name: 'Play a game' }).click(); await expect(page.getByRole('heading', { name: 'Denver Nuggets' })).toBeVisible(); await expect(page.locator('#pick .person').nth(0).locator('.who')).toHaveText(sub.replace(/\n/g, '')); await expect(page.getByRole('button', { name: 'Hard' })).toHaveAttribute('aria-pressed', 'true');
});
test('sound plays after a click, and can be turned off', async ({ page }) => {
  await page.addInitScript(() => { const make = AudioContext.prototype.createOscillator; (window as any).tones = 0; AudioContext.prototype.createOscillator = function () { (window as any).tones++; return make.call(this); }; });
  const tones = () => page.evaluate(() => (window as any).tones as number);
  await page.reload(); await skipIntro(page); await begin(page); await expect.poll(tones).toBeGreaterThan(2);
  await page.getByRole('button', { name: 'Settings' }).click(); await page.getByLabel('Sound').fill('0'); await expect(page.locator('#out-sound')).toHaveText('Off'); await page.getByRole('button', { name: 'Done' }).click();
  const before = await tones(); await page.getByRole('button', { name: 'Resume' }).click(); await page.waitForTimeout(1200); expect(await tones()).toBe(before);
});
test('after a steal nobody is moved and play does not stop', async ({ page }) => {
  await begin(page);
  const jump = await page.evaluate(() => { const g = (window as any).hoops.game, L = 28.65; for (let i = 0; i < 400000; i++) { if (g.mode === 'break' || g.mode === 'over') { if (g.mode === 'over') return null; g.advance(); } const was = g.play, side = g.side, me = side === 1 && was.guard && was.ball.state === 'held' ? was.players[was.guard.me] : null, owner = was.players[Math.max(0, was.ball.owner)]; if (me) { me.x = owner.x + 0.9; me.y = owner.y; me.stun = 0; } const at = was.players.map((p: any) => [p.x, p.y]); g.frame(1 / 60, side === 1 && i % 20 === 0 ? [{ action: 'gather', x: 0, y: 0 }] : []); if (g.play !== was && g.play.carried) return { mode: g.mode, side: g.side, far: Math.max(...g.play.players.map((p: any, k: number) => { const q = at[(k + 5) % 10]; return Math.hypot(L - p.x - q[0], p.y - q[1]); })) }; } return null; });
  expect(jump).not.toBeNull(); expect(jump!.mode).toBe('live'); expect(jump!.side).toBe(0); expect(jump!.far).toBeLessThan(0.5); await expect(page.locator('#hint')).toHaveText('You stole it! Go!');
});
test('a season can be started, skipped through, saved and won', async ({ page }) => {
  await page.locator('#menu').getByRole('button', { name: 'Season' }).click(); await page.getByRole('button', { name: /Boston Celtics/ }).click(); await page.getByRole('button', { name: '1 game' }).click(); await page.getByRole('button', { name: 'Start the season' }).click();
  await expect(page.getByRole('heading', { name: 'Game 1 of 15' })).toBeVisible(); await page.getByRole('button', { name: 'Skip to the result' }).click(); await expect(page.locator('#last-game')).toHaveText(/^Last game: (won|lost) \d+-\d+/);
  await page.reload(); await skipIntro(page); await page.locator('#menu').getByRole('button', { name: 'Season' }).click(); await expect(page.getByRole('heading', { name: 'Game 2 of 15' })).toBeVisible();
  // Won for us up to the championship game, using the real rules
  await page.evaluate(async () => { const m = await import('/@fs' + '/Users/devinmadan/games/midnight-hoops/packages/sim/src/index.ts' as string), s = m.newSeason({ team: 1, level: 'normal', length: 1, seed: 7 }); for (let i = 0; i < 18; i++) m.finishDay(s, [30, 20]); localStorage.setItem('midnight-hoops.season.v1', JSON.stringify(s)); });
  await page.reload(); await skipIntro(page); await page.locator('#menu').getByRole('button', { name: 'Season' }).click(); await expect(page.getByRole('heading', { name: 'The championship' }).first()).toBeVisible(); await page.getByRole('button', { name: 'Play', exact: true }).click(); await skipWalkOut(page);
  await page.evaluate(() => { const g = (window as any).hoops.game; g.match.score[0] = 90; for (let i = 0; i < 900000 && g.mode !== 'over'; i++) { if (g.mode === 'break') g.advance(); g.frame(1 / 60, []); } });
  await expect(page.locator('#player-of-game')).toContainText('Player of the game'); await page.getByRole('button', { name: 'Continue the season' }).click(); await expect(page.getByRole('heading', { name: 'Champions!' })).toBeVisible({ timeout: 20000 }); await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Championship MVP' })).toBeVisible(); await expect(page.locator('#award')).toContainText('Boston Celtics'); await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'You are the champions!' })).toBeVisible(); await page.getByRole('button', { name: 'Play the next season' }).click(); await expect(page.locator('#pick')).toContainText('Season 2, 1 championship');
});
test('the season MVP is named, and every team has stats', async ({ page }) => {
  await page.evaluate(async () => { const m = await import('/@fs' + '/Users/devinmadan/games/midnight-hoops/packages/sim/src/index.ts' as string), s = m.newSeason({ team: 1, level: 'normal', length: 1, seed: 7 }); for (let i = 0; i < 14; i++) m.finishDay(s, [30, 20]); localStorage.setItem('midnight-hoops.season.v1', JSON.stringify(s)); });
  await page.reload(); await skipIntro(page); await page.locator('#menu').getByRole('button', { name: 'Season' }).click(); await page.getByRole('button', { name: 'MVP and leaders' }).click(); await expect(page.locator('.race li')).toHaveCount(5); await expect(page.locator('.leaders ol')).toHaveCount(6);
  await page.getByRole('button', { name: 'Player stats' }).click(); await page.getByLabel('Team').selectOption({ label: 'Denver Nuggets' }); await expect(page.locator('.tab-body')).toContainText('Nikola Jokić');
  await page.getByRole('button', { name: 'Skip to the result' }).click(); await expect(page.getByRole('heading', { name: 'Most Valuable Player' })).toBeVisible(); await page.getByRole('button', { name: 'Continue', exact: true }).click(); await expect(page.getByRole('heading', { name: 'First round' }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('my team: first five, a pack, a game and its coins', async ({ page }) => {
  await page.getByRole('button', { name: 'My team and packs' }).click(); await expect(page.getByRole('heading', { name: 'Your first five' })).toBeVisible(); await page.getByRole('button', { name: 'Turn over card 1' }).click(); await page.getByRole('button', { name: 'Turn them all over' }).click(); await expect(page.locator('.reveal .card:not(.back)')).toHaveCount(5); await page.getByRole('button', { name: 'See my team' }).click();
  const coins = async () => Number((await page.locator('.title .coins').innerText()).replace(/\D/g, '')); expect(await coins()).toBe(250);
  await page.getByRole('button', { name: 'Packs', exact: true }).click(); await expect(page.getByRole('button', { name: /All-Star pack/ })).toBeDisabled(); await page.getByRole('button', { name: /Rookie pack/ }).click(); await page.getByRole('button', { name: 'Turn them all over' }).click(); await page.getByRole('button', { name: 'Done' }).click(); const left = await coins(); expect(left).toBeLessThan(200);
  await page.reload(); await skipIntro(page); await page.getByRole('button', { name: 'My team and packs' }).click(); expect(await coins()).toBe(left); await page.getByRole('button', { name: 'Album' }).click(); await expect(page.locator('.tab-body, .page')).toContainText('of 300 players');
  await page.getByRole('button', { name: 'Games' }).click(); await page.locator('#club-play').click(); await expect(page.locator('#entrance p')).not.toHaveText(''); await skipWalkOut(page); await expect(page.locator('#hud')).toContainText('YOU');
  await page.evaluate(() => { const g = (window as any).hoops.game; g.match.score[0] = 90; for (let i = 0; i < 900000 && g.mode !== 'over'; i++) { if (g.mode === 'break') g.advance(); g.frame(1 / 60, []); } });
  await expect(page.locator('#detail')).toContainText('You earned 250 coins'); await page.getByRole('button', { name: 'Back to my team' }).click(); expect(await coins()).toBe(left + 250); await expect(page.locator('#pick')).toContainText('You have beaten 1 of 30 teams'); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
