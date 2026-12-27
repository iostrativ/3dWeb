# Lesson 06 — The auto tour and the video (done 2026-12-14)

## What Prompt 06 asked

`?auto=1`: a drawn cursor (a white dot) plays the whole choice by itself
with real pointer events, in a new `tour.js` that only reads the choice
tree, so it works for any subject. Every move glides with smoothstep on
the clock of `flight.js`. At every level it glides over a taken item and
waits so the card says Taken, then clicks the free item nearest the
middle of the screen. On the final card it clicks one or two free
options, then Confirm, waits 2 s, sets `window.tourDone = true` and
prints `tour done: [your choice], N s`.

Then `record.mjs`: a Node ≥22 script, no npm (WebSocket and fetch are
built in), that starts headless Chrome with its own `--user-data-dir`
and `--remote-debugging-port=0` (port read from `DevToolsActivePort`),
opens `?auto=1&rec=1` at 1920×1080, and per frame calls
`window.step(1)`, screenshots via the DevTools protocol and writes
straight into ffmpeg through a pipe — no frames on disk. The socket
`open` listener is attached the moment the socket is created, and Chrome
is killed when the script ends, even after an error.

## What was built

1. **`tour.js`** — the auto tour:
   - the drawn cursor is a `#tour-cursor` div, **not** a `.ui` element,
     so `?clean=1` keeps it visible for clean frames;
   - every move is a smoothstep glide positioned from `clock.now()` in
     the render loop — never `setTimeout`, never CSS animation — so
     `?rec=1` makes the whole tour deterministic;
   - it only sends the events a user's mouse sends (`mousemove`,
     `mousedown`, `mouseup`, `click`) at the canvas or at interface
     buttons; the choice engine does the rest, so the tour can never
     cheat a path a human couldn't take;
   - per level: glide over a taken item first and park until the card
     says Taken (logs a warning if it doesn't), then glide to the free
     item whose verified pick point sits nearest the screen middle,
     wait for the hover light, click, and wait for the flight to land;
   - on the final card: clicks up to two free option buttons (the 3D
     recolours under the cursor), then Confirm, then holds 2 s on the
     CONFIRMED stamp, sets `window.tourDone` and prints
     `tour done: Arm · Charcoal · €4, 8.6 s`.
2. **`choice.js` — a small tour-facing API**, all through the same
   picking the mouse uses:
   - `pickPoint(item)` — the screen point the choice's own raycast
     really picks for that item: for instances, the instance centre
     nearest the item's middle; for a part, InstancedMeshes are skipped
     and a grid of probes around the biggest mesh's middle is tested
     with `pickAt` until one confirms (the middle of a tube frame or a
     wall with a door is empty or belongs to another item);
   - `pickAt(x, y)`, `itemsAtLevel()`, `optionButtons()`,
     `confirmButton()`, `isFinalOpen()`, `cardText()` — no new picking
     code, the 14 px instance fallback was refactored to take
     coordinates so both mouse and tour share it.
3. **`scene.js`** — `?auto=1` creates the tour and starts it;
   `tour.update()` runs in the render loop so the cursor glides on the
   same clock as everything else.
4. **`style.css`** — `#tour-cursor` (white dot with dark rim); and
   `body.clean .ui { transition: none }` — the 0.2 s opacity transition
   ran on real time while recorded frames step a virtual clock faster
   than real time, so clean frames could catch the interface mid-fade;
   with the transition off, `?clean=1` is clean on the very first frame.
5. **`record.mjs`** — the course's recorder, with three fixes learned
   the hard way:
   - `Emulation.setDeviceMetricsOverride` for exactly 1920×1080:
     `--window-size` includes browser chrome, headless still subtracts
     it, and libx264 refuses the odd 1888×977 it produced;
   - ffmpeg's stderr is drained continuously — an undrained pipe stalls
     ffmpeg and deadlocked the first recording;
   - every DevTools command has a timeout, and `finally` kills Chrome
     and deletes the profile, so an error never leaves a Chrome behind.

## Checks (screenshots in docs/, frames pulled from tour.mp4)

- `?auto=1` in a plain browser: real-time clock, tour plays, console
  prints `tour done: Arm · Charcoal · €4, 8.8 s`, no page errors. ✅
- `?auto=1&rec=1` stepped frame by frame: `tour done` at 206 frames,
  final state `finalOpen, stamp, Total €22, Charcoal · €4`. ✅
- `node record.mjs tour.mp4` → **206 frames, 8.6 s, 1920×1080 at 24
  fps** (ffprobe: `r_frame_rate=24/1`, `nb_frames=206`), pipe only, no
  frames on disk. ✅
- `l06-1-tour-mid.png` (frame 40) — cursor parked on the arm, card
  "Arm · Curved tube 48 cm…", gray-green Taken on the card. ✅
- `l06-2-charcoal.png` (frame 150) — charcoal selected, arm tube black
  in the 3D, total €22, cursor on Confirm. ✅
- `l06-3-confirmed.png` — CONFIRMED stamp. ✅
- `l06-4-clean.png` — `?auto=1&rec=1&clean=1`: the same tour plays with
  **no interface** (opacity 0, buttons still clickable — the course's
  display:none trap), only 3D and the drawn cursor. ✅
- `node check.mjs` → all ready lines, no errors. ✅

## Decisions

- **Aim points are verified by picking, not projected**: the tour asks
  the choice for a point, and the choice proves with its own raycast
  that the point lights that exact item before the tour clicks it —
  the course's "clicks next to the item or on another one" failure
  can't happen.
- **Tour clicks up to two free options**: the course says "one or
  two", and a second click makes the recolour happen on camera; on the
  lamp only the free finishes are clickable (taken ones are disabled),
  so the video lands on `Charcoal · €4`, total €22.
- **The taken-item stop is kept even when a level has several**: the
  card has to say Taken on camera, so the tour parks 900 ms on it.
- **Cursor is a DOM dot, not a 3D sprite**: it must survive `?clean=1`
  and sit exactly on the UI buttons on the final card, where a sprite
  couldn't go.
- **tour.mp4 lives in the project root but is git-ignored** (`*.mp4`) —
  it's a build output anyone can regenerate with `node record.mjs
  tour.mp4`; `docs/` (screenshots) is ignored per the repo rule.

## After the lesson: drag and click together

The course turns OrbitControls off while the choice owns the mouse, but
the page should also let people look around. Now the controls stay on
and `choice.js` tells a drag from a click: hover freezes while the
button is held, and a click whose press moved more than 6 px is an
orbit, never a pick. `?free=1` now means "no choice at all" (plain
look-around). Verified with trusted CDP input: a drag orbits and picks
nothing, a click at a verified pick point still flies and opens the
card, `?auto=1` still plays (`tour done: Arm · Charcoal · €4, 8.7 s`),
`check.mjs` clean.
