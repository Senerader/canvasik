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

  it('clears parseable data missing required document fields', () => {
    localStorage.setItem('canvasik:last-document', JSON.stringify({ width: 100, height: 100, objects: [] }));

    expect(loadSavedDocument()).toBeNull();
    expect(localStorage.getItem('canvasik:last-document')).toBeNull();
  });

  it('clears empty-string corrupt data', () => {
    localStorage.setItem('canvasik:last-document', '');

    expect(loadSavedDocument()).toBeNull();
    expect(localStorage.getItem('canvasik:last-document')).toBeNull();
  });

  it('clears saved data', () => {
    saveDocument(createDocument(CANVAS_PRESETS.square));
    clearSavedDocument();

    expect(loadSavedDocument()).toBeNull();
  });
});
