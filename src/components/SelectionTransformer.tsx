import { useEffect, useRef } from 'react';
import type Konva from 'konva';
import { Transformer } from 'react-konva';
import { SELECTION_TRANSFORMER_NAME } from '../features/export/exportCanvas';
import { useCanvasStore } from '../state/canvasStore';
import { getTransformerControlConfig } from './selectionTransformerControls';
import { findKonvaNodeById } from './selectionTransformerUtils';

interface SelectionTransformerProps {
  scale: number;
}

export function SelectionTransformer({ scale }: SelectionTransformerProps) {
  const transformerRef = useRef<Konva.Transformer>(null);
  const selectedObjectId = useCanvasStore((state) => state.document?.selectedObjectId ?? null);
  const objectIds = useCanvasStore((state) => state.document?.objects.map((object) => object.id).join('|') ?? '');
  const controlConfig = getTransformerControlConfig(scale);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const transformer = transformerRef.current;
      const stage = transformer?.getStage();
      if (!transformer || !stage || !selectedObjectId) {
        transformer?.nodes([]);
        return;
      }

      const selectedNode = findKonvaNodeById(stage, selectedObjectId);
      transformer.nodes(selectedNode ? [selectedNode] : []);
      transformer.getLayer()?.batchDraw();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [objectIds, selectedObjectId]);

  return (
    <Transformer
      ref={transformerRef}
      name={SELECTION_TRANSFORMER_NAME}
      rotateEnabled
      anchorFill="#ffffff"
      anchorStroke="#2563eb"
      borderStroke="#2563eb"
      rotateAnchorCursor="grab"
      rotateLineVisible
      {...controlConfig}
      anchorStyleFunc={(anchor) => {
        anchor.hitStrokeWidth(controlConfig.anchorHitStrokeWidth);
      }}
      enabledAnchors={[
        'top-left',
        'top-center',
        'top-right',
        'middle-right',
        'bottom-right',
        'bottom-center',
        'bottom-left',
        'middle-left',
      ]}
      boundBoxFunc={(_, newBox) => {
        if (newBox.width < 2 || newBox.height < 2) return _;
        return newBox;
      }}
    />
  );
}
