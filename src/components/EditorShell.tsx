import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import type Konva from 'konva';
import {
  CANVAS_EXPORT_UNAVAILABLE_MESSAGE,
  copyBlobToClipboard,
  dataUrlToBlob,
  downloadBlob,
  exportStageToDataUrl,
  getCopyPngErrorMessage,
} from '../features/export/exportCanvas';
import { PRESET_LIST } from '../domain/presets';
import type { CanvasObject, TextObject } from '../domain/document';
import { importImageFile } from '../features/images/imageImport';
import { useCanvasStore } from '../state/canvasStore';
import { CanvasResizeHandles } from './CanvasResizeHandles';
import { CanvasStage } from './CanvasStage';
import { InlineTextEditor } from './InlineTextEditor';
import { Toolbar } from './Toolbar';
import { TutorialModal } from './TutorialModal';

const unsupportedImageMessage = 'Unsupported image format.';

const clampFontSize = (value: number) => {
  if (!Number.isFinite(value)) return 8;
  return Math.min(240, Math.max(8, Math.round(value)));
};

const getViewportSize = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

const getCanvasScale = (width: number, height: number, viewport: { width: number; height: number }) => {
  const availableWidth = Math.max(320, viewport.width - 64);
  const availableHeight = Math.max(320, viewport.height - 300);
  return Math.min(1, availableWidth / width, availableHeight / height);
};

const getClipboardFiles = (clipboardData: DataTransfer | null): File[] => {
  if (!clipboardData) return [];

  const files = Array.from(clipboardData.files);
  if (files.length > 0) return files;

  return Array.from(clipboardData.items)
    .filter((item) => item.kind === 'file')
    .map((item) => item.getAsFile())
    .filter((file): file is File => file !== null);
};

const isTextObject = (object: CanvasObject): object is TextObject => object.type === 'text';

export function EditorShell() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const [textDraft, setTextDraft] = useState<{ x: number; y: number } | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [isNewCanvasDialogOpen, setIsNewCanvasDialogOpen] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [textColor, setTextColor] = useState('#111111');
  const [fontSize, setFontSize] = useState(24);
  const [viewportSize, setViewportSize] = useState(getViewportSize);
  const document = useCanvasStore((state) => state.document);
  const error = useCanvasStore((state) => state.error);
  const canUndo = useCanvasStore((state) => state.canUndo);
  const canRedo = useCanvasStore((state) => state.canRedo);
  const startFromPreset = useCanvasStore((state) => state.startFromPreset);
  const addImage = useCanvasStore((state) => state.addImage);
  const addText = useCanvasStore((state) => state.addText);
  const addHorizontalLine = useCanvasStore((state) => state.addHorizontalLine);
  const addVerticalLine = useCanvasStore((state) => state.addVerticalLine);
  const setError = useCanvasStore((state) => state.setError);
  const updateSelected = useCanvasStore((state) => state.updateSelected);
  const deleteSelected = useCanvasStore((state) => state.deleteSelected);
  const bringSelectedForward = useCanvasStore((state) => state.bringSelectedForward);
  const sendSelectedBackward = useCanvasStore((state) => state.sendSelectedBackward);
  const resizeCanvas = useCanvasStore((state) => state.resizeCanvas);
  const setBackground = useCanvasStore((state) => state.setBackground);
  const undo = useCanvasStore((state) => state.undo);
  const redo = useCanvasStore((state) => state.redo);
  const selectedObject = document?.objects.find((object) => object.id === document.selectedObjectId) ?? null;
  const editingText =
    document?.objects.find((object): object is TextObject => object.id === editingTextId && isTextObject(object)) ??
    null;
  const visibleFontSize = selectedObject?.type === 'text' ? selectedObject.fontSize : fontSize;
  const visibleTextColor = selectedObject?.type === 'text' ? selectedObject.fill : textColor;
  const canvasScale = document ? getCanvasScale(document.width, document.height, viewportSize) : 1;

  useEffect(() => {
    const handleResize = () => setViewportSize(getViewportSize());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const changeFontSize = (nextFontSize: number) => {
    const clampedFontSize = clampFontSize(nextFontSize);
    setFontSize(clampedFontSize);
    if (selectedObject?.type === 'text') {
      updateSelected({ fontSize: clampedFontSize, height: clampedFontSize * 1.3 });
    }
  };

  const changeTextColor = (nextColor: string) => {
    setTextColor(nextColor);
    if (selectedObject?.type === 'text') {
      updateSelected({ fill: nextColor });
    }
  };

  const importFiles = useCallback(
    async (files: FileList | File[]) => {
      if (!useCanvasStore.getState().document) return;
      const failures: string[] = [];

      for (const file of Array.from(files)) {
        try {
          const imported = await importImageFile(file, () => {
            const currentDocument = useCanvasStore.getState().document;
            if (!currentDocument) throw new Error('No canvas is open.');
            return { width: currentDocument.width, height: currentDocument.height };
          });
          const currentDocument = useCanvasStore.getState().document;
          if (!currentDocument) return;

          addImage({
            src: imported.src,
            mimeType: imported.mimeType,
            x: Math.round((currentDocument.width - imported.width) / 2),
            y: Math.round((currentDocument.height - imported.height) / 2),
            width: imported.width,
            height: imported.height,
          });
        } catch (error) {
          failures.push(error instanceof Error ? error.message : unsupportedImageMessage);
        }
      }

      setError(failures.length > 0 ? failures[0] : null);
    },
    [addImage, setError],
  );

  const changeImageFile = (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.currentTarget;
    if (files && files.length > 0) {
      void importFiles(files);
    }
    event.currentTarget.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    if (event.dataTransfer.files.length > 0) {
      void importFiles(event.dataTransfer.files);
    }
  };

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const files = getClipboardFiles(event.clipboardData);
      if (files.length > 0) {
        void importFiles(files);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [importFiles]);

  const exportBlob = useCallback(async () => {
    const stage = stageRef.current;
    if (!stage) throw new Error(CANVAS_EXPORT_UNAVAILABLE_MESSAGE);
    return dataUrlToBlob(exportStageToDataUrl(stage));
  }, []);

  const downloadPng = useCallback(async () => {
    try {
      downloadBlob(await exportBlob(), 'canvasik.png');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'PNG export failed.');
    }
  }, [exportBlob, setError]);

  const copyPng = useCallback(async () => {
    try {
      await copyBlobToClipboard(await exportBlob());
    } catch (error) {
      setError(getCopyPngErrorMessage(error));
    }
  }, [exportBlob, setError]);

  const clearBrowserSelection = () => {
    window.getSelection()?.removeAllRanges();
  };

  useEffect(() => {
    const isEditingText = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditingText(event.target)) return;

      const key = event.key.toLowerCase();
      const code = event.code;
      const isModifierShortcut = event.ctrlKey || event.metaKey;

      if (key === 'delete' || key === 'backspace') {
        event.preventDefault();
        deleteSelected();
        return;
      }

      if (isModifierShortcut && (code === 'KeyZ' || key === 'z')) {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }

      if (isModifierShortcut && (code === 'KeyY' || key === 'y')) {
        event.preventDefault();
        redo();
        return;
      }

      if (isModifierShortcut && (code === 'KeyC' || key === 'c')) {
        event.preventDefault();
        clearBrowserSelection();
        void copyPng();
      }
    };

    globalThis.document.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => globalThis.document.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [copyPng, deleteSelected, redo, undo]);

  if (!document) return null;

  return (
    <section className="editor-shell" aria-label="Canvas workspace" onDragOver={handleDragOver} onDrop={handleDrop}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
        multiple
        hidden
        onChange={changeImageFile}
      />
      <Toolbar
        hasSelection={Boolean(document.selectedObjectId)}
        fontSize={visibleFontSize}
        textColor={visibleTextColor}
        backgroundMode={document.backgroundMode}
        backgroundColor={document.backgroundColor}
        onFontSizeChange={changeFontSize}
        onTextColorChange={changeTextColor}
        onBackgroundModeChange={(mode) => setBackground(mode)}
        onBackgroundColorChange={(color) => setBackground('color', color)}
        onNewCanvas={() => setIsNewCanvasDialogOpen(true)}
        onPickFile={() => fileInputRef.current?.click()}
        onDownload={downloadPng}
        onCopy={copyPng}
        onDelete={deleteSelected}
        onBringForward={bringSelectedForward}
        onSendBackward={sendSelectedBackward}
        onAddHorizontalLine={addHorizontalLine}
        onAddVerticalLine={addVerticalLine}
        onUndo={undo}
        onRedo={redo}
        onHelp={() => setIsTutorialOpen(true)}
        canUndo={canUndo}
        canRedo={canRedo}
      />
      <div className="canvas-viewport">
        <div className="stage-wrap">
          <CanvasStage
            stageRef={stageRef}
            scale={canvasScale}
            onCanvasClick={(point) => {
              setEditingTextId(null);
              setTextDraft(point);
            }}
            onEditText={(objectId) => {
              setTextDraft(null);
              setEditingTextId(objectId);
            }}
          >
            {textDraft ? (
              <InlineTextEditor
                x={textDraft.x}
                y={textDraft.y}
                scale={canvasScale}
                initialFontSize={fontSize}
                initialFill={textColor}
                onCommit={(text) => {
                  addText({ text, x: textDraft.x, y: textDraft.y, fontSize, fill: textColor });
                  setTextDraft(null);
                }}
                onCancel={() => setTextDraft(null)}
              />
            ) : null}
            {editingText ? (
              <InlineTextEditor
                x={editingText.x}
                y={editingText.y}
                scale={canvasScale}
                initialFontSize={editingText.fontSize}
                initialFill={editingText.fill}
                initialValue={editingText.text}
                onCommit={(text) => {
                  useCanvasStore.getState().select(editingText.id);
                  updateSelected({
                    text,
                    width: Math.max(text.length * editingText.fontSize * 0.6, editingText.fontSize * 2),
                    height: editingText.fontSize * 1.3,
                  });
                  setEditingTextId(null);
                }}
                onCancel={() => setEditingTextId(null)}
              />
            ) : null}
          </CanvasStage>
          <CanvasResizeHandles width={document.width} height={document.height} scale={canvasScale} onResize={resizeCanvas} />
        </div>
      </div>
      {isNewCanvasDialogOpen ? (
        <div className="modal-backdrop">
          <section className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="new-canvas-title">
            <h2 id="new-canvas-title">Create new canvas</h2>
            <p>This will replace the current canvas.</p>
            <div className="modal-preset-grid">
              {PRESET_LIST.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => {
                    startFromPreset(preset);
                    setIsNewCanvasDialogOpen(false);
                  }}
                >
                  Create {preset.label}
                </button>
              ))}
            </div>
            <button type="button" aria-label="Cancel new canvas" onClick={() => setIsNewCanvasDialogOpen(false)}>
              Cancel
            </button>
          </section>
        </div>
      ) : null}
      {isTutorialOpen ? <TutorialModal onClose={() => setIsTutorialOpen(false)} /> : null}
      {error ? (
        <p className="toast" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
