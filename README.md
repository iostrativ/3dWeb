# RÖDFLIK — an interactive 3D product page

A real-scale, interactive 3D model of the IKEA RÖDFLIK desk lamp
(gray-green, 705.827.16) in the browser, built with plain ES modules and
[three.js 0.160.0](https://threejs.org) — no build step, no npm, no framework.

Point at the lamp and the parts light up; click one and the camera flies
to it and opens a finish picker that recolours the 3D live.

## Run it

From this folder:

```
node serve.mjs 8000
```

then open <http://localhost:8000/>. `serve.mjs` answers HTTP Range requests,
which the real version's clips need to seek; plain `python -m http.server`
still works for the 3D page alone, but the clip player will not step frames
under it.

## What you can do

- **On load** — the camera glides in from a pulled-back pose to the hero
  shot over ~3 s while the title card fades in and away; the "drag to
  explore" hint arrives after and leaves on the first touch. The entry
  owns the camera only while it glides (clicks and keys are ignored
  until it lands) and is skipped in every mode that owns the camera
  itself (`?shot=`, `?real=1`, `?rec=1`, `?auto=1`, `?clean=1`).
- **Hover** a part (base, arm, shade) — it lights up orange with a card
  showing its name, details and price. Sold-out items stay grey and say
  *Taken*.
- **Drag** — orbit around the lamp; scroll to zoom. A press that moves
  orbits and never picks; a click still picks.
- **Click** a part — the camera flies to it and the finish card
  opens: pick a finish, see the total update, **Confirm** to stamp it.
  While the card is open the mouse still picks: clicking a *different*
  part glides to it and switches the card; clicking the part the card
  is open on is ignored (so a stray click never wipes a chosen finish).
- **The product panel** (left) — the store page beside the 3D: name,
  article number, measures, price, and *Your RÖDFLIK*, the configurator
  summary that updates live as you choose finishes and confirms. Pure
  information: it never blocks the canvas, and it hides with the rest of
  the interface in `?clean=1`, during the entry glide and while a clip
  plays in `?real=1`.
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
| `?real=1` | the real version: flights play their clip full screen, the clip's last frame stays as the still, and the choice is painted on the photo from a 3D mask (Lesson 09) |

## Files

| File | What it is |
|---|---|
| `index.html` | page shell, import map for three.js |
| `scene.js` | renderer, lights, environment, controls, render loop, URL params |
| `subject.js` | the lamp at real scale (every measure sourced), plus the choice tree |
| `choice.js` | generic hover / click / final-card choice engine — works against any choice tree, not just this lamp |
| `panel.js` | the product panel: the store page beside the 3D — name, article, measures, price and the live configurator summary |
| `flight.js` | smooth eased camera flights and the recordable clock |
| `entry.js` | the front door: the cinematic glide-in on a plain load — card, landing, hint; pure 3D choreography |
| `tour.js` | the auto tour: a drawn cursor plays the choice with real pointer events |
| `record.mjs` | records `?auto=1&rec=1` frame by frame into an mp4 through ffmpeg — `node record.mjs tour.mp4`, or `node record.mjs tour-real.mp4 "&real=1"` for the real version (Node ≥22, ffmpeg on PATH) |
| `real.js` | the real page (Lesson 09): clips play the flights, the choice painted on the photo from a 3D mask |
| `serve.mjs` | static server with HTTP Range support — the real version's clips need it to seek |
| `gemini.mjs` | tiny Gemini API helper for the photo lessons: `node gemini.mjs models`, `node gemini.mjs image out.png "prompt" in1.png in2.png` (key in `gemini.key`, git-ignored, or `GEMINI_API_KEY`) |
| `check.mjs` | headless-Chrome console check: `node check.mjs` should print `choice ready`, `scene ready`, no errors |
| `subject.md` | the subject spec: measures, sources, material reads |

## Notes

- The model is built at real scale (≈ 0.30 × 0.43 × 0.28 m); prices and
  availability are sample data, seeded so every load is identical.
- Chrome is required for the checks (`check.mjs` looks for it at the
  standard Windows install path; override with `CHROME_PATH`).
