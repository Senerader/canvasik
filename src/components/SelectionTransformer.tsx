import { useEffect, useRef } from 'react';
import type Konva from 'konva';
import { Transformer } from 'react-konva';
import { useCanvasStore } from '../state/canvasStore';

export function SelectionTransformer() {
  const transformerRef = useRef<Konva.Transformer>(null);
  const selectedObjectId = useCanvasStore((state) => state.document?.selectedObjectId ?? null);

  useEffect(() => {
    const transformer = transformerRef.current;
    const stage = transformer?.getStage();
    if (!transformer || !stage || !selectedObjectId) {
      transformer?.nodes([]);
      return;
    }

    const selectedNode = stage.findOne(`#${selectedObjectId}`);
    transformer.nodes(selectedNode ? [selectedNode] : []);
    transformer.getLayer()?.batchDraw();
  }, [selectedObjectId]);

  return (
    <Transformer
      ref={transformerRef}
      rotateEnabled
      enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
      boundBoxFunc={(_, newBox) => {
        if (newBox.width < 8 || newBox.height < 8) return _;
        return newBox;
      }}
    />
  );
}
