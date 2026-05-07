import { afterEach, describe, expect, it, vi } from 'vitest';
import type Konva from 'konva';
import {
  CLIPBOARD_UNAVAILABLE_MESSAGE,
  copyBlobToClipboard,
  dataUrlToBlob,
  downloadBlob,
  exportStageToDataUrl,
  getCopyPngErrorMessage,
} from './exportCanvas';

function createFakeNode(initialVisibility: boolean) {
  let visible = initialVisibility;

  return {
    visible: vi.fn((nextVisibility?: boolean) => {
      if (typeof nextVisibility === 'boolean') visible = nextVisibility;
      return visible;
    }),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('export helpers', () => {
  it('converts data URL to PNG blob', async () => {
    const blob = await dataUrlToBlob('data:image/png;base64,aGVsbG8=');

    expect(blob.type).toBe('image/png');
    expect(blob.size).toBeGreaterThan(0);
  });

  it('converts data URLs without using fetch so CSP connect-src does not block exports', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        throw new Error('fetch should not be used for data URLs');
      }),
    );

    const blob = await dataUrlToBlob('data:image/png;base64,aGVsbG8=');

    expect(blob.type).toBe('image/png');
    expect(await blob.text()).toBe('hello');
  });

  it('reports unsupported clipboard image copy', async () => {
    vi.stubGlobal('navigator', {});

    await expect(copyBlobToClipboard(new Blob(['x'], { type: 'image/png' }))).rejects.toThrow(
      'Copy to clipboard is not available in this browser. Use PNG download.',
    );
  });

  it('writes image blobs to the clipboard when supported', async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    const clipboardItems: Array<Record<string, Blob>> = [];

    class MockClipboardItem {
      constructor(items: Record<string, Blob>) {
        clipboardItems.push(items);
      }
    }

    vi.stubGlobal('ClipboardItem', MockClipboardItem);
    vi.stubGlobal('navigator', { clipboard: { write } });

    const blob = new Blob(['x'], { type: 'image/png' });
    await copyBlobToClipboard(blob);

    expect(clipboardItems).toEqual([{ 'image/png': blob }]);
    expect(write).toHaveBeenCalledWith([expect.any(MockClipboardItem)]);
  });

  it('downloads blobs through object URLs and revokes them', () => {
    const blob = new Blob(['x'], { type: 'image/png' });
    const link = document.createElement('a');
    const click = vi.spyOn(link, 'click').mockImplementation(() => undefined);
    const remove = vi.spyOn(link, 'remove').mockImplementation(() => undefined);
    const createObjectURL = vi.fn(() => 'blob:canvasik');
    const revokeObjectURL = vi.fn();

    vi.spyOn(document, 'createElement').mockReturnValue(link);
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });

    downloadBlob(blob, 'canvasik.png');

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(link.href).toBe('blob:canvasik');
    expect(link.download).toBe('canvasik.png');
    expect(click).toHaveBeenCalledOnce();
    expect(remove).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:canvasik');
  });

  it('hides selection nodes while exporting and restores their visibility', () => {
    const visibleSelection = createFakeNode(true);
    const hiddenSelection = createFakeNode(false);
    const visibilityDuringExport: boolean[] = [];
    const stage = {
      draw: vi.fn(),
      find: vi.fn(() => [visibleSelection, hiddenSelection]),
      toDataURL: vi.fn(() => {
        visibilityDuringExport.push(visibleSelection.visible(), hiddenSelection.visible());
        return 'data:image/png;base64,abc';
      }),
    } as unknown as Konva.Stage;

    expect(exportStageToDataUrl(stage)).toBe('data:image/png;base64,abc');

    expect(stage.find).toHaveBeenCalledWith('.selection-transformer');
    expect(visibilityDuringExport).toEqual([false, false]);
    expect(visibleSelection.visible()).toBe(true);
    expect(hiddenSelection.visible()).toBe(false);
    expect(stage.draw).toHaveBeenCalledTimes(2);
  });

  it('restores hidden selection nodes when stage export throws', () => {
    const selection = createFakeNode(true);
    const stage = {
      draw: vi.fn(),
      find: vi.fn(() => [selection]),
      toDataURL: vi.fn(() => {
        throw new Error('Stage export failed.');
      }),
    } as unknown as Konva.Stage;

    expect(() => exportStageToDataUrl(stage)).toThrow('Stage export failed.');
    expect(selection.visible()).toBe(true);
    expect(stage.draw).toHaveBeenCalledTimes(2);
  });

  it('rejects empty stage data URLs and restores hidden selection nodes', () => {
    const selection = createFakeNode(true);
    const stage = {
      draw: vi.fn(),
      find: vi.fn(() => [selection]),
      toDataURL: vi.fn(() => ''),
    } as unknown as Konva.Stage;

    expect(() => exportStageToDataUrl(stage)).toThrow('Canvas is not ready for export.');
    expect(selection.visible()).toBe(true);
    expect(stage.draw).toHaveBeenCalledTimes(2);
  });

  it('preserves export errors for copy action routing', () => {
    expect(getCopyPngErrorMessage(new Error('Canvas is not ready for export.'))).toBe(
      'Canvas is not ready for export.',
    );
    expect(getCopyPngErrorMessage(new Error(CLIPBOARD_UNAVAILABLE_MESSAGE))).toBe(CLIPBOARD_UNAVAILABLE_MESSAGE);
    expect(getCopyPngErrorMessage('failed')).toBe('PNG export failed.');
  });
});
