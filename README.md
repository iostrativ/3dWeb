# RÖDFLIK — an interactive 3D product page

A real-scale, interactive 3D model of the IKEA RÖDFLIK desk lamp
(gray-green, 705.827.16) in the browser, built with plain ES modules and
[three.js 0.160.0](https://threejs.org) — no build step, no npm, no framework.

Point at the lamp and the parts light up; click one and the camera flies
to it and opens a finish picker that recolours the 3D live.

## Run it

Any static file server works. From this folder:

```
python -m http.server 8000
```

then open <http://localhost:8000/>.

## What you can do

- **Hover** a part (base, arm, shade) — it lights up orange with a card
  showing its name, details and price. Sold-out items stay grey and say
  *Taken*.
- **Drag** — orbit around the lamp; scroll to zoom. A press that moves
  orbits and never picks; a click still picks.
- **Click** a part — the camera flies to it and the finish card
  opens: pick a finish, see the total update, **Confirm** to stamp it.
- **Back** / **Esc** — go one level up.
- **Keys 1–5** — fly between the five camera shots (hero, shade, base,
  top, back, plus the arm shot).
- **`?auto=1`** — the auto tour: a drawn cursor plays the whole choice
  by itself (taken item → free item → finish → Confirm).

## URL parameters

| Parameter | Effect |
|---|---|
| `?shot=name` | open directly on a shot (`hero`, `shade`, `base`, `top`, `back`, `arm`) |
| `?free=1` | turn the choice off — plain orbit/zoom look-around |
| `?clean=1` | hide all interface — clean 3D only (the auto-tour cursor stays) |
| `?rec=1` | recording mode: time only advances via `window.step(n)` in the console, one step = 1/24 s, for deterministic frame-by-frame capture |
| `?auto=1` | play the whole choice by itself with a drawn cursor; pair with `?rec=1` for recording |

## Files

| File | What it is |
|---|---|
| `index.html` | page shell, import map for three.js |
| `scene.js` | renderer, lights, environment, controls, render loop, URL params |
| `subject.js` | the lamp at real scale (every measure sourced), plus the choice tree |
| `choice.js` | generic hover / click / final-card choice engine — works against any choice tree, not just this lamp |
| `flight.js` | smooth eased camera flights and the recordable clock |
| `tour.js` | the auto tour: a drawn cursor plays the choice with real pointer events |
| `record.mjs` | records `?auto=1&rec=1` frame by frame into an mp4 through ffmpeg — `node record.mjs tour.mp4` (Node ≥22, ffmpeg on PATH) |
| `gemini.mjs` | tiny Gemini API helper for the photo lessons: `node gemini.mjs models`, `node gemini.mjs image out.png "prompt" in1.png in2.png` (key in `gemini.key`, git-ignored, or `GEMINI_API_KEY`) |
| `check.mjs` | headless-Chrome console check: `node check.mjs` should print `choice ready`, `scene ready`, no errors |
| `subject.md` | the subject spec: measures, sources, material reads |

## Notes

- The model is built at real scale (≈ 0.30 × 0.43 × 0.28 m); prices and
  availability are sample data, seeded so every load is identical.
- Chrome is required for the checks (`check.mjs` looks for it at the
  standard Windows install path; override with `CHROME_PATH`).
