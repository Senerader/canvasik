import { useEffect } from 'react';
import './styles.css';
import { EditorShell } from './components/EditorShell';
import { PresetPicker } from './components/PresetPicker';
import { useCanvasStore } from './state/canvasStore';

export default function App() {
  const document = useCanvasStore((state) => state.document);
  const hydrate = useCanvasStore((state) => state.hydrate);
  const startFromPreset = useCanvasStore((state) => state.startFromPreset);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return <main className="app-shell">{document ? <EditorShell /> : <PresetPicker onSelect={startFromPreset} />}</main>;
}
