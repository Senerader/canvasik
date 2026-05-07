# Canvasik Tutorial Animations

These Remotion compositions explain the core Canvasik workflow:

- `drag-to-canvas` - drag a reference image from a browser window onto the canvas.
- `transform-elements` - scale and rotate selected images or text.
- `text-lines-markup` - add text plus horizontal and vertical markup lines.
- `shortcuts-export` - use keyboard shortcuts and export the final board.

## Rendered Clips

### Drag a reference onto the canvas

<video src="drag-to-canvas-reference.mp4" controls muted playsinline width="720"></video>

### Rotate and scale the selected image

<video src="transform-elements-reference.mp4" controls muted playsinline width="720"></video>

### Add text and guide lines

<video src="text-lines-markup-reference.mp4" controls muted playsinline width="720"></video>

### Use shortcuts and export

<video src="shortcuts-export-reference.mp4" controls muted playsinline width="720"></video>

Preview:

```bash
npm run remotion:studio
```

Render individual videos:

```bash
npm run remotion:render:drag
npm run remotion:render:transform
npm run remotion:render:markup
npm run remotion:render:shortcuts
```

Rendered videos are written into this folder. Copies live in `public/help/` so the deployed Help modal can play the same clips.
