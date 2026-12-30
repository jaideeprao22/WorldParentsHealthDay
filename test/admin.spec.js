import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { createTestSite } from './support.js';
import { temporaryDatabase } from '../scripts/temporary-db.js';
import { LAUNCH } from '../server/time.js';

async function checkLayout(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
  for (const [width, percent] of [[320,200],[640,200],[320,100],[390,100]]) {
    await page.setViewportSize({ width, height: 820 });
    await page.evaluate(size => { document.documentElement.style.fontSize = size + '%'; }, percent);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
}

test('owner preview, publish switch, moderation, CSV and deletion work in a mobile browser', async ({ page, browser }) => {
  // Isolated, short-lived credentials and PostgreSQL. No access to production.
  const { pg, send } = await temporaryDatabase();
  const site = await createTestSite({ start: LAUNCH - 60000, query: send, https: true });
  const visitor = await browser.newPage({ ignoreHTTPSErrors: true });
  const button = name => page.getByRole('button', { name, exact: true });
  try {
    await page.goto(site.url + '/admin');
    await checkLayout(page);
    await page.getByLabel('Password').fill(site.password);
    await button('Sign in').click();
    await expect(page.getByRole('heading', { name: 'Site admin' })).toBeVisible();
    const toggle = page.getByRole('switch', { name: 'Zenodo record is live' });
    await expect(toggle).not.toBeChecked();
    await page.getByRole('link', { name: 'Private preview', exact: true }).click();
    await expect(page.locator('#hero-title')).toBeVisible();
    await expect(page.locator('.citation-label a')).toHaveCount(0);
    await visitor.goto(site.url + '/');
    await expect(visitor.locator('.open-date')).toContainText('31 December 2026');
    await page.goto(site.url + '/count');
    await expect(page.locator('button[value="visit"]')).toBeDisabled();
    await page.goto(site.url + '/join');
    await expect(page.locator('#send button[type="submit"]')).toBeDisabled();

    site.setTime(LAUNCH);
    await send({ operation: 'insert', table: 'wphd_groups', data: {
      campaign: 2026, group_name: 'Class for testing', group_type: 'school', town: 'Test town',
      country: 'IN', activity: 'We printed a checklist.', participants: 12, permission: true, submission_code: 'test',
    } });
    await send({ operation: 'insert', table: 'wphd_counts', data: {
      campaign: 2026, country: 'IN', kind: 'visit', visitor_code: 'test',
    } });
    const publicPosts = async () => {
      await visitor.goto(site.url + '/join');
      return visitor.locator('#posts').innerText();
    };
    expect(await publicPosts()).not.toContain('Class for testing');
    await page.goto(site.url + '/admin');
    await checkLayout(page);
    await toggle.check();
    await button('Save setting').click();
    await expect(toggle).toBeChecked();
    await visitor.goto(site.url + '/');
    await expect(visitor.locator('.citation-label a')).toHaveAttribute('href', 'https://doi.org/10.5281/zenodo.25782038');
    await toggle.uncheck();
    await button('Save setting').click();
    await expect(toggle).not.toBeChecked();

    await page.getByText('Correct the post', { exact: true }).click();
    await page.getByLabel('Name of the group').fill('Corrected class');
    await button('Save corrections').click();
    await expect(page.locator('#posts')).toContainText('Corrected class');
    for (const action of ['Approve','Hide','Restore']) {
      await button(action).click();
      await expect(page.getByRole('status')).toHaveText('Group post updated.');
      expect((await publicPosts()).includes('Corrected class')).toBe(action !== 'Hide');
    }
    const [file] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('link', { name: 'Download all as CSV' }).click(),
    ]);
    const csv = await readFile(await file.path(), 'utf8');
    expect(csv).toContain('"Corrected class"');
    expect(csv).toContain('"count"');
    expect(csv).not.toMatch(/visitor_code|submission_code|bucket|wphd_limits/);
    for (const [area, noun] of [['#posts','post'], ['#entries','count']]) {
      await page.locator(area + ' .remove summary').click();
      await page.getByLabel('Permanently delete this ' + noun).check();
      await button('Delete ' + noun).click();
      await expect(page.locator(area + ' .remove')).toHaveCount(0);
    }
    expect((await pg.query('SELECT * FROM wphd_groups')).rows).toHaveLength(0);
    expect((await pg.query('SELECT * FROM wphd_counts')).rows).toHaveLength(0);
    await button('Sign out').click();
    await expect(page.getByLabel('Password')).toBeVisible();
    await page.goto(site.url + '/admin');
    await expect(page.getByLabel('Password')).toBeVisible();
  } finally {
    await visitor.close();
    site.close();
    await pg.close();
  }
});

test('a visitor with a page already open sees the launch without refreshing', async ({ page }) => {
  const site = await createTestSite({ start: LAUNCH - 2400, https: true });
  try {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(site.url + '/check');
    await expect(page.locator('.open-date')).toContainText('Opens on 31 December 2026');
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
    site.setTime(LAUNCH);
    await expect(page.locator('#begin')).toBeVisible({ timeout: 8500 });
    await expect(page.locator('meta[name=robots]')).toHaveCount(0);
    await expect(page.locator('.open-date')).toHaveCount(0);
  } finally {
    site.close();
  }
});
