# Lesson 04 — Cameras, flights and a recordable clock (done 2026-12-13)

## What was built

1. **`flight.js`** — works for any subject, reused later by the Lesson 06
   auto tour:
   - `makeClock()`: a clock that follows real time normally; with `?rec=1`
     it stops and only moves when `clock.tick(dt)` is called, one step =
     1/24 s. Waits are registered on the clock, never on `setTimeout`, so a
     recording is deterministic and can be stepped frame by frame.
   - `makeFlight(camera, controls, clock)`: `to(shot, seconds = 1.6)` moves
     position, OrbitControls target and lens (fov) in ONE straight line with
     smoothstep easing — no arcs, no turns, no overshoot. Controls are
     disabled during the flight and restored to their previous state after
     it (`wasEnabled`). `landed()` resolves on arrival, `busy()` reports
     flight state.
   - `shotPos(shot)`: a straight-from-above shot gets its camera moved 1 mm
     sideways so the up-vector never flips.
2. **Shots** — `subject.js` exports `shots` (hero, shade, base, top, back),
   the order the keys fly through. `scene.js`:
   - `?shot=name` opens directly on that shot, otherwise the hero shot;
   - keys `1…5` fly through the shots in order, `window.fly('name')` from
     the console (and from the Lesson 06 tour) does the same;
   - the render loop is one `frame()` function: normal mode runs
     `renderer.setAnimationLoop`, `?rec=1` draws one frame at load and
     `window.step(n)` draws n frames (1/24 s each) — the recording hook.
3. **Clean mode** — `?clean=1` adds `body.clean`: the title pill goes to
   opacity 0 (never `display:none`) and the cursor hides, so clean frames
   can still be pressed by the auto tour. `style.css` carries the `.ui`
   pill and the clean rules.

## Checks (screenshots in docs/, 1600×900, Chrome headless)

- `l04-1-shot-top.png` — `?shot=top` opens on the top shot; the 1 mm
  offset in `shotPos` keeps it from flipping. ✅
- `l04-2-key3-base.png` — key `3` flies hero → base and lands framing the
  base from the front; orbit controls work again after landing. ✅
- `l04-3-rec-midflight.png` / `l04-3-rec-landed.png` — `?rec=1`: with
  `window.step(n)` the virtual clock advances only with the steps; the
  mid-flight frame differs from the landed frame, and the landed frame is
  the top shot — the recording is deterministic. ✅
- `l04-4-clean.png` — `?clean=1`: hero shot with the title pill hidden. ✅
- `node check.mjs` → `shots: hero, shade, base, top, back`, `scene ready`,
  no console errors. ✅
- Re-run once after writing this doc (throwaway DevTools-protocol script,
  2026-12-13): all four checks above reproduce the same frames, `.ui`
  opacity 0 and cursor none in clean mode, no page errors. Nothing needed
  fixing.

## Decisions

- Straight-line flights with smoothstep easing: predictable framing and
  trivial to record frame by frame; the tour (Lesson 06) only chooses shots
  and durations.
- A virtual clock instead of `setTimeout`: real-time waits would make a
  headless recording non-deterministic (`--virtual-time-budget` fights a
  rAF loop).
- `clean` hides with opacity, not `display:none`: the Lesson 06 tour needs
  the buttons present in the DOM to press them.
- Flights restore `controls.enabled` (`wasEnabled`) so a flight started from
  a disabled state does not silently enable orbiting.