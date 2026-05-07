import { describe, expect, it, vi } from 'vitest';
import { copyBlobToClipboard, dataUrlToBlob } from './exportCanvas';

describe('export helpers', () => {
  it('converts data URL to PNG blob', async () => {
    const blob = await dataUrlToBlob('data:image/png;base64,aGVsbG8=');

    expect(blob.type).toBe('image/png');
    expect(blob.size).toBeGreaterThan(0);
  });

  it('reports unsupported clipboard image copy', async () => {
    vi.stubGlobal('navigator', {});

    await expect(copyBlobToClipboard(new Blob(['x'], { type: 'image/png' }))).rejects.toThrow(
      'Copy to clipboard is not available in this browser. Use PNG download.',
    );
  });
});
