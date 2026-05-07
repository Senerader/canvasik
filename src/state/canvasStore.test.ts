import { beforeEach, describe, expect, it } from 'vitest';
import { CANVAS_PRESETS } from '../domain/presets';
import { clearSavedDocument, loadSavedDocument, saveDocument } from '../features/persistence/persistence';
import { useCanvasStore } from './canvasStore';

describe('canvas store', () => {
  beforeEach(() => {
    useCanvasStore.setState({ document: null, error: null });
    clearSavedDocument();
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

  it('adds line objects and restores mutations with undo and redo', () => {
    useCanvasStore.getState().startFromPreset(CANVAS_PRESETS.square);

    useCanvasStore.getState().addHorizontalLine();
    useCanvasStore.getState().addVerticalLine();
    expect(useCanvasStore.getState().document?.objects.map((object) => object.type)).toEqual(['line', 'line']);
    expect(useCanvasStore.getState().canUndo).toBe(true);
    expect(useCanvasStore.getState().canRedo).toBe(false);

    useCanvasStore.getState().undo();
    expect(useCanvasStore.getState().document?.objects).toHaveLength(1);
    expect(useCanvasStore.getState().canRedo).toBe(true);

    useCanvasStore.getState().redo();
    expect(useCanvasStore.getState().document?.objects).toHaveLength(2);
  });

  it('does not record selection changes in undo history', () => {
    useCanvasStore.getState().startFromPreset(CANVAS_PRESETS.square);
    useCanvasStore.getState().addText({ text: 'A', x: 0, y: 0, fontSize: 24, fill: '#000000' });
    const firstId = useCanvasStore.getState().document?.selectedObjectId;
    useCanvasStore.getState().addText({ text: 'B', x: 10, y: 10, fontSize: 24, fill: '#000000' });
    if (!firstId) throw new Error('Expected first text object to be selected');

    useCanvasStore.getState().select(firstId);
    useCanvasStore.getState().undo();

    expect(useCanvasStore.getState().document?.objects).toHaveLength(1);
    expect(useCanvasStore.getState().document?.objects[0]).toMatchObject({ text: 'A' });
  });

  it('persists document mutations', () => {
    useCanvasStore.getState().startFromPreset(CANVAS_PRESETS.landscape);
    useCanvasStore.getState().setBackground('color', '#123456');

    expect(loadSavedDocument()).toMatchObject({
      width: 1440,
      height: 1080,
      backgroundMode: 'color',
      backgroundColor: '#123456',
    });
  });

  it('hydrates a saved document', () => {
    const savedDocument = {
      width: 1920,
      height: 1080,
      backgroundMode: 'transparent' as const,
      backgroundColor: '#ffffff',
      objects: [],
      selectedObjectId: null,
    };

    saveDocument(savedDocument);
    useCanvasStore.getState().hydrate();

    expect(useCanvasStore.getState().document).toEqual(savedDocument);
  });

  it('updates the selected object and brings it forward', () => {
    useCanvasStore.getState().startFromPreset(CANVAS_PRESETS.square);
    useCanvasStore.getState().addText({ text: 'Back', x: 10, y: 20, fontSize: 40, fill: '#222222' });
    const backId = useCanvasStore.getState().document?.selectedObjectId;
    if (!backId) throw new Error('Expected first text object to be selected');

    useCanvasStore.getState().addText({ text: 'Front', x: 80, y: 90, fontSize: 32, fill: '#444444' });
    useCanvasStore.getState().select(backId);
    useCanvasStore.getState().updateSelected({ text: 'Updated', x: 30 });
    useCanvasStore.getState().bringSelectedForward();

    const objects = useCanvasStore.getState().document?.objects ?? [];
    expect(objects).toHaveLength(2);
    expect(objects[1]).toMatchObject({
      id: backId,
      text: 'Updated',
      x: 30,
      zIndex: 1,
    });
    expect(useCanvasStore.getState().document?.selectedObjectId).toBe(backId);
  });

  it('sends the selected object backward', () => {
    useCanvasStore.getState().startFromPreset(CANVAS_PRESETS.square);
    useCanvasStore.getState().addText({ text: 'Back', x: 10, y: 20, fontSize: 40, fill: '#222222' });
    useCanvasStore.getState().addText({ text: 'Front', x: 80, y: 90, fontSize: 32, fill: '#444444' });
    const frontId = useCanvasStore.getState().document?.selectedObjectId;
    if (!frontId) throw new Error('Expected second text object to be selected');

    useCanvasStore.getState().sendSelectedBackward();

    const objects = useCanvasStore.getState().document?.objects ?? [];
    expect(objects).toHaveLength(2);
    expect(objects[0]).toMatchObject({
      id: frontId,
      text: 'Front',
      zIndex: 0,
    });
    expect(useCanvasStore.getState().document?.selectedObjectId).toBe(frontId);
  });
});
