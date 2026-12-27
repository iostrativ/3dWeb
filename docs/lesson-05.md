# Lesson 05 — The choice (done 2026-12-13)

## What Prompt 05 asked

People choose by pointing at the 3D. `subject.js` describes what can be
chosen as a tree (`choices(subject)`), a generic `choice.js` does the
rest for any subject: orange `#ff7a12` hover-lighting with a card,
clicks that fly and open the next level, a final card with options,
total, Choose another / Confirm and a CONFIRMED stamp.

## What was built

1. **`subject.js` — `choices(subject)`** — the lamp gives three parts
   (Base €12, Arm €18, Shade €22) with four finishes each (gray-green
   €0, chalk white €4, charcoal €4, oxide red €6), levels
   `['part', 'finish']`. Prices/availability seeded with mulberry32
   (seed 70582716, the product number) so every load is identical;
   exactly 5 of the 15 counted items taken (a third), and per the
   course's rule for a product with few parts the taken ones live on
   finishes, not whole parts. Meshes carrying the painted colour get
   `userData.paintable`, so `apply()` recolours only the finish on that
   part — brass, cream and cord stay. A sixth shot `arm` was added for
   the arm's fly-to.
2. **`choice.js`** — written only against the tree, works for any
   subject:
   - meshes → owner map; a group's meshes belong to its item but not to
     a nested item of the same level (the shade inside the arm);
   - every mesh gets its own material copy before anything is lit, so
     lighting one part never lights a part that shared the material;
   - hover raycasts only the current level's meshes; when the ray
     falls between small instances the instance whose centre is nearest
     the mouse on screen wins within 14 px (`setColorAt` path, unused
     by the lamp but kept for stadiums);
   - taken items grey from their own level down, card says Taken,
     not clickable; hover never lights a taken or already-chosen item
     (a chosen finish shows its own colour, not orange);
   - click → `flight.to(item.shot)` or frame-from-nowhere fallback,
     descend to children, or open the final card on the last level;
   - final card: whole path, option buttons with swatches and taken
     ones disabled, live total, Choose another / Confirm → CONFIRMED
     stamp; Back and Esc go one level up;
   - `aim(name)` returns the screen point of the part's biggest mesh —
     used by the checks and by the Lesson 06 tour, which re-verifies
     it with the same raycast before clicking.
3. **`scene.js` wiring** — when `choices()` exists the choice owns the
   mouse (OrbitControls off, `?free=1` gives it back), the page opens
   on the tree's start shot, and the console prints
   `choice ready: part, finish, 15 items, 5 taken`.
4. **`style.css`** — the interface pills/cards; plus the course's
   warning fix: `[hidden] { display: none !important; }`, because an
   element with `display:flex` ignores the hidden attribute.

## Checks (screenshots in docs/, 1600×900, Chrome headless, real
input events via the DevTools protocol)

- `l05-1-hover-shade.png` — mouse over the shade (point from
  `choice.aim('Shade')`): orange emissive on the shade only, card
  "Shade · Dome Ø 14 cm, brass plate and toggle · €22". ✅
- `l05-2-final-card.png` — clicking the shade flew to the shade shot
  (1.6 s) and opened the final card: all four finishes, Oxide red
  disabled with "Taken". ✅
- `l05-5-finish-free.png` — chose Chalk white: the shade recoloured
  to white, arm and brass untouched, total €22 → €26, button selected
  with the orange border. ✅
- `l05-6-confirmed.png` — Confirm shows the CONFIRMED stamp; Esc
  closes the card. ✅
- `?clean=1` hides the choice interface (all of it is `.ui`). ✅
- `node check.mjs` → `choice ready: part, finish, 15 items, 5 taken`,
  `scene ready`, no console errors. ✅

## Decisions

- Finish recoloring only walks `userData.paintable` meshes: the
  material clone per mesh in choice.js makes each part independent,
  but `apply()` still must not touch brass/cream/cord, which no part's
  finish may replace.
- Seeded RNG instead of Math.random: the course requires identical
  availability on every load (and the Lesson 06 tour needs it).
- Exactly 5 taken of 15, forced after the seed roll, so "about a
  third" holds whatever the seed gives.
- `aim()` measures by mesh bounding-box volume so the tour clicks a
  point the raycast really picks, never the empty middle of a tube.
