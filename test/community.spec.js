import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('country selection and one contribution per browser, using the local database', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/count');
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(violations.map(v => v.id)).toEqual([]);
  await page.getByLabel('Country', { exact: true }).selectOption('IN');
  await page.locator('#relationship').selectOption('grandparent');
  await expect(page.locator('button[value="visit"]')).toBeEnabled();
  // A real person needs time to choose a country. Respect the server's minimum form age.
  await page.waitForTimeout(1650);
  const [response] = await Promise.all([
    page.waitForResponse(response => response.request().method() === 'POST'),
    page.locator('button[value=visit]').click(),
  ]);
  expect(response.status()).toBe(200);
  await expect(page.locator('main')).toContainText('Your entry has been counted.');
  await page.getByRole('button', { name: 'Get the sharing card' }).click();
  await expect(page.locator('#share-day')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('/count');
  await expect(page.locator('button[value=visit]')).toHaveCount(0);
  await page.goto('/');
  await page.locator('#world-count .country-rows summary').first().click();
  await expect(page.locator('th[scope=row]').first()).toHaveText('India');
});

test('groups give permission and wait for review before publication', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/join');
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
  const permission = page.locator('#send input[name="permission"]');
  await expect(permission).not.toBeChecked();
  await page.locator('#name').fill('Local test class');
  await page.locator('#type').selectOption('school');
  await page.locator('#town').fill('Goa');
  await page.locator('#country').selectOption('IN');
  await page.locator('#activity').fill('Each student took a checklist home.');
  await page.locator('#number').fill('30');
  await page.locator('#send button[type=submit]').click();
  await expect(permission).toBeFocused();
  await permission.check();
  await page.waitForTimeout(1650);
  await page.locator('#send button[type=submit]').click();
  await expect(page.locator('#send')).toContainText('Sent for review');
  await expect(page.locator('#posts')).not.toContainText('Local test class');
  await page.goto('/join');
  await expect(page.locator('#posts')).not.toContainText('Local test class');
});
