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

export interface LineObject extends BaseCanvasObject {
  type: 'line';
  fill: string;
}

export type CanvasObject = ImageObject | TextObject | LineObject;

export type CommonObjectPatch = Partial<Pick<BaseCanvasObject, 'x' | 'y' | 'width' | 'height' | 'rotation'>>;

export type ImageObjectPatch = CommonObjectPatch &
  Partial<Pick<ImageObject, 'src' | 'mimeType'>> & {
    text?: never;
    fontSize?: never;
    fill?: never;
  };

export type TextObjectPatch = CommonObjectPatch &
  Partial<Pick<TextObject, 'text' | 'fontSize' | 'fill'>> & {
    src?: never;
    mimeType?: never;
  };

export type LineObjectPatch = CommonObjectPatch &
  Partial<Pick<LineObject, 'fill'>> & {
    src?: never;
    mimeType?: never;
    text?: never;
    fontSize?: never;
  };

export type CanvasObjectPatch = ImageObjectPatch | TextObjectPatch | LineObjectPatch;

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

export interface AddLineInput {
  orientation: 'horizontal' | 'vertical';
  fill?: string;
}

const createId = () => globalThis.crypto?.randomUUID?.() ?? `object-${Date.now()}-${Math.random()}`;

const normalizeZ = (objects: CanvasObject[]): CanvasObject[] =>
  objects.map((object, index) => ({ ...object, zIndex: index }));

const nextZ = (doc: CanvasDocument) => doc.objects.length;

const pickCommonPatch = (patch: CanvasObjectPatch): CommonObjectPatch => {
  const safePatch: CommonObjectPatch = {};
  if (patch.x !== undefined) safePatch.x = patch.x;
  if (patch.y !== undefined) safePatch.y = patch.y;
  if (patch.width !== undefined) safePatch.width = patch.width;
  if (patch.height !== undefined) safePatch.height = patch.height;
  if (patch.rotation !== undefined) safePatch.rotation = patch.rotation;
  return safePatch;
};

const pickImagePatch = (patch: CanvasObjectPatch): ImageObjectPatch => {
  const safePatch: ImageObjectPatch = { ...pickCommonPatch(patch) };
  if (patch.src !== undefined) safePatch.src = patch.src;
  if (patch.mimeType !== undefined) safePatch.mimeType = patch.mimeType;
  return safePatch;
};

const pickTextPatch = (patch: CanvasObjectPatch): TextObjectPatch => {
  const safePatch: TextObjectPatch = { ...pickCommonPatch(patch) };
  if (patch.text !== undefined) safePatch.text = patch.text;
  if (patch.fontSize !== undefined) safePatch.fontSize = patch.fontSize;
  if (patch.fill !== undefined) safePatch.fill = patch.fill;
  return safePatch;
};

const pickLinePatch = (patch: CanvasObjectPatch): LineObjectPatch => {
  const safePatch: LineObjectPatch = { ...pickCommonPatch(patch) };
  if (patch.fill !== undefined) safePatch.fill = patch.fill;
  return safePatch;
};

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

export function addLineObject(doc: CanvasDocument, input: AddLineInput): CanvasDocument {
  const isHorizontal = input.orientation === 'horizontal';
  const width = isHorizontal ? 420 : 6;
  const height = isHorizontal ? 6 : 420;
  const object: LineObject = {
    id: createId(),
    type: 'line',
    x: Math.round((doc.width - width) / 2),
    y: Math.round((doc.height - height) / 2),
    width,
    height,
    fill: input.fill ?? '#111111',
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
    objects: doc.objects.map((object): CanvasObject => {
      if (object.id !== id) return object;
      if (object.type === 'image') return { ...object, ...pickImagePatch(patch) };
      if (object.type === 'line') return { ...object, ...pickLinePatch(patch) };
      return { ...object, ...pickTextPatch(patch) };
    }),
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
  if (id === null) return { ...doc, selectedObjectId: null };
  return { ...doc, selectedObjectId: doc.objects.some((object) => object.id === id) ? id : null };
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
