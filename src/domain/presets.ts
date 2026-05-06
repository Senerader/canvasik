export type CanvasPresetKey = 'story' | 'square' | 'portrait' | 'landscape' | 'widescreen';

export interface CanvasPreset {
  key: CanvasPresetKey;
  label: string;
  ratio: string;
  width: number;
  height: number;
}

export const CANVAS_PRESETS: Record<CanvasPresetKey, CanvasPreset> = {
  story: { key: 'story', label: '9:16', ratio: '9:16', width: 1080, height: 1920 },
  square: { key: 'square', label: '1:1', ratio: '1:1', width: 1080, height: 1080 },
  portrait: { key: 'portrait', label: '3:4', ratio: '3:4', width: 1080, height: 1440 },
  landscape: { key: 'landscape', label: '4:3', ratio: '4:3', width: 1440, height: 1080 },
  widescreen: { key: 'widescreen', label: '16:9', ratio: '16:9', width: 1920, height: 1080 },
};

export const PRESET_LIST = Object.values(CANVAS_PRESETS);
