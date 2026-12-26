# TopMobile Studio v6.9.8 - Studio Pro 3D

TopMobile Studio is a self-contained browser-based 2D/3D motion production editor. It runs without a paid API or mandatory cloud account.

## Run

Serve the repository over a local HTTP server:

```bash
cd TopMobil-Studio
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/TopMobil_Studio-v6.9.8-StudioPro.html`.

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
