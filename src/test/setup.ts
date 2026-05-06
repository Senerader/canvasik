import '@testing-library/jest-dom/vitest';

const noop = () => undefined;

function createCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = {
    canvas,
    measureText: (text: string) => ({ width: text.length * 8 }) as TextMetrics,
    getImageData: () =>
      ({
        data: new Uint8ClampedArray(),
        width: 0,
        height: 0,
        colorSpace: 'srgb',
      }) as ImageData,
    createImageData: () =>
      ({
        data: new Uint8ClampedArray(),
        width: 0,
        height: 0,
        colorSpace: 'srgb',
      }) as ImageData,
    createLinearGradient: () => ({ addColorStop: noop }) as CanvasGradient,
    createRadialGradient: () => ({ addColorStop: noop }) as CanvasGradient,
    createPattern: () => null,
  } satisfies Partial<CanvasRenderingContext2D>;

  return new Proxy(context, {
    get(target, property) {
      if (property in target) return target[property as keyof typeof target];
      return noop;
    },
    set(target, property, value) {
      Reflect.set(target, property, value);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  configurable: true,
  value: function getContext(this: HTMLCanvasElement, contextId: string) {
    if (contextId !== '2d') return null;
    return createCanvasContext(this);
  },
});
