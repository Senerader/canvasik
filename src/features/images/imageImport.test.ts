import { describe, expect, it } from 'vitest';
import { fitWithinCanvas, getSupportedImageType, isSupportedImageFile } from './imageImport';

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

  it('fits oversized media within canvas bounds', () => {
    expect(fitWithinCanvas({ width: 4000, height: 2000 }, { width: 1000, height: 1000 })).toEqual({
      width: 1000,
      height: 500,
    });
  });
});
