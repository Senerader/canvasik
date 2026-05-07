import { Composition } from 'remotion';
import { CanvasikTutorial } from './TutorialComposition';

const durationInFrames = 150;
const fps = 30;
const width = 1280;
const height = 720;

export function RemotionRoot() {
  return (
    <>
      <Composition
        id="drag-to-canvas"
        component={CanvasikTutorial}
        durationInFrames={durationInFrames}
        fps={fps}
        width={width}
        height={height}
        defaultProps={{ variant: 'drag' }}
      />
      <Composition
        id="transform-elements"
        component={CanvasikTutorial}
        durationInFrames={durationInFrames}
        fps={fps}
        width={width}
        height={height}
        defaultProps={{ variant: 'transform' }}
      />
      <Composition
        id="text-lines-markup"
        component={CanvasikTutorial}
        durationInFrames={durationInFrames}
        fps={fps}
        width={width}
        height={height}
        defaultProps={{ variant: 'markup' }}
      />
      <Composition
        id="shortcuts-export"
        component={CanvasikTutorial}
        durationInFrames={durationInFrames}
        fps={fps}
        width={width}
        height={height}
        defaultProps={{ variant: 'shortcuts' }}
      />
    </>
  );
}
