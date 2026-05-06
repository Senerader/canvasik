import { render, screen } from '@testing-library/react';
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

  it('sizes the preview from the selected preset aspect ratio', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /9:16/i }));

    const preview = screen.getByLabelText('Canvas preview');
    expect(preview.style.getPropertyValue('--canvas-ratio')).toBe('1080 / 1920');
    expect(preview.style.getPropertyValue('--canvas-preview-width')).toBe(
      'min(82vw, 960px, calc(56.25vh - 99px))',
    );
    expect(preview.style.getPropertyValue('--canvas-preview-height')).toBe(
      'min(145.7778vw, 1706.6667px, calc(100vh - 176px))',
    );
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
