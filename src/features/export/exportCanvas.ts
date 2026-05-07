export const CLIPBOARD_UNAVAILABLE_MESSAGE =
  'Copy to clipboard is not available in this browser. Use PNG download.';

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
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
