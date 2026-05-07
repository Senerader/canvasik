# Canvasik 🎨

**Canvasik** is a tiny, fast canvas for making visual reference mocks before you send an idea to ChatGPT, an image model, or a coding agent.

Open it here: **https://canvasik.puzoapps.com**

## Why This Exists ✨

Sometimes a prompt is not enough.

You have a reference image, another character, a layout idea, a bit of text, maybe a line that says “these two things should be separated here”. But most tools are either too heavy, too slow, or too annoying when all you need is a quick mock image for generation.

Canvasik is built for that moment:

- drag images straight from a browser window onto the canvas 🖼️
- upload local files from your computer 📁
- add text notes ✍️
- add dark horizontal and vertical guide lines 📏
- resize, stretch, rotate, and arrange everything fast ⚡
- copy the final canvas to your clipboard or save it as PNG 📋

The goal is simple: make the reference board quickly, then use it as a stronger prompt.

## Example: Mock To Result 🧪

Here is a Canvasik mock:

<img src="public/help/reference-canvasik.png" alt="Canvasik mock with two references and a text note" width="720">

Prompt used with the mock:

```text
Draw image in anime-style using this reference mock. They should be fighting Use mock as styling guideline and save characters, narrative of story, but stay creative and make a scene.
```

And here is the generated result:

<img src="public/help/reference-result.png" alt="Generated anime-style fight scene based on the Canvasik mock" width="720">

## Quick Tutorial 🎬

### 1. Drag a reference onto the canvas

<img src="docs/help/drag-to-canvas-reference.gif" alt="Dragging a browser reference into Canvasik" width="720">

[Full MP4](docs/help/drag-to-canvas-reference.mp4)

### 2. Rotate and scale the selected image

<img src="docs/help/transform-elements-reference.gif" alt="Rotating and scaling a selected image in Canvasik" width="720">

[Full MP4](docs/help/transform-elements-reference.mp4)

### 3. Add text and guide lines

<img src="docs/help/text-lines-markup-reference.gif" alt="Adding text and guide lines in Canvasik" width="720">

[Full MP4](docs/help/text-lines-markup-reference.mp4)

### 4. Use shortcuts and export

<img src="docs/help/shortcuts-export-reference.gif" alt="Using shortcuts and export controls in Canvasik" width="720">

[Full MP4](docs/help/shortcuts-export-reference.mp4)

## Shortcuts ⌨️

- `Delete` removes the selected object
- `Ctrl+Z` undo
- `Ctrl+Y` or `Ctrl+Shift+Z` redo
- `Ctrl+C` copies the canvas as PNG

## Development 🛠️

Install dependencies:

```bash
npm install
```

Run locally:

```bash
npm run dev
```

Build:

```bash
npm run build
```

## Tutorial Video Sources 🎞️

Remotion sources live in `remotion/`.

Preview:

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
