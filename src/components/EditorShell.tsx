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
import { importImageFile } from '../features/images/imageImport';
import { useCanvasStore } from '../state/canvasStore';
import { CanvasResizeHandles } from './CanvasResizeHandles';
import { CanvasStage } from './CanvasStage';
import { InlineTextEditor } from './InlineTextEditor';
import { Toolbar } from './Toolbar';

const unsupportedImageMessage = 'Unsupported image format.';

const clampFontSize = (value: number) => {
  if (!Number.isFinite(value)) return 8;
  return Math.min(240, Math.max(8, Math.round(value)));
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

export function EditorShell() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const [textDraft, setTextDraft] = useState<{ x: number; y: number } | null>(null);
  const [textColor, setTextColor] = useState('#111111');
  const [fontSize, setFontSize] = useState(48);
  const document = useCanvasStore((state) => state.document);
  const error = useCanvasStore((state) => state.error);
  const addImage = useCanvasStore((state) => state.addImage);
  const addText = useCanvasStore((state) => state.addText);
  const setError = useCanvasStore((state) => state.setError);
  const updateSelected = useCanvasStore((state) => state.updateSelected);
  const deleteSelected = useCanvasStore((state) => state.deleteSelected);
  const bringSelectedForward = useCanvasStore((state) => state.bringSelectedForward);
  const sendSelectedBackward = useCanvasStore((state) => state.sendSelectedBackward);
  const resizeCanvas = useCanvasStore((state) => state.resizeCanvas);
  const setBackground = useCanvasStore((state) => state.setBackground);
  const selectedObject = document?.objects.find((object) => object.id === document.selectedObjectId) ?? null;
  const visibleFontSize = selectedObject?.type === 'text' ? selectedObject.fontSize : fontSize;
  const visibleTextColor = selectedObject?.type === 'text' ? selectedObject.fill : textColor;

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

  const exportBlob = async () => {
    const stage = stageRef.current;
    if (!stage) throw new Error(CANVAS_EXPORT_UNAVAILABLE_MESSAGE);
    return dataUrlToBlob(exportStageToDataUrl(stage));
  };

  const downloadPng = async () => {
    try {
      downloadBlob(await exportBlob(), 'canvasik.png');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'PNG export failed.');
    }
  };

  const copyPng = async () => {
    try {
      await copyBlobToClipboard(await exportBlob());
    } catch (error) {
      setError(getCopyPngErrorMessage(error));
    }
  };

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
        onPickFile={() => fileInputRef.current?.click()}
        onDownload={downloadPng}
        onCopy={copyPng}
        onDelete={deleteSelected}
        onBringForward={bringSelectedForward}
        onSendBackward={sendSelectedBackward}
      />
      <div className="canvas-viewport">
        <div className="stage-wrap">
          <CanvasStage stageRef={stageRef} onCanvasClick={(point) => setTextDraft(point)}>
            {textDraft ? (
              <InlineTextEditor
                x={textDraft.x}
                y={textDraft.y}
                initialFontSize={fontSize}
                initialFill={textColor}
                onCommit={(text) => {
                  addText({ text, x: textDraft.x, y: textDraft.y, fontSize, fill: textColor });
                  setTextDraft(null);
                }}
                onCancel={() => setTextDraft(null)}
              />
            ) : null}
          </CanvasStage>
          <CanvasResizeHandles width={document.width} height={document.height} onResize={resizeCanvas} />
        </div>
      </div>
      {error ? (
        <p className="toast" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
