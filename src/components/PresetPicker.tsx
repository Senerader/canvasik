import { PRESET_LIST } from '../domain/presets';

interface PresetPickerProps {
  onSelect: (presetKey: (typeof PRESET_LIST)[number]) => void;
}

export function PresetPicker({ onSelect }: PresetPickerProps) {
  return (
    <section className="preset-screen" aria-label="Choose canvas preset">
      <div className="preset-grid">
        {PRESET_LIST.map((preset) => (
          <button key={preset.key} className="preset-button" type="button" onClick={() => onSelect(preset)}>
            <span>{preset.label}</span>
            <small>
              {preset.width} x {preset.height}
            </small>
          </button>
        ))}
      </div>
    </section>
  );
}
