import { act, createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { CanvasResizeHandles } from './components/CanvasResizeHandles';
import { InlineTextEditor } from './components/InlineTextEditor';
import { getTransformerControlConfig } from './components/selectionTransformerControls';
import { findKonvaNodeById } from './components/selectionTransformerUtils';
import type Konva from 'konva';
import { createDocument } from './domain/document';
import { CANVAS_PRESETS } from './domain/presets';
import { saveDocument } from './features/persistence/persistence';
import { useCanvasStore } from './state/canvasStore';

function stubImageImportDecode(size: { width: number; height: number }) {
  class MockFileReader {
    result: FileReader['result'] = null;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onabort: (() => void) | null = null;

    readAsDataURL(file: Blob): void {
      const imageFile = file instanceof File ? file : new File([file], 'asset.png', { type: 'image/png' });
      this.result = `data:${imageFile.type};base64,${imageFile.name}`;
      this.onload?.();
    }
  }

  class MockImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = size.width;
    naturalHeight = size.height;
    width = size.width;
    height = size.height;

    set src(_src: string) {
      queueMicrotask(() => this.onload?.());
    }
  }

  vi.stubGlobal('FileReader', MockFileReader);
  vi.stubGlobal('Image', MockImage);
}

function stubDeferredImageImportDecode(size: { width: number; height: number }) {
  const pendingImages: MockImage[] = [];

  class MockFileReader {
    result: FileReader['result'] = null;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onabort: (() => void) | null = null;

    readAsDataURL(file: Blob): void {
      const imageFile = file instanceof File ? file : new File([file], 'asset.png', { type: 'image/png' });
      this.result = `data:${imageFile.type};base64,${imageFile.name}`;
      this.onload?.();
    }
  }

  class MockImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = size.width;
    naturalHeight = size.height;
    width = size.width;
    height = size.height;

    set src(_src: string) {
      pendingImages.push(this);
    }
  }

  vi.stubGlobal('FileReader', MockFileReader);
  vi.stubGlobal('Image', MockImage);
  return {
    getPendingImageCount: () => pendingImages.length,
    resolveNextImage: () => {
      pendingImages.shift()?.onload?.();
    },
  };
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    useCanvasStore.setState({ document: null, error: null });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('starts from a preset and shows the editor', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    expect(screen.getByLabelText('Canvas workspace')).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: 'Canvas actions' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Upload local image' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy canvas' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save PNG' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New canvas' })).toHaveTextContent('✨');
    expect(screen.getByRole('button', { name: 'New canvas' })).toHaveTextContent('New');
    expect(screen.getByRole('button', { name: 'Upload local image' })).toHaveTextContent('🖼️');
    expect(screen.getByRole('button', { name: 'Upload local image' })).toHaveTextContent('Image');
    expect(screen.getByRole('button', { name: 'Copy canvas' })).toHaveTextContent('📋');
    expect(screen.getByRole('button', { name: 'Copy canvas' })).toHaveTextContent('Copy');
    expect(screen.getByRole('button', { name: 'Save PNG' })).toHaveTextContent('💾');
    expect(screen.getByRole('button', { name: 'Save PNG' })).toHaveTextContent('PNG');
    expect(screen.getByRole('button', { name: 'Add vertical line' }).querySelector('.toolbar-action-icon-vertical')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open tutorial' })).toHaveTextContent('Help');
    expect(screen.getByLabelText('Font size')).toHaveValue(24);
    expect(screen.getByText('Shortcuts')).toBeInTheDocument();
    expect(screen.getByText(/Ctrl\+C copies the canvas/i)).toBeInTheDocument();
  });

  it('renders the stage at the selected preset size', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /9:16/i }));

    const preview = screen.getByLabelText('Canvas preview');
    expect(preview).toBeInTheDocument();
    expect(preview.querySelector('.konvajs-content')).toHaveStyle({ width: '1080px', height: '1920px' });
    expect(parseFloat(preview.style.width)).toBeLessThan(parseFloat(preview.style.height));
  });

  it('changes the visible canvas proportions when creating a different preset', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /9:16/i }));
    const preview = screen.getByLabelText('Canvas preview');
    const portraitWidth = parseFloat(preview.style.width);
    const portraitHeight = parseFloat(preview.style.height);
    expect(portraitWidth).toBeLessThan(portraitHeight);

    await user.click(screen.getByRole('button', { name: 'New canvas' }));
    await user.click(screen.getByRole('button', { name: /Create 16:9/i }));

    expect(parseFloat(preview.style.width)).toBeGreaterThan(parseFloat(preview.style.height));
  });

  it('resizes the canvas from the bottom-right handle', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    const handle = screen.getByRole('button', { name: 'Resize canvas bottom right corner' });
    Object.defineProperty(handle, 'setPointerCapture', { configurable: true, value: vi.fn() });
    fireEvent.pointerDown(handle, { clientX: 100, clientY: 200, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 145, clientY: 230, pointerId: 1 });
    fireEvent.pointerUp(handle, { pointerId: 1 });

    const availableWidth = Math.max(320, window.innerWidth - 64);
    const availableHeight = Math.max(320, window.innerHeight - 300);
    const scale = Math.min(1, availableWidth / 1080, availableHeight / 1080);
    expect(useCanvasStore.getState().document).toMatchObject({
      width: Math.round(1080 + 45 / scale),
      height: Math.round(1080 + 30 / scale),
    });
  });

  it('updates canvas background mode and color from the toolbar', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    const modeSelect = screen.getByLabelText('Background mode');
    const colorInput = screen.getByLabelText('Background color');
    expect(modeSelect).toHaveValue('white');
    expect(colorInput).toHaveValue('#ffffff');

    fireEvent.change(modeSelect, { target: { value: 'transparent' } });
    expect(useCanvasStore.getState().document).toMatchObject({
      backgroundMode: 'transparent',
      backgroundColor: '#ffffff',
    });

    fireEvent.change(colorInput, { target: { value: '#336699' } });
    expect(useCanvasStore.getState().document).toMatchObject({
      backgroundMode: 'color',
      backgroundColor: '#336699',
    });
  });

  it('does not open the inline text editor before the canvas click completes', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    const preview = screen.getByLabelText('Canvas preview');
    const canvas = preview.querySelector('canvas');
    if (!canvas) throw new Error('Expected Konva canvas to render');
    fireEvent.mouseDown(canvas, { clientX: 140, clientY: 160 });

    expect(screen.queryByLabelText('Text input')).not.toBeInTheDocument();
  });

  it('creates text inline from a full empty canvas click and keeps the input focused for typing', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /1:1/i }));
    fireEvent.change(screen.getByLabelText('Font size'), { target: { value: '32' } });
    fireEvent.change(screen.getByLabelText('Font color'), { target: { value: '#2255aa' } });

    const preview = screen.getByLabelText('Canvas preview');
    const canvas = preview.querySelector('canvas');
    if (!canvas) throw new Error('Expected Konva canvas to render');
    await user.click(canvas);

    const editor = await screen.findByLabelText('Text input');
    expect(editor).toHaveFocus();
    await user.keyboard('Inline text{Enter}');

    await waitFor(() => expect(screen.queryByLabelText('Text input')).not.toBeInTheDocument());
    expect(useCanvasStore.getState().document?.objects).toHaveLength(1);
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({
      type: 'text',
      text: 'Inline text',
      x: 0,
      y: 0,
      fontSize: 32,
      fill: '#2255aa',
    });
  });

  it('commits text on Shift+Enter instead of creating multiline text', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /1:1/i }));

    const preview = screen.getByLabelText('Canvas preview');
    const canvas = preview.querySelector('canvas');
    if (!canvas) throw new Error('Expected Konva canvas to render');
    await user.click(canvas);

    const editor = await screen.findByLabelText('Text input');
    await user.keyboard('One line');
    fireEvent.keyDown(editor, { key: 'Enter', shiftKey: true });

    await waitFor(() => expect(screen.queryByLabelText('Text input')).not.toBeInTheDocument());
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({
      type: 'text',
      text: 'One line',
    });
  });

  it('updates selected text from toolbar controls', () => {
    saveDocument({
      ...createDocument(CANVAS_PRESETS.square),
      objects: [
        {
          id: 'text-1',
          type: 'text',
          text: 'Selected',
          x: 0,
          y: 0,
          width: 120,
          height: 40,
          rotation: 0,
          zIndex: 0,
          fontSize: 24,
          fill: '#171717',
        },
      ],
      selectedObjectId: 'text-1',
    });

    render(<App />);

    fireEvent.change(screen.getByLabelText('Font size'), { target: { value: '36' } });
    fireEvent.change(screen.getByLabelText('Font color'), { target: { value: '#ff3355' } });

    const updatedObject = useCanvasStore.getState().document?.objects[0];
    expect(updatedObject).toMatchObject({
      fontSize: 36,
      fill: '#ff3355',
    });
    expect(updatedObject?.height).toBeCloseTo(46.8);
  });

  it('clamps toolbar font size before updating selected text', () => {
    saveDocument({
      ...createDocument(CANVAS_PRESETS.square),
      objects: [
        {
          id: 'text-1',
          type: 'text',
          text: 'Selected',
          x: 0,
          y: 0,
          width: 120,
          height: 40,
          rotation: 0,
          zIndex: 0,
          fontSize: 24,
          fill: '#171717',
        },
      ],
      selectedObjectId: 'text-1',
    });

    render(<App />);

    const sizeInput = screen.getByLabelText('Font size');
    fireEvent.change(sizeInput, { target: { value: '-12' } });
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({ fontSize: 8 });
    expect(sizeInput).toHaveValue(8);

    fireEvent.change(sizeInput, { target: { value: '999' } });
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({ fontSize: 240 });
    expect(sizeInput).toHaveValue(240);

    fireEvent.change(sizeInput, { target: { value: '' } });
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({ fontSize: 8 });
    expect(sizeInput).toHaveValue(8);
  });

  it('does not write text styling fields onto selected image objects', () => {
    saveDocument({
      ...createDocument(CANVAS_PRESETS.square),
      objects: [
        {
          id: 'image-1',
          type: 'image',
          src: 'data:image/png;base64,abc',
          x: 0,
          y: 0,
          width: 120,
          height: 90,
          rotation: 0,
          zIndex: 0,
        },
      ],
      selectedObjectId: 'image-1',
    });

    render(<App />);

    fireEvent.change(screen.getByLabelText('Font size'), { target: { value: '36' } });
    fireEvent.change(screen.getByLabelText('Font color'), { target: { value: '#ff3355' } });

    const selectedImage = useCanvasStore.getState().document?.objects[0];
    expect(selectedImage).toMatchObject({
      id: 'image-1',
      type: 'image',
      width: 120,
      height: 90,
    });
    expect(selectedImage).not.toHaveProperty('fontSize');
    expect(selectedImage).not.toHaveProperty('fill');
  });

  it('hydrates a saved document into the editor', async () => {
    saveDocument({
      ...createDocument(CANVAS_PRESETS.square),
      objects: [
        {
          id: 'text-1',
          type: 'text',
          text: 'Selected',
          x: 0,
          y: 0,
          width: 120,
          height: 40,
          rotation: 0,
          zIndex: 0,
          fontSize: 24,
          fill: '#171717',
        },
      ],
      selectedObjectId: 'text-1',
    });

    render(<App />);

    expect(await screen.findByLabelText('Canvas workspace')).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: 'Selected object actions' })).toBeInTheDocument();
  });

  it('adds horizontal and vertical dark lines from the toolbar', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Add horizontal line' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add vertical line' }));

    expect(useCanvasStore.getState().document?.objects).toMatchObject([
      { type: 'line', width: 420, height: 6, fill: '#111111' },
      { type: 'line', width: 6, height: 420, fill: '#111111' },
    ]);
  });

  it('opens the tutorial from the toolbar', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Open tutorial' }));

    const dialog = screen.getByRole('dialog', { name: 'Build mock reference images quickly' });
    expect(dialog).toHaveTextContent('Drag images from a browser window directly onto the canvas');
    expect(dialog).toHaveTextContent('Ctrl+C copies the canvas as PNG');

    await userEvent.click(screen.getByRole('button', { name: 'Close tutorial' }));
    expect(screen.queryByRole('dialog', { name: 'Build mock reference images quickly' })).not.toBeInTheDocument();
  });

  it('asks before replacing the current canvas with a new preset', async () => {
    const user = userEvent.setup();
    saveDocument({
      ...createDocument(CANVAS_PRESETS.square),
      objects: [
        {
          id: 'text-1',
          type: 'text',
          text: 'Keep?',
          x: 0,
          y: 0,
          width: 120,
          height: 40,
          rotation: 0,
          zIndex: 0,
          fontSize: 24,
          fill: '#171717',
        },
      ],
      selectedObjectId: 'text-1',
    });

    render(<App />);

    await user.click(screen.getByRole('button', { name: 'New canvas' }));
    const dialog = screen.getByRole('dialog', { name: 'Create new canvas' });
    expect(dialog).toHaveTextContent('This will replace the current canvas.');

    await user.click(screen.getByRole('button', { name: 'Cancel new canvas' }));
    expect(screen.queryByRole('dialog', { name: 'Create new canvas' })).not.toBeInTheDocument();
    expect(useCanvasStore.getState().document?.objects).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'New canvas' }));
    await user.click(screen.getByRole('button', { name: /Create 16:9/i }));

    expect(useCanvasStore.getState().document).toMatchObject({ width: 1920, height: 1080, objects: [] });
  });

  it('deletes selected objects and runs undo/redo from keyboard shortcuts', async () => {
    saveDocument({
      ...createDocument(CANVAS_PRESETS.square),
      objects: [
        {
          id: 'text-1',
          type: 'text',
          text: 'Selected',
          x: 0,
          y: 0,
          width: 120,
          height: 40,
          rotation: 0,
          zIndex: 0,
          fontSize: 24,
          fill: '#171717',
        },
      ],
      selectedObjectId: 'text-1',
    });

    render(<App />);

    fireEvent.keyDown(document.body, { key: 'Delete' });
    expect(useCanvasStore.getState().document?.objects).toHaveLength(0);

    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });
    expect(useCanvasStore.getState().document?.objects).toHaveLength(1);

    fireEvent.keyDown(document.body, { key: 'y', ctrlKey: true });
    expect(useCanvasStore.getState().document?.objects).toHaveLength(0);
  });

  it('copies the canvas with Ctrl+C without requiring Ctrl+A first', async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    const clipboardItems: Array<Record<string, Blob>> = [];

    class MockClipboardItem {
      constructor(items: Record<string, Blob>) {
        clipboardItems.push(items);
      }
    }

    vi.stubGlobal('ClipboardItem', MockClipboardItem);
    vi.stubGlobal('navigator', { clipboard: { write } });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('png', { headers: { 'Content-Type': 'image/png' } })),
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,cG5n');
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));
    const copyEvent = createEvent.keyDown(document.body, { key: 'c', ctrlKey: true });
    fireEvent(document.body, copyEvent);

    await waitFor(() => expect(write).toHaveBeenCalledOnce());
    expect(copyEvent.defaultPrevented).toBe(true);
    expect(clipboardItems[0]).toHaveProperty('image/png');
  });

  it('uses physical shortcut keys so copy works on non-English layouts', async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    const clipboardItems: Array<Record<string, Blob>> = [];

    class MockClipboardItem {
      constructor(items: Record<string, Blob>) {
        clipboardItems.push(items);
      }
    }

    vi.stubGlobal('ClipboardItem', MockClipboardItem);
    vi.stubGlobal('navigator', { clipboard: { write } });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('png', { headers: { 'Content-Type': 'image/png' } })),
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,cG5n');
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));
    const copyEvent = createEvent.keyDown(document.body, { key: 'с', code: 'KeyC', ctrlKey: true });
    fireEvent(document.body, copyEvent);

    await waitFor(() => expect(write).toHaveBeenCalledOnce());
    expect(copyEvent.defaultPrevented).toBe(true);
    expect(clipboardItems[0]).toHaveProperty('image/png');
  });

  it('imports file picker images as centered canvas image objects', async () => {
    stubImageImportDecode({ width: 800, height: 500 });
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!fileInput) throw new Error('Expected hidden image file input');
    expect(fileInput).toHaveAttribute('accept', 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml');
    expect(fileInput.multiple).toBe(true);
    expect(fileInput.hidden).toBe(true);

    Object.defineProperty(fileInput, 'value', { configurable: true, writable: true, value: 'asset.png' });
    const file = new File(['png'], 'asset.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => expect(useCanvasStore.getState().document?.objects).toHaveLength(1));
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({
      type: 'image',
      src: 'data:image/png;base64,asset.png',
      mimeType: 'image/png',
      x: 140,
      y: 290,
      width: 800,
      height: 500,
    });
    expect(useCanvasStore.getState().error).toBeNull();
    expect(fileInput.value).toBe('');
  });

  it('uses current canvas dimensions when a deferred image import resolves', async () => {
    const { getPendingImageCount, resolveNextImage } = stubDeferredImageImportDecode({ width: 1200, height: 600 });
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!fileInput) throw new Error('Expected hidden image file input');
    const file = new File(['png'], 'deferred.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => expect(getPendingImageCount()).toBe(1));
    act(() => {
      useCanvasStore.getState().resizeCanvas(500, 500);
      resolveNextImage();
    });

    await waitFor(() => expect(useCanvasStore.getState().document?.objects).toHaveLength(1));
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({
      type: 'image',
      src: 'data:image/png;base64,deferred.png',
      x: 0,
      y: 125,
      width: 500,
      height: 250,
    });
  });

  it('keeps a mixed import batch error visible when a later file succeeds', async () => {
    stubImageImportDecode({ width: 320, height: 240 });
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!fileInput) throw new Error('Expected hidden image file input');
    const badFile = new File(['pdf'], 'asset.pdf', { type: 'application/pdf' });
    const goodFile = new File(['png'], 'asset.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [badFile, goodFile] } });

    await waitFor(() => expect(useCanvasStore.getState().document?.objects).toHaveLength(1));
    expect(screen.getByRole('alert')).toHaveTextContent('Unsupported image format.');
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({
      type: 'image',
      src: 'data:image/png;base64,asset.png',
    });
  });

  it('imports dropped image files and prevents browser navigation', async () => {
    stubImageImportDecode({ width: 1200, height: 600 });
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    const workspace = screen.getByLabelText('Canvas workspace');
    const file = new File(['jpeg'], 'wide.jpeg', { type: 'image/jpeg' });
    expect(fireEvent.dragOver(workspace, { dataTransfer: { files: [file] } })).toBe(false);
    expect(fireEvent.drop(workspace, { dataTransfer: { files: [file] } })).toBe(false);

    await waitFor(() => expect(useCanvasStore.getState().document?.objects).toHaveLength(1));
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({
      type: 'image',
      src: 'data:image/jpeg;base64,wide.jpeg',
      mimeType: 'image/jpeg',
      x: 0,
      y: 270,
      width: 1080,
      height: 540,
    });
  });

  it('imports pasted clipboard image files', async () => {
    stubImageImportDecode({ width: 320, height: 240 });
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    const file = new File(['webp'], 'clipboard.webp', { type: 'image/webp' });
    const pasteEvent = new Event('paste') as ClipboardEvent;
    Object.defineProperty(pasteEvent, 'clipboardData', { value: { files: [file] } });
    window.dispatchEvent(pasteEvent);

    await waitFor(() => expect(useCanvasStore.getState().document?.objects).toHaveLength(1));
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({
      type: 'image',
      src: 'data:image/webp;base64,clipboard.webp',
      mimeType: 'image/webp',
      x: 380,
      y: 420,
      width: 320,
      height: 240,
    });
  });

  it('imports pasted clipboard image items', async () => {
    stubImageImportDecode({ width: 320, height: 240 });
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    const file = new File(['png'], 'clipboard-item.png', { type: 'image/png' });
    const pasteEvent = new Event('paste') as ClipboardEvent;
    Object.defineProperty(pasteEvent, 'clipboardData', {
      value: {
        files: [],
        items: [
          {
            kind: 'file',
            getAsFile: () => file,
          },
        ],
      },
    });
    window.dispatchEvent(pasteEvent);

    await waitFor(() => expect(useCanvasStore.getState().document?.objects).toHaveLength(1));
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({
      type: 'image',
      src: 'data:image/png;base64,clipboard-item.png',
      mimeType: 'image/png',
    });
  });

  it('shows unsupported image import errors', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!fileInput) throw new Error('Expected hidden image file input');
    const file = new File(['pdf'], 'asset.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(await screen.findByRole('alert')).toHaveTextContent('Unsupported image format.');
    expect(useCanvasStore.getState().document?.objects).toHaveLength(0);
  });
});

describe('InlineTextEditor', () => {
  it('commits at most once when blur follows Enter', async () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();
    const user = userEvent.setup();

    render(
      <InlineTextEditor x={0} y={0} initialFontSize={48} initialFill="#111111" onCommit={onCommit} onCancel={onCancel} />,
    );

    const editor = screen.getByLabelText('Text input');
    await user.type(editor, 'Draft{Enter}');
    fireEvent.blur(editor);

    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith('Draft');
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('cancels at most once when blur follows Escape', async () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();
    const user = userEvent.setup();

    render(
      <InlineTextEditor x={0} y={0} initialFontSize={48} initialFill="#111111" onCommit={onCommit} onCancel={onCancel} />,
    );

    const editor = screen.getByLabelText('Text input');
    await user.type(editor, 'Draft{Escape}');
    fireEvent.blur(editor);

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCommit).not.toHaveBeenCalled();
  });
});

describe('CanvasResizeHandles', () => {
  it('resizes when pointer capture is unavailable', () => {
    const onResize = vi.fn();
    render(<CanvasResizeHandles width={200} height={160} onResize={onResize} />);

    const handle = screen.getByRole('button', { name: 'Resize canvas right edge' });
    fireEvent.pointerDown(handle, { clientX: 10, clientY: 10, pointerId: 7 });
    fireEvent.pointerMove(handle, { clientX: 45, clientY: 10, pointerId: 7 });

    expect(onResize).toHaveBeenLastCalledWith(235, 160);
  });

  it('converts scaled pointer drags back to canvas dimensions', () => {
    const onResize = vi.fn();
    render(<CanvasResizeHandles width={300} height={200} scale={0.5} onResize={onResize} />);

    const handle = screen.getByRole('button', { name: 'Resize canvas right edge' });
    fireEvent.pointerDown(handle, { clientX: 10, clientY: 10, pointerId: 7 });
    fireEvent.pointerMove(handle, { clientX: 45, clientY: 10, pointerId: 7 });

    expect(onResize).toHaveBeenLastCalledWith(370, 200);
  });

  it('ignores non-active pointers and clears on active lost capture', () => {
    const onResize = vi.fn();
    render(<CanvasResizeHandles width={200} height={160} onResize={onResize} />);

    const handle = screen.getByRole('button', { name: 'Resize canvas right edge' });
    Object.defineProperty(handle, 'setPointerCapture', { configurable: true, value: vi.fn() });
    fireEvent.pointerDown(handle, { clientX: 10, clientY: 10, pointerId: 7 });

    fireEvent.pointerMove(handle, { clientX: 40, clientY: 10, pointerId: 8 });
    expect(onResize).not.toHaveBeenCalled();

    fireEvent.pointerMove(handle, { clientX: 40, clientY: 10, pointerId: 7 });
    expect(onResize).toHaveBeenLastCalledWith(230, 160);

    fireEvent.lostPointerCapture(handle, { pointerId: 8 });
    fireEvent.pointerMove(handle, { clientX: 50, clientY: 10, pointerId: 7 });
    expect(onResize).toHaveBeenLastCalledWith(240, 160);

    fireEvent.lostPointerCapture(handle, { pointerId: 7 });
    fireEvent.pointerMove(handle, { clientX: 60, clientY: 10, pointerId: 7 });
    expect(onResize).toHaveBeenCalledTimes(2);
  });

  it('clears active resize on pointer cancel only for the active pointer', () => {
    const onResize = vi.fn();
    render(<CanvasResizeHandles width={200} height={160} onResize={onResize} />);

    const handle = screen.getByRole('button', { name: 'Resize canvas bottom edge' });
    Object.defineProperty(handle, 'setPointerCapture', { configurable: true, value: vi.fn() });
    fireEvent.pointerDown(handle, { clientX: 10, clientY: 20, pointerId: 12 });

    fireEvent.pointerCancel(handle, { pointerId: 13 });
    fireEvent.pointerMove(handle, { clientX: 10, clientY: 45, pointerId: 12 });
    expect(onResize).toHaveBeenLastCalledWith(200, 185);

    fireEvent.pointerCancel(handle, { pointerId: 12 });
    fireEvent.pointerMove(handle, { clientX: 10, clientY: 65, pointerId: 12 });
    expect(onResize).toHaveBeenCalledTimes(1);
  });

  it('resizes from a left edge pointer drag', () => {
    const onResize = vi.fn();
    render(<CanvasResizeHandles width={300} height={200} onResize={onResize} />);

    const handle = screen.getByRole('button', { name: 'Resize canvas left edge' });
    Object.defineProperty(handle, 'setPointerCapture', { configurable: true, value: vi.fn() });
    fireEvent.pointerDown(handle, { clientX: 200, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 225, clientY: 130, pointerId: 1 });

    expect(onResize).toHaveBeenLastCalledWith(275, 200);
  });

  it('resizes with keyboard arrows using handle direction', () => {
    const onResize = vi.fn();
    render(<CanvasResizeHandles width={300} height={200} onResize={onResize} />);

    const leftHandle = screen.getByRole('button', { name: 'Resize canvas left edge' });
    const leftEvent = createEvent.keyDown(leftHandle, { key: 'ArrowLeft' });
    fireEvent(leftHandle, leftEvent);
    expect(onResize).toHaveBeenLastCalledWith(310, 200);
    expect(leftEvent.defaultPrevented).toBe(true);

    const topHandle = screen.getByRole('button', { name: 'Resize canvas top edge' });
    const topEvent = createEvent.keyDown(topHandle, { key: 'ArrowUp', shiftKey: true });
    fireEvent(topHandle, topEvent);
    expect(onResize).toHaveBeenLastCalledWith(300, 250);
    expect(topEvent.defaultPrevented).toBe(true);

    const ignoredEvent = createEvent.keyDown(leftHandle, { key: 'Enter' });
    fireEvent(leftHandle, ignoredEvent);
    expect(onResize).toHaveBeenCalledTimes(2);
    expect(ignoredEvent.defaultPrevented).toBe(false);
  });
});

describe('SelectionTransformer helpers', () => {
  it('keeps object transform controls large enough on scaled canvases', () => {
    expect(getTransformerControlConfig(1)).toMatchObject({
      anchorSize: 18,
      anchorHitStrokeWidth: 28,
      rotateAnchorOffset: 58,
      borderStrokeWidth: 2,
    });

    expect(getTransformerControlConfig(0.5)).toMatchObject({
      anchorSize: 36,
      anchorHitStrokeWidth: 56,
      rotateAnchorOffset: 116,
      borderStrokeWidth: 4,
    });
  });

  it('finds selected nodes with ids that are unsafe as CSS selectors', () => {
    type NodePredicate = (node: Konva.Node) => boolean;
    const selectedNode = { id: () => '4befbd11-013c-4202-b9d3-5222a53a245a' } as Konva.Node;
    const stage = {
      findOne: vi.fn((selector: string | NodePredicate) =>
        typeof selector === 'function' && selector(selectedNode) ? selectedNode : undefined,
      ),
    } as Pick<Konva.Stage, 'findOne'>;

    expect(findKonvaNodeById(stage, '4befbd11-013c-4202-b9d3-5222a53a245a')).toBe(selectedNode);
  });
});
