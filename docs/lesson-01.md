# Lesson 01 — The empty scene (done 2026-12-13)

- Built: `index.html`, `scene.js`, `style.css`, `check.mjs` in `C:\Strativ\Projects\3dWeb`
  (the folder plays the role of "my-3d"). three.js 0.160.0 pinned via import map.
- Scene: real metres, blue sky + fog, 4 km ground, DirectionalLight sun with
  PCFSoftShadowMap, HemisphereLight, ACES tone mapping, sRGB output, 1 m test
  cube, OrbitControls with damping, no maxPolarAngle, camera clamped ≥ 0.3 m.
- `check.mjs`: Node 24, no npm; Chrome headless with own user-data-dir, port
  from DevToolsActivePort, DevTools protocol console/error capture for 5 s.

## Checks
- Page: blue sky, grey ground, white cube with shadow ✅ (sun moved to the
  side (4, 6, −4) and hemi raised to 0.9 so the shadow is visible in the
  first view)
- `node check.mjs` → `scene ready`, no errors ✅
- Drag orbit + ground clamp verified with simulated drags both ways ✅

## Decisions
- Used the existing empty project folder instead of a new "my-3d" subfolder.
- `python -m http.server 8000` (Windows has no `python3`).
- Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe`;
  `--enable-unsafe-swiftshader` for software WebGL.