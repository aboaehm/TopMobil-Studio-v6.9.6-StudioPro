# TopMobile Studio v6.19 - Studio Pro 3D

TopMobile Studio is a browser-based 2D/3D motion production editor. Its linked editor entry point is `TopMobil_Studio-v6.19.html`; the application code is split into ordered feature files under `src/`.

## Run

Serve the repository over a local HTTP server. The editor loads local JavaScript and vendor files, so do not open the HTML file directly:

```bash
cd TopMobil-Studio
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/TopMobil_Studio-v6.19.html`.

## Code layout

- `src/core/`: project state, renderer, interactions, timeline, and editor services, split by responsibility
- `src/features/`: AI import, 3D, SVG, audio, video, timeline, and UI extensions
- `src/compat/`: compatibility and layout repairs
- `src/vendor/`: locally bundled third-party libraries
- `library/`: lazy-loaded, data-only content packages, templates, and optional images

The editor loads these classic scripts in explicit order to preserve current integrations while they are being separated. Feature files should not be reordered or loaded asynchronously until their shared state dependencies are removed.

## Extend the local resource library

Open **Templates → Resource library → Import package folder** and select a folder containing `manifest.json`. The package is stored in this browser's IndexedDB; it is not copied into each project. Template JSON and images are read only when selected. Adding an image to a project copies it into that project so the saved project remains portable.

Package layout:

```text
my-pack/
  manifest.json
  templates/
    opener.json
  images/
    product.webp
```

`manifest.json` uses schema version 1:

```json
{
  "schemaVersion": 1,
  "id": "my-pack",
  "name": "My motion pack",
  "version": "1.0.0",
  "license": "CC0-1.0",
  "description": "Editable scene starter and product art.",
  "resources": [
    {"id": "product", "name": "Product image", "type": "image", "path": "images/product.webp"}
  ],
  "templates": [
    {"id": "opener", "name": "Product opener", "path": "templates/opener.json"}
  ]
}
```

A template file contains the editor's normal project fields (`width`, `height`, `duration`, optional `bg`, and `elements`). Elements use the existing editable types (`text`, `shape`, `image`, `fx`, and supported video elements). An image element can refer to a declared image using `"assetRef": "product"`; the app resolves the reference only when the template is added. Files must be relative to the package root. JavaScript is never accepted or executed by the package importer; this avoids allowing a content pack to run code in the editor. Include accurate license and attribution details for third-party media.

The current pack format adds editable scene elements and image resources. It does not yet register arbitrary JavaScript plugins, new renderer types, audio tracks, or local AI models; those need explicit app APIs and compatible renderer support rather than injecting scripts from a downloaded pack.

## Main capabilities

- 2D text, shapes, images, effects, keyframes, motion presets, and timeline trimming
- Three.js 3D scene preview, object editing, camera points, models, lighting, and WebGL export
- Product builder: upload multiple product views, map up to six named faces, and place additional photos as surrounding 3D image planes
- Production looks: animated exploded view, holographic treatment, 2D/3D hybrid layers, and orthographic isometric camera
- Sanitized live SVG adapter and animated SVG builders
- Offline AI prompt generation and JSON/SVG import
- Safe AI patch operations: `ADD`, `UPDATE`, `DELETE`, `REPLACE`, `MOVE`, and `REORDER`
- Project-level import diagnostics and timing validation
- Replaceable template asset slots
- JSON, ZIP, PNG, JPG, SVG, and browser-supported WebM/MP4 video export
- Autosave, version snapshots, undo, and redo

The scene renderer and editor run locally without a paid AI API. AI-authored JSON can describe editable scenes, but this does not locally generate photorealistic images or cloned voices; those assets must be supplied by the user or produced by a separately configured model/service.

## Importing an AI project

Use the AI Lab to paste JSON or SVG, or use the project Open control for a `.json` or exported `.zip`.

The importer accepts the canonical `elements` array and also supports `project.elements`, `scene3d.objects`, `scene3d.camera.points`, SVG source, keyframes, and animated keyframe patches.

AI-provided JavaScript is never executed.

## Safe patch format

```json
{
  "operations": [
    {"op":"UPDATE","id":"demo-title","changes":{"text":"A new title","x":100}},
    {"op":"MOVE","id":"demo-title","x":120,"y":70},
    {"op":"DELETE","id":"unused-element"},
    {"op":"REORDER","ids":["demo-title","demo-caption","demo-orbit"]}
  ]
}
```

## Example projects

- `examples/hybrid-motion-demo.json`: hybrid 2D text/effects with a 3D box and camera path

## Building a 3D product from photos

Open **3D Camera**, then use **Product Builder**. Select multiple images and click **Create product from images**. The first six images fill any unmapped faces in front/right/back/left/top/bottom order. Filenames containing `front`, `right`, `back`, `left`, `top`, `bottom` (or the corresponding Arabic direction names) map those views directly. Extra images become separate image planes around the product. The scene supports 100 total 3D objects; large images are resized to a maximum 1600-pixel edge for a more manageable project size. This creates a photo-textured six-sided 3D box, not a photogrammetry mesh reconstructed from arbitrary product photographs.

Select one of the four production looks in the same panel. Exploded and holographic treatments animate when the 3D scene plays. Hybrid mode can include selected 2D layers. Isometric mode uses an orthographic camera.

## Browser requirements

Use a current Chrome, Edge, or Firefox browser. WebGL is required for 3D preview. MP4 export depends on MediaRecorder support in the current browser; WebM is the portable fallback.
