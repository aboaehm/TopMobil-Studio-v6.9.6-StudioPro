# TopMobile Studio AI Production Profile

## Purpose

TopMobile Studio is a browser-based 2D/3D motion editor. An external AI may generate project JSON and the studio imports it as editable elements, scenes, SVG, effects, or 3D objects. The browser is the final renderer and exporter.

## Cost and media boundaries

- Importing and rendering project JSON is local and does not require a paid AI API.
- The editor does not promise local generation of photorealistic images, video footage, or cloned speech. Image/video assets can be uploaded by the user; browser text-to-speech is device-dependent.
- An AI-authored project remains editable after import. Generated references and missing-image placeholders are not substitutes for actual media files.

## Supported project formats

- 2D canvas: text, shapes, images, SVG-derived elements, and effects.
- 3D scene: Three.js/WebGL objects, camera paths, motion, lighting, and imported GLB/GLTF/STL/OBJ/PLY models.
- Timeline: 1-300 seconds, scene start/duration, keyframes, motion in/out, and animated SVG variables.
- Export: PNG, JPG, SVG, JSON, ZIP, and browser-supported WebM/MP4 recording.

## Canonical 2D JSON

```json
{
  "version": 2,
  "name": "Example campaign",
  "format": "9:16",
  "width": 540,
  "height": 960,
  "duration": 15,
  "bg": {
    "type": "gradient",
    "c1": "#06182d",
    "c2": "#25b8df",
    "accent": "#53d3f2",
    "intensity": 0.8,
    "angle": 135,
    "animate": true
  },
  "elements": [
    {
      "type": "text",
      "text": "4G LTE",
      "x": 60,
      "y": 120,
      "w": 420,
      "h": 100,
      "start": 0,
      "duration": 15,
      "fontSize": 52,
      "color": "#ffffff",
      "align": "center",
      "direction": "ltr",
      "motion": {
        "in": {"type": "rise", "duration": 1, "easing": "easeOut"},
        "out": {"type": "fade", "duration": 0.8, "easing": "easeIn"}
      },
      "kf": [
        {"t": 5, "dx": 0, "dy": -20, "scale": 1.08, "rot": 0, "opacity": 1, "sx": 1, "ease": "easeInOut"}
      ]
    },
    {
      "type": "shape",
      "shape": "pill",
      "x": 150,
      "y": 520,
      "w": 240,
      "h": 80,
      "start": 2,
      "duration": 13,
      "color": "#26b5dc"
    },
    {
      "type": "fx",
      "fx": "particles",
      "x": 0,
      "y": 0,
      "w": 540,
      "h": 960,
      "start": 0,
      "duration": 15,
      "color": "#26b5dc",
      "intensity": 0.7,
      "speed": 1
    }
  ]
}
```

## Supported 2D element fields

- Shared: `id`, `name`, `type`, `x`, `y`, `w`, `h`, `rotation`, `opacity`, `visible`, `locked`, `start`, `duration`, `motion`, `kf`.
- Text: `text`, `fontFamily`, `fontSize`, `fontWeight`, `color`, `align`, `direction`, `letterSpacing`, `lineHeight`, `grad`, `stroke`, `shadow`, `glow`, `blur`.
- Shape: `shape`, `radius`, `lineWidth`, `color`, `grad`, `stroke`, `shadow`, `glow`, `blur`.
- Image: `src` or data URL, `fit`, `zoom`, `offX`, `offY`, `imgRadius`, `flipH`, `flipV`, `imgRot`.
- Effect: `fx`, `color`, `color2`, `intensity`, `speed`, `count`, `animSvg`, `gaugeText`, `gaugeUnit`, `battPct`.

`start` and `duration` are seconds. `kf.t` is a time in seconds. AI output must stay inside the project duration.

## Canonical 3D JSON

```json
{
  "scene3d": {
    "durationPinned": false,
    "template": "podium",
    "fov": 62,
    "fovEnd": 47,
    "bg": "#0e1d33",
    "objects": [
      {
        "name": "Product box",
        "type": "imageBox",
        "x": 0,
        "y": 0,
        "z": -3,
        "width": 2,
        "height": 2.5,
        "depth": 1.2,
        "faces": {
          "front": "data:image/png;base64,...",
          "right": "data:image/png;base64,...",
          "back": "data:image/png;base64,...",
          "left": "data:image/png;base64,...",
          "top": "data:image/png;base64,...",
          "bottom": "data:image/png;base64,..."
        },
        "fx": "float",
        "fxSpeed": 1
      }
    ],
    "camera": {
      "points": [
        {"t": 0, "x": 0, "y": 2.2, "z": 8, "name": "Wide"},
        {"t": 1, "x": 0, "y": 1.2, "z": 3.5, "name": "Product"}
      ]
    }
  }
}
```

## 3D object types

- `box`, `sphere`, `cylinder`, `cone`, `torus`, `plane`
- `tree`, `gift`, `lamp`
- `imagePlane`, `text3d`, `projectElement`
- `imageBox`: one mesh with independent front/right/back/left/top/bottom images
- `spinVideo`: a mesh driven by an uploaded or embedded video
- `model3d`: imported GLB/GLTF/STL/OBJ/PLY model

The 3D importer accepts up to 100 objects. Position fields are `x/y/z`; rotation fields are degrees `rx/ry/rz`; scale fields are `sx/sy/sz`. Camera points use normalized project duration by the program UI, or `t` as 0-1 in JSON.

## 2D-to-3D production

Any 2D layer can become a `projectElement` in a 3D scene. It preserves source timing, position, size, and animation. A selected image may become an `imagePlane` or an `imageBox` face. A 3D object may also contain an `aiSlot`, and the matching image can be uploaded by the user or supplied from a selected 2D layer.

## Supported motion styles

- `fade`, `rise`, `drop`, `slideRight`, `slideLeft`
- `zoomIn`, `zoomOut`, `pop`, `rotateIn`, `flipIn`, `blurIn`
- Keyframe position, scale, rotation, horizontal scale, and opacity
- Animated 2D effects: waves, rays, particles, rings, signal, grid, smoke, glow, light, gauge, stream, and others
- Live SVG variables: `{{t}}`, `{{p}}`, `{{sin}}`, `{{gauge}}`, `{{unit}}`

## SVG JSON

```json
{
  "svg": "<svg viewBox=\"0 0 600 600\">...</svg>",
  "x": 50,
  "y": 100,
  "w": 440,
  "h": 440,
  "start": 0,
  "duration": 15,
  "motion": {
    "in": {"type": "zoomIn", "duration": 0.8, "easing": "easeOut"}
  }
}
```

SVG is sanitized in the browser. Unsupported SVG features fall back to a raster-style live adapter where supported.

## AI generation requirements

1. Output JSON only unless the user explicitly requests SVG source.
2. Never return executable JavaScript or external script URLs.
3. Use only the supported element/object types.
4. Use valid 6-digit hex colors.
5. Keep all 2D coordinates inside the declared canvas unless an intentional off-canvas entrance is requested.
6. For a 2D project, return `elements`.
7. For a 3D scene, return `scene3d.objects` and `scene3d.camera.points`.
8. For a six-face product, populate all six keys only when images are available; omit unavailable faces instead of inventing placeholders.
9. For a complete advert, return background, typography, effects, scenes, and timing in one project.
