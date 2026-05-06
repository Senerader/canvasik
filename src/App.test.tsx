import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { InlineTextEditor } from './components/InlineTextEditor';
import { createDocument } from './domain/document';
import { CANVAS_PRESETS } from './domain/presets';
import { saveDocument } from './features/persistence/persistence';
import { useCanvasStore } from './state/canvasStore';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    useCanvasStore.setState({ document: null, error: null });
  });

  it('starts from a preset and shows the editor', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    expect(screen.getByLabelText('Canvas workspace')).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: 'Canvas actions' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /PNG/i })).toBeInTheDocument();
  });

  it('renders the stage at the selected preset size', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /9:16/i }));

    const preview = screen.getByLabelText('Canvas preview');
    expect(preview).toBeInTheDocument();
    expect(preview.querySelector('.konvajs-content')).toHaveStyle({ width: '1080px', height: '1920px' });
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
    fireEvent.change(screen.getByLabelText('Text size'), { target: { value: '32' } });
    fireEvent.change(screen.getByLabelText('Text color'), { target: { value: '#2255aa' } });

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

    fireEvent.change(screen.getByLabelText('Text size'), { target: { value: '36' } });
    fireEvent.change(screen.getByLabelText('Text color'), { target: { value: '#ff3355' } });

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

    const sizeInput = screen.getByLabelText('Text size');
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

    fireEvent.change(screen.getByLabelText('Text size'), { target: { value: '36' } });
    fireEvent.change(screen.getByLabelText('Text color'), { target: { value: '#ff3355' } });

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
