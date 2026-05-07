# Canvasik Tutorial Animations

These Remotion compositions explain the core Canvasik workflow:

- `drag-to-canvas` - drag a reference image from a browser window onto the canvas.
- `transform-elements` - scale and rotate selected images or text.
- `text-lines-markup` - add text plus horizontal and vertical markup lines.
- `shortcuts-export` - use keyboard shortcuts and export the final board.

## Rendered Clips

### Drag a reference onto the canvas

<img src="drag-to-canvas-reference.gif" alt="Dragging a browser reference into Canvasik" width="720">

[Full MP4](drag-to-canvas-reference.mp4)

### Rotate and scale the selected image

<img src="transform-elements-reference.gif" alt="Rotating and scaling a selected image in Canvasik" width="720">

[Full MP4](transform-elements-reference.mp4)

### Add text and guide lines

<img src="text-lines-markup-reference.gif" alt="Adding text and guide lines in Canvasik" width="720">

[Full MP4](text-lines-markup-reference.mp4)

### Use shortcuts and export

<img src="shortcuts-export-reference.gif" alt="Using shortcuts and export controls in Canvasik" width="720">

[Full MP4](shortcuts-export-reference.mp4)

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
