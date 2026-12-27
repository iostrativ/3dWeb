# Lesson 02 — Subject in real measures (done 2026-12-13)

Subject: **IKEA RÖDFLIK desk lamp, gray-green (705.827.16)**.

- `subject.md`: published measures from IKEA (CA page for metric: height
  43 cm, base Ø 16 cm, shade Ø 14 cm, max 8.6 W, 1.59 kg, packaging
  18×16×40 cm; US page for materials: powder-coated steel, copper-plated
  decoration, toggle switch on the shade, designer Friso Wiersma).
  Everything else marked ESTIMATE with method.
- `refs/`: 4 official 600×600 photos + assembly PDF (no extra dimensions
  inside, checked).
- `subject.js`: exports `info` and `buildSubject()` → `{ root, parts }` with
  named groups `base / arm / shade / cord`. Lathe base + shade dome, Tube
  arm curve + cord, brass sleeve + ball + MAX plate + toggle, cream inner
  shade and rolled rim, rivets as one InstancedMesh (2 instances).
- `scene.js`: cube removed, bounding-box framing (~30° above), sun shadow
  box fitted, prints `subject ready` + per-part sizes.

## Checks
- Every subject.md line has a source or ESTIMATE ✅
- `node check.mjs` → `subject ready: … 0.299 x 0.432 x 0.281 m`;
  base 0.160 ✓, shade 0.143 ✓, worst deviation vs subject.md **0.7%** ✅
- First view recognises the lamp with its shadow ✅

## Decisions
- Metric numbers taken from the IKEA **Canada** page (US page is inches only).
- Cord: only ~35 cm trails to the side in 3D (a real 2 m cord would blow up
  the bounding box); noted in subject.md.
- Shade tilt 40°, tube Ø 1.5 cm etc. are photo estimates — to be judged by
  the Lesson 03 critic.
- Left for L03 on purpose: brass renders dark (no environment map yet),
  shade interior unlit.