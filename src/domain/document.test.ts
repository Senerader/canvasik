import { describe, expect, it } from 'vitest';
import {
  addImageObject,
  addLineObject,
  addTextObject,
  bringForward,
  createDocument,
  deleteObject,
  type CanvasObjectPatch,
  resizeCanvas,
  selectObject,
  sendBackward,
  setBackground,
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

  it('adds horizontal and vertical line objects in z-order', () => {
    let doc = createDocument(CANVAS_PRESETS.square);

    doc = addLineObject(doc, { orientation: 'horizontal' });
    doc = addLineObject(doc, { orientation: 'vertical' });

    expect(doc.objects).toHaveLength(2);
    expect(doc.objects[0]).toMatchObject({
      type: 'line',
      x: 330,
      y: 537,
      width: 420,
      height: 6,
      fill: '#111111',
      zIndex: 0,
    });
    expect(doc.objects[1]).toMatchObject({
      type: 'line',
      x: 537,
      y: 330,
      width: 6,
      height: 420,
      fill: '#111111',
      zIndex: 1,
    });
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

  it('keeps the original document unchanged after pure operations', () => {
    let doc = createDocument(CANVAS_PRESETS.square);
    doc = addTextObject(doc, { text: 'A', x: 0, y: 0, fontSize: 32, fill: '#000000' });
    doc = addTextObject(doc, { text: 'B', x: 10, y: 10, fontSize: 32, fill: '#000000' });
    const firstId = doc.objects[0].id;
    const secondId = doc.objects[1].id;
    const originalDoc = {
      ...doc,
      objects: doc.objects.map((object) => ({ ...object })),
    };

    updateObject(doc, firstId, { x: 100 });
    deleteObject(doc, firstId);
    sendBackward(doc, secondId);
    resizeCanvas(doc, 1440, 1080);
    setBackground(doc, 'color', '#123456');

    expect(doc).toEqual(originalDoc);
  });

  it('keeps order and z-index stable when reordering cannot move the object', () => {
    let doc = createDocument(CANVAS_PRESETS.square);
    doc = addTextObject(doc, { text: 'A', x: 0, y: 0, fontSize: 32, fill: '#000000' });
    doc = addTextObject(doc, { text: 'B', x: 10, y: 10, fontSize: 32, fill: '#000000' });
    const firstId = doc.objects[0].id;
    const secondId = doc.objects[1].id;
    const expectedIds = [firstId, secondId];
    const expectedZ = [0, 1];

    expect(sendBackward(doc, firstId).objects.map((object) => object.id)).toEqual(expectedIds);
    expect(sendBackward(doc, firstId).objects.map((object) => object.zIndex)).toEqual(expectedZ);
    expect(bringForward(doc, secondId).objects.map((object) => object.id)).toEqual(expectedIds);
    expect(bringForward(doc, secondId).objects.map((object) => object.zIndex)).toEqual(expectedZ);
  });

  it('clears selection only when deleting the selected object', () => {
    let doc = createDocument(CANVAS_PRESETS.square);
    doc = addTextObject(doc, { text: 'A', x: 0, y: 0, fontSize: 32, fill: '#000000' });
    doc = addTextObject(doc, { text: 'B', x: 10, y: 10, fontSize: 32, fill: '#000000' });
    const firstId = doc.objects[0].id;
    const secondId = doc.objects[1].id;

    doc = selectObject(doc, firstId);
    const afterDeletingOther = deleteObject(doc, secondId);
    expect(afterDeletingOther.selectedObjectId).toBe(firstId);

    const afterDeletingSelected = deleteObject(doc, firstId);
    expect(afterDeletingSelected.selectedObjectId).toBeNull();
  });

  it('clears selection when selecting an unknown object id', () => {
    let doc = createDocument(CANVAS_PRESETS.square);
    doc = addTextObject(doc, { text: 'A', x: 0, y: 0, fontSize: 32, fill: '#000000' });

    const afterUnknownSelection = selectObject(doc, 'missing-object');

    expect(afterUnknownSelection.selectedObjectId).toBeNull();
  });

  it('clamps and rounds resized canvas dimensions', () => {
    const doc = createDocument(CANVAS_PRESETS.square);

    expect(resizeCanvas(doc, 12.2, 127.6)).toMatchObject({ width: 64, height: 128 });
  });

  it('filters cross-type patch fields at runtime', () => {
    let doc = createDocument(CANVAS_PRESETS.square);
    doc = addImageObject(doc, {
      src: 'data:image/png;base64,abc',
      x: 10,
      y: 20,
      width: 200,
      height: 100,
      mimeType: 'image/png',
    });
    doc = addTextObject(doc, {
      text: 'Hello',
      x: 40,
      y: 50,
      fontSize: 48,
      fill: '#111111',
    });
    const imageId = doc.objects[0].id;
    const textId = doc.objects[1].id;

    const imagePatch = {
      src: 'data:image/png;base64,updated',
      text: 'Not an image field',
      fontSize: 99,
    } as unknown as CanvasObjectPatch;
    const afterImagePatch = updateObject(doc, imageId, imagePatch);
    const image = afterImagePatch.objects.find((object) => object.id === imageId);
    expect(image).toMatchObject({ type: 'image', src: 'data:image/png;base64,updated' });
    expect(image).not.toHaveProperty('text');
    expect(image).not.toHaveProperty('fontSize');

    const textPatch = {
      text: 'Updated',
      src: 'data:image/png;base64,wrong',
      mimeType: 'image/png',
    } as unknown as CanvasObjectPatch;
    const afterTextPatch = updateObject(doc, textId, textPatch);
    const text = afterTextPatch.objects.find((object) => object.id === textId);
    expect(text).toMatchObject({ type: 'text', text: 'Updated' });
    expect(text).not.toHaveProperty('src');
    expect(text).not.toHaveProperty('mimeType');
  });
});
