import { useEffect, useRef, useState } from 'react';

interface InlineTextEditorProps {
  x: number;
  y: number;
  initialFontSize: number;
  initialFill: string;
  onCommit: (text: string) => void;
  onCancel: () => void;
}

export function InlineTextEditor({
  x,
  y,
  initialFontSize,
  initialFill,
  onCommit,
  onCancel,
}: InlineTextEditorProps) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  const commit = () => {
    const trimmed = value.trim();
    if (trimmed) onCommit(trimmed);
    else onCancel();
  };

  return (
    <textarea
      ref={ref}
      className="inline-text-editor"
      style={{ left: x, top: y, color: initialFill, fontSize: initialFontSize }}
      value={value}
      aria-label="Text input"
      onChange={(event) => setValue(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault();
          commit();
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          onCancel();
        }
      }}
    />
  );
}
