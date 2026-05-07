import type { CanvasDocument } from '../../domain/document';

const STORAGE_KEY = 'canvasik:last-document';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isBackgroundMode(value: unknown): value is CanvasDocument['backgroundMode'] {
  return value === 'white' || value === 'color' || value === 'transparent';
}

function isCanvasDocument(value: unknown): value is CanvasDocument {
  return (
    isRecord(value) &&
    typeof value.width === 'number' &&
    typeof value.height === 'number' &&
    isBackgroundMode(value.backgroundMode) &&
    typeof value.backgroundColor === 'string' &&
    Array.isArray(value.objects) &&
    (value.selectedObjectId === null || typeof value.selectedObjectId === 'string')
  );
}

export function saveDocument(doc: CanvasDocument): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
  } catch {
    clearSavedDocument();
  }
}

export function loadSavedDocument(): CanvasDocument | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return null;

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
