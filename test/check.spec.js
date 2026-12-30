import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import ICAL from 'ical.js';
import { readFile } from 'node:fs/promises';

const noOverflow = async page => {
  const widths = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(widths[0]).toBeLessThanOrEqual(widths[1]);
};
const accessible = async page => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
};
const oneSheet = async (page, info, name) => {
  // Playwright's PDF engine is Chromium-only. Check the print layout in the
  // other engines too, including the tables built at print time.
  if (page.context().browser().browserType().name() !== 'chromium') {
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await page.emulateMedia({ media: 'print' });
    const selector = name === 'medicine-list' ? '.meds-paper' : name.endsWith('summary') ? '.summary-paper' : '.sheet';
    await expect(page.locator(selector)).toBeVisible();
    await expect(page.locator('.nav-shell')).not.toBeVisible();
    if (selector !== '.sheet') await expect(page.locator(selector + ' tbody tr').first()).toBeVisible();
    await page.emulateMedia({ media: 'screen' });
    return;
  }
  const data = await page.pdf({ format: 'A4', preferCSSPageSize: true, path: info.outputPath(name + '.pdf') });
  expect(data.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
};

test('eight questions, notes, medicines, edit, sharing consent, calendar and clearing work offline', async ({ page, context, browserName }, info) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.setViewportSize({ width: 390, height: 844 });
  const requests = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/check');
  await page.evaluate(() => document.fonts.ready);
  page.on('request', request => requests.push([request.method(), request.url(), request.postData()]));
  await context.setOffline(true);
  await expect(page.locator('#before .urgent li')).toHaveCount(6);
  await expect(page.locator('#before .urgent')).toContainText('112');
  await page.locator('#begin').click();
  const sentinel = 'Private test entry <b>plain text</b>';
  for (let i = 0; i < 8; i++) {
    await expect(page.locator('.question:visible')).toHaveCount(1);
    await expect(page.locator('#position')).toHaveText('Question ' + (i + 1) + ' of 8');
    await page.locator('.urgent-trigger').click();
    await expect(page.locator('#hospital')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('#notes-' + i).fill(sentinel + i);
    if (i === 5) {
      await page.locator('.question [data-medicines]').click();
      for (const [idx, value] of ['Test medicine','amount','time','purpose'].entries()) {
        await page.locator('.med-row input').nth(idx).fill(value);
      }
      await page.locator('#add-med').click();
      await expect(page.locator('.med-row')).toHaveCount(2);
      await page.locator('[data-remove]').last().click();
      await oneSheet(page, info, 'medicine-list');
      await page.locator('[data-return]').last().click();
    }
    await noOverflow(page);
    await page.locator('[data-answer]').nth(i % 3).click();
  }
  await expect(page.locator('#review > div')).toHaveCount(8);
  await expect(page.locator('#review b')).toHaveCount(0);
  await expect(page.locator('#due li')).toHaveText(['Food and weight','Eyes and ears','Mood']);
  await page.getByRole('button', { name: 'Edit Blood pressure' }).click();
  await page.locator('[data-answer=due]').click();
  await expect(page.locator('#due li')).toHaveCount(4);
  await page.locator('#calendar').click();
  await expect(page.locator('#january')).toBeFocused();
  await page.locator('#january').selectOption({ index: 31 });
  await page.locator('#plan-note').fill('Private appointment notes');
  await oneSheet(page, info, 'summary');
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#calendar').click()]);
  const calendar = await readFile(await file.path(), 'utf8');
  expect(calendar).not.toMatch(/Private appointment|medicine|health|pressure|entry/i);
  const component = new ICAL.Component(ICAL.parse(calendar)).getFirstSubcomponent('vevent');
  const event = new ICAL.Event(component);
  expect(event.summary).toBe('Time together');
  expect(event.startDate.isDate).toBe(true);
  expect(event.startDate.toString()).toBe(await page.locator('#january').inputValue());
  expect(event.endDate.toString()).toMatch(/-02-01$/);
  await page.locator('[data-dialog=consent]').click();
  await expect(page.locator('#consent')).toContainText('private health details');
  await page.locator('#consent [data-close]').last().click();
  await page.locator('#copy').click();
  if (browserName === 'chromium') {
    await expect(page.locator('#summary-status')).toContainText('copied');
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain(sentinel);
    expect(copied).toContain('Test medicine');
  } else {
    await expect(page.locator('#summary-status').filter({ hasText: 'copied' }).or(page.locator('#manual-copy[open]'))).toBeVisible();
    if (await page.locator('#manual-copy').isVisible()) {
      expect(await page.locator('#manual-text').inputValue()).toContain(sentinel);
      await page.keyboard.press('Escape');
    }
  }
  await noOverflow(page);
  await page.locator('[data-dialog=erase]').click();
  await page.locator('#confirm-erase').click();
  await expect(page.locator('#before')).toBeVisible();
  await expect(page.locator('#january')).toHaveValue('');
  expect(await page.locator('textarea').evaluateAll(list => list.every(el => !el.value))).toBeTruthy();
  expect(await page.locator('body').innerText()).not.toContain('Test medicine');
  expect(await page.content()).not.toContain(sentinel);
  expect(await page.evaluate(() => [localStorage.length,sessionStorage.length])).toEqual([0,0]);
  expect(requests.filter(r => !r[1].startsWith('blob:'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('home, emergency screen and questions work with keyboard and assistive technology', async ({ page }, info) => {
  await page.goto('/');
  await accessible(page);
  await oneSheet(page, info, 'checklist');
  await page.locator('.hero .start-check').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#before')).toBeVisible();
  await accessible(page);
  await page.locator('#begin').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.question:visible h1')).toBeFocused();
  await accessible(page);
  for (let i = 0; i < 8; i++) {
    await page.locator('#notes-' + i).fill('W'.repeat(150));
    await page.locator('[data-answer=due]').focus();
    await page.keyboard.press('Enter');
  }
  await page.locator('#plan-note').fill('W'.repeat(180));
  await oneSheet(page, info, 'long-summary');
  await accessible(page);
});

test('mobile navigation can close and share card is portable', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.locator('.menu-control').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#nav')).toBeVisible();
  await expect(page.locator('#nav a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#nav')).toBeHidden();
  await expect(page.locator('.menu-control')).toBeFocused();
  await page.locator('.share-trigger').click();
  await expect(page.locator('#share-day')).toBeVisible();
  await expect(page.locator('#share-day .networks a')).toHaveCount(3);
  const [file] = await Promise.all([page.waitForEvent('download'),page.locator('[data-download-card]').click()]);
  expect(file.suggestedFilename()).toBe('world-parents-health-day.png');
  const png = await readFile(await file.path());
  expect(png.readUint32BE(16)).toBe(1200);
  expect(png.readUint32BE(20)).toBe(706);
});

test('content reflows on small phones and with 200% text', async ({ page }) => {
  for (const path of ['/', '/check', '/privacy', '/count', '/join', '/join/clinic', '/join/student']) {
    for (const [width, scale] of [[320,1],[390,1],[768,1],[320,2],[390,2],[640,2],[1024,2],[1366,1]]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      await page.evaluate(factor => { document.documentElement.style.fontSize = factor * 100 + '%'; }, scale);
      await page.evaluate(() => document.fonts.ready);
      await noOverflow(page);
    }
  }
});

test('each group sheet is accessible and prints on one A4 page', async ({ page }, info) => {
  for (const kind of ['student', 'clinic', 'workplace']) {
    await page.goto('/join/' + kind);
    await page.evaluate(() => document.fonts.ready);
    await accessible(page);
    await oneSheet(page, info, kind);
  }
});

test('private sharing requires confirmation and clears on reload', async ({ page }) => {
  await page.addInitScript(() => {
    // Intercept the share sheet entirely. No application or recipient is contacted.
    window.shareCalls = [];
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async ({ text }) => { window.shareCalls.push(text); },
    });
  });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/check');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const requests = [];
  const record = request => requests.push(request.url());
  page.on('request', record);
  await page.locator('#begin').click();
  await page.locator('#notes-0').fill('Only after permission');
  for (let i = 0; i < 8; i++) {
    await noOverflow(page);
    await page.locator('[data-answer=skip]').click();
  }
  await noOverflow(page);
  const share = page.locator('[data-dialog=consent]');
  await share.click();
  await expect(page.locator('#consent')).toContainText('private health details');
  await noOverflow(page);
  await page.getByRole('button', { name: 'Cancel' }).click();
  expect(await page.evaluate(() => window.shareCalls)).toEqual([]);
  await share.click();
  await page.locator('#confirm-share').click();
  await expect(page.locator('#consent')).not.toBeVisible();
  expect(await page.evaluate(() => window.shareCalls)).toEqual([expect.stringContaining('Only after permission')]);
  expect(requests).toEqual([]);
  page.off('request', record);
  await page.reload();
  await expect(page.locator('#before')).toBeVisible();
  await expect(page.locator('#notes-0')).toHaveValue('');
});
