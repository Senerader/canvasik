import { useRef, type PointerEvent } from 'react';

interface CanvasResizeHandlesProps {
  width: number;
  height: number;
  onResize: (width: number, height: number) => void;
}

const HANDLES = [
  { key: 'top', x: 0, y: -1, label: 'Resize canvas top edge' },
  { key: 'right', x: 1, y: 0, label: 'Resize canvas right edge' },
  { key: 'bottom', x: 0, y: 1, label: 'Resize canvas bottom edge' },
  { key: 'left', x: -1, y: 0, label: 'Resize canvas left edge' },
  { key: 'top-left', x: -1, y: -1, label: 'Resize canvas top left corner' },
  { key: 'top-right', x: 1, y: -1, label: 'Resize canvas top right corner' },
  { key: 'bottom-right', x: 1, y: 1, label: 'Resize canvas bottom right corner' },
  { key: 'bottom-left', x: -1, y: 1, label: 'Resize canvas bottom left corner' },
] as const;

type ResizeHandle = (typeof HANDLES)[number];

export function CanvasResizeHandles({ width, height, onResize }: CanvasResizeHandlesProps) {
  const startRef = useRef<{ x: number; y: number; width: number; height: number; handle: ResizeHandle } | null>(null);

  const beginResize = (event: PointerEvent<HTMLButtonElement>, handle: ResizeHandle) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    startRef.current = { x: event.clientX, y: event.clientY, width, height, handle };
  };

  const moveResize = (event: PointerEvent<HTMLButtonElement>) => {
    const start = startRef.current;
    if (!start) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    onResize(start.width + deltaX * start.handle.x, start.height + deltaY * start.handle.y);
  };

  return (
    <>
      {HANDLES.map((handle) => (
        <button
          key={handle.key}
          type="button"
          className={`canvas-resize-handle canvas-resize-handle-${handle.key}`}
          aria-label={handle.label}
          onPointerDown={(event) => beginResize(event, handle)}
          onPointerMove={moveResize}
          onPointerUp={() => {
            startRef.current = null;
          }}
          onPointerCancel={() => {
            startRef.current = null;
          }}
        />
      ))}
    </>
  );
}
