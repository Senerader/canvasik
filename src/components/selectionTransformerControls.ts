const TRANSFORMER_SAFE_MIN_SCALE = 0.1;
const TRANSFORMER_VISUAL_ANCHOR_SIZE = 18;
const TRANSFORMER_VISUAL_ANCHOR_HIT_SIZE = 28;
const TRANSFORMER_VISUAL_ROTATE_OFFSET = 58;
const TRANSFORMER_VISUAL_BORDER_WIDTH = 2;

export function getTransformerControlConfig(scale: number) {
  const safeScale = Math.max(TRANSFORMER_SAFE_MIN_SCALE, scale);
  return {
    anchorSize: Math.round(TRANSFORMER_VISUAL_ANCHOR_SIZE / safeScale),
    anchorCornerRadius: Math.round(6 / safeScale),
    anchorStrokeWidth: Math.max(2, Math.round(2 / safeScale)),
    borderStrokeWidth: Math.max(2, Math.round(TRANSFORMER_VISUAL_BORDER_WIDTH / safeScale)),
    rotateAnchorOffset: Math.round(TRANSFORMER_VISUAL_ROTATE_OFFSET / safeScale),
    anchorHitStrokeWidth: Math.round(TRANSFORMER_VISUAL_ANCHOR_HIT_SIZE / safeScale),
  };
}
