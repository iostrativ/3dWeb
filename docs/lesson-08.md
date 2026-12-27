# Lesson 08 — The clips (done, 2026-12-15)

## What Prompt 08 asks

A clip is the flight **between two photos**: Kling 4.0 video edit takes
the clean 3D video of that piece as the camera guide, the start and end
photos as @image1/@image2, and the real reference as @image3. Every
piece of the 3D tour is cut at the clicks: **3 or 4 s, never less or
more, one straight move** (in through the roof, towards a facade). If a
move needs longer, split it with one more photo in the middle. Checks:
first/last frame vs the start/end photos (mean difference under ~6/255
hides the seam), watch at full speed for jumps and melting, and the
next clip always starts from the **real last frame of the previous
clip**, never from the photo.

Rules from the course that shape our shots:

- **Never circle around the subject** with the camera pointed at it —
  it reads as the subject turning. "To go up, go straight up."
- Kling copies what is close to the camera (their mannequin problem).
- A shaky zoom in can be generated the other way (close → far) and
  played backwards with ffmpeg, 0 credits.

## Our tour's flights

The recorded tour has exactly one flight: **hero → the arm shot** (the
click on Arm flies there), then recolour, confirm. So the clip needs the
hero photo (start) and an arm photo (end) — both existed.

## C1 with Gemini (Veo): first attempt failed, and why

The user generated C1 (10 s, 1280×720@24) in the Gemini app with the
hero photo as start and the behind-arm photo as end. Frame analysis
(`clips/C1.mp4`, tiles at 0/2.5/5/7/8.5/9.8 s):

- 0–8 s: a slow zoom that keeps pushing **past** the end framing into
  an extreme close-up of the shade;
- ~8.5 s: a **cross-dissolve** — both images visible overlapping — the
  model gives up on the move and blends into the pinned end frame;
- 9–10 s: still on the end framing.

Root cause is geometry, not wording: the old arm shot sat at
`[0.35, 0.30, -0.42]`, **behind** the lamp, while the hero sits at
`[-0.25, 0.30, 0.90]` in front. The straight line between them passes
~25 cm from the lamp, so the "straight" flight is really an **orbit
swing around the lamp** — exactly what the course forbids, and no
prompt can choreograph it. (Kling's 3D guide video exists to solve this;
Veo has no video input, so the move itself must be straight.)

## The fix: make the flight a true straight push-in

`shots.arm` redefined as a close-up **from the hero's side**:
`pos [-0.18, 0.33, 0.50] → target [-0.06, 0.31, 0], fov 30`. Hero →
arm is now a short dolly along the same bearing, no orbit. Verified:
`check.mjs` clean, `node record.mjs tour.mp4` still `tour done: Arm ·
Charcoal · €4`, 206 frames / 8.6 s. New frame captured as
`docs/l08-frame-armfront.png` (the old behind-view frame
`docs/l07-frame-arm.png` is kept — the Lesson 07 behind-arm photo
stays valid as a still, only the clip's end must match the 3D camera).

Consequence for Lesson 09: the mask Lesson 09 paints on the photo uses
the 3D camera, so the **clip's end photo must be generated from
`l08-frame-armfront.png`**, not reused from the old behind-arm photo.

## Photo round: armfront v1 passes (2026-12-15)

`docs/l08-photo-armfront-v1.jpeg` (2688×1512) checked side by side
with `l08-frame-armfront.png`: same angle and placement, shade size
matches, nothing added, no text, clean materials and matching shelf
line. Two harmless differences: the photo keeps the full brass collar
with a little headroom above it (the 3D frame crops it at the top
edge), and the joint dot renders as a small brass button instead of
the dark painted dot. Accepted as the clip's end photo and the
Lesson 09 still source. 4K export: `docs/l08-photo-armfront-4k.jpg`
(3840×2160).

## Clip round: two variations, C2 wins (2026-12-15)

Two frames-to-video runs with different camera speeds:

|                        | C2.mp4                 | C3.mp4                 |
|------------------------|------------------------|------------------------|
| length / res           | 4.01 s · 1920×1080@24  | 10.03 s · 1280×720@24  |
| first frame vs hero    | **36.4 dB**            | 25.3 dB                |
| last frame vs armfront | 24.6 dB                | 20.4 dB                |

Tile checks on C2 (whole clip at 4 fps, last 1.5 s at 8 fps): one
continuous straight dolly — no dissolve, no orbit, no melting, lamp
static, shadows consistent, and it **settles** into the armfront
framing instead of overshooting (C1's failure mode is gone). The
24.6 dB tail is grain and a slight scale offset, not a framing miss —
the side-by-side stack shows the same angle, joint button and shelf
line. C3 rejected: 10 s can't fit the 3–4 s window without an
unnatural speed-up, and its endpoints are worse.

Outputs:

- `clips/C2_final.mp4` — the piece: trimmed to exactly 4.000 s
  (96 frames), audio dropped, re-encoded crf 16, 1080p.
- `clips/C2_last.png` — the real last frame; the start asset for
  anything next and the Lesson 09 still source.
- Raw `C1.mp4` (failed), `C2.mp4` and `C3.mp4` kept for the record.

## Next steps

1. ~~Photo round~~ — done, v1 accepted, 4K exported.
2. ~~Clip round~~ — done, C2 accepted.
3. Lesson 09 (real page `?real=1` + reel) — needs go-ahead.

## Terminal notes (from the course, for the join)

```
# the real last frame of a clip = the start photo of the next one
ffmpeg -sseof -1 -i C2.mp4 -update 1 -q:v 1 C2_last.png
# need the same move the other way? play it backwards, 0 credits
ffmpeg -i C3.mp4 -vf reverse -an C3_back.mp4
```