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
