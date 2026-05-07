import type { BackgroundMode } from '../domain/document';

interface ToolbarProps {
  hasSelection: boolean;
  fontSize: number;
  textColor: string;
  backgroundMode: BackgroundMode;
  backgroundColor: string;
  onFontSizeChange: (fontSize: number) => void;
  onTextColorChange: (color: string) => void;
  onBackgroundModeChange: (mode: BackgroundMode) => void;
  onBackgroundColorChange: (color: string) => void;
  onPickFile: () => void;
  onDownload: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
}

export function Toolbar({
  hasSelection,
  fontSize,
  textColor,
  backgroundMode,
  backgroundColor,
  onFontSizeChange,
  onTextColorChange,
  onBackgroundModeChange,
  onBackgroundColorChange,
  onPickFile,
  onDownload,
  onCopy,
  onDelete,
  onBringForward,
  onSendBackward,
}: ToolbarProps) {
  return (
    <>
      <div className="floating-toolbar top-toolbar" role="toolbar" aria-label="Canvas actions">
        <button type="button" onClick={onPickFile}>
          Image
        </button>
        <button type="button" onClick={onCopy}>
          Copy
        </button>
        <button type="button" onClick={onDownload}>
          PNG
        </button>
        <label className="toolbar-field">
          <span>BG</span>
          <select
            value={backgroundMode}
            aria-label="Background mode"
            onChange={(event) => onBackgroundModeChange(event.target.value as BackgroundMode)}
          >
            <option value="white">White</option>
            <option value="color">Color</option>
            <option value="transparent">Transparent</option>
          </select>
        </label>
        <label className="toolbar-field">
          <span>BG color</span>
          <input
            type="color"
            value={backgroundColor}
            aria-label="Background color"
            onChange={(event) => onBackgroundColorChange(event.target.value)}
          />
        </label>
        <label className="toolbar-field">
          <span>Size</span>
          <input
            type="number"
            min="8"
            max="240"
            step="1"
            value={fontSize}
            aria-label="Text size"
            onChange={(event) => onFontSizeChange(event.currentTarget.valueAsNumber)}
          />
        </label>
        <label className="toolbar-field">
          <span>Color</span>
          <input
            type="color"
            value={textColor}
            aria-label="Text color"
            onChange={(event) => onTextColorChange(event.target.value)}
          />
        </label>
      </div>

      {hasSelection ? (
        <div className="floating-toolbar selection-toolbar" role="toolbar" aria-label="Selected object actions">
          <button type="button" onClick={onSendBackward}>
            Back
          </button>
          <button type="button" onClick={onBringForward}>
            Front
          </button>
          <button type="button" onClick={onDelete}>
            Delete
          </button>
        </div>
      ) : null}
    </>
  );
}
