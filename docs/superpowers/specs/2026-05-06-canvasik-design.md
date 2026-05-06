# Canvasik Design

Date: 2026-05-06

## Product Goal

Canvasik is a 30-second browser image composer. It lets a user quickly drop images onto a canvas, add text by clicking on the canvas, adjust the canvas size, and export the result as PNG or copy it to the clipboard.

The first version is intentionally small. It is not a Canva clone, template system, asset manager, or multi-page design tool.

## First-Version Scope

Canvasik is a single-page web application with no backend.

Included:

- Start from one of five canvas presets.
- Add supported raster images through drag and drop, paste from clipboard, or a file picker.
- Add text by clicking on the canvas and typing into an inline input.
- Move, resize, rotate, delete, and reorder objects.
- Resize the canvas with mouse handles.
- Use a white, transparent, or custom-color canvas background.
- Autosave the last canvas in the browser.
- Export as PNG download.
- Copy the exported PNG image to the clipboard when the browser supports it.

Out of scope:

- Accounts, backend storage, cloud sync, and sharing.
- Templates and design libraries.
- Font picker and rich typography controls.
- Complex effects such as shadows, outlines, gradients, filters, and blend modes.
- JSON project export/import.
- Multi-page documents.
- Video, PDF, PSD, and animated media editing.
- Editing internal SVG paths, groups, text, or styles.

## Canvas Presets

At startup, the user chooses one of five presets:

- `9:16` -> `1080x1920`
- `1:1` -> `1080x1080`
- `3:4` -> `1080x1440`
- `4:3` -> `1440x1080`
- `16:9` -> `1920x1080`

After entering the editor, the user can resize the canvas directly by dragging its edges or corners.

## Workspace UX

The editor uses a floating minimal layout:

- The canvas is the primary surface and stays visually central.
- Controls float around the canvas instead of occupying a permanent heavy sidebar.
- Core actions remain visible: add image, export PNG, copy image, background mode, delete, and layer order for the selected object.
- Object-specific controls appear only when an object is selected.

The first screen after preset selection is the actual editor. There is no landing page or tutorial gate.

## Image Import

Users can add images through:

- Drag and drop.
- Clipboard paste.
- File picker.

Supported first-version formats:

- `PNG`
- `JPEG` / `JPG`
- `WEBP`
- `GIF`
- `SVG`

Transparency handling:

- PNG and WEBP alpha channels are preserved.
- Transparent pixels must remain transparent inside the editor and in transparent-background export.
- JPEG is always opaque because the format has no alpha channel.
- GIF is imported as a static image in the first version.
- SVG is imported as a static image object. Canvasik does not expose or edit internal SVG paths, text, groups, or styles. Transparent SVG regions remain transparent when the browser-rendered image includes alpha.

Large images are accepted, but they are initially scaled down to fit within the current canvas bounds.

Unsupported files show a short error and are not added to the canvas.

## Text Editing

Text is created by clicking on the canvas:

1. The user clicks an empty point on the canvas.
2. Canvasik opens an inline HTML input or textarea at that point.
3. The user enters text.
4. Enter or blur confirms the text and creates a canvas text object.
5. Escape or empty text cancels the creation.

There is no separate text tool in the first version. An empty-canvas click is the text creation gesture. If an object was selected, the click clears that selection before opening the inline text input.

Text controls in the first version:

- Move.
- Resize.
- Rotate.
- Delete.
- Bring forward and send backward.
- Change font size.
- Change color.

There is one default font. Prefer bundling or system-loading a clean UI font such as Inter or Roboto so the app does not depend on Google Fonts at runtime.

## Object Manipulation

Image and text objects share the same manipulation model:

- Select by clicking.
- Drag to move.
- Resize with corner handles.
- Rotate with a rotation handle.
- Delete selected object.
- Bring selected object forward.
- Send selected object backward.

The editor should avoid hidden modes. The selected object should clearly show handles, and clicking empty canvas should start inline text creation.

## Background

The canvas has three background modes:

- White by default.
- Custom solid color.
- Transparent.

Transparent export must preserve the transparent canvas background. White or custom-color export should render that background into the PNG.

## Persistence

Canvasik autosaves the last document in the browser. There are no accounts and no backend storage.

The persisted document includes:

- Canvas width and height.
- Background mode and color.
- Object list.
- Object transforms.
- Text content and style.
- Image sources as data URLs or another browser-local representation that survives reload.

If autosave data is unreadable or incompatible, the app should clear that data and return to preset selection.

## Export

Canvasik exports the current canvas as a PNG.

Required actions:

- Download PNG.
- Copy PNG image to the clipboard.

If clipboard image copy is unavailable or denied, show:

`Copy to clipboard is not available in this browser. Use PNG download.`

The exported PNG should match the actual canvas pixel size. Scale multipliers are out of scope for the first version.

## Technical Approach

Use:

- Vite.
- React.
- TypeScript.
- Konva with React-Konva.

The application should remain client-only. It should be easy to later wrap as a PWA or desktop app, but the first implementation is a browser app.

## Main Modules

`EditorShell`

- Owns the primary screen layout, floating controls, preset flow, export actions, and error display.

`CanvasStage`

- Owns the Konva stage, viewport fitting, canvas boundary rendering, and pointer event routing.

`ObjectLayer`

- Renders image and text objects in z-order.

`SelectionTransformer`

- Handles selection visuals, resize handles, rotation, drag transforms, and transform commit back into state.

`InlineTextEditor`

- Renders an HTML input or textarea over the canvas at the clicked position and commits a text object.

`CanvasResizeHandles`

- Lets the user resize the canvas itself by dragging edges or corners.

`useCanvasStore`

- Stores the editable document: canvas size, background, objects, and selected object.

`persistence`

- Saves and restores the latest document from browser storage.

`export`

- Converts the current stage into a PNG blob/data URL, handles background rendering, download, and clipboard copy.

## Document Model

Canvas document:

- `width`
- `height`
- `backgroundMode`: `white`, `color`, or `transparent`
- `backgroundColor`
- `objects`
- `selectedObjectId`

Image object:

- `id`
- `type: "image"`
- `src`
- `x`
- `y`
- `width`
- `height`
- `rotation`
- `zIndex`

Text object:

- `id`
- `type: "text"`
- `text`
- `x`
- `y`
- `width`
- `height`
- `fontSize`
- `fill`
- `rotation`
- `zIndex`

## Error Handling

- Unsupported image format: show a short error and skip the file.
- Failed image decode: show a short error and skip the file.
- Clipboard paste without supported image data: ignore or show a small non-blocking message.
- Clipboard image copy unavailable or denied: show the explicit fallback message from the export section.
- Corrupt autosave: clear autosave and return to preset selection.

## Validation

Automated checks should cover:

- Store behavior: add object, delete object, reorder object, resize canvas, change background, restore autosave.
- Image import helpers: accepted and rejected MIME types.
- Export helpers: white, custom-color, and transparent background behavior.
- Inline text creation: click, input, confirm, cancel empty text.

Browser smoke checks should cover:

- Choose a preset and enter the editor.
- Add an image through file input or drag/drop.
- Paste a supported image from clipboard where the browser test setup allows it.
- Add text by clicking the canvas.
- Move, resize, rotate, delete, and reorder an object.
- Download PNG.
- Attempt clipboard copy and verify success or the fallback error.

Manual checks should include:

- PNG with transparency remains transparent in the editor.
- Transparent export keeps transparent canvas pixels transparent.
- JPEG imports as opaque.
- SVG imports as a static object and exports correctly to PNG.
- Autosave restores the last canvas after reload.
