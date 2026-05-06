import '@testing-library/jest-dom/vitest';

const noop = () => undefined;

const mockedCanvasMethods = [
  'arc',
  'arcTo',
  'beginPath',
  'bezierCurveTo',
  'clearRect',
  'clip',
  'closePath',
  'drawImage',
  'ellipse',
  'fill',
  'fillRect',
  'fillText',
  'lineTo',
  'moveTo',
  'putImageData',
  'quadraticCurveTo',
  'rect',
  'resetTransform',
  'restore',
  'rotate',
  'save',
  'scale',
  'setLineDash',
  'setTransform',
  'stroke',
  'strokeRect',
  'strokeText',
  'transform',
  'translate',
] as const;

function createCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const methods = Object.fromEntries(mockedCanvasMethods.map((method) => [method, noop]));
  const context: Record<string, unknown> = {
    ...methods,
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
    getLineDash: () => [],
    isPointInPath: () => false,
    isPointInStroke: () => false,
    backingStorePixelRatio: 1,
    direction: 'inherit',
    fillStyle: '#000000',
    filter: 'none',
    font: '10px sans-serif',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    imageSmoothingEnabled: true,
    letterSpacing: '0px',
    lineCap: 'butt',
    lineDashOffset: 0,
    lineJoin: 'miter',
    lineWidth: 1,
    miterLimit: 10,
    mozBackingStorePixelRatio: 1,
    msBackingStorePixelRatio: 1,
    oBackingStorePixelRatio: 1,
    shadowBlur: 0,
    shadowColor: 'transparent',
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    strokeStyle: '#000000',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    webkitBackingStorePixelRatio: 1,
  };

  return new Proxy(context, {
    get(target, property) {
      if (typeof property === 'symbol') return Reflect.get(target, property);
      if (property in target) return Reflect.get(target, property);
      throw new Error(`CanvasRenderingContext2D mock missing API: ${property}`);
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
