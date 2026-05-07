import { useRef, type KeyboardEvent, type PointerEvent } from 'react';

interface CanvasResizeHandlesProps {
  width: number;
  height: number;
  scale?: number;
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

interface ResizeStart {
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
  pointerId: number;
  handle: ResizeHandle;
}

export function CanvasResizeHandles({ width, height, scale = 1, onResize }: CanvasResizeHandlesProps) {
  const startRef = useRef<ResizeStart | null>(null);

  const beginResize = (event: PointerEvent<HTMLButtonElement>, handle: ResizeHandle) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    startRef.current = { x: event.clientX, y: event.clientY, width, height, scale, pointerId: event.pointerId, handle };
  };

  const moveResize = (event: PointerEvent<HTMLButtonElement>) => {
    const start = startRef.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const deltaX = (event.clientX - start.x) / start.scale;
    const deltaY = (event.clientY - start.y) / start.scale;
    onResize(start.width + deltaX * start.handle.x, start.height + deltaY * start.handle.y);
  };

  const endResize = (event: PointerEvent<HTMLButtonElement>) => {
    if (startRef.current?.pointerId === event.pointerId) {
      startRef.current = null;
    }
  };

  const keyResize = (event: KeyboardEvent<HTMLButtonElement>, handle: ResizeHandle) => {
    const step = event.shiftKey ? 50 : 10;
    const delta = {
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
    }[event.key];

    if (!delta) return;

    const nextWidth = width + delta.x * handle.x;
    const nextHeight = height + delta.y * handle.y;
    if (nextWidth === width && nextHeight === height) return;

    event.preventDefault();
    onResize(nextWidth, nextHeight);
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
          onPointerUp={endResize}
          onPointerCancel={endResize}
          onLostPointerCapture={endResize}
          onKeyDown={(event) => keyResize(event, handle)}
        />
      ))}
    </>
  );
}
