import { useRef } from 'react';
import { useCanvasStore } from '../state/canvasStore';
import { Toolbar } from './Toolbar';

export function EditorShell() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const document = useCanvasStore((state) => state.document);
  const error = useCanvasStore((state) => state.error);
  const deleteSelected = useCanvasStore((state) => state.deleteSelected);
  const bringSelectedForward = useCanvasStore((state) => state.bringSelectedForward);
  const sendSelectedBackward = useCanvasStore((state) => state.sendSelectedBackward);

  if (!document) return null;

  return (
    <section className="editor-shell" aria-label="Canvas workspace">
      <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" hidden />
      <Toolbar
        hasSelection={Boolean(document.selectedObjectId)}
        onPickFile={() => fileInputRef.current?.click()}
        onDownload={() => undefined}
        onCopy={() => undefined}
        onDelete={deleteSelected}
        onBringForward={bringSelectedForward}
        onSendBackward={sendSelectedBackward}
      />
      <div className="canvas-viewport">
        <div className="canvas-preview" style={{ aspectRatio: `${document.width} / ${document.height}` }} />
      </div>
      {error ? (
        <p className="toast" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
