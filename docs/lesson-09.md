# Lesson 09 — The real page and the reel (done, 2026-12-15)

## What Prompt 09 asks

A real version of the tour behind `?real=1`: one clip per flight in
`clips/` in tour order, the real last frame of each clip as a photo in
`stills/`. During a flight the clip plays full screen instead of the 3D;
when it ends its last frame stays as a still. The 3D keeps running under-
neath, invisible, with the same camera, so the mouse still knows which part
it is over. The highlight is painted on the photo from a mask the 3D draws
with that camera: the part under the mouse or the chosen one in orange
#ff7a12, taken ones in soft grey, keeping the light and shadows of the
photo. Titles and buttons only when the camera is still. `?auto=1`,
`?rec=1` and `?clean=1` keep working, and there is no black frame between a
clip and its still.

Checks: whole tour plays with no black frame between clip and still · the
orange sits exactly on the part under the mouse · titles and buttons appear
only when the camera has stopped.

## What was built

- **`real.js`** — the real page. Three layers over the invisible 3D, bottom
  to top: the clip (`<video>`), the still (`<img>`), the tint (`<canvas>`
  with `mix-blend-mode: multiply`). The layer never takes the mouse, so the
  canvas underneath still picks. The mask pass hides everything except the
  subject, swaps in flat white/grey/black basic materials (no tone mapping,
  no environment), renders to a 960×540 target, reads the pixels back,
  flips them and writes them as the tint: white → orange #ff7a12, grey →
  soft grey, the mask value as alpha, multiply so the photo's light and
  shadows survive. The clip player steps the video frame by frame on the
  record clock and plays it live otherwise; on landing the camera jumps to
  the shot and the still takes over. Manifest at the top: `OPENING` still +
  one entry per flight (`arm` → `clips/C2_final.mp4` + `stills/C2_last.png`).
- **`scene.js`** — `?real=1`: body gets `real`, OrbitControls off (the photo
  is the view), and the flight object becomes a proxy to `real.js`, so
  `choice.js` and `tour.js` did not change at all. The loop waits for the
  opening still to decode.
- **`choice.js`** — two new exports for the mask: `hovered()` and `meshOf`
  (`meshesOf`), nothing else touched.
- **`style.css`** — the real layer; `body.real.playing .ui { opacity: 0 }`
  so titles and buttons exist only when the camera is still; the canvas
  stays hidden until the opening still has decoded.
- **`record.mjs`** — third argument appended to the URL:
  `node record.mjs tour-real.mp4 "&real=1"`.
- **`serve.mjs`** — static server **with HTTP Range support** (see below).
- **`stills/`** — `open.jpg` (the hero 4K, which is also the clip's first
  frame) and `C2_last.png` (the clip's real last frame, frame-exact).

## The bugs that were the lesson

1. **python -m http.server has no HTTP Range.** Chrome then marks the video
   unseekable (`seekable [0,0]`, `currentTime` clamps to 0): live playback
   worked, which hid it, but the recorder's frame-by-frame seek never moved
   and the clip froze on frame 0 for its whole 4 s. Fix: `serve.mjs` answers
   Range requests with 206.
2. **A hidden `<video>` is not loaded.** With the element hidden the browser
   never fetched media data (`readyState` stuck at 1). Fix: the clip stays
   in the DOM at all times, stacked *under* the still.
3. **`landed()` returned the resolve function, not the promise.** Storing
   only the resolver meant `await flight.landed()` awaited a function, which
   resolves instantly — the tour clicked through the finish card while the
   clip was still "flying". Fix: keep both, the resolver for `land()` and
   the promise for `landed()`.
4. **The `real` class was never added to body**, so the CSS rule that hides
   the interface during a clip never matched and the cards sat on top of
   the playing clip.
5. **The tint canvas kept its default 300×150 size**, so the mask was
   written outside the visible area. Fixed by sizing it at init.
6. Self-inflicted, kept as a reminder: a debug counter named `white`
   shadowed the white mask material inside `repaint()` — the temporal dead
   zone threw on the first lit hover and killed the animation loop. Renamed.

## Checks, on `tour-real.mp4` (266 frames, 11.1 s)

- **No black frame between clip and still:** the clip's last recorded frame
  vs `stills/C2_last.png` = **40.5 dB PSNR** (mean difference well under
  1/255, the course hides seams under ~6/255). This needed the rec seek to
  run one step ahead: decoding and presenting lag the assignment by one
  step, so without it the last recorded video frame was clip frame 94 while
  the still is 95.
- **The orange sits exactly on the part under the mouse:** crop at t=1.3 s
  shows #ff7a12 multiplied onto the tube, sleeve and ball with the shading
  kept, shade and base untouched; the mask is drawn by the 3D with the same
  camera the photo was taken from.
- **Titles and buttons only when the camera is stopped:** no interface in
  any clip frame (crop at t=3.4 s), the finish card appears after landing
  (crop at t=5.6 s), CONFIRMED stamp at the end.
- **`?auto=1`, `?rec=1`, `?clean=1` keep working:** this recording *is*
  `?auto=1&rec=1&real=1`; `tour done: Arm · Charcoal · €4, 11.1 s`.

## Terminal notes

```
# the real page needs the Range server on 8000
node serve.mjs 8000
# record the real tour
node record.mjs tour-real.mp4 "&real=1"
# the real last frame of a clip = the still it lands on (frame-exact)
ffmpeg -i clips/C2_final.mp4 -vf "select=eq(n\,95)" -fps_mode passthrough -frames:v 1 stills/C2_last.png
```

## Live-browser fixes (same day, after the first watch-through)

Three things the recording hid, found by testing in a real window:

1. **Laggy playback.** The hidden 3D was still rendered at full quality
   every frame under the photos, starving the video decode. The real page
   now stops the main render once the opening still is up (`realReady` in
   scene.js); the mask pass draws on demand, picking needs no render.
2. **The orange not on the part, at any window size.** The photo is
   cover-cropped inside the window, the mask was not — in a 4:3 window the
   two disagreed by whole bands. `real.js` now computes the cover box, the
   tint canvas is window-sized and crops the mask per pixel into it, and
   `choice.js` gained two mappers (`toNdc` / `toPx`, backed by
   `window.pickNdc` / `window.unpickPx`) so picking follows the photo; with
   the mappers absent the maths is exactly what it was.
3. **The orange right of the arm after landing.** The mask used the exact
   `shots.arm` camera, but the landing photo is the clip's generated end
   frame: the whole lamp sat 22 px left / 11 px up of the 3D projection, and
   the tube — the only tinted part — sat 8 px right of it. Measured with
   throwaway silhouette scripts (lamp centroid + per-row tube runs), then
   moved `shots.arm` twice, the course's own trick: move the 3D camera until
   it matches the photo. The tube is now aligned within ±1 px. The shade and
   base are never tinted, so the arm item is what gets aligned, not the
   whole silhouette.

`tour.mp4` and `tour-real.mp4` were re-recorded with the nudged camera.
Verified: frame at t=6.5 s of `tour-real.mp4` shows the tint exactly on the
tube and collar, and a 1600×1200 probe hover shows the same.

### Round two of the same complaints (fuzzy opening, orange stuck off after landing)

The 16:9 recording hid three more things the live window showed:

1. **Fuzzy tint.** The mask rendered at 960×540 and was stretched over a
   2300 px window — visible jagged edges. The mask now renders at
   1920×1080 and the tint canvas follows it, so a window up to ~2000 px
   wide gets a 1:1 mask.
2. **Tint spilling onto the backdrop.** The photo's silhouette is not the
   3D silhouette (the photo is a generated re-render), so a rigid mask can
   overhang by a few pixels anywhere. The mask is now eroded by 2 px
   (separable min filter) before it is painted: the tint stays inside the
   part, and a couple of px of the part's own edge staying green reads as a
   soft highlight edge instead of a mistake.
3. **The orange stuck beside the arm after landing.** The real mode has no
   orbit controls, and a position jump without re-orienting left the old
   view direction in place — the mask was drawn from the right position
   looking the wrong way. `land()` now ends with `camera.lookAt(target)`.
   The 16:9 recording had hidden this because its frame loop happened to
   re-orient; the live loop did not.

The hero camera was nudged once on the silhouette centroid and **reverted**:
the centroid lies when the photo's base and shade carry different mass from
the 3D model. Measured per row, the tube — the part actually tinted — was
already aligned to ±1 px before the nudge. Trust thin tinted features, not
mass centroids, when aligning a camera to a photo.

## Your part — the reel

The page and the recording are done; what is left is the course's own
check-the-reel step, which needs eyes and a phone:

1. Watch `tour-real.mp4`, or live at <http://localhost:8000/?real=1>.
2. For the vertical reel: film the monitor with a phone, and keep the hook
   as a separate layer on top, never inside the video (course, Lesson 09).
   Hook/caption wording is in Playbook 02.
3. A trial reel with another entrance or another light is a separate build,
   not this lesson.

(Superseded: the user's aim is the website, not the reel — see
`docs/session-handoff.md`.)

## Round three (2026-12-15, recovered session)

The previous chat died mid-round (context overflow) while working the user's
last two complaints: "the tint takes time to appear/disappear on hover, and
after the camera stops" and "the tint is only a little offset". This round
finished that work. Nothing was committed; `tour-real.mp4` was re-recorded.

### 1. Latency — verified, with a breakdown

A throwaway CDP probe (kept in the temp folder) instrumented `putImageData`,
`readPixels` and the rAF callbacks and drove real mouse events on `?real=1`
at the user's window shape and at 1600×1200:

| phase | 2300×1780 | 1600×1200 |
|---|---|---|
| hover on (tint appears) | 99 ms (repaint 94, GL 11) | 84 ms |
| hover off (tint wiped) | 63 ms | 74 ms |
| hover on again | 78 ms | 88 ms |
| land → tint on the chosen part | **synchronous** — the put lands in the same task as the still swap (−0.2 ms) | synchronous |
| hover after landing | 111–122 ms | 134–137 ms |

The GL share (9–48 ms) is software-WebGL inflated — headless SwiftShader; on a
real GPU the mask render + readback is a few ms and the rest is the CPU
bbox-limited erosion/crop/blur. The pre-fix pipeline was ~300 ms+, so the
bbox-limited repaint of the previous round is confirmed working, and the
landing tint is structurally synchronous (`land()` repaints before it
resolves). Nothing more to win without a single-context GPU composite, which
was tried and reverted: two WebGL contexts cannot share a render target.

### 2. The residual offset — measured, and there is none to correct

Method: render the 3D hero view at mask resolution (1920×1080 — the size the
mask actually renders at), downscale `stills/open.jpg` to the same size with
ffmpeg, and compare the green-lamp silhouette edges row by row (926 compared
rows):

- dome band (y 205–512): dL (photo − 3D) median **+2 px** (p25 −1, p75 +5);
  dR median **−1 px** (p25 −3, p75 0); dome width photo/3D median 286/290 px
  (~1%).
- So: no rigid offset, no scale error. The two silhouettes differ in *shape*
  by a few pixels — Gemini re-rendered the dome — exactly the course's own
  warning that a 3D mask on a generated photo "is a little soft and a little
  off". (Two rows, y≈560 and y≈776, carry stray green pixels far left in the
  photo: the green test catching the backdrop, a measurement artifact, not in
  the mask.)
- Therefore the hero camera was **not** moved. The previous round's mistake
  was moving it on a misleading whole-lamp metric; per-row edges of the only
  tinted feature show nothing to correct, and moving it would re-create the
  misalignment.

### 3. The fix that matches the measurement — feather the tint edge

The visible artifact ("a straight vertical cut on the left of the dome") was
the hard alpha edge of the tint landing a few px off the photo's silhouette.
`real.js` now feathers the alpha: after the 2 px erosion, a separable 3-tap
box blur over the lit band writes a ~2 px ramp into a `soft` buffer; the crop
reads the **colour** from the hard eroded mask (so an orange edge never
fringes grey) and the **alpha** from `soft`. Erosion stays at 2 px, so the
tint still never spills onto the backdrop.

Verified:

- hero shade hover: the dome edge is a soft bright fringe — no cut, no spill
  (`docs/l09-round3-dome-feather.png`);
- the thin tube keeps solid coverage; its pale rim (the photo's own highlight)
  reads as a highlight edge, hugging the part (`docs/l09-round3-tube-feather.png`);
- latency unchanged (table above, measured after the change);
- `check.mjs` clean on `?real=1`; `tour-real.mp4` re-recorded (266 frames,
  11.1 s, `tour done: Arm · Charcoal · €4`).

Knobs, if the user wants it tighter: the erosion radius (2 px) and the
feather band (3 px + a 3-tap) are the only two numbers involved. The
pixel-perfect alternative — regenerating the hero photo so its dome matches
the 3D exactly — would cascade into a new clip and new stills; left as the
user's call.
## Round four (2026-12-15): the vertical cut - found and fixed

The user's live browser (~2200x1900, portrait-ish) still showed tints **cut
off by straight vertical lines** mid-part and looking offset, after round
three. Root cause found from the screenshots: every cut was a perfectly
vertical straight line - the signature of a bounding-box clip, not of an
edge or an offset.

### The bug

`repaint()` limited its crop loop to the lit part's band, computed as
`(ex / MASK_W) * tw` - which assumes the mask frame equals the canvas. But
the pixel loop inside maps window -> photo through the **cover box**
(`fx = (vx - box.x) / box.w`). In any window whose aspect is not 16:9 the
cover box is wider (or taller) than the canvas and offset negative, so the
band came out **narrower and shifted**: the loop only painted inside that
wrong stripe and cleared the rest, slicing the tint along a straight vertical
(seam-side) or horizontal line.

Round three's headless verification screenshotted at 1920x1080, where
`box` is the identity transform - that is why the cut never reproduced and
why the latency probe at the user's size did not catch it (it measured, not
looked).

### The fix

`real.js`: the band edges are now the inverse of the loop - photo fraction
through the cover box into canvas pixels:

    px = f => (box.x + f * box.w) * tw / innerWidth
    py = f => (box.y + f * box.h) * th / innerHeight

At 16:9 `box` is the identity and this reduces to the old formula, so
nothing changes there.

### Verified at the user's window shape (2300x1780)

- shade hover: whole dome tinted, edge soft, no cut
  (`docs/l09-round4-portrait-shade.png`);
- arm hover: whole tube top to bottom (`docs/l09-round4-portrait-arm.png`);
- base hover: whole base (`docs/l09-round4-portrait-base.png`);
- `check.mjs` clean;
- latency 74-173 ms per hover repaint, landing tint still synchronous.
  Slightly above round three's 63-137 ms because the buggy band was also
  *skipping* pixels it should have drawn; this is the honest cost of painting
  the full part. On a real GPU (no SwiftShader inflation) it is a few ms of
  GL plus CPU over the band.
- `tour-real.mp4` NOT re-recorded: it renders at 1920x1080 where the box is
  the identity, so the recording never had the cut.

### Lesson for the ledger

When a tint edge is a perfectly straight line, suspect the *band/bounds*
first, not feathering or camera alignment. And: verify at the user's actual
window aspect - the bug lived entirely in the cover-crop path.
