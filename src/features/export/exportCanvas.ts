import type Konva from 'konva';

export const CLIPBOARD_UNAVAILABLE_MESSAGE =
  'Copy to clipboard is not available in this browser. Use PNG download.';
export const CANVAS_EXPORT_UNAVAILABLE_MESSAGE = 'Canvas is not ready for export.';
export const SELECTION_TRANSFORMER_NAME = 'selection-transformer';

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl);
  if (!match) throw new Error(CANVAS_EXPORT_UNAVAILABLE_MESSAGE);

  const mimeType = match[1] || 'application/octet-stream';
  const isBase64 = Boolean(match[2]);
  const payload = match[3];
  const binary = isBase64 ? atob(payload) : decodeURIComponent(payload);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new Blob([bytes], { type: mimeType });
}

export function exportStageToDataUrl(stage: Konva.Stage): string {
  const selectionNodes = Array.from(stage.find(`.${SELECTION_TRANSFORMER_NAME}`));
  const visibilityState = selectionNodes.map((node) => ({
    node,
    wasVisible: node.visible(),
  }));

  visibilityState.forEach(({ node }) => node.visible(false));

  try {
    stage.draw();
    const dataUrl = stage.toDataURL({ mimeType: 'image/png', pixelRatio: 1 });
    if (!dataUrl) throw new Error(CANVAS_EXPORT_UNAVAILABLE_MESSAGE);
    return dataUrl;
  } finally {
    visibilityState.forEach(({ node, wasVisible }) => node.visible(wasVisible));
    stage.draw();
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function copyBlobToClipboard(blob: Blob): Promise<void> {
  const ClipboardItemCtor = globalThis.ClipboardItem;
  if (!navigator.clipboard?.write || !ClipboardItemCtor) {
    throw new Error(CLIPBOARD_UNAVAILABLE_MESSAGE);
  }

  await navigator.clipboard.write([new ClipboardItemCtor({ [blob.type]: blob })]);
}

export function getCopyPngErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message === CLIPBOARD_UNAVAILABLE_MESSAGE) {
    return CLIPBOARD_UNAVAILABLE_MESSAGE;
  }

  return error instanceof Error ? error.message : 'PNG export failed.';
}
