# Canvasik Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first version of Canvasik: a client-only browser image composer for placing images, adding text by canvas click, resizing the canvas, autosaving the last document, and exporting/copying PNG output.

**Architecture:** Use a Vite React TypeScript app with a small pure document domain, a Zustand-backed editor store, React-Konva for canvas rendering/transforms, and browser-local persistence/export helpers. Keep state operations testable outside React and keep Konva-specific code inside editor components.

**Tech Stack:** Node 24, npm 11, Vite, React, TypeScript, Vitest, Testing Library, Playwright, Konva, React-Konva, Zustand.

---

## Source Spec

- `docs/superpowers/specs/2026-05-06-canvasik-design.md`

## File Structure

Create this application structure:

- `package.json` - npm scripts and dependencies.
- `vite.config.ts` - Vite and Vitest configuration.
- `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` - TypeScript project configuration.
- `index.html` - Vite entry HTML.
- `playwright.config.ts` - browser smoke configuration.
- `src/main.tsx` - React root mount.
- `src/App.tsx` - top-level app shell.
- `src/styles.css` - global UI and editor layout styles.
- `src/test/setup.ts` - Vitest DOM setup.
- `src/domain/presets.ts` - fixed canvas presets.
- `src/domain/document.ts` - document types and pure document operations.
- `src/domain/document.test.ts` - pure document operation tests.
- `src/features/images/imageImport.ts` - accepted MIME types, image decode, scaling, and data URL import helpers.
- `src/features/images/imageImport.test.ts` - image import unit tests.
- `src/features/persistence/persistence.ts` - autosave load/save/clear helpers.
- `src/features/persistence/persistence.test.ts` - persistence unit tests.
- `src/features/export/exportCanvas.ts` - stage-to-PNG, download, clipboard copy helpers.
- `src/features/export/exportCanvas.test.ts` - export helper tests with mocked stage and clipboard.
- `src/state/canvasStore.ts` - Zustand editor store wrapping domain operations.
- `src/components/PresetPicker.tsx` - startup preset selection.
- `src/components/EditorShell.tsx` - editor layout, toolbars, import/export orchestration, error display.
- `src/components/CanvasStage.tsx` - React-Konva stage, object rendering, background, text creation routing.
- `src/components/SelectionTransformer.tsx` - Konva Transformer binding and transform commits.
- `src/components/InlineTextEditor.tsx` - HTML textarea overlay for click-to-create text.
- `src/components/CanvasResizeHandles.tsx` - canvas edge/corner resize handles.
- `src/components/Toolbar.tsx` - floating controls for file import, background, text size/color, order, delete, export.
- `tests/fixtures/icon.svg` - tiny SVG fixture for browser checks.
- `tests/e2e/canvasik.spec.ts` - Playwright smoke test.

Keep files focused. Avoid placing document operations, Konva rendering, persistence, and export behavior in one large component.

## Task 1: Scaffold The React App And Test Harness

**Files:**

- Create: `package.json`
- Create: `index.html`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.app.json`
- Create: `tsconfig.node.json`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/styles.css`
- Create: `src/test/setup.ts`

- [ ] **Step 1: Create the Vite React TypeScript scaffold**

Run:

```bash
npm create vite@latest . -- --template react-ts
```

Expected:

```text
Done. Now run:
  npm install
  npm run dev
```

- [ ] **Step 2: Install runtime and test dependencies**

Run:

```bash
npm install
npm install konva react-konva zustand
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @playwright/test
```

Expected:

```text
added
```

- [ ] **Step 3: Replace `package.json` scripts**

Ensure `package.json` has these scripts:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "e2e": "playwright test",
    "preview": "vite preview"
  }
}
```

- [ ] **Step 4: Configure Vitest in `vite.config.ts`**

Use this structure:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
});
```

- [ ] **Step 5: Create `src/test/setup.ts`**

```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 6: Replace starter app with a neutral shell**

`src/App.tsx`:

```tsx
import './styles.css';

export default function App() {
  return (
    <main className="app-shell">
      <h1>Canvasik</h1>
    </main>
  );
}
```

`src/styles.css`:

```css
:root {
  color: #171717;
  background: #f4f5f7;
  font-family: Inter, Roboto, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
}

* {
  box-sizing: border-box;
}

html,
body,
#root {
  min-height: 100%;
}

body {
  margin: 0;
}

button,
input,
textarea,
select {
  font: inherit;
}

.app-shell {
  min-height: 100vh;
}
```

- [ ] **Step 7: Verify scaffold**

Run:

```bash
npm run build
npm test
```

Expected:

```text
✓ built
No test files found
```

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json src
git commit -m "chore: scaffold Canvasik app"
```

## Task 2: Add Presets And Pure Document Domain

**Files:**

- Create: `src/domain/presets.ts`
- Create: `src/domain/document.ts`
- Create: `src/domain/document.test.ts`

- [ ] **Step 1: Write failing document tests**

`src/domain/document.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  addImageObject,
  addTextObject,
  bringForward,
  createDocument,
  deleteObject,
  resizeCanvas,
  sendBackward,
  updateObject,
} from './document';
import { CANVAS_PRESETS } from './presets';

describe('canvas document domain', () => {
  it('creates a document from a preset', () => {
    const doc = createDocument(CANVAS_PRESETS.square);

    expect(doc.width).toBe(1080);
    expect(doc.height).toBe(1080);
    expect(doc.backgroundMode).toBe('white');
    expect(doc.objects).toEqual([]);
  });

  it('adds image and text objects in z-order', () => {
    let doc = createDocument(CANVAS_PRESETS.square);
    doc = addImageObject(doc, {
      src: 'data:image/png;base64,abc',
      x: 10,
      y: 20,
      width: 200,
      height: 100,
    });
    doc = addTextObject(doc, {
      text: 'Hello',
      x: 40,
      y: 50,
      fontSize: 48,
      fill: '#111111',
    });

    expect(doc.objects).toHaveLength(2);
    expect(doc.objects[0]).toMatchObject({ type: 'image', zIndex: 0 });
    expect(doc.objects[1]).toMatchObject({ type: 'text', zIndex: 1 });
    expect(doc.selectedObjectId).toBe(doc.objects[1].id);
  });

  it('updates, reorders, deletes, and resizes', () => {
    let doc = createDocument(CANVAS_PRESETS.square);
    doc = addTextObject(doc, { text: 'A', x: 0, y: 0, fontSize: 32, fill: '#000000' });
    doc = addTextObject(doc, { text: 'B', x: 10, y: 10, fontSize: 32, fill: '#000000' });
    const firstId = doc.objects[0].id;
    const secondId = doc.objects[1].id;

    doc = sendBackward(doc, secondId);
    expect(doc.objects.map((object) => object.id)).toEqual([secondId, firstId]);
    expect(doc.objects.map((object) => object.zIndex)).toEqual([0, 1]);

    doc = bringForward(doc, secondId);
    expect(doc.objects.map((object) => object.id)).toEqual([firstId, secondId]);

    doc = updateObject(doc, secondId, { x: 100, rotation: 15 });
    expect(doc.objects.find((object) => object.id === secondId)).toMatchObject({ x: 100, rotation: 15 });

    doc = resizeCanvas(doc, 1440, 1080);
    expect(doc).toMatchObject({ width: 1440, height: 1080 });

    doc = deleteObject(doc, secondId);
    expect(doc.objects.map((object) => object.id)).toEqual([firstId]);
    expect(doc.selectedObjectId).toBeNull();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run:

```bash
npm test -- src/domain/document.test.ts
```

Expected:

```text
FAIL
Cannot find module './document'
```

- [ ] **Step 3: Create `src/domain/presets.ts`**

```ts
export type CanvasPresetKey = 'story' | 'square' | 'portrait' | 'landscape' | 'widescreen';

export interface CanvasPreset {
  key: CanvasPresetKey;
  label: string;
  ratio: string;
  width: number;
  height: number;
}

export const CANVAS_PRESETS: Record<CanvasPresetKey, CanvasPreset> = {
  story: { key: 'story', label: '9:16', ratio: '9:16', width: 1080, height: 1920 },
  square: { key: 'square', label: '1:1', ratio: '1:1', width: 1080, height: 1080 },
  portrait: { key: 'portrait', label: '3:4', ratio: '3:4', width: 1080, height: 1440 },
  landscape: { key: 'landscape', label: '4:3', ratio: '4:3', width: 1440, height: 1080 },
  widescreen: { key: 'widescreen', label: '16:9', ratio: '16:9', width: 1920, height: 1080 },
};

export const PRESET_LIST = Object.values(CANVAS_PRESETS);
```

- [ ] **Step 4: Create `src/domain/document.ts`**

```ts
import type { CanvasPreset } from './presets';

export type BackgroundMode = 'white' | 'color' | 'transparent';

export interface BaseCanvasObject {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
}

export interface ImageObject extends BaseCanvasObject {
  type: 'image';
  src: string;
  mimeType?: string;
}

export interface TextObject extends BaseCanvasObject {
  type: 'text';
  text: string;
  fontSize: number;
  fill: string;
}

export type CanvasObject = ImageObject | TextObject;

export type CanvasObjectPatch = Partial<{
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  src: string;
  mimeType: string;
  text: string;
  fontSize: number;
  fill: string;
}>;

export interface CanvasDocument {
  width: number;
  height: number;
  backgroundMode: BackgroundMode;
  backgroundColor: string;
  objects: CanvasObject[];
  selectedObjectId: string | null;
}

export interface AddImageInput {
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  mimeType?: string;
}

export interface AddTextInput {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  fill: string;
}

const createId = () => globalThis.crypto?.randomUUID?.() ?? `object-${Date.now()}-${Math.random()}`;

const normalizeZ = (objects: CanvasObject[]): CanvasObject[] =>
  objects.map((object, index) => ({ ...object, zIndex: index }));

const nextZ = (doc: CanvasDocument) => doc.objects.length;

export function createDocument(preset: CanvasPreset): CanvasDocument {
  return {
    width: preset.width,
    height: preset.height,
    backgroundMode: 'white',
    backgroundColor: '#ffffff',
    objects: [],
    selectedObjectId: null,
  };
}

export function addImageObject(doc: CanvasDocument, input: AddImageInput): CanvasDocument {
  const object: ImageObject = {
    id: createId(),
    type: 'image',
    src: input.src,
    mimeType: input.mimeType,
    x: input.x,
    y: input.y,
    width: input.width,
    height: input.height,
    rotation: 0,
    zIndex: nextZ(doc),
  };

  return { ...doc, objects: [...doc.objects, object], selectedObjectId: object.id };
}

export function addTextObject(doc: CanvasDocument, input: AddTextInput): CanvasDocument {
  const object: TextObject = {
    id: createId(),
    type: 'text',
    text: input.text,
    x: input.x,
    y: input.y,
    width: Math.max(input.text.length * input.fontSize * 0.6, input.fontSize * 2),
    height: input.fontSize * 1.3,
    fontSize: input.fontSize,
    fill: input.fill,
    rotation: 0,
    zIndex: nextZ(doc),
  };

  return { ...doc, objects: [...doc.objects, object], selectedObjectId: object.id };
}

export function updateObject(
  doc: CanvasDocument,
  id: string,
  patch: CanvasObjectPatch,
): CanvasDocument {
  return {
    ...doc,
    objects: doc.objects.map((object) => (object.id === id ? ({ ...object, ...patch } as CanvasObject) : object)),
  };
}

export function deleteObject(doc: CanvasDocument, id: string): CanvasDocument {
  return {
    ...doc,
    objects: normalizeZ(doc.objects.filter((object) => object.id !== id)),
    selectedObjectId: doc.selectedObjectId === id ? null : doc.selectedObjectId,
  };
}

export function selectObject(doc: CanvasDocument, id: string | null): CanvasDocument {
  return { ...doc, selectedObjectId: id };
}

export function bringForward(doc: CanvasDocument, id: string): CanvasDocument {
  const index = doc.objects.findIndex((object) => object.id === id);
  if (index < 0 || index === doc.objects.length - 1) return doc;
  const next = [...doc.objects];
  [next[index], next[index + 1]] = [next[index + 1], next[index]];
  return { ...doc, objects: normalizeZ(next), selectedObjectId: id };
}

export function sendBackward(doc: CanvasDocument, id: string): CanvasDocument {
  const index = doc.objects.findIndex((object) => object.id === id);
  if (index <= 0) return doc;
  const next = [...doc.objects];
  [next[index - 1], next[index]] = [next[index], next[index - 1]];
  return { ...doc, objects: normalizeZ(next), selectedObjectId: id };
}

export function resizeCanvas(doc: CanvasDocument, width: number, height: number): CanvasDocument {
  return {
    ...doc,
    width: Math.max(64, Math.round(width)),
    height: Math.max(64, Math.round(height)),
  };
}

export function setBackground(
  doc: CanvasDocument,
  backgroundMode: BackgroundMode,
  backgroundColor = doc.backgroundColor,
): CanvasDocument {
  return { ...doc, backgroundMode, backgroundColor };
}
```

- [ ] **Step 5: Run tests**

Run:

```bash
npm test -- src/domain/document.test.ts
```

Expected:

```text
PASS src/domain/document.test.ts
```

- [ ] **Step 6: Commit**

```bash
git add src/domain
git commit -m "feat: add canvas document domain"
```

## Task 3: Add Image Import Utilities

**Files:**

- Create: `src/features/images/imageImport.ts`
- Create: `src/features/images/imageImport.test.ts`

- [ ] **Step 1: Write failing image import tests**

`src/features/images/imageImport.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest';
import { fitWithinCanvas, getSupportedImageType, isSupportedImageFile } from './imageImport';

describe('image import helpers', () => {
  it.each([
    ['image/png', true],
    ['image/jpeg', true],
    ['image/webp', true],
    ['image/gif', true],
    ['image/svg+xml', true],
    ['application/pdf', false],
    ['video/mp4', false],
  ])('checks supported type %s', (type, supported) => {
    const file = new File(['x'], `asset.${type.split('/')[1]}`, { type });
    expect(isSupportedImageFile(file)).toBe(supported);
  });

  it('falls back from missing MIME to extension', () => {
    const svg = new File(['<svg></svg>'], 'icon.svg', { type: '' });
    expect(getSupportedImageType(svg)).toBe('image/svg+xml');
  });

  it('fits oversized media within canvas bounds', () => {
    expect(fitWithinCanvas({ width: 4000, height: 2000 }, { width: 1000, height: 1000 })).toEqual({
      width: 1000,
      height: 500,
    });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run:

```bash
npm test -- src/features/images/imageImport.test.ts
```

Expected:

```text
FAIL
Cannot find module './imageImport'
```

- [ ] **Step 3: Create `src/features/images/imageImport.ts`**

```ts
export const SUPPORTED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']);

const EXTENSION_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
};

export interface Size {
  width: number;
  height: number;
}

export interface ImportedImage {
  src: string;
  mimeType: string;
  width: number;
  height: number;
}

export function getSupportedImageType(file: File): string | null {
  if (SUPPORTED_IMAGE_TYPES.has(file.type)) return file.type;
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension) return null;
  return EXTENSION_TYPES[extension] ?? null;
}

export function isSupportedImageFile(file: File): boolean {
  return getSupportedImageType(file) !== null;
}

export function fitWithinCanvas(image: Size, canvas: Size): Size {
  const scale = Math.min(1, canvas.width / image.width, canvas.height / image.height);
  return {
    width: Math.max(1, Math.round(image.width * scale)),
    height: Math.max(1, Math.round(image.height * scale)),
  };
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function decodeImage(src: string): Promise<Size> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth || image.width, height: image.naturalHeight || image.height });
    image.onerror = () => reject(new Error('Failed to decode image.'));
    image.src = src;
  });
}

export async function importImageFile(file: File, canvas: Size): Promise<ImportedImage> {
  const mimeType = getSupportedImageType(file);
  if (!mimeType) throw new Error('Unsupported image format.');

  const src = await fileToDataUrl(file);
  const naturalSize = await decodeImage(src);
  const fittedSize = fitWithinCanvas(naturalSize, canvas);

  return {
    src,
    mimeType,
    width: fittedSize.width,
    height: fittedSize.height,
  };
}
```

- [ ] **Step 4: Run tests**

Run:

```bash
npm test -- src/features/images/imageImport.test.ts
```

Expected:

```text
PASS src/features/images/imageImport.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add src/features/images
git commit -m "feat: add image import helpers"
```

## Task 4: Add Browser Persistence

**Files:**

- Create: `src/features/persistence/persistence.ts`
- Create: `src/features/persistence/persistence.test.ts`

- [ ] **Step 1: Write failing persistence tests**

`src/features/persistence/persistence.test.ts`:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { CANVAS_PRESETS } from '../../domain/presets';
import { createDocument } from '../../domain/document';
import { clearSavedDocument, loadSavedDocument, saveDocument } from './persistence';

describe('document persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves and loads the latest document', () => {
    const doc = createDocument(CANVAS_PRESETS.widescreen);

    saveDocument(doc);

    expect(loadSavedDocument()).toEqual(doc);
  });

  it('clears corrupt data and returns null', () => {
    localStorage.setItem('canvasik:last-document', '{broken');

    expect(loadSavedDocument()).toBeNull();
    expect(localStorage.getItem('canvasik:last-document')).toBeNull();
  });

  it('clears saved data', () => {
    saveDocument(createDocument(CANVAS_PRESETS.square));
    clearSavedDocument();

    expect(loadSavedDocument()).toBeNull();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run:

```bash
npm test -- src/features/persistence/persistence.test.ts
```

Expected:

```text
FAIL
Cannot find module './persistence'
```

- [ ] **Step 3: Create `src/features/persistence/persistence.ts`**

```ts
import type { CanvasDocument } from '../../domain/document';

const STORAGE_KEY = 'canvasik:last-document';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCanvasDocument(value: unknown): value is CanvasDocument {
  return (
    isRecord(value) &&
    typeof value.width === 'number' &&
    typeof value.height === 'number' &&
    Array.isArray(value.objects)
  );
}

export function saveDocument(doc: CanvasDocument): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
}

export function loadSavedDocument(): CanvasDocument | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!isCanvasDocument(parsed)) {
      clearSavedDocument();
      return null;
    }
    return parsed;
  } catch {
    clearSavedDocument();
    return null;
  }
}

export function clearSavedDocument(): void {
  localStorage.removeItem(STORAGE_KEY);
}
```

- [ ] **Step 4: Run tests**

Run:

```bash
npm test -- src/features/persistence/persistence.test.ts
```

Expected:

```text
PASS src/features/persistence/persistence.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add src/features/persistence
git commit -m "feat: add document autosave persistence"
```

## Task 5: Add Zustand Store

**Files:**

- Create: `src/state/canvasStore.ts`
- Create: `src/state/canvasStore.test.ts`

- [ ] **Step 1: Write failing store tests**

`src/state/canvasStore.test.ts`:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { CANVAS_PRESETS } from '../domain/presets';
import { useCanvasStore } from './canvasStore';

describe('canvas store', () => {
  beforeEach(() => {
    useCanvasStore.setState({ document: null, error: null });
  });

  it('starts from a preset and updates background', () => {
    useCanvasStore.getState().startFromPreset(CANVAS_PRESETS.portrait);
    useCanvasStore.getState().setBackground('transparent');

    expect(useCanvasStore.getState().document).toMatchObject({
      width: 1080,
      height: 1440,
      backgroundMode: 'transparent',
    });
  });

  it('adds text and deletes the selected object', () => {
    useCanvasStore.getState().startFromPreset(CANVAS_PRESETS.square);
    useCanvasStore.getState().addText({ text: 'Hi', x: 10, y: 20, fontSize: 40, fill: '#222222' });
    const selected = useCanvasStore.getState().document?.selectedObjectId;

    expect(selected).toBeTruthy();

    useCanvasStore.getState().deleteSelected();

    expect(useCanvasStore.getState().document?.objects).toEqual([]);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run:

```bash
npm test -- src/state/canvasStore.test.ts
```

Expected:

```text
FAIL
Cannot find module './canvasStore'
```

- [ ] **Step 3: Create `src/state/canvasStore.ts`**

```ts
import { create } from 'zustand';
import {
  addImageObject,
  addTextObject,
  bringForward,
  createDocument,
  deleteObject,
  resizeCanvas,
  selectObject,
  sendBackward,
  setBackground,
  updateObject,
  type AddImageInput,
  type AddTextInput,
  type BackgroundMode,
  type CanvasDocument,
  type CanvasObjectPatch,
} from '../domain/document';
import type { CanvasPreset } from '../domain/presets';
import { loadSavedDocument, saveDocument } from '../features/persistence/persistence';

interface CanvasStore {
  document: CanvasDocument | null;
  error: string | null;
  hydrate: () => void;
  startFromPreset: (preset: CanvasPreset) => void;
  setError: (error: string | null) => void;
  addImage: (input: AddImageInput) => void;
  addText: (input: AddTextInput) => void;
  updateSelected: (patch: CanvasObjectPatch) => void;
  select: (id: string | null) => void;
  deleteSelected: () => void;
  bringSelectedForward: () => void;
  sendSelectedBackward: () => void;
  resizeCanvas: (width: number, height: number) => void;
  setBackground: (mode: BackgroundMode, color?: string) => void;
}

function persist(doc: CanvasDocument | null): CanvasDocument | null {
  if (doc) saveDocument(doc);
  return doc;
}

function updateDoc(
  set: (partial: Partial<CanvasStore>) => void,
  get: () => CanvasStore,
  updater: (doc: CanvasDocument) => CanvasDocument,
): void {
  const doc = get().document;
  if (!doc) return;
  set({ document: persist(updater(doc)) });
}

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  document: null,
  error: null,
  hydrate: () => set({ document: loadSavedDocument() }),
  startFromPreset: (preset) => set({ document: persist(createDocument(preset)), error: null }),
  setError: (error) => set({ error }),
  addImage: (input) => updateDoc(set, get, (doc) => addImageObject(doc, input)),
  addText: (input) => updateDoc(set, get, (doc) => addTextObject(doc, input)),
  updateSelected: (patch) =>
    updateDoc(set, get, (doc) => (doc.selectedObjectId ? updateObject(doc, doc.selectedObjectId, patch) : doc)),
  select: (id) => updateDoc(set, get, (doc) => selectObject(doc, id)),
  deleteSelected: () =>
    updateDoc(set, get, (doc) => (doc.selectedObjectId ? deleteObject(doc, doc.selectedObjectId) : doc)),
  bringSelectedForward: () =>
    updateDoc(set, get, (doc) => (doc.selectedObjectId ? bringForward(doc, doc.selectedObjectId) : doc)),
  sendSelectedBackward: () =>
    updateDoc(set, get, (doc) => (doc.selectedObjectId ? sendBackward(doc, doc.selectedObjectId) : doc)),
  resizeCanvas: (width, height) => updateDoc(set, get, (doc) => resizeCanvas(doc, width, height)),
  setBackground: (mode, color) => updateDoc(set, get, (doc) => setBackground(doc, mode, color)),
}));
```

- [ ] **Step 4: Run tests**

Run:

```bash
npm test -- src/state/canvasStore.test.ts
```

Expected:

```text
PASS src/state/canvasStore.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add src/state
git commit -m "feat: add editor state store"
```

## Task 6: Build Preset Picker And Floating Editor Shell

**Files:**

- Modify: `src/App.tsx`
- Modify: `src/styles.css`
- Create: `src/components/PresetPicker.tsx`
- Create: `src/components/EditorShell.tsx`
- Create: `src/components/Toolbar.tsx`

- [ ] **Step 1: Write a failing app smoke test**

Create `src/App.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { useCanvasStore } from './state/canvasStore';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    useCanvasStore.setState({ document: null, error: null });
  });

  it('starts from a preset and shows the editor', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    expect(screen.getByLabelText('Canvas workspace')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /PNG/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
npm test -- src/App.test.tsx
```

Expected:

```text
FAIL
Unable to find an accessible element with the role "button" and name /1:1/i
```

- [ ] **Step 3: Implement `PresetPicker.tsx`**

```tsx
import { PRESET_LIST } from '../domain/presets';

interface PresetPickerProps {
  onSelect: (presetKey: (typeof PRESET_LIST)[number]) => void;
}

export function PresetPicker({ onSelect }: PresetPickerProps) {
  return (
    <section className="preset-screen" aria-label="Choose canvas preset">
      <div className="preset-grid">
        {PRESET_LIST.map((preset) => (
          <button key={preset.key} className="preset-button" type="button" onClick={() => onSelect(preset)}>
            <span>{preset.label}</span>
            <small>
              {preset.width} x {preset.height}
            </small>
          </button>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Implement `Toolbar.tsx`**

```tsx
interface ToolbarProps {
  hasSelection: boolean;
  onPickFile: () => void;
  onDownload: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
}

export function Toolbar({
  hasSelection,
  onPickFile,
  onDownload,
  onCopy,
  onDelete,
  onBringForward,
  onSendBackward,
}: ToolbarProps) {
  return (
    <>
      <div className="floating-toolbar top-toolbar">
        <button type="button" onClick={onPickFile}>Image</button>
        <button type="button" onClick={onCopy}>Copy</button>
        <button type="button" onClick={onDownload}>PNG</button>
      </div>

      {hasSelection ? (
        <div className="floating-toolbar selection-toolbar">
          <button type="button" onClick={onSendBackward}>Back</button>
          <button type="button" onClick={onBringForward}>Front</button>
          <button type="button" onClick={onDelete}>Delete</button>
        </div>
      ) : null}
    </>
  );
}
```

- [ ] **Step 5: Implement `EditorShell.tsx` with a temporary canvas preview**

```tsx
import { useRef } from 'react';
import { useCanvasStore } from '../state/canvasStore';
import { Toolbar } from './Toolbar';

export function EditorShell() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const document = useCanvasStore((state) => state.document);
  const error = useCanvasStore((state) => state.error);
  const deleteSelected = useCanvasStore((state) => state.deleteSelected);
  const bringSelectedForward = useCanvasStore((state) => state.bringSelectedForward);
  const sendSelectedBackward = useCanvasStore((state) => state.sendSelectedBackward);

  if (!document) return null;

  return (
    <section className="editor-shell" aria-label="Canvas workspace">
      <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" hidden />
      <Toolbar
        hasSelection={Boolean(document.selectedObjectId)}
        onPickFile={() => fileInputRef.current?.click()}
        onDownload={() => undefined}
        onCopy={() => undefined}
        onDelete={deleteSelected}
        onBringForward={bringSelectedForward}
        onSendBackward={sendSelectedBackward}
      />
      <div className="canvas-viewport">
        <div className="canvas-preview" style={{ aspectRatio: `${document.width} / ${document.height}` }} />
      </div>
      {error ? <p className="toast" role="alert">{error}</p> : null}
    </section>
  );
}
```

- [ ] **Step 6: Update `App.tsx`**

```tsx
import { useEffect } from 'react';
import './styles.css';
import { EditorShell } from './components/EditorShell';
import { PresetPicker } from './components/PresetPicker';
import { useCanvasStore } from './state/canvasStore';

export default function App() {
  const document = useCanvasStore((state) => state.document);
  const hydrate = useCanvasStore((state) => state.hydrate);
  const startFromPreset = useCanvasStore((state) => state.startFromPreset);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return <main className="app-shell">{document ? <EditorShell /> : <PresetPicker onSelect={startFromPreset} />}</main>;
}
```

- [ ] **Step 7: Add layout styles**

Append to `src/styles.css`:

```css
.preset-screen,
.editor-shell {
  min-height: 100vh;
}

.preset-screen {
  display: grid;
  place-items: center;
  padding: 32px;
}

.preset-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  width: min(860px, 100%);
}

.preset-button {
  min-height: 110px;
  border: 1px solid #d7dce4;
  border-radius: 8px;
  background: #ffffff;
  color: #171717;
  cursor: pointer;
}

.preset-button span {
  display: block;
  font-size: 24px;
  font-weight: 700;
}

.preset-button small {
  color: #667085;
}

.editor-shell {
  position: relative;
  overflow: hidden;
  background: #eef1f5;
}

.canvas-viewport {
  display: grid;
  min-height: 100vh;
  place-items: center;
  padding: 88px 32px 96px;
}

.canvas-preview {
  width: min(78vw, 880px);
  max-height: 76vh;
  background: #ffffff;
  border: 1px solid #cfd6e0;
  box-shadow: 0 18px 50px rgb(15 23 42 / 16%);
}

.floating-toolbar {
  position: absolute;
  z-index: 20;
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px;
  border: 1px solid #d7dce4;
  border-radius: 8px;
  background: rgb(255 255 255 / 92%);
  box-shadow: 0 10px 30px rgb(15 23 42 / 12%);
}

.top-toolbar {
  top: 18px;
  right: 18px;
}

.selection-toolbar {
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
}

.floating-toolbar button {
  min-width: 54px;
  height: 34px;
  border: 1px solid #d0d5dd;
  border-radius: 6px;
  background: #ffffff;
  color: #1f2937;
  cursor: pointer;
}

.toast {
  position: absolute;
  left: 50%;
  bottom: 74px;
  z-index: 30;
  margin: 0;
  transform: translateX(-50%);
  border-radius: 8px;
  background: #15191f;
  color: #ffffff;
  padding: 10px 14px;
}
```

- [ ] **Step 8: Run tests and build**

Run:

```bash
npm test -- src/App.test.tsx
npm run build
```

Expected:

```text
PASS src/App.test.tsx
✓ built
```

- [ ] **Step 9: Commit**

```bash
git add src
git commit -m "feat: add preset picker and editor shell"
```

## Task 7: Implement Konva Canvas Rendering And Object Transforms

**Files:**

- Create: `src/components/CanvasStage.tsx`
- Create: `src/components/SelectionTransformer.tsx`
- Modify: `src/components/EditorShell.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Add canvas image loader inside `CanvasStage.tsx`**

Create `src/components/CanvasStage.tsx` with this base structure:

```tsx
import { useEffect, useMemo, useState } from 'react';
import { Image as KonvaImage, Layer, Rect, Stage, Text } from 'react-konva';
import type { CanvasObject, ImageObject } from '../domain/document';
import { useCanvasStore } from '../state/canvasStore';
import { SelectionTransformer } from './SelectionTransformer';

function useHtmlImage(src: string) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const next = new Image();
    next.onload = () => setImage(next);
    next.src = src;
    return () => setImage(null);
  }, [src]);

  return image;
}

function CanvasImage({ object }: { object: ImageObject }) {
  const image = useHtmlImage(object.src);
  return (
    <KonvaImage
      id={object.id}
      image={image ?? undefined}
      x={object.x}
      y={object.y}
      width={object.width}
      height={object.height}
      rotation={object.rotation}
      draggable
    />
  );
}

function CanvasObjectNode({ object }: { object: CanvasObject }) {
  if (object.type === 'image') return <CanvasImage object={object} />;

  return (
    <Text
      id={object.id}
      text={object.text}
      x={object.x}
      y={object.y}
      width={object.width}
      height={object.height}
      fontSize={object.fontSize}
      fill={object.fill}
      fontFamily="Inter, Roboto, sans-serif"
      rotation={object.rotation}
      draggable
    />
  );
}

export function CanvasStage() {
  const document = useCanvasStore((state) => state.document);
  const select = useCanvasStore((state) => state.select);

  const sortedObjects = useMemo(
    () => [...(document?.objects ?? [])].sort((a, b) => a.zIndex - b.zIndex),
    [document?.objects],
  );

  if (!document) return null;

  return (
    <div className="stage-frame">
      <Stage
        width={document.width}
        height={document.height}
        className="konva-stage"
        onMouseDown={(event) => {
          if (event.target === event.target.getStage()) select(null);
        }}
      >
        <Layer>
          {document.backgroundMode !== 'transparent' ? (
            <Rect
              x={0}
              y={0}
              width={document.width}
              height={document.height}
              fill={document.backgroundMode === 'white' ? '#ffffff' : document.backgroundColor}
              listening={false}
            />
          ) : null}
          {sortedObjects.map((object) => (
            <CanvasObjectNode key={object.id} object={object} />
          ))}
          <SelectionTransformer />
        </Layer>
      </Stage>
    </div>
  );
}
```

- [ ] **Step 2: Create `SelectionTransformer.tsx`**

```tsx
import { useEffect, useRef } from 'react';
import { Transformer } from 'react-konva';
import type Konva from 'konva';
import { useCanvasStore } from '../state/canvasStore';

export function SelectionTransformer() {
  const transformerRef = useRef<Konva.Transformer>(null);
  const selectedObjectId = useCanvasStore((state) => state.document?.selectedObjectId ?? null);

  useEffect(() => {
    const transformer = transformerRef.current;
    const stage = transformer?.getStage();
    if (!transformer || !stage || !selectedObjectId) {
      transformer?.nodes([]);
      return;
    }

    const selectedNode = stage.findOne(`#${selectedObjectId}`);
    transformer.nodes(selectedNode ? [selectedNode] : []);
    transformer.getLayer()?.batchDraw();
  }, [selectedObjectId]);

  return (
    <Transformer
      ref={transformerRef}
      rotateEnabled
      enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
      boundBoxFunc={(_, newBox) => {
        if (newBox.width < 8 || newBox.height < 8) return _;
        return newBox;
      }}
    />
  );
}
```

- [ ] **Step 3: Wire selection, drag commits, and transform commits**

In `CanvasObjectNode`, add `onMouseDown`, `onTap`, `onDragEnd`, and `onTransformEnd` to both image and text nodes:

```tsx
const select = useCanvasStore.getState().select;
const updateSelected = useCanvasStore.getState().updateSelected;
```

For each Konva node:

```tsx
onMouseDown={() => select(object.id)}
onTap={() => select(object.id)}
onDragEnd={(event) => updateSelected({ x: event.target.x(), y: event.target.y() })}
onTransformEnd={(event) => {
  const node = event.target;
  const scaleX = node.scaleX();
  const scaleY = node.scaleY();
  node.scaleX(1);
  node.scaleY(1);
  updateSelected({
    x: node.x(),
    y: node.y(),
    width: Math.max(8, node.width() * scaleX),
    height: Math.max(8, node.height() * scaleY),
    rotation: node.rotation(),
  });
}}
```

- [ ] **Step 4: Replace the temporary canvas preview in `EditorShell.tsx`**

Import and render:

```tsx
import { CanvasStage } from './CanvasStage';
```

Replace `.canvas-preview` with:

```tsx
<CanvasStage />
```

- [ ] **Step 5: Add stage styles**

Append to `src/styles.css`:

```css
.stage-frame {
  display: grid;
  place-items: center;
  max-width: min(92vw, 1100px);
  max-height: 78vh;
  overflow: auto;
  border: 1px solid #cfd6e0;
  background-color: #c9ced8;
  background-image:
    linear-gradient(45deg, #dfe3ea 25%, transparent 25%),
    linear-gradient(-45deg, #dfe3ea 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #dfe3ea 75%),
    linear-gradient(-45deg, transparent 75%, #dfe3ea 75%);
  background-position: 0 0, 0 10px, 10px -10px, -10px 0;
  background-size: 20px 20px;
  box-shadow: 0 18px 50px rgb(15 23 42 / 16%);
}

.konva-stage {
  display: block;
  background: transparent;
}
```

- [ ] **Step 6: Run checks**

Run:

```bash
npm run build
npm test
```

Expected:

```text
✓ built
PASS
```

- [ ] **Step 7: Commit**

```bash
git add src/components src/styles.css
git commit -m "feat: render editable Konva canvas"
```

## Task 8: Add Inline Text Creation And Text Controls

**Files:**

- Create: `src/components/InlineTextEditor.tsx`
- Modify: `src/components/CanvasStage.tsx`
- Modify: `src/components/Toolbar.tsx`
- Modify: `src/components/EditorShell.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Add inline editor component**

`src/components/InlineTextEditor.tsx`:

```tsx
import { useEffect, useRef, useState } from 'react';

interface InlineTextEditorProps {
  x: number;
  y: number;
  initialFontSize: number;
  initialFill: string;
  onCommit: (text: string) => void;
  onCancel: () => void;
}

export function InlineTextEditor({ x, y, initialFontSize, initialFill, onCommit, onCancel }: InlineTextEditorProps) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  const commit = () => {
    const trimmed = value.trim();
    if (trimmed) onCommit(trimmed);
    else onCancel();
  };

  return (
    <textarea
      ref={ref}
      className="inline-text-editor"
      style={{ left: x, top: y, color: initialFill, fontSize: initialFontSize }}
      value={value}
      aria-label="Text input"
      onChange={(event) => setValue(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault();
          commit();
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          onCancel();
        }
      }}
    />
  );
}
```

- [ ] **Step 2: Add text creation state to `EditorShell.tsx`**

Add local state:

```tsx
const [textDraft, setTextDraft] = useState<{ x: number; y: number } | null>(null);
const [textColor, setTextColor] = useState('#111111');
const [fontSize, setFontSize] = useState(48);
const addText = useCanvasStore((state) => state.addText);
const updateSelected = useCanvasStore((state) => state.updateSelected);
const selectedObject = document?.objects.find((object) => object.id === document.selectedObjectId) ?? null;

const changeFontSize = (nextFontSize: number) => {
  setFontSize(nextFontSize);
  if (selectedObject?.type === 'text') {
    updateSelected({ fontSize: nextFontSize, height: nextFontSize * 1.3 });
  }
};

const changeTextColor = (nextColor: string) => {
  setTextColor(nextColor);
  if (selectedObject?.type === 'text') {
    updateSelected({ fill: nextColor });
  }
};
```

Render:

```tsx
{textDraft ? (
  <InlineTextEditor
    x={textDraft.x}
    y={textDraft.y}
    initialFill={textColor}
    initialFontSize={fontSize}
    onCancel={() => setTextDraft(null)}
    onCommit={(text) => {
      addText({ text, x: textDraft.x, y: textDraft.y, fill: textColor, fontSize });
      setTextDraft(null);
    }}
  />
) : null}
```

- [ ] **Step 3: Route empty canvas clicks from `CanvasStage.tsx`**

Add prop:

```tsx
interface CanvasStageProps {
  onCanvasClick: (point: { x: number; y: number }) => void;
}
```

On stage mouse down when target is stage:

```tsx
const pointer = event.target.getStage()?.getPointerPosition();
if (pointer) onCanvasClick(pointer);
```

- [ ] **Step 4: Add text controls to `Toolbar.tsx`**

Extend props:

```tsx
fontSize: number;
textColor: string;
onFontSizeChange: (fontSize: number) => void;
onTextColorChange: (color: string) => void;
```

Render compact controls:

```tsx
<label className="toolbar-field">
  Size
  <input type="number" min={8} max={240} value={fontSize} onChange={(event) => onFontSizeChange(Number(event.target.value))} />
</label>
<label className="toolbar-field">
  Color
  <input type="color" value={textColor} onChange={(event) => onTextColorChange(event.target.value)} />
</label>
```

Pass `changeFontSize` and `changeTextColor` from `EditorShell` so the controls update selected text objects and also set defaults for the next created text object.

- [ ] **Step 5: Add inline editor styles**

Append to `src/styles.css`:

```css
.inline-text-editor {
  position: absolute;
  z-index: 25;
  min-width: 180px;
  min-height: 54px;
  resize: both;
  border: 1px solid #2f6fed;
  border-radius: 6px;
  outline: none;
  background: rgb(255 255 255 / 92%);
  padding: 6px 8px;
  line-height: 1.2;
}

.toolbar-field {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #344054;
  font-size: 13px;
}

.toolbar-field input[type="number"] {
  width: 72px;
  height: 34px;
}

.toolbar-field input[type="color"] {
  width: 38px;
  height: 34px;
  padding: 0;
}
```

- [ ] **Step 6: Run checks**

Run:

```bash
npm run build
npm test
```

Expected:

```text
✓ built
PASS
```

- [ ] **Step 7: Commit**

```bash
git add src/components src/styles.css
git commit -m "feat: add click-to-create text"
```

## Task 9: Add Image File, Drag Drop, And Paste Import

**Files:**

- Modify: `src/components/EditorShell.tsx`
- Modify: `src/features/images/imageImport.ts`

- [ ] **Step 1: Add import orchestration to `EditorShell.tsx`**

Add:

```tsx
import { importImageFile } from '../features/images/imageImport';
```

Add function:

```tsx
const addImage = useCanvasStore((state) => state.addImage);
const setError = useCanvasStore((state) => state.setError);

const importFiles = async (files: FileList | File[]) => {
  if (!document) return;
  for (const file of Array.from(files)) {
    try {
      const imported = await importImageFile(file, { width: document.width, height: document.height });
      addImage({
        src: imported.src,
        mimeType: imported.mimeType,
        x: Math.round((document.width - imported.width) / 2),
        y: Math.round((document.height - imported.height) / 2),
        width: imported.width,
        height: imported.height,
      });
      setError(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unsupported image format.');
    }
  }
};
```

- [ ] **Step 2: Wire the hidden file input**

Update file input:

```tsx
<input
  ref={fileInputRef}
  type="file"
  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
  multiple
  hidden
  onChange={(event) => {
    if (event.target.files) void importFiles(event.target.files);
    event.currentTarget.value = '';
  }}
/>
```

- [ ] **Step 3: Add drag/drop handlers**

On `.editor-shell`:

```tsx
onDragOver={(event) => {
  event.preventDefault();
}}
onDrop={(event) => {
  event.preventDefault();
  void importFiles(event.dataTransfer.files);
}}
```

- [ ] **Step 4: Add paste handler**

In `EditorShell`, add effect:

```tsx
useEffect(() => {
  const onPaste = (event: ClipboardEvent) => {
    const files = Array.from(event.clipboardData?.files ?? []);
    if (files.length > 0) void importFiles(files);
  };

  window.addEventListener('paste', onPaste);
  return () => window.removeEventListener('paste', onPaste);
}, [document]);
```

- [ ] **Step 5: Run checks**

Run:

```bash
npm run build
npm test
```

Expected:

```text
✓ built
PASS
```

- [ ] **Step 6: Commit**

```bash
git add src/components/EditorShell.tsx src/features/images/imageImport.ts
git commit -m "feat: add image import interactions"
```

## Task 10: Add Canvas Resize And Background Controls

**Files:**

- Create: `src/components/CanvasResizeHandles.tsx`
- Modify: `src/components/EditorShell.tsx`
- Modify: `src/components/Toolbar.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Create resize handles**

`src/components/CanvasResizeHandles.tsx`:

```tsx
import { useRef } from 'react';
import type { PointerEvent } from 'react';

interface CanvasResizeHandlesProps {
  width: number;
  height: number;
  onResize: (width: number, height: number) => void;
}

const HANDLES = [
  { key: 'top', x: 0, y: -1, label: 'Resize canvas top edge' },
  { key: 'right', x: 1, y: 0, label: 'Resize canvas right edge' },
  { key: 'bottom', x: 0, y: 1, label: 'Resize canvas bottom edge' },
  { key: 'left', x: -1, y: 0, label: 'Resize canvas left edge' },
  { key: 'top-left', x: -1, y: -1, label: 'Resize canvas top left corner' },
  { key: 'top-right', x: 1, y: -1, label: 'Resize canvas top right corner' },
  { key: 'bottom-right', x: 1, y: 1, label: 'Resize canvas bottom right corner' },
  { key: 'bottom-left', x: -1, y: 1, label: 'Resize canvas bottom left corner' },
] as const;

type ResizeHandle = (typeof HANDLES)[number];

export function CanvasResizeHandles({ width, height, onResize }: CanvasResizeHandlesProps) {
  const startRef = useRef<{ x: number; y: number; width: number; height: number; handle: ResizeHandle } | null>(null);

  const beginResize = (event: PointerEvent<HTMLButtonElement>, handle: ResizeHandle) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    startRef.current = { x: event.clientX, y: event.clientY, width, height, handle };
  };

  const moveResize = (event: PointerEvent<HTMLButtonElement>) => {
    const start = startRef.current;
    if (!start) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    onResize(start.width + deltaX * start.handle.x, start.height + deltaY * start.handle.y);
  };

  return (
    <>
      {HANDLES.map((handle) => (
        <button
          key={handle.key}
          type="button"
          className={`canvas-resize-handle canvas-resize-handle-${handle.key}`}
          aria-label={handle.label}
          onPointerDown={(event) => beginResize(event, handle)}
          onPointerMove={moveResize}
          onPointerUp={() => {
            startRef.current = null;
          }}
        />
      ))}
    </>
  );
}
```

- [ ] **Step 2: Render resize handles near the stage**

In `EditorShell`, render:

```tsx
<div className="stage-wrap">
  <CanvasStage onCanvasClick={(point) => setTextDraft(point)} />
  <CanvasResizeHandles width={document.width} height={document.height} onResize={resizeCanvas} />
</div>
```

- [ ] **Step 3: Add background controls to toolbar**

Extend `ToolbarProps`:

```tsx
backgroundMode: 'white' | 'color' | 'transparent';
backgroundColor: string;
onBackgroundModeChange: (mode: 'white' | 'color' | 'transparent') => void;
onBackgroundColorChange: (color: string) => void;
```

Render:

```tsx
<select value={backgroundMode} onChange={(event) => onBackgroundModeChange(event.target.value as 'white' | 'color' | 'transparent')} aria-label="Background mode">
  <option value="white">White</option>
  <option value="color">Color</option>
  <option value="transparent">Transparent</option>
</select>
<input type="color" aria-label="Background color" value={backgroundColor} onChange={(event) => onBackgroundColorChange(event.target.value)} />
```

- [ ] **Step 4: Add resize styles**

Append to `src/styles.css`:

```css
.stage-wrap {
  position: relative;
}

.canvas-resize-handle {
  position: absolute;
  z-index: 12;
  width: 18px;
  height: 18px;
  border: 2px solid #2f6fed;
  border-radius: 50%;
  background: #ffffff;
}

.canvas-resize-handle-top {
  top: -9px;
  left: 50%;
  cursor: ns-resize;
}

.canvas-resize-handle-right {
  top: 50%;
  right: -9px;
  cursor: ew-resize;
}

.canvas-resize-handle-bottom {
  bottom: -9px;
  left: 50%;
  cursor: ns-resize;
}

.canvas-resize-handle-left {
  top: 50%;
  left: -9px;
  cursor: ew-resize;
}

.canvas-resize-handle-top-left {
  top: -9px;
  left: -9px;
  cursor: nwse-resize;
}

.canvas-resize-handle-top-right {
  top: -9px;
  right: -9px;
  cursor: nesw-resize;
}

.canvas-resize-handle-bottom-right {
  right: -9px;
  bottom: -9px;
  cursor: nwse-resize;
}

.canvas-resize-handle-bottom-left {
  bottom: -9px;
  left: -9px;
  cursor: nesw-resize;
}
```

- [ ] **Step 5: Run checks**

Run:

```bash
npm run build
npm test
```

Expected:

```text
✓ built
PASS
```

- [ ] **Step 6: Commit**

```bash
git add src/components src/styles.css
git commit -m "feat: add canvas resize and background controls"
```

## Task 11: Add PNG Download And Clipboard Export

**Files:**

- Create: `src/features/export/exportCanvas.ts`
- Create: `src/features/export/exportCanvas.test.ts`
- Modify: `src/components/CanvasStage.tsx`
- Modify: `src/components/EditorShell.tsx`

- [ ] **Step 1: Write failing export helper tests**

`src/features/export/exportCanvas.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest';
import { copyBlobToClipboard, dataUrlToBlob } from './exportCanvas';

describe('export helpers', () => {
  it('converts data URL to PNG blob', async () => {
    const blob = await dataUrlToBlob('data:image/png;base64,aGVsbG8=');

    expect(blob.type).toBe('image/png');
    expect(blob.size).toBeGreaterThan(0);
  });

  it('reports unsupported clipboard image copy', async () => {
    vi.stubGlobal('navigator', {});

    await expect(copyBlobToClipboard(new Blob(['x'], { type: 'image/png' }))).rejects.toThrow(
      'Copy to clipboard is not available in this browser. Use PNG download.',
    );
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run:

```bash
npm test -- src/features/export/exportCanvas.test.ts
```

Expected:

```text
FAIL
Cannot find module './exportCanvas'
```

- [ ] **Step 3: Create `src/features/export/exportCanvas.ts`**

```ts
export const CLIPBOARD_UNAVAILABLE_MESSAGE = 'Copy to clipboard is not available in this browser. Use PNG download.';

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function copyBlobToClipboard(blob: Blob): Promise<void> {
  const ClipboardItemCtor = globalThis.ClipboardItem;
  if (!navigator.clipboard?.write || !ClipboardItemCtor) {
    throw new Error(CLIPBOARD_UNAVAILABLE_MESSAGE);
  }

  await navigator.clipboard.write([new ClipboardItemCtor({ [blob.type]: blob })]);
}
```

- [ ] **Step 4: Expose the Konva stage ref**

In `CanvasStage.tsx`, accept:

```ts
stageRef: React.RefObject<Konva.Stage | null>;
```

Pass it to `<Stage ref={stageRef}>`.

- [ ] **Step 5: Wire download and copy in `EditorShell.tsx`**

Add:

```tsx
import { useRef } from 'react';
import type Konva from 'konva';
import { CLIPBOARD_UNAVAILABLE_MESSAGE, copyBlobToClipboard, dataUrlToBlob, downloadBlob } from '../features/export/exportCanvas';
```

Add:

```tsx
const stageRef = useRef<Konva.Stage | null>(null);

const exportBlob = async () => {
  const dataUrl = stageRef.current?.toDataURL({ mimeType: 'image/png', pixelRatio: 1 });
  if (!dataUrl) throw new Error('Canvas is not ready for export.');
  return dataUrlToBlob(dataUrl);
};

const downloadPng = async () => {
  try {
    downloadBlob(await exportBlob(), 'canvasik.png');
  } catch (error) {
    setError(error instanceof Error ? error.message : 'PNG export failed.');
  }
};

const copyPng = async () => {
  try {
    await copyBlobToClipboard(await exportBlob());
  } catch {
    setError(CLIPBOARD_UNAVAILABLE_MESSAGE);
  }
};
```

Pass `downloadPng` and `copyPng` into `Toolbar`.

- [ ] **Step 6: Run checks**

Run:

```bash
npm test -- src/features/export/exportCanvas.test.ts
npm run build
```

Expected:

```text
PASS src/features/export/exportCanvas.test.ts
✓ built
```

- [ ] **Step 7: Commit**

```bash
git add src/features/export src/components
git commit -m "feat: add PNG export actions"
```

## Task 12: Add Playwright Smoke Test And Fixtures

**Files:**

- Create: `playwright.config.ts`
- Create: `tests/fixtures/icon.svg`
- Create: `tests/e2e/canvasik.spec.ts`
- Modify: `package.json`

- [ ] **Step 1: Install browser binaries**

Run:

```bash
npx playwright install chromium
```

Expected:

```text
Chromium
```

- [ ] **Step 2: Create `playwright.config.ts`**

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://127.0.0.1:5173',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: true,
  },
});
```

- [ ] **Step 3: Create SVG fixture**

`tests/fixtures/icon.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
  <rect width="120" height="120" rx="16" fill="none"/>
  <circle cx="60" cy="60" r="44" fill="#2f6fed"/>
  <path d="M38 64 L54 80 L84 42" fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

- [ ] **Step 4: Create smoke test**

`tests/e2e/canvasik.spec.ts`:

```ts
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
```

- [ ] **Step 5: Run smoke test**

Run:

```bash
npm run e2e
```

Expected:

```text
1 passed
```

- [ ] **Step 6: Run full verification**

Run:

```bash
npm test
npm run build
npm run e2e
```

Expected:

```text
PASS
✓ built
1 passed
```

- [ ] **Step 7: Commit**

```bash
git add playwright.config.ts tests package.json package-lock.json
git commit -m "test: add Canvasik browser smoke test"
```

## Task 13: Final Manual Verification

**Files:**

- Modify only files required to fix defects found during verification.

- [ ] **Step 1: Start the app**

Run:

```bash
npm run dev -- --host 127.0.0.1
```

Expected:

```text
Local: http://127.0.0.1:5173/
```

- [ ] **Step 2: Verify first-run flow**

In the browser:

```text
Open http://127.0.0.1:5173/
Click 9:16.
Confirm the editor opens with a tall canvas and floating controls.
Reload.
Confirm the same document returns from autosave.
```

- [ ] **Step 3: Verify image formats**

In the browser:

```text
Use Image to add tests/fixtures/icon.svg.
Drag a PNG with transparency onto the editor.
Paste a copied PNG with transparency into the editor.
Confirm transparent pixels stay transparent over a non-white background.
Add a JPEG and confirm it appears opaque.
```

- [ ] **Step 4: Verify text**

In the browser:

```text
Click empty canvas.
Type "Canvasik".
Press Enter.
Move, resize, rotate, delete, bring forward, and send backward the created text object.
Change text color and size before creating another text object.
```

- [ ] **Step 5: Verify canvas and export**

In the browser:

```text
Drag the canvas resize handle.
Switch background to transparent.
Download PNG.
Click Copy.
If the browser blocks image clipboard write, confirm the app shows:
Copy to clipboard is not available in this browser. Use PNG download.
```

- [ ] **Step 6: Stop the dev server**

Stop the running `npm run dev` process with `Ctrl+C`.

- [ ] **Step 7: Commit any verification fixes**

If verification required code changes:

```bash
git add src tests package.json package-lock.json
git commit -m "fix: polish Canvasik verification issues"
```

If no code changes were required, do not create an empty commit.

## Self-Review Checklist

- Spec coverage:
  - Presets: Task 2 and Task 6.
  - Floating minimal editor: Task 6.
  - PNG/JPEG/WEBP/GIF/SVG import: Task 3 and Task 9.
  - Transparency preservation: Task 3, Task 7, Task 11, Task 13.
  - Click-to-create text: Task 8.
  - Move, resize, rotate, delete, forward/back: Task 7 and Task 10.
  - Canvas resize: Task 10.
  - Background modes: Task 10 and Task 11.
  - Autosave: Task 4 and Task 5.
  - PNG download and clipboard copy: Task 11.
  - Automated and browser verification: Task 12 and Task 13.
- Red-flag scan: no incomplete sections, no unspecified validation steps, no unnamed files.
- Type consistency:
  - `CanvasDocument`, `CanvasObject`, `ImageObject`, `TextObject`, and `BackgroundMode` originate in `src/domain/document.ts`.
  - Store method names used by components match `src/state/canvasStore.ts`.
  - Supported image MIME types match the design spec.
