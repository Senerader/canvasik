import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const storageKey = 'canvasik:last-document';
const fixturePath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../fixtures/icon.svg');

interface SavedCanvasObject {
  id: string;
  type: 'image' | 'text';
  text?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  mimeType?: string;
}

interface SavedCanvasDocument {
  width: number;
  height: number;
  backgroundMode: 'white' | 'color' | 'transparent';
  backgroundColor: string;
  objects: SavedCanvasObject[];
  selectedObjectId: string | null;
}

const getSavedDocument = async (page: Page): Promise<SavedCanvasDocument | null> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as SavedCanvasDocument | null, storageKey);

const waitForSavedDocument = async (
  page: Page,
  predicate: (document: SavedCanvasDocument) => boolean,
): Promise<SavedCanvasDocument> => {
  const started = Date.now();
  while (Date.now() - started < 5_000) {
    const document = await getSavedDocument(page);
    if (document && predicate(document)) return document;
    await page.waitForTimeout(100);
  }
  throw new Error('Timed out waiting for saved document state');
};

const canvasScreenPoint = async (page: Page, x: number, y: number) => {
  const box = await page.locator('canvas').first().boundingBox();
  if (!box) throw new Error('Canvas bounding box not available');
  return { x: box.x + x, y: box.y + y };
};

const findCanvasikText = (document: SavedCanvasDocument) => {
  const text = document.objects.find((object) => object.type === 'text' && object.text === 'Canvasik');
  if (!text) throw new Error('Canvasik text object not found');
  return text;
};

test('creates a canvas, adds SVG and text, and reaches export controls', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /1:1/i }).click();

  await expect(page.getByLabel('Canvas workspace')).toBeVisible();

  const chooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Image' }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles(fixturePath);

  await page.locator('canvas').first().click({ position: { x: 260, y: 260 } });
  await page.getByLabel('Text input').fill('Hello');
  await page.keyboard.press('Enter');

  await expect(page.getByRole('button', { name: 'PNG' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy' })).toBeVisible();
});

test('resizes and rotates a selected text object', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /1:1/i }).click();

  await page.locator('canvas').first().click({ position: { x: 100, y: 100 } });
  await page.getByLabel('Text input').fill('Canvasik');
  await page.keyboard.press('Enter');

  let document = await waitForSavedDocument(page, (next) =>
    next.objects.some((object) => object.type === 'text' && object.text === 'Canvasik'),
  );
  let text = findCanvasikText(document);

  const resizeAnchor = await canvasScreenPoint(page, text.x + text.width, text.y + text.height);
  await page.mouse.move(resizeAnchor.x, resizeAnchor.y);
  await page.mouse.down();
  await page.mouse.move(resizeAnchor.x + 55, resizeAnchor.y + 25, { steps: 8 });
  await page.mouse.up();

  document = await waitForSavedDocument(page, (next) => {
    const resized = next.objects.find((object) => object.type === 'text' && object.text === 'Canvasik');
    return resized && (resized.width > text.width + 20 || resized.height > text.height + 10);
  });
  text = findCanvasikText(document);
  const previousRotation = text.rotation;

  const rotateAnchor = await canvasScreenPoint(page, text.x + text.width / 2, Math.max(8, text.y - 50));
  await page.mouse.move(rotateAnchor.x, rotateAnchor.y);
  await page.mouse.down();
  await page.mouse.move(rotateAnchor.x + 85, rotateAnchor.y - 20, { steps: 10 });
  await page.mouse.up();

  await waitForSavedDocument(page, (next) => {
    const rotated = next.objects.find((object) => object.type === 'text' && object.text === 'Canvasik');
    return rotated && Math.abs(rotated.rotation - previousRotation) > 1;
  });
});
