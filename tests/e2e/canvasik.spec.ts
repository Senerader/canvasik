import { expect, test } from '@playwright/test';
import path from 'node:path';

test('creates a canvas, adds SVG and text, and reaches export controls', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /1:1/i }).click();

  await expect(page.getByLabel('Canvas workspace')).toBeVisible();

  const chooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Image' }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles(path.resolve('tests/fixtures/icon.svg'));

  await page.locator('canvas').first().click({ position: { x: 260, y: 260 } });
  await page.getByLabel('Text input').fill('Hello');
  await page.keyboard.press('Enter');

  await expect(page.getByRole('button', { name: 'PNG' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy' })).toBeVisible();
});
