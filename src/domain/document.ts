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
