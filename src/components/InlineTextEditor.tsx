import { useEffect, useRef, useState } from 'react';

interface InlineTextEditorProps {
  x: number;
  y: number;
  scale?: number;
  initialFontSize: number;
  initialFill: string;
  initialValue?: string;
  onCommit: (text: string) => void;
  onCancel: () => void;
}

export function InlineTextEditor({
  x,
  y,
  scale = 1,
  initialFontSize,
  initialFill,
  initialValue = '',
  onCommit,
  onCancel,
}: InlineTextEditorProps) {
  const [value, setValue] = useState(initialValue);
  const ref = useRef<HTMLTextAreaElement | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  const commit = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const trimmed = (ref.current?.value ?? value).trim();
    if (trimmed) onCommit(trimmed);
    else onCancel();
  };

  const cancel = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCancel();
  };

  return (
    <textarea
      ref={ref}
      className="inline-text-editor"
      style={{ left: x * scale, top: y * scale, color: initialFill, fontSize: initialFontSize * scale }}
      value={value}
      aria-label="Text input"
      onChange={(event) => setValue(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commit();
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          cancel();
        }
      }}
    />
  );
}
