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
