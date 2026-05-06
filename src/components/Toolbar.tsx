interface ToolbarProps {
  hasSelection: boolean;
  onPickFile: () => void;
  onDownload: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
}

export function Toolbar({
  hasSelection,
  onPickFile,
  onDownload,
  onCopy,
  onDelete,
  onBringForward,
  onSendBackward,
}: ToolbarProps) {
  return (
    <>
      <div className="floating-toolbar top-toolbar">
        <button type="button" onClick={onPickFile}>
          Image
        </button>
        <button type="button" onClick={onCopy}>
          Copy
        </button>
        <button type="button" onClick={onDownload}>
          PNG
        </button>
      </div>

      {hasSelection ? (
        <div className="floating-toolbar selection-toolbar">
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
