import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  decodeImage,
  EXTENSION_IMAGE_TYPES,
  fileToDataUrl,
  fitWithinCanvas,
  getSupportedImageType,
  importImageFile,
  isSupportedImageFile,
} from './imageImport';

function stubFileReader(result: FileReader['result'], event: 'load' | 'error' | 'abort' = 'load') {
  const readerResult = result;
  const readAsDataURLMock = vi.fn();

  class MockFileReader {
    result: FileReader['result'] = readerResult;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onabort: (() => void) | null = null;

    readAsDataURL(file: Blob): void {
      readAsDataURLMock(file);
      if (event === 'load') this.onload?.();
      if (event === 'error') this.onerror?.();
      if (event === 'abort') this.onabort?.();
    }
  }

  vi.stubGlobal('FileReader', MockFileReader);
  return { readAsDataURLMock };
}

function stubImageDecode(size: { width: number; height: number }, event: 'load' | 'error' = 'load') {
  let assignedSrc: string | null = null;

  class MockImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = size.width;
    naturalHeight = size.height;
    width = size.width;
    height = size.height;

    set src(src: string) {
      assignedSrc = src;
      if (event === 'load') this.onload?.();
      if (event === 'error') this.onerror?.();
    }
  }

  vi.stubGlobal('Image', MockImage);
  return { getAssignedSrc: () => assignedSrc };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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

  it('does not fall back to extension for unsupported MIME types', () => {
    const fakePng = new File(['x'], 'fake.png', { type: 'application/pdf' });
    expect(getSupportedImageType(fakePng)).toBeNull();
    expect(isSupportedImageFile(fakePng)).toBe(false);
  });

  it('exports the supported extension fallback map', () => {
    expect(EXTENSION_IMAGE_TYPES).toEqual({
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp',
      gif: 'image/gif',
      svg: 'image/svg+xml',
    });
  });

  it('fits oversized media within canvas bounds', () => {
    expect(fitWithinCanvas({ width: 4000, height: 2000 }, { width: 1000, height: 1000 })).toEqual({
      width: 1000,
      height: 500,
    });
  });

  it('does not upscale media already smaller than the canvas', () => {
    expect(fitWithinCanvas({ width: 320, height: 240 }, { width: 1000, height: 1000 })).toEqual({
      width: 320,
      height: 240,
    });
  });

  it('keeps fitted dimensions at least one pixel', () => {
    expect(fitWithinCanvas({ width: 10000, height: 1 }, { width: 100, height: 100 })).toEqual({
      width: 100,
      height: 1,
    });
  });

  it('reads files as data URLs', async () => {
    const src = 'data:image/png;base64,abc';
    const { readAsDataURLMock } = stubFileReader(src);
    const file = new File(['x'], 'asset.png', { type: 'image/png' });

    await expect(fileToDataUrl(file)).resolves.toBe(src);
    expect(readAsDataURLMock).toHaveBeenCalledWith(file);
  });

  it('rejects failed file reads', async () => {
    stubFileReader(null, 'error');
    const file = new File(['x'], 'asset.png', { type: 'image/png' });

    await expect(fileToDataUrl(file)).rejects.toThrow('Failed to read image file.');
  });

  it('rejects file reads when the result is not a string', async () => {
    const file = new File(['x'], 'asset.png', { type: 'image/png' });

    stubFileReader(null);
    await expect(fileToDataUrl(file)).rejects.toThrow('Failed to read image file.');

    vi.unstubAllGlobals();
    stubFileReader(new ArrayBuffer(1));
    await expect(fileToDataUrl(file)).rejects.toThrow('Failed to read image file.');
  });

  it('rejects aborted file reads', async () => {
    stubFileReader(null, 'abort');
    const file = new File(['x'], 'asset.png', { type: 'image/png' });

    await expect(Promise.race([fileToDataUrl(file), Promise.resolve('reader remained pending')])).rejects.toThrow(
      'Image file read was aborted.',
    );
  });

  it('decodes image dimensions', async () => {
    const { getAssignedSrc } = stubImageDecode({ width: 640, height: 480 });
    const src = 'data:image/png;base64,abc';

    await expect(decodeImage(src)).resolves.toEqual({ width: 640, height: 480 });
    expect(getAssignedSrc()).toBe(src);
  });

  it('rejects image decode failures', async () => {
    stubImageDecode({ width: 0, height: 0 }, 'error');

    await expect(decodeImage('data:image/png;base64,abc')).rejects.toThrow('Failed to decode image.');
  });

  it('rejects unsupported imports before reading files', async () => {
    const fileReaderConstructor = vi.fn();
    const imageConstructor = vi.fn();
    vi.stubGlobal('FileReader', fileReaderConstructor);
    vi.stubGlobal('Image', imageConstructor);
    const file = new File(['x'], 'fake.png', { type: 'application/pdf' });

    await expect(importImageFile(file, { width: 1000, height: 1000 })).rejects.toThrow('Unsupported image format.');
    expect(fileReaderConstructor).not.toHaveBeenCalled();
    expect(imageConstructor).not.toHaveBeenCalled();
  });

  it('imports supported files as fitted images', async () => {
    const src = 'data:image/png;base64,abc';
    stubFileReader(src);
    stubImageDecode({ width: 4000, height: 2000 });
    const file = new File(['x'], 'asset.png', { type: 'image/png' });

    await expect(importImageFile(file, { width: 1000, height: 1000 })).resolves.toEqual({
      src,
      mimeType: 'image/png',
      width: 1000,
      height: 500,
    });
  });
});
