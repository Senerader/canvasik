import { useEffect, useMemo, useState, type ReactNode, type RefObject } from 'react';
import type Konva from 'konva';
import { Image as KonvaImage, Layer, Rect, Stage, Text } from 'react-konva';
import type { CanvasObject, ImageObject, LineObject } from '../domain/document';
import { useCanvasStore } from '../state/canvasStore';
import { SelectionTransformer } from './SelectionTransformer';

interface CanvasStageProps {
  onCanvasClick: (point: { x: number; y: number }) => void;
  onEditText: (objectId: string) => void;
  stageRef: RefObject<Konva.Stage | null>;
  scale: number;
  children?: ReactNode;
}

function useHtmlImage(src: string) {
  const [loadedImage, setLoadedImage] = useState<{ image: HTMLImageElement; src: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const next = new Image();
    next.onload = () => {
      if (!cancelled) setLoadedImage({ image: next, src });
    };
    next.onerror = () => {
      if (!cancelled) setLoadedImage(null);
    };
    next.src = src;
    return () => {
      cancelled = true;
      next.onload = null;
      next.onerror = null;
    };
  }, [src]);

  return loadedImage?.src === src ? loadedImage.image : null;
}

function CanvasImage({ object }: { object: ImageObject }) {
  const image = useHtmlImage(object.src);
  const select = useCanvasStore.getState().select;
  const updateSelected = useCanvasStore.getState().updateSelected;

  return (
    <KonvaImage
      id={object.id}
      image={image ?? undefined}
      x={object.x}
      y={object.y}
      width={object.width}
      height={object.height}
      rotation={object.rotation}
      draggable
      onMouseDown={() => select(object.id)}
      onTap={() => select(object.id)}
      onDragEnd={(event) => updateSelected({ x: event.target.x(), y: event.target.y() })}
      onTransformEnd={(event) => {
        const node = event.target;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();
        node.scaleX(1);
        node.scaleY(1);
        updateSelected({
          x: node.x(),
          y: node.y(),
          width: Math.max(8, node.width() * scaleX),
          height: Math.max(8, node.height() * scaleY),
          rotation: node.rotation(),
        });
      }}
    />
  );
}

function CanvasLine({ object }: { object: LineObject }) {
  const select = useCanvasStore.getState().select;
  const updateSelected = useCanvasStore.getState().updateSelected;

  return (
    <Rect
      id={object.id}
      x={object.x}
      y={object.y}
      width={object.width}
      height={object.height}
      fill={object.fill}
      rotation={object.rotation}
      draggable
      onMouseDown={() => select(object.id)}
      onTap={() => select(object.id)}
      onDragEnd={(event) => updateSelected({ x: event.target.x(), y: event.target.y() })}
      onTransformEnd={(event) => {
        const node = event.target;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();
        node.scaleX(1);
        node.scaleY(1);
        updateSelected({
          x: node.x(),
          y: node.y(),
          width: Math.max(2, node.width() * scaleX),
          height: Math.max(2, node.height() * scaleY),
          rotation: node.rotation(),
        });
      }}
    />
  );
}

const clampTextFontSize = (value: number) => Math.min(240, Math.max(8, Math.round(value)));

function CanvasObjectNode({ object, onEditText }: { object: CanvasObject; onEditText: (objectId: string) => void }) {
  const select = useCanvasStore.getState().select;
  const updateSelected = useCanvasStore.getState().updateSelected;

  if (object.type === 'image') return <CanvasImage object={object} />;
  if (object.type === 'line') return <CanvasLine object={object} />;

  return (
    <Text
      id={object.id}
      text={object.text}
      x={object.x}
      y={object.y}
      width={object.width}
      height={object.height}
      fontSize={object.fontSize}
      fill={object.fill}
      fontFamily="Inter, Roboto, sans-serif"
      rotation={object.rotation}
      draggable
      onMouseDown={() => select(object.id)}
      onTap={() => select(object.id)}
      onDblClick={(event) => {
        event.cancelBubble = true;
        select(object.id);
        onEditText(object.id);
      }}
      onDblTap={(event) => {
        event.cancelBubble = true;
        select(object.id);
        onEditText(object.id);
      }}
      onDragEnd={(event) => updateSelected({ x: event.target.x(), y: event.target.y() })}
      onTransformEnd={(event) => {
        const node = event.target;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();
        node.scaleX(1);
        node.scaleY(1);
        const nextHeight = Math.max(8, node.height() * scaleY);
        const nextFontSize = clampTextFontSize(nextHeight / 1.3);
        updateSelected({
          x: node.x(),
          y: node.y(),
          width: Math.max(8, node.width() * scaleX),
          height: nextFontSize * 1.3,
          fontSize: nextFontSize,
          rotation: node.rotation(),
        });
      }}
    />
  );
}

function isPointInsideObject(point: { x: number; y: number }, object: CanvasObject, padding = 8) {
  return (
    point.x >= object.x - padding &&
    point.x <= object.x + object.width + padding &&
    point.y >= object.y - padding &&
    point.y <= object.y + object.height + padding
  );
}

export function CanvasStage({ onCanvasClick, onEditText, stageRef, scale, children }: CanvasStageProps) {
  const document = useCanvasStore((state) => state.document);
  const select = useCanvasStore((state) => state.select);

  const sortedObjects = useMemo(
    () => [...(document?.objects ?? [])].sort((a, b) => a.zIndex - b.zIndex),
    [document?.objects],
  );

  if (!document) return null;

  const openTextAtPointer = (stage: Konva.Stage | null) => {
    const pointer = stage?.getPointerPosition();
    const selectedObject = document.objects.find((object) => object.id === document.selectedObjectId);
    if (pointer && (!selectedObject || !isPointInsideObject(pointer, selectedObject))) onCanvasClick(pointer);
  };

  const clearSelectionAtPointer = (stage: Konva.Stage | null) => {
    const pointer = stage?.getPointerPosition();
    const selectedObject = document.objects.find((object) => object.id === document.selectedObjectId);
    if (!pointer || !selectedObject || !isPointInsideObject(pointer, selectedObject)) select(null);
  };

  const editSelectedTextAtPointer = (stage: Konva.Stage | null) => {
    const pointer = stage?.getPointerPosition();
    const selectedObject = document.objects.find((object) => object.id === document.selectedObjectId);
    if (pointer && selectedObject?.type === 'text' && isPointInsideObject(pointer, selectedObject)) {
      onEditText(selectedObject.id);
    }
  };

  return (
    <div
      className="stage-frame"
      role="region"
      aria-label="Canvas preview"
      style={{ width: document.width * scale, height: document.height * scale }}
    >
      <div
        className="konva-stage-shell"
        style={{ width: document.width, height: document.height, transform: `scale(${scale})` }}
      >
        <Stage
          ref={stageRef}
          width={document.width}
          height={document.height}
          className="konva-stage"
          onMouseDown={(event) => {
            if (event.target === event.target.getStage()) {
              clearSelectionAtPointer(event.target.getStage() ?? null);
            }
          }}
          onClick={(event) => {
            if (event.target === event.target.getStage()) {
              openTextAtPointer(event.target.getStage() ?? null);
            }
          }}
          onDblClick={(event) => editSelectedTextAtPointer(event.target.getStage() ?? null)}
          onDblTap={(event) => editSelectedTextAtPointer(event.target.getStage() ?? null)}
        >
          <Layer>
            {document.backgroundMode !== 'transparent' ? (
              <Rect
                x={0}
                y={0}
                width={document.width}
                height={document.height}
                fill={document.backgroundMode === 'white' ? '#ffffff' : document.backgroundColor}
                onMouseDown={(event) => clearSelectionAtPointer(event.target.getStage() ?? null)}
                onClick={(event) => openTextAtPointer(event.target.getStage() ?? null)}
                onDblClick={(event) => editSelectedTextAtPointer(event.target.getStage() ?? null)}
                onTap={(event) => {
                  clearSelectionAtPointer(event.target.getStage() ?? null);
                  openTextAtPointer(event.target.getStage() ?? null);
                }}
                onDblTap={(event) => editSelectedTextAtPointer(event.target.getStage() ?? null)}
              />
            ) : null}
            {sortedObjects.map((object) => (
              <CanvasObjectNode key={object.id} object={object} onEditText={onEditText} />
            ))}
            <SelectionTransformer scale={scale} />
          </Layer>
        </Stage>
      </div>
      {children}
    </div>
  );
}
