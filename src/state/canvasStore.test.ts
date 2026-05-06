import { beforeEach, describe, expect, it } from 'vitest';
import { CANVAS_PRESETS } from '../domain/presets';
import { useCanvasStore } from './canvasStore';

describe('canvas store', () => {
  beforeEach(() => {
    useCanvasStore.setState({ document: null, error: null });
  });

  it('starts from a preset and updates background', () => {
    useCanvasStore.getState().startFromPreset(CANVAS_PRESETS.portrait);
    useCanvasStore.getState().setBackground('transparent');

    expect(useCanvasStore.getState().document).toMatchObject({
      width: 1080,
      height: 1440,
      backgroundMode: 'transparent',
    });
  });

  it('adds text and deletes the selected object', () => {
    useCanvasStore.getState().startFromPreset(CANVAS_PRESETS.square);
    useCanvasStore.getState().addText({ text: 'Hi', x: 10, y: 20, fontSize: 40, fill: '#222222' });
    const selected = useCanvasStore.getState().document?.selectedObjectId;

    expect(selected).toBeTruthy();

    useCanvasStore.getState().deleteSelected();

    expect(useCanvasStore.getState().document?.objects).toEqual([]);
  });
});
