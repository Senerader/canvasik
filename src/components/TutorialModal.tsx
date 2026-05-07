interface TutorialModalProps {
  onClose: () => void;
}

const tutorialSteps = [
  {
    title: 'Drop references fast',
    body: 'Drag images from a browser window directly onto the canvas, paste clipboard images, or upload local files from your computer.',
  },
  {
    title: 'Shape the prompt image',
    body: 'Resize, rotate, and position images or text until the composition clearly explains what you want to generate or build.',
  },
  {
    title: 'Mark structure',
    body: 'Use horizontal and vertical dark lines to show layout, proportions, zones, dividers, and alignment notes.',
  },
  {
    title: 'Export to the next tool',
    body: 'Copy the final canvas to the clipboard for ChatGPT or a coding agent, or save it as a PNG on your computer.',
  },
];

const tutorialDemos = [
  {
    title: 'Drop from browser',
    story:
      'Start from a reference you already found: drag it from the browser window or upload it from your computer.',
    src: '/help/drag-to-canvas-reference.mp4',
  },
  {
    title: 'Rotate and scale',
    story:
      'Select the image, then stretch, resize, and rotate it until the future result is easy to read.',
    src: '/help/transform-elements-reference.mp4',
  },
  {
    title: 'Text and markup lines',
    story:
      'Add text notes plus horizontal and vertical dark lines to show structure, proportions, and layout intent.',
    src: '/help/text-lines-markup-reference.mp4',
  },
  {
    title: 'Shortcuts and export',
    story:
      'Use Delete, undo, redo, and Ctrl+C to keep working fast, then copy the final canvas or save it as PNG.',
    src: '/help/shortcuts-export-reference.mp4',
  },
];

export function TutorialModal({ onClose }: TutorialModalProps) {
  return (
    <div className="modal-backdrop">
      <section className="modal-panel tutorial-panel" role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
        <div className="tutorial-header">
          <div>
            <p className="tutorial-kicker">Canvasik help</p>
            <h2 id="tutorial-title">Build mock reference images quickly</h2>
          </div>
          <button type="button" aria-label="Close tutorial" onClick={onClose}>
            Close
          </button>
        </div>
        <p>
          Canvasik is for quickly arranging references, text, and markup before sending the result into ChatGPT,
          an image model, or a coding agent.
        </p>
        <div className="tutorial-grid">
          {tutorialSteps.map((step) => (
            <article key={step.title} className="tutorial-step">
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </article>
          ))}
        </div>
        <div className="tutorial-video-grid">
          {tutorialDemos.map((demo) => (
            <figure key={demo.src} className="tutorial-video-card">
              <figcaption>
                <strong>{demo.title}</strong>
                <span>{demo.story}</span>
              </figcaption>
              <video aria-label={demo.title} autoPlay loop muted playsInline preload="metadata" src={demo.src} />
            </figure>
          ))}
        </div>
        <div className="tutorial-shortcuts">
          <strong>Useful shortcuts</strong>
          <span>Delete removes selected objects</span>
          <span>Ctrl+Z undo</span>
          <span>Ctrl+Y / Ctrl+Shift+Z redo</span>
          <span>Ctrl+C copies the canvas as PNG</span>
        </div>
      </section>
    </div>
  );
}
