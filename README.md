# Canvasik

Canvasik is a fast canvas tool for building mock reference images before sending them to ChatGPT, an image model, or a coding agent.

Use it to arrange images, text, background color, transparent canvases, and dark guide lines into a single PNG prompt board.

## Tutorial Animations

The deployed Help modal plays these same short clips from `public/help/`. The MP4 files are static assets, so they do not get bundled into the main JavaScript chunk.

### 1. Drag a reference onto the canvas

<video src="docs/help/drag-to-canvas-reference.mp4" controls muted playsinline width="720"></video>

### 2. Rotate and scale the selected image

<video src="docs/help/transform-elements-reference.mp4" controls muted playsinline width="720"></video>

### 3. Add text and guide lines

<video src="docs/help/text-lines-markup-reference.mp4" controls muted playsinline width="720"></video>

### 4. Use shortcuts and export

<video src="docs/help/shortcuts-export-reference.mp4" controls muted playsinline width="720"></video>

Remotion sources live in `remotion/`.

```bash
npm run remotion:studio
```

Render tutorial videos into `docs/help/`:

```bash
npm run remotion:render:drag
npm run remotion:render:transform
npm run remotion:render:markup
npm run remotion:render:shortcuts
```
