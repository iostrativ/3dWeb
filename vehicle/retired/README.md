# retired probes (Part D, 2026-12-30)

The interior axis is ON HOLD (user decision, Dec 30): the licensed GLB
(`vehicle/assets/tank_500_great_wall_motors.glb`) is exterior-only, the
seat toggle and interior swatches left the bar, and the cabin flights left
the tour. These probes verified the hand-built cabin and are retired with
it — kept on disk per the standing rule (delete only on explicit order).

- `probe-seat.mjs` — car/seat toggle + cabin repaint (Part B/R5-R7)
- `probe-cabin.mjs` — cabin view + interior repaint
- `probe-cabin-wide.mjs` — wide cabin capture variant

If an interior asset ever lands, restore them by moving the files back to
`vehicle/` and re-pointing their assertions at the new interior tree —
the hand-built interior they test lives (unwired) in `vehicle/subject.js`.

The live suite now: `check.mjs`, `probe-glb.mjs`, `probe-choice.mjs`,
`probe-tour.mjs`.