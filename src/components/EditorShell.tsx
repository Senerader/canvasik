import { useRef, useState } from 'react';
import { useCanvasStore } from '../state/canvasStore';
import { CanvasStage } from './CanvasStage';
import { InlineTextEditor } from './InlineTextEditor';
import { Toolbar } from './Toolbar';

const clampFontSize = (value: number) => {
  if (!Number.isFinite(value)) return 8;
  return Math.min(240, Math.max(8, Math.round(value)));
};

export function EditorShell() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [textDraft, setTextDraft] = useState<{ x: number; y: number } | null>(null);
  const [textColor, setTextColor] = useState('#111111');
  const [fontSize, setFontSize] = useState(48);
  const document = useCanvasStore((state) => state.document);
  const error = useCanvasStore((state) => state.error);
  const addText = useCanvasStore((state) => state.addText);
  const updateSelected = useCanvasStore((state) => state.updateSelected);
  const deleteSelected = useCanvasStore((state) => state.deleteSelected);
  const bringSelectedForward = useCanvasStore((state) => state.bringSelectedForward);
  const sendSelectedBackward = useCanvasStore((state) => state.sendSelectedBackward);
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

  if (!document) return null;

  return (
    <section className="editor-shell" aria-label="Canvas workspace">
      <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" hidden />
      <Toolbar
        hasSelection={Boolean(document.selectedObjectId)}
        fontSize={visibleFontSize}
        textColor={visibleTextColor}
        onFontSizeChange={changeFontSize}
        onTextColorChange={changeTextColor}
        onPickFile={() => fileInputRef.current?.click()}
        onDownload={() => undefined}
        onCopy={() => undefined}
        onDelete={deleteSelected}
        onBringForward={bringSelectedForward}
        onSendBackward={sendSelectedBackward}
      />
      <div className="canvas-viewport">
        <CanvasStage onCanvasClick={setTextDraft}>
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
      </div>
      {error ? (
        <p className="toast" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
