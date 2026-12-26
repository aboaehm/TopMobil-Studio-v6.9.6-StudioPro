# Testing Report

## Browser and media verification

Executed locally with Chromium/Playwright and `ffprobe`.

Product builder and style checks are recorded in the follow-up section below.

| Acceptance check | Result | Evidence |
|---|---|---|
| Application loads | Passed | App title and UI loaded with no JavaScript parse errors |
| Existing JSON imports | Passed | `PFProduction.validateProject()` accepted the demo and `migrate()` restored 3 elements |
| 2D element rendering | Passed | Text, rings effect, and keyframe state sampled in the live app |
| 3D initialization | Passed | `PF68.initGL()`, scene build, and `PF68.renderAt()` completed |
| Camera animation data | Passed | Demo camera points and 3D timeline track were present |
| Keyframe motion | Passed | Position/scale/opacity values were measured at t=0, t=4, and t=8 |
| SVG sanitization | Passed | Script and `onload` attributes removed by `sanitizeSVG()` |
| 2D/3D synchronization | Partial | Timeline and WebGL preview are live; continuous hybrid compositing still needs GPU/browser validation |
| Source timing preservation | Passed | Demo element IDs and start/duration values survived migration |
| ImageBox independent faces | Partial | Canonical structure remains supported; no browser fixture with all six unique faces was supplied |
| Template replacement | Passed | Template slots are discovered and asset slot replacement API executed |
| Undo/redo | Passed | Element count returned 3 → 4 → 3 → 4 |
| Autosave/recovery | Passed | Serialized project re-migrated with all 4 elements |
| Export/re-import | Passed | JSON serialization round-tripped through `migrate()` |
| 2D WebM export | Passed | `ffprobe` detected VP9, 1920×1080, 628008-byte file, 2.016-second duration |
| 3D WebM export | Partial | Container now probes as VP9/WebM at 1920×1080, but the headless recorder metadata duration was only 1 ms |
| MP4 export | Not executed | Codec support is browser-dependent and no MP4 encoder was confirmed |
| Mobile stage fit | Passed | 390×844 viewport used a 352×198 stage and matched the 16:9 workspace |
| Desktop stage fit | Passed | Stage fit reruns after resize and remains centered |
| Export cancellation | Passed | A 5-second export stopped after cancellation without completing a download |

## Technical limitations

- MP4 is not claimed in the UI as universally supported.
- Headless 3D capture metadata is shorter than wall-clock playback even though the VP9 container is structurally valid.
- Six-face `ImageBox` and model import require browser fixtures and source asset files for complete visual acceptance.

## Product builder follow-up

- Added a multi-image 3D product builder with orientation-from-filename mapping, sequential face assignment, additional image planes, image resizing, and scene-capacity checks.
- Added saved scene style modes: exploded, holographic, hybrid, and orthographic isometric.
- Browser test generated and imported eight test images: all six imageBox faces were populated, two extra image planes were created, and the generated product scene started in 3D preview.
- Browser assertions verified holographic edges, six imageBox surfaces, exploded face movement, an orthographic camera in isometric mode, and a perspective camera in hybrid mode.
- JSON serialize/migrate retained all six face data URLs and the selected production style; selected 2D layers created linked `projectElement` objects in the hybrid 3D scene.
- Limitation: photo assembly creates a textured six-sided box, not photogrammetry or automatic reconstruction of a detailed product mesh.
- 3D rendering and export visual fidelity still require device/GPU verification.
