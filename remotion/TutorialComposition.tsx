import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import './tutorial.css';

type TutorialVariant = 'drag' | 'transform' | 'markup' | 'shortcuts';

interface CanvasikTutorialProps {
  variant: TutorialVariant;
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

function Cursor({ x, y }: { x: number; y: number }) {
  return (
    <div className="cursor" style={{ transform: `translate(${x}px, ${y}px)` }}>
      <div className="cursor-tip" />
    </div>
  );
}

function CanvasMock({ children }: { children: ReactNode }) {
  return (
    <div className="mock-shell">
      <div className="mock-toolbar">
        <span>Image</span>
        <span>Copy</span>
        <span>PNG</span>
        <span>H line</span>
        <span>V line</span>
      </div>
      <div className="mock-canvas">{children}</div>
    </div>
  );
}

function ReferenceCard({ style }: { style?: CSSProperties }) {
  return (
    <div className="reference-card" style={style}>
      <Img src={staticFile('help/reference-character.jpg')} className="reference-image" />
    </div>
  );
}

function TransformFrame({ style }: { style?: CSSProperties }) {
  return (
    <div className="transform-frame" style={style}>
      <ReferenceCard />
      <span className="anchor top-left" />
      <span className="anchor top-right" />
      <span className="anchor bottom-right" />
      <span className="anchor bottom-left" />
      <span className="rotate-anchor" />
    </div>
  );
}

function DragScene() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 18 } });
  const drag = clamp01(interpolate(frame, [28, 92], [0, 1]));
  const x = interpolate(drag, [0, 1], [130, 575]);
  const y = interpolate(drag, [0, 1], [205, 280]);

  return (
    <SceneLayout title="Drag references straight from the browser" kicker="Reference to canvas">
      <div className="browser-window" style={{ opacity: enter }}>
        <div className="browser-bar" />
        <ReferenceCard />
      </div>
      <CanvasMock>
        {frame > 70 ? <ReferenceCard style={{ transform: `translate(${x - 495}px, ${y - 190}px) scale(0.9)` }} /> : null}
      </CanvasMock>
      <Cursor x={x} y={y} />
    </SceneLayout>
  );
}

function TransformScene() {
  const frame = useCurrentFrame();
  const rotate = interpolate(frame, [30, 115], [-5, 15]);
  const scale = interpolate(frame, [30, 115], [0.82, 1.12]);
  const cursorX = interpolate(frame, [30, 115], [705, 785]);
  const cursorY = interpolate(frame, [30, 115], [420, 465]);

  return (
    <SceneLayout title="Scale and rotate until the idea is clear" kicker="Fast composition">
      <CanvasMock>
        <TransformFrame style={{ transform: `translate(220px, 115px) rotate(${rotate}deg) scale(${scale})` }} />
      </CanvasMock>
      <Cursor x={cursorX} y={cursorY} />
    </SceneLayout>
  );
}

function MarkupScene() {
  const frame = useCurrentFrame();
  const textIn = clamp01(interpolate(frame, [18, 52], [0, 1]));
  const hLine = clamp01(interpolate(frame, [52, 82], [0, 1]));
  const vLine = clamp01(interpolate(frame, [82, 112], [0, 1]));

  return (
    <SceneLayout title="Add text and guide lines for generation notes" kicker="Markup layer">
      <CanvasMock>
        <ReferenceCard style={{ transform: 'translate(165px, 120px)' }} />
        <div className="mock-text" style={{ opacity: textIn, transform: `translate(420px, 150px) scale(${0.8 + textIn * 0.2})` }}>
          soft hoodie, front view
        </div>
        <div className="h-line" style={{ transform: `translate(130px, 390px) scaleX(${hLine})` }} />
        <div className="v-line" style={{ transform: `translate(515px, 90px) scaleY(${vLine})` }} />
      </CanvasMock>
    </SceneLayout>
  );
}

function ShortcutsScene() {
  const frame = useCurrentFrame();
  const copyFlash = spring({ frame: frame - 82, fps: 30, config: { damping: 18 } });

  return (
    <SceneLayout title="Use shortcuts, then export the final canvas" kicker="Keyboard workflow">
      <CanvasMock>
        <ReferenceCard style={{ transform: 'translate(170px, 120px)' }} />
        <div className="h-line" style={{ transform: 'translate(145px, 385px)' }} />
        <div className="mock-text" style={{ transform: 'translate(400px, 150px)' }}>
          final prompt board
        </div>
      </CanvasMock>
      <div className="shortcut-card">
        <span>Delete</span>
        <span>Ctrl+Z</span>
        <span>Ctrl+C</span>
        <span>PNG</span>
      </div>
      <div className="clipboard-toast" style={{ opacity: copyFlash }}>
        Copied as image/png
      </div>
    </SceneLayout>
  );
}

function SceneLayout({ title, kicker, children }: { title: string; kicker: string; children: ReactNode }) {
  return (
    <AbsoluteFill className="tutorial-video">
      <div className="video-copy">
        <span>{kicker}</span>
        <h1>{title}</h1>
      </div>
      {children}
    </AbsoluteFill>
  );
}

export function CanvasikTutorial({ variant }: CanvasikTutorialProps) {
  if (variant === 'drag') return <DragScene />;
  if (variant === 'transform') return <TransformScene />;
  if (variant === 'markup') return <MarkupScene />;
  return <ShortcutsScene />;
}
