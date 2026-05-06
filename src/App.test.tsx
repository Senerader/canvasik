import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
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

  it('creates text inline from an empty canvas click', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));
    fireEvent.change(screen.getByLabelText('Text size'), { target: { value: '32' } });
    fireEvent.change(screen.getByLabelText('Text color'), { target: { value: '#2255aa' } });

    const preview = screen.getByLabelText('Canvas preview');
    const canvas = preview.querySelector('canvas');
    if (!canvas) throw new Error('Expected Konva canvas to render');
    fireEvent.mouseDown(canvas, { clientX: 140, clientY: 160 });

    const editor = await screen.findByLabelText('Text input');
    await userEvent.type(editor, 'Inline text{Enter}');

    await waitFor(() => expect(screen.queryByLabelText('Text input')).not.toBeInTheDocument());
    expect(useCanvasStore.getState().document?.objects).toHaveLength(1);
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({
      type: 'text',
      text: 'Inline text',
      x: 140,
      y: 160,
      fontSize: 32,
      fill: '#2255aa',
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
