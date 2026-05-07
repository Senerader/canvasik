import { useEffect, useRef } from 'react';
import type Konva from 'konva';
import { Transformer } from 'react-konva';
import { SELECTION_TRANSFORMER_NAME } from '../features/export/exportCanvas';
import { useCanvasStore } from '../state/canvasStore';
import { findKonvaNodeById } from './selectionTransformerUtils';

export function SelectionTransformer() {
  const transformerRef = useRef<Konva.Transformer>(null);
  const selectedObjectId = useCanvasStore((state) => state.document?.selectedObjectId ?? null);
  const objectIds = useCanvasStore((state) => state.document?.objects.map((object) => object.id).join('|') ?? '');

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
      enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
      boundBoxFunc={(_, newBox) => {
        if (newBox.width < 8 || newBox.height < 8) return _;
        return newBox;
      }}
    />
  );
}
