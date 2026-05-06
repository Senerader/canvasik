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
