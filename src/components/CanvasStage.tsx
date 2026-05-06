import { useEffect, useMemo, useState } from 'react';
import { Image as KonvaImage, Layer, Rect, Stage, Text } from 'react-konva';
import type { CanvasObject, ImageObject } from '../domain/document';
import { useCanvasStore } from '../state/canvasStore';
import { SelectionTransformer } from './SelectionTransformer';

function useHtmlImage(src: string) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const next = new Image();
    next.onload = () => setImage(next);
    next.src = src;
    return () => setImage(null);
  }, [src]);

  return image;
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

function CanvasObjectNode({ object }: { object: CanvasObject }) {
  const select = useCanvasStore.getState().select;
  const updateSelected = useCanvasStore.getState().updateSelected;

  if (object.type === 'image') return <CanvasImage object={object} />;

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

export function CanvasStage() {
  const document = useCanvasStore((state) => state.document);
  const select = useCanvasStore((state) => state.select);

  const sortedObjects = useMemo(
    () => [...(document?.objects ?? [])].sort((a, b) => a.zIndex - b.zIndex),
    [document?.objects],
  );

  if (!document) return null;

  return (
    <div className="stage-frame">
      <Stage
        width={document.width}
        height={document.height}
        className="konva-stage"
        onMouseDown={(event) => {
          if (event.target === event.target.getStage()) select(null);
        }}
      >
        <Layer>
          {document.backgroundMode !== 'transparent' ? (
            <Rect
              x={0}
              y={0}
              width={document.width}
              height={document.height}
              fill={document.backgroundMode === 'white' ? '#ffffff' : document.backgroundColor}
              listening={false}
            />
          ) : null}
          {sortedObjects.map((object) => (
            <CanvasObjectNode key={object.id} object={object} />
          ))}
          <SelectionTransformer />
        </Layer>
      </Stage>
    </div>
  );
}
