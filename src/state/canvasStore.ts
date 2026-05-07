import { create } from 'zustand';
import {
  addImageObject,
  addLineObject,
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
  pastDocuments: CanvasDocument[];
  futureDocuments: CanvasDocument[];
  canUndo: boolean;
  canRedo: boolean;
  hydrate: () => void;
  startFromPreset: (preset: CanvasPreset) => void;
  setError: (error: string | null) => void;
  addImage: (input: AddImageInput) => void;
  addText: (input: AddTextInput) => void;
  addHorizontalLine: () => void;
  addVerticalLine: () => void;
  updateSelected: (patch: CanvasObjectPatch) => void;
  select: (id: string | null) => void;
  deleteSelected: () => void;
  bringSelectedForward: () => void;
  sendSelectedBackward: () => void;
  resizeCanvas: (width: number, height: number) => void;
  setBackground: (mode: BackgroundMode, color?: string) => void;
  undo: () => void;
  redo: () => void;
}

function persist(doc: CanvasDocument | null): CanvasDocument | null {
  if (doc) saveDocument(doc);
  return doc;
}

function historyFlags(pastDocuments: CanvasDocument[], futureDocuments: CanvasDocument[]) {
  return {
    pastDocuments,
    futureDocuments,
    canUndo: pastDocuments.length > 0,
    canRedo: futureDocuments.length > 0,
  };
}

function updateDoc(
  set: (partial: Partial<CanvasStore>) => void,
  get: () => CanvasStore,
  updater: (doc: CanvasDocument) => CanvasDocument,
  options: { recordHistory?: boolean } = {},
): void {
  const doc = get().document;
  if (!doc) return;
  const nextDocument = updater(doc);
  if (nextDocument === doc) return;
  if (options.recordHistory === false) {
    set({ document: persist(nextDocument) });
    return;
  }

  const nextPast = [...get().pastDocuments, doc];
  set({ document: persist(nextDocument), ...historyFlags(nextPast, []) });
}

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  document: null,
  error: null,
  pastDocuments: [],
  futureDocuments: [],
  canUndo: false,
  canRedo: false,
  hydrate: () => set({ document: loadSavedDocument(), ...historyFlags([], []) }),
  startFromPreset: (preset) => set({ document: persist(createDocument(preset)), error: null, ...historyFlags([], []) }),
  setError: (error) => set({ error }),
  addImage: (input) => updateDoc(set, get, (doc) => addImageObject(doc, input)),
  addText: (input) => updateDoc(set, get, (doc) => addTextObject(doc, input)),
  addHorizontalLine: () => updateDoc(set, get, (doc) => addLineObject(doc, { orientation: 'horizontal' })),
  addVerticalLine: () => updateDoc(set, get, (doc) => addLineObject(doc, { orientation: 'vertical' })),
  updateSelected: (patch) =>
    updateDoc(set, get, (doc) => (doc.selectedObjectId ? updateObject(doc, doc.selectedObjectId, patch) : doc)),
  select: (id) => updateDoc(set, get, (doc) => selectObject(doc, id), { recordHistory: false }),
  deleteSelected: () =>
    updateDoc(set, get, (doc) => (doc.selectedObjectId ? deleteObject(doc, doc.selectedObjectId) : doc)),
  bringSelectedForward: () =>
    updateDoc(set, get, (doc) => (doc.selectedObjectId ? bringForward(doc, doc.selectedObjectId) : doc)),
  sendSelectedBackward: () =>
    updateDoc(set, get, (doc) => (doc.selectedObjectId ? sendBackward(doc, doc.selectedObjectId) : doc)),
  resizeCanvas: (width, height) => updateDoc(set, get, (doc) => resizeCanvas(doc, width, height)),
  setBackground: (mode, color) => updateDoc(set, get, (doc) => setBackground(doc, mode, color)),
  undo: () => {
    const { document, pastDocuments, futureDocuments } = get();
    if (!document || pastDocuments.length === 0) return;
    const previousDocument = pastDocuments[pastDocuments.length - 1];
    const nextPast = pastDocuments.slice(0, -1);
    const nextFuture = [document, ...futureDocuments];
    set({ document: persist(previousDocument), ...historyFlags(nextPast, nextFuture) });
  },
  redo: () => {
    const { futureDocuments, pastDocuments, document } = get();
    if (!document || futureDocuments.length === 0) return;
    const nextDocument = futureDocuments[0];
    const nextFuture = futureDocuments.slice(1);
    const nextPast = [...pastDocuments, document];
    set({ document: persist(nextDocument), ...historyFlags(nextPast, nextFuture) });
  },
}));
