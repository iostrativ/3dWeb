# Lesson 07 — From 3D to a real photo (done 2026-12-14)

## What Prompt 07 asked

Two inputs, never one: **image 1** is the 3D frame (camera, framing,
composition — everything geometric) and **image 2** is a real photo of
the same subject (materials, colours, light). The prompt names what is
in the frame so the model has nothing left to invent, then says
photorealistic, no text/logos/watermark, do not change the composition.

The rules that matter:

- **Check every photo next to its 3D frame** — same camera, horizon and
  subject edges; nothing added.
- **When a check fails, revise from the 3D frame + real reference**,
  naming the problem in the prompt. **Never** generate the next photo
  from the previous photo — every round drifts.
- Every photo goes through a **light filter of our own** (contrast,
  vibrance, a little sharpness), gets checked up close, and the 4K is
  exported from the filtered photo at 3840×2160 instead of paying for
  an upscale.

## What was set up

1. **Six clean 1920×1080 3D frames** captured with a throwaway script
   against `http://localhost:8000/?free=1` (no choice, no UI):
   `docs/l07-frame-{hero,arm,shade,base,top,back}.png`. The hero frame
   is the default camera; the others are poses of the same scene (also
   the start/end stills Lesson 8's clips need).
2. **Real references** in `refs/` (git-ignored): `roedflik_main.jpg`
   (official IKEA product photo — the reference for all shots) plus
   `roedflik_desk.jpg`, `roedflik_finish.jpg`, `roedflik_brass.jpg`.
3. **The generation route: the Gemini app, manually.** The API free
   tier has **zero image quota** (`429 … limit: 0 … Free Tier` for
   every Nano Banana image model — verified with `node gemini.mjs
   models` and real calls; Veo would additionally need billing). The
   Gemini app (Plus subscription) does generate, so the loop is: I
   hand over frame + reference + exact prompt, the user runs it in the
   app, saves the result into `docs/` as `-v1`, `-v2`, … and I check.
   Text models do work over the API (`gemini-3.5-flash-lite`), so
   `gemini.mjs` stays for text and future quota.

## The hero photo — v1 passes

**Inputs**: `docs/l07-frame-hero.png` (image 1) + `refs/roedflik_main.jpg`
(image 2), with the course template filled in for the lamp.

**Check** (side-by-side at 640×360, then up close):

- Camera: same framing, the lamp sits at the same spot, same size; the
  horizon line sits at the same height. ✅
- Every part where it is: dome shade tilted down-left with the cream
  inner rim, curved tube arm, brass sleeve and ball joint at the top,
  round domed base, short black cord at the base, soft shadow falling
  to the left. ✅
- Materials from image 2: semi-gloss sage gray-green metal, warm
  brushed brass, cream shade interior — the finish reads glossier and
  more "wet" than the 3D, which is what the real photo has; that's the
  point of image 2. ✅
- Nothing added: no extra objects, no writing, no logos, no watermark;
  no people. ✅

Minor note kept in mind, not a fail: the photo's shadow is a slightly
rounder blob than the 3D's long soft shadow, and the backdrop is a
shade brighter — within what a real studio does with the same set-up,
and the direction and position match.

**Export**: light filter of our own, then 4K from the filtered photo —

```
ffmpeg -i docs/l07-photo-hero-v1.jpeg \
  -vf "eq=contrast=1.04:saturation=1.06,unsharp=5:5:0.6:5:5:0.0,scale=3840:2160:flags=lanczos" \
  -q:v 2 docs/l07-photo-hero-4k.jpg
```

The Gemini output is 2688×1512 (native 16:9), so the 3840×2160 export
is a clean ~1.43× lanczos upscale of the filtered photo, checked up
close: edges crisp, no halo from unsharp, colours not pushed.

## The arm photo — v1 fails, v2 passes

Two options were generated in the same round; both were checked against
`docs/l07-frame-arm.png`.

- **v1 fails — composition changed**: it pulled the camera back to show
  the whole ball joint (cut off at the top edge in the 3D frame),
  re-centred the shade and changed the proportions. This is exactly the
  "do not change the composition" failure; kept only as a record.
- **v2 passes**: same framing — shade centre-right, arm rising left,
  brass cut off at the top edge exactly as in the 3D, toggle on the
  neck, cream rim lower-left, cyc gradient wall-to-floor. Up-close
  check: brass sleeve and ball crisp, no texture crawling, smooth
  gradient, nothing added. One tiny invention noted: two small screws
  on the brass plate (plain in the 3D) — detail-level, not a scene
  addition, accepted.
- **Export**: same light filter, 2688×1512 → `docs/l07-photo-arm-4k.jpg`
  at 3840×2160.

## The shade photo — v1 passes first try

- **v1 passes**: framing identical (dome lower-right, brass cut at the
  top edge, arm at the right, the 3D's soft diagonal horizon upper-left);
  up close the brass plate, the toggle nub, the ball sleeve and the arm
  tube are all crisp; subtle paint texture on the dome, nothing added.
  The "do not pull the camera back" clause from the arm failure is kept
  in every later prompt.
- **Export**: `docs/l07-photo-shade-4k.jpg`, 3840×2160, same filter.

## The base photo — v1 passes first try

- **v1 passes**: same framing and the shade's shadow lands where the 3D
  puts it, crescent highlight included; cord off to the right, arm out
  of the top. Two invented details, accepted: a black pad ring under
  the base (the real lamp and the hero photo both show a dark
  underside — material, not a new object) and a slightly thinner cord
  that hangs with gravity.
- **Export**: `docs/l07-photo-base-4k.jpg`, 3840×2160, same filter.

## What the following lessons actually need (from course.md)

- **Lesson 08 (clips)**: a clip is the flight **between two photos** —
  start photo, end photo, and the clean 3D video of that piece as the
  camera guide (3–4 s, one straight move). The recorded tour has exactly
  **one flight: hero → the arm shot** (the click on Arm flies there), so
  the pair the clips need is **hero + arm — both already done**. The
  missing piece is not a photo: the tour's flight is ~1.6 s, so Lesson 8
  needs a dedicated 3–4 s straight hero→arm 3D video to guide Kling.
- **Lesson 09 (real page + reel)**: every still is the **real last
  frame of the clip** that lands there — no new photos; the clips and
  their last frames are the inputs.
- So: **no more photos are required.** `top` and `back` stay as 3D
  frames; `shade` and `base` photos are bonus stills (and free end
  points if the tour grows more flights later).

## The prompt actually used (hero)

> Turn image 1 into an ultra-realistic photograph of a gray-green metal
> desk lamp. Keep exactly the camera position, framing and composition
> of image 1 and every part where it is: the dome shade tilted down-left
> with its cream inner rim, the curved tube arm, the brass sleeve and
> ball joint at the top, the round domed base, the short black cord,
> the plain neutral studio backdrop with the soft horizon line, and the
> soft shadow falling to the left. Take materials, colours and light
> from image 2, the official product photo of this same lamp: semi-gloss
> painted metal in sage gray-green, warm brushed brass, cream white
> shade interior. Photorealistic product photography, crisp detail, 16:9
> landscape. No text, no logos, no watermark. Do not change the
> composition.

(For a next round — any view, or a retry — the same two inputs go in
again: the 3D frame and the real reference, never the previous photo.)

## Before the photos: two backdrop bugs found in the arm frame

Checking `l07-frame-arm.png` (the camera looks *at* the cyc wall from
behind the set) before generating from it showed two flaws the photo
would have inherited:

1. **The cove rendered as a hard dark band.** The quarter-cove's
   triangle winding was backwards: the geometry normals pointed into
   the set (up-and-toward-camera) but the indices wound the faces the
   other way, so `DoubleSide` flipped the shading normals to point
   down-and-away — the cove lit from its wrong side. Isolated by
   hiding each backdrop mesh in turn with `window.scene` (added to
   scene.js for console poking) and screenshotting. Fix: reversed the
   index order so winding matches the normals
   (`a, a+2, a+1, a+1, a+2, a+3`).
2. **A white gap at the frame edge**: the backdrop was 10 m wide, and
   the arm shot's wide yaw saw past its left edge into the sky. Fix:
   floor, cove and wall are now 24 m wide — no shot sees past the set.

After the fix the arm frame is a clean cyc gradient, and all six
frames were recaptured. Verified nothing else moved: `node check.mjs`
clean, `node record.mjs tour.mp4` still `tour done: Arm · Charcoal ·
€4`, 206 frames / 8.6 s. The hero frame is untouched by the change
(the hero looks away from the wall), so photo v1 still matches its
frame.

## Checks

- Side-by-side 3D-vs-photo strip: geometry matches, nothing added. ✅
- Up-close check of the filtered 4K: no text, no warp, brass and cream
  rim intact. ✅
- `docs/` stays git-ignored, so frames, photos and this write-up are
  local; nothing here is pushed. ✅

## Decisions

- **Manual Gemini-app route over fighting the API**: zero image quota
  on the free tier is a wall, not a bug; the app is the sanctioned way
  with the subscription. The handoff protocol (exact prompt + two
  named files + `-vN` naming) keeps it as close to an automated loop
  as possible.
- **`refs/roedflik_main.jpg` as *the* reference for every view**: one
  consistent source of truth for materials, so photos don't drift in
  finish between views. The desk/finish/brass close-ups are backup
  references for detail questions.
- **Filter before measuring, not after**: the 4K export comes from the
  filtered photo (course rule) — filter values are deliberately light
  (contrast 1.04, saturation 1.06, mild unsharp) so the photo still
  passes "checked up close".