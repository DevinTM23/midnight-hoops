import { expect, test, type Page } from '@playwright/test';

const state = (page: Page) => page.evaluate(() => { const g = (window as any).hoops.game; return { mode: g.mode, shots: g.play.shots.length, timing: g.play.shots[0]?.timing ?? null, possessions: g.tally.possessions, meter: g.play.meter?.t ?? null, held: g.play.ball.state === 'held', x: g.play.players[0].x }; });
let errors: string[] = [];
test.beforeEach(async ({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); await page.goto('/?seed=7'); });
test.afterEach(() => { expect(errors).toEqual([]); });

test('hold and let go takes a jump shot, and play carries on by itself', async ({ page }) => {
  await page.getByRole('button', { name: 'Start' }).click();
  await page.waitForFunction(() => (window as any).hoops.game.play.players[0].x > 17.5);
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => ((window as any).hoops.game.play.meter?.t ?? 0) > 0.5);
  await page.keyboard.up('ArrowLeft');
  await expect.poll(async () => (await state(page)).shots).toBeGreaterThan(0);
  await expect.poll(async () => (await state(page)).possessions, { timeout: 12000 }).toBeGreaterThan(0);
});
test('escape pauses, and nothing moves until resumed', async ({ page }) => {
  await page.getByRole('button', { name: 'Start' }).click(); await page.waitForTimeout(300); await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  const a = await state(page); await page.waitForTimeout(300); expect((await state(page)).x).toBe(a.x);
  await page.getByRole('button', { name: 'Resume' }).click(); expect((await state(page)).mode).toBe('live');
});
test('settings pause the game and are remembered', async ({ page }) => {
  await page.getByRole('button', { name: 'Start' }).click(); await page.getByRole('button', { name: 'Settings' }).click();
  expect((await state(page)).mode).toBe('paused'); await page.getByLabel('Show magnet circles').uncheck(); await page.getByRole('button', { name: 'Done' }).click();
  await page.reload(); await page.getByRole('button', { name: 'Settings' }).click(); await expect(page.getByLabel('Show magnet circles')).not.toBeChecked();
});
test('everything fits on the screen', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Start' })).toBeInViewport({ ratio: 1 }); await expect(page.getByRole('button', { name: 'Settings' })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
