export const SUPPORTED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']);

export const EXTENSION_IMAGE_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
};

export interface Size {
  width: number;
  height: number;
}

export interface ImportedImage {
  src: string;
  mimeType: string;
  width: number;
  height: number;
}

export type CanvasSizeInput = Size | (() => Size);

export function getSupportedImageType(file: File): string | null {
  if (SUPPORTED_IMAGE_TYPES.has(file.type)) return file.type;
  if (file.type) return null;
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension) return null;
  return EXTENSION_IMAGE_TYPES[extension] ?? null;
}

export function isSupportedImageFile(file: File): boolean {
  return getSupportedImageType(file) !== null;
}

export function fitWithinCanvas(image: Size, canvas: Size): Size {
  const scale = Math.min(1, canvas.width / image.width, canvas.height / image.height);
  return {
    width: Math.max(1, Math.round(image.width * scale)),
    height: Math.max(1, Math.round(image.height * scale)),
  };
}

function resolveCanvasSize(canvas: CanvasSizeInput): Size {
  return typeof canvas === 'function' ? canvas() : canvas;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Failed to read image file.'));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onabort = () => reject(new Error('Image file read was aborted.'));
    reader.readAsDataURL(file);
  });
}

export function decodeImage(src: string): Promise<Size> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () =>
      resolve({ width: image.naturalWidth || image.width, height: image.naturalHeight || image.height });
    image.onerror = () => reject(new Error('Failed to decode image.'));
    image.src = src;
  });
}

export async function importImageFile(file: File, canvas: CanvasSizeInput): Promise<ImportedImage> {
  const mimeType = getSupportedImageType(file);
  if (!mimeType) throw new Error('Unsupported image format.');

  const src = await fileToDataUrl(file);
  const naturalSize = await decodeImage(src);
  const fittedSize = fitWithinCanvas(naturalSize, resolveCanvasSize(canvas));

  return {
    src,
    mimeType,
    width: fittedSize.width,
    height: fittedSize.height,
  };
}
