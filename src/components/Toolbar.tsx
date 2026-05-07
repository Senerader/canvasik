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
  onNewCanvas: () => void;
  onPickFile: () => void;
  onDownload: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onAddHorizontalLine: () => void;
  onAddVerticalLine: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onHelp: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

interface ToolbarActionProps {
  icon: string;
  label: string;
  ariaLabel?: string;
  title: string;
  disabled?: boolean;
  iconClassName?: string;
  onClick: () => void;
}

function ToolbarAction({ icon, label, ariaLabel, title, disabled, iconClassName, onClick }: ToolbarActionProps) {
  return (
    <button
      type="button"
      className="toolbar-action"
      aria-label={ariaLabel ?? label}
      title={title}
      disabled={disabled}
      onClick={onClick}
    >
      <span className={`toolbar-action-icon${iconClassName ? ` ${iconClassName}` : ''}`} aria-hidden="true">
        {icon}
      </span>
      <span className="toolbar-action-label">{label}</span>
    </button>
  );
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
  onNewCanvas,
  onPickFile,
  onDownload,
  onCopy,
  onDelete,
  onBringForward,
  onSendBackward,
  onAddHorizontalLine,
  onAddVerticalLine,
  onUndo,
  onRedo,
  onHelp,
  canUndo,
  canRedo,
}: ToolbarProps) {
  return (
    <>
      <div className="top-control-stack">
        <div className="floating-toolbar top-toolbar" role="toolbar" aria-label="Canvas actions">
          <ToolbarAction icon="✨" label="New" ariaLabel="New canvas" title="New canvas" onClick={onNewCanvas} />
          <ToolbarAction
            icon="🖼️"
            label="Image"
            ariaLabel="Upload local image"
            title="Upload local image"
            onClick={onPickFile}
          />
          <ToolbarAction
            icon="📋"
            label="Copy"
            ariaLabel="Copy canvas"
            title="Copy canvas as PNG (Ctrl+C)"
            onClick={onCopy}
          />
          <ToolbarAction icon="💾" label="PNG" ariaLabel="Save PNG" title="Save canvas as PNG" onClick={onDownload} />
          <ToolbarAction
            icon="➖"
            label="H line"
            ariaLabel="Add horizontal line"
            title="Add horizontal dark line"
            onClick={onAddHorizontalLine}
          />
          <ToolbarAction
            icon="➖"
            iconClassName="toolbar-action-icon-vertical"
            label="V line"
            ariaLabel="Add vertical line"
            title="Add vertical dark line"
            onClick={onAddVerticalLine}
          />
          <ToolbarAction icon="↶" label="Undo" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={onUndo} />
          <ToolbarAction icon="↷" label="Redo" title="Redo (Ctrl+Y)" disabled={!canRedo} onClick={onRedo} />
          <ToolbarAction icon="?" label="Help" ariaLabel="Open tutorial" title="Open tutorial" onClick={onHelp} />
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
            <span>Font size</span>
            <input
              type="number"
              min="8"
              max="240"
              step="1"
              value={fontSize}
              aria-label="Font size"
              onChange={(event) => onFontSizeChange(event.currentTarget.valueAsNumber)}
            />
          </label>
          <label className="toolbar-field">
            <span>Font color</span>
            <input
              type="color"
              value={textColor}
              aria-label="Font color"
              onChange={(event) => onTextColorChange(event.target.value)}
            />
          </label>
        </div>
        <aside className="shortcut-guide" aria-label="Keyboard shortcuts">
          <strong>Shortcuts</strong>
          <span>Delete removes selection</span>
          <span>Ctrl+Z undo</span>
          <span>Ctrl+Y / Ctrl+Shift+Z redo</span>
          <span>Ctrl+C copies the canvas</span>
        </aside>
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
