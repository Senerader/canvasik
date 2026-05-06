import { useRef, type CSSProperties } from 'react';
import { useCanvasStore } from '../state/canvasStore';
import { Toolbar } from './Toolbar';

const PREVIEW_MAX_WIDTH_VW = 82;
const PREVIEW_MAX_WIDTH_PX = 960;
const PREVIEW_VERTICAL_CHROME_PX = 176;

function formatCssNumber(value: number): string {
  return Number(value.toFixed(4)).toString();
}

export function EditorShell() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const document = useCanvasStore((state) => state.document);
  const error = useCanvasStore((state) => state.error);
  const deleteSelected = useCanvasStore((state) => state.deleteSelected);
  const bringSelectedForward = useCanvasStore((state) => state.bringSelectedForward);
  const sendSelectedBackward = useCanvasStore((state) => state.sendSelectedBackward);

  if (!document) return null;

  const canvasRatio = document.width / document.height;
  const inverseCanvasRatio = document.height / document.width;
  const canvasPreviewStyle = {
    '--canvas-ratio': `${document.width} / ${document.height}`,
    '--canvas-preview-width': `min(${PREVIEW_MAX_WIDTH_VW}vw, ${PREVIEW_MAX_WIDTH_PX}px, calc(${formatCssNumber(
      100 * canvasRatio,
    )}vh - ${formatCssNumber(PREVIEW_VERTICAL_CHROME_PX * canvasRatio)}px))`,
    '--canvas-preview-height': `min(${formatCssNumber(
      PREVIEW_MAX_WIDTH_VW * inverseCanvasRatio,
    )}vw, ${formatCssNumber(PREVIEW_MAX_WIDTH_PX * inverseCanvasRatio)}px, calc(100vh - ${PREVIEW_VERTICAL_CHROME_PX}px))`,
  } as CSSProperties;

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
        <div className="canvas-preview" aria-label="Canvas preview" style={canvasPreviewStyle} />
      </div>
      {error ? (
        <p className="toast" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
