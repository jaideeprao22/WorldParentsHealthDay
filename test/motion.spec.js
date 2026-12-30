import { expect, test } from '@playwright/test';
import { createTestSite } from './support.js';
import { LAUNCH } from '../server/time.js';

const replay = page => page.getByRole('button', { name: 'Replay intro' });
const motion = page => page.locator('[data-motion]');
const flightState = page => page.locator('.flight').evaluate(el => el.getAnimations()[0]?.playState ?? 'none');

async function inspectIntro(page) {
  // Check two actual frames so a running timer with a static photograph cannot pass.
  const result = await page.evaluate(() => {
    const picture = document.querySelector('.portrait picture');
    const [reveal] = picture.getAnimations();
    const count = selector => document.getAnimations().filter(a => a.effect.target.matches(selector)).length;
    const frame = time => {
      reveal.currentTime = time;
      return getComputedStyle(picture).clipPath;
    };
    return {
      words: count('.hero h1 > span'), facts: count('.quick-facts > div'),
      first: frame(180), second: frame(940),
    };
  });
  expect(result.words).toBe(4);
  expect(result.first).not.toBe('none');
  expect(result.second).not.toBe('none');
  expect(result.first).not.toBe(result.second);
  return result;
}

test('homepage plays on entry, replays and pauses even while the intro is active', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      window.movingWords = document.querySelectorAll('.hero h1 > span').length
        && document.getAnimations().filter(a => a.effect.target.matches('.hero h1 > span')).length;
    });
  });
  await page.goto('/');
  expect(await page.evaluate(() => window.movingWords)).toBe(4);
  await expect.poll(() => flightState(page)).toBe('running');
  await replay(page).click();
  expect((await inspectIntro(page)).facts).toBe(3);
  await motion(page).click();
  await expect(motion(page)).toHaveAccessibleName('Play motion');
  await expect.poll(() => flightState(page)).toBe('paused');
  await expect(page.locator('.portrait picture')).toHaveCSS('clip-path', 'none');
  await expect(page.locator('.quick-facts')).toHaveCSS('opacity', '1');
  await expect(page.locator('.hero .start-check')).toHaveCSS('opacity', '1');
  await motion(page).click();
  await expect.poll(() => flightState(page)).toBe('running');
  const previous = await page.locator('.flight').evaluate(el => getComputedStyle(el).transform);
  await expect.poll(() => page.locator('.flight').evaluate(el => getComputedStyle(el).transform)).not.toBe(previous);
  await replay(page).click();
  await page.keyboard.press('Tab');
  await expect(page.locator('.portrait picture')).toHaveCSS('clip-path', 'none');
  await expect(motion(page)).toBeFocused();
  expect(errors).toEqual([]);
});

test('mobile holding screen animates without opening the site or showing extra text', async ({ page }) => {
  const site = await createTestSite({ start: LAUNCH - 60000, https: true });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(site.url + '/');
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
    expect((await page.locator('body').innerText()).replace(/\s+/g, ' ').trim())
      .toBe('World Parents’ Health Day Founded by Dr. Jaideep Rao M. Opens on 31 December 2026');
    await expect.poll(() => flightState(page)).toBe('running');
    await replay(page).click();
    expect((await inspectIntro(page)).facts).toBe(0);
    await expect(page.locator('.portrait picture')).toHaveCSS('clip-path', 'none');
    await expect(page.locator('.open-date')).toHaveCSS('opacity', '1');
    await expect.poll(() => flightState(page)).toBe('running');
  } finally {
    site.close();
  }
});

test('reduced motion allows one intentional replay, with no automatic or continuous movement', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await expect(motion(page)).toHaveAccessibleName('Play motion');
  expect(await flightState(page)).toBe('none');
  expect(await page.locator('.hero').evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await replay(page).click();
  await inspectIntro(page);
  await expect(page.locator('.portrait picture')).toHaveCSS('clip-path', 'none');
  expect(await flightState(page)).toBe('none');
  await motion(page).click();
  await expect.poll(() => flightState(page)).toBe('running');
  await motion(page).click();
  await expect.poll(() => flightState(page)).toBe('paused');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(() => flightState(page)).toBe('running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => flightState(page)).toBe('paused');
});

test('a delayed image gets its own reveal after the text is readable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const { promise: pending, resolve: holdImage } = Promise.withResolvers();
  await page.route('**/assets/parents*.webp', route => holdImage(route));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const route = await pending;
  await expect(page.locator('.hero .start-check')).toHaveCSS('opacity', '1');
  await expect(page.locator('.portrait picture')).toHaveCSS('clip-path', 'none');
  await route.continue();
  await expect(page.locator('.portrait picture')).not.toHaveCSS('clip-path', 'none');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portrait picture')).toHaveCSS('clip-path', 'none');
});

test('a browser without web animations still shows the photo, title and check', async ({ page }) => {
  await page.addInitScript(() => { Element.prototype.animate = undefined; });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'World Parents’ Health Day' })).toBeVisible();
  await expect(page.locator('.portrait img')).toBeVisible();
  await expect(page.locator('.hero .start-check')).toHaveCSS('opacity', '1');
  await expect(page.locator('.motion-controls')).toBeHidden();
  await page.locator('.hero .start-check').click();
  await expect(page.locator('#begin')).toBeVisible();
});
