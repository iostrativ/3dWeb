# PLAYBOOK — Building any interactive 3D subject (product or place)

Everything learned building the RÖDFLIK lamp site (Dec 13–15, 2026, Lessons
01–09 plus the website rounds), generalized so the same thing can be rebuilt
for **any product or place** — stadium, cinema, apartment building,
neighbourhood — with full drag-and-move, glides and the choice flow.
Every claim below is grounded in the code that shipped; file names are real.

---

## 0. The idea that makes everything reusable

**Engine / subject separation.** All the machinery — renderer, lights,
cameras, flights, drag/click, the choice engine, the product panel, the
auto tour, the recorder — lives in engine files that **never change per
subject**. Everything subject-specific lives in **one file, `subject.js`**. A new subject = a new
`subject.js` (plus a `subject.md` spec and `refs/` photos). That is the whole
trick.

The engine only ever talks to the subject through five exports:

```
info, buildSubject, look?, context?, shots, choices?
```

If you find yourself editing `choice.js`, `flight.js`, `scene.js` or `tour.js`
because of *this lamp*, stop — the lamp is wrong, or the engine has a real
bug (fix that once, for every subject).

## 1. File map

| File | Role | Changes per subject? |
|---|---|---|
| `index.html` | page shell, import map (three.js 0.160 pinned), `#entry` DOM | title/subtitle only |
| `scene.js` | renderer, sun+hemi, 4 km ground, LOOKS presets, PMREM env, OrbitControls, URL params, wiring, render loop | never |
| `subject.js` | **the subject**: geometry at real scale, colours, look, context, shots, choice tree | **yes — the only file** |
| `subject.md` | the spec: every measure with its source or ESTIMATE, materials, ref photos, critic scores | yes (per subject) |
| `choice.js` | generic hover/click/final-card engine, written only against the tree | never |
| `panel.js` | the product panel: store page beside the 3D — name, article, measures, price, live configurator summary; written against `product` + the choice's `selection()` | never |
| `flight.js` | recordable clock + straight smoothstep flights + `shotPos` | never |
| `entry.js` | the front door: cinematic glide-in, card → hint, input swallow | never |
| `tour.js` | auto tour (`?auto=1`): drawn cursor plays the choice with real pointer events | never |
| `real.js` | `?real=1`: clips play flights, tint painted on the photo from a 3D mask | never (manifest inside is per subject) |
| `record.mjs` | records `?auto=1&rec=1` frame-by-frame to mp4 via ffmpeg | never |
| `check.mjs` | headless-Chrome console check | never |
| `serve.mjs` | static server **with HTTP Range** (clips need it to seek) | never |
| `gemini.mjs` | text-model helper; image gen is manual in the Gemini app (API free tier = 0 image quota) | never |
| `style.css` | UI pills/cards, entry, real layers, `.clean`/`.entrying`/`.real` rules | never |

Local-only artifacts (regenerable, **never pushed**): `docs/`, `refs/`,
`course.md`, `clips/`, `stills/`, `*.mp4`, `gemini.key`.

## 2. The subject.js contract

Five exports. Only `info` and `buildSubject` are required.

### `info = { name }`
One string. Printed in console lines and used as the choice tree's name.

### `buildSubject() → { root, parts }`
`root` is a `THREE.Group` (added to the scene); `parts` maps part names to
`THREE.Group`s. Ground rules, each of them paid for by a redo:

- **Real metres. 1 unit = 1 m.** Every measure from `subject.md`; published
  numbers with a source URL, everything else marked ESTIMATE with the method
  (photo comparison against a known measure, etc.).
- **Named part groups** (`base`, `arm`, `shade`, …) — the choice targets and
  the console part-sizes both read these names.
- **Colours from the pixels of the reference photos**, read through a canvas
  in Chrome, checked against the white/grey parts of the same photos. Not
  guesses. (Lesson 03: green ended at `#697c70` after pixel reads + critic
  rounds.)
- **Real metalness/roughness per material class**: painted metal 0.3/0.4,
  polished metal 1/0.2, rubber/fabric 0/0.9.
- **`InstancedMesh` for every repetition** (rivets, seats, windows, floors of
  a façade) — one draw call, and the engine's instance-picking path
  (`target.ids`) already exists for stadiums.
- **`userData.paintable = true`** on exactly the meshes a finish recolours —
  trim, glass and cord stay untouched by any finish.
- **Shadows**: `root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } })`.
- **Placement last**: rotate to face the hero camera like the reference
  photo, then ground it — `Box3` → `position.set(-c.x, -box.min.y, -c.z)` so
  lowest y = 0 and it is centred on x/z. The scene frames, clamps and lights
  from this box.

### `look = { time }` (optional)
One of the scene's presets: `studio` | `day` | `golden` | `night`. Pick the
time of the reference photos (product refs are usually `studio`).

### `context(scene, subject)` (optional)
A set around the subject (studio backdrop, room, street). Rules that cost a
fix each:

- Thin surfaces, `DoubleSide`, and **winding that matches the normals** —
  mismatched winding renders the inside of a cove/room dark (Lesson 07 prep).
- Wide enough that **no shot ever sees past its edge** into the sky (the
  backdrop went 10 m → 24 m for exactly this).
- `envMapIntensity ≈ 0.3` so the set doesn't wash out the subject's shadow.

### `shots = { name: { pos, target, fov } }`
The camera poses. Order = the order keys `1…N` fly through. Rules:

- **First shot = hero**, the same angle as the main reference photo; the
  choice tree's `start` is usually it.
- **Straight-from-above shots are safe** — `flight.shotPos` nudges the camera
  1 mm sideways so the up-vector never flips.
- **Any shot you want a clip for must be a straight move from the shot you
  fly it from** (Lesson 08): a "straight" flight whose endpoints sit on
  opposite sides of the subject is really an orbit swing — no prompt can
  choreograph that. Redefine the shot on the same bearing instead.
- Camera-to-photo alignment: move the 3D camera until the render matches the
  photo — and **trust thin tinted features (the tube), not the mass
  centroid**, when the photo's parts carry different mass (Lesson 09 round
  two: a centroid nudge was measured and reverted).

### `choices(subject) → tree`
```
tree:   { name, currency, levels, start, items, onLevel? }
item:   { name, details, price, taken, targets, shot?, children? | options? }
target: { mesh }  or  { mesh, ids: [instance numbers] }
option: { name, swatch, price, taken, apply(color) }
```
Rules:

- **Seeded RNG** (mulberry32, seed = something stable like the product
  number) — identical availability on every load; the tour depends on it.
  Force the taken count afterwards (about a third, at least one finish).
- **Few parts → taken lives on the finishes**, not whole parts (course rule
  for products; places take the opposite — see §8).
- `apply(color)` recolors only `userData.paintable` meshes of that part.
- `shot` per item = where clicking it flies. Without a shot the engine
  frames the item from wherever you are (bounding-sphere fallback) — every
  part is glide-able either way.
- Nest `children` for more levels (place = whole → stand → block → seat).

## 3. Build order — the same steps for any subject

**Step 0 — research.** Pick the subject. Write `subject.md`: published
measures with sources, ESTIMATEs with methods, materials, reference photos
into `refs/` (official product photo first — it is the reference for every
generated photo later). For places, look up the real sizes of the subject
**and of what stands around it** (a tower a little too short looks fake
next to its neighbours).

**Step 1 — scene.** `scene.js` already gives: real-metre renderer, ACES +
sRGB, sun with fitted shadow box, hemi, 4 km ground + fog, PMREM
RoomEnvironment, OrbitControls with damping (no `maxPolarAngle` — it moves
shots that look upward; the loop clamps `camera.position.y ≥ 0.3` instead),
and the console size report. Verify: `node check.mjs` prints `scene ready`,
no errors.

**Step 2 — subject.** `buildSubject()` per the contract above. Verify:
`subject ready: … W x H x D m` matches `subject.md` (the lamp's worst
deviation was 0.7%); first view recognises the subject.

**Step 3 — look + context + critic.** Set `look`, write `context()`, then
run the **critic loop**: screenshot the hero (`Chrome --headless=new
--window-size=1600,900 --virtual-time-budget=10000 --screenshot=…`), score
shape / proportions / materials / light against the reference, fix the
lowest score, repeat. Scores go into `subject.md` (the lamp: 27 → 32 over
four rounds). Never trust the first render's colours.

**Step 4 — cameras + flights.** Define `shots`; keys 1…N fly them;
`window.fly('name')` from the console. Every flight is one straight line
(position + target + fov) with smoothstep easing, 1.6 s default
(`flight.js`). Verify: `?shot=name` deep links, keys fly, flights restore
`controls.enabled` afterwards.

**Step 5 — the choice.** `choices(subject)` per the contract; `choice.js`
does hover-lighting, cards, flying, the final card, Back/Esc, and the
click-swap rule (§5). Verify: `check.mjs` prints `choice ready: <levels>,
<items> items, <taken> taken`.

**Step 6 — entry + tour + record.** The entry glide-in (`entry.js`) plays on
a plain load; `?auto=1` plays the whole choice by itself;
`node record.mjs tour.mp4` renders it deterministically. See §6.

**Optional Part 2 — the real layer (§9).** Photos, clips, `?real=1`. Only
after the 3D flow is verified; it never changes the engine.
## 4. Camera: drag, move, glide — the full interaction set

This is what "supports full drag and move and glides and everything" means
in code, and it works for any subject with zero changes:

- **Drag orbits, click still picks.** OrbitControls stays ON under the
  choice. A press that moves **> 6 px** is an orbit and never a pick; a
  press that lands within 6 px is a click (`choice.js` tracks
  `mousedown` coords and compares on `click`). Hover freezes while the
  button is held and refreshes once on release.
- **Scroll zooms**, damping 0.06, camera never below 0.3 m.
- **Every flight glides**: `flight.to(shot, seconds)` moves position, the
  OrbitControls target **and** the lens in one straight line, smoothstep
  eased, no arcs, no turns, no overshoot. Controls are disabled during the
  flight and restored to their previous state after (`wasEnabled` — a
  flight started from a disabled state must not silently enable orbiting).
- **Making anything glide-able**: give the item a `shot`, or nothing — the
  engine frames the item from the current view (bounding-sphere distance
  `r / sin(fov/2) × 1.2` along the current direction). Both paths exist;
  pick per item.
- **The front door** (`entry.js`): on load the camera starts at
  `t + 1.5·(p1 − t)`, `y + 0.22`, `fov + 6` — the same straight line,
  pulled back, higher, wider — and settles into the hero shot over 3.2 s
  while the title card fades in and away; the "drag to explore" hint
  arrives after and leaves on first touch. Two rules it teaches:
  - **Swallow input during the glide** (capture-phase `click`/`keydown`):
    a mid-glide pick would replace the flight, strand its landing promise
    and leave `body.entrying` up, hiding the page UI forever.
  - **Exclude every camera-owner mode**: `?real=1`, `?rec=1`, `?auto=1`,
    `?clean=1`, `?shot=` deep link.
- **Click-swap while a card is open** (the last lamp bug): the mouse keeps
  picking while the final card is open — clicking a **different** part
  glides to it and switches the card; clicking the part the card is open
  on is ignored, so a stray click never wipes a chosen finish. Never gate
  picking on "card open" — that was bug 7.
- **Narrow windows frame differently**: on aspect ≥ 1 a click flies to the
  item's authored shot; on portrait windows it frames the part's own
  bounding box from the current view (centred, whole — the horizontal fov
  shrinks with the aspect and tight close-ups crop). Open/hero/keys shots
  get `fitShot`'s pull-back along their bearing instead; the bbox fallback
  marks itself `noFit` so it is never double-pulled. Measure, don't guess:
  the double pull read 3.4 m where 1.3 m was wanted.

## 5. The choice engine contract (what `choice.js` guarantees)

Written only against the tree, so it never changes per subject. What the
subject gets for free:

- **Ownership**: mesh → `{ item, level, target }`; a group's meshes belong
  to its item, but nested claims resolve to the **deeper container** (a
  seat inside a block belongs to the seat).
- **Isolation**: every pickable mesh gets its own material **clone** before
  anything is lit, so hovering one part never lights a part that shared the
  material; `baseColor` is kept for restore.
- **Hover**: emissive orange `#ff7a12` on meshes; `setColorAt` on
  InstancedMesh instances (`target.ids`); when the ray falls between small
  instances, the instance whose centre is nearest the mouse wins within
  **14 px** — this path exists for stadiums/seat grids. Taken items are
  grey from their own level down, never lit; a chosen finish shows its own
  colour, not orange.
- **Click**: flies to `item.shot` (or frames from nowhere), then descends
  to `children` or opens the final card on the last level.
- **Final card**: whole path, swatch buttons with taken ones disabled,
  live total, Choose another / Confirm → CONFIRMED stamp. Back / Esc go
  one level up.
- **Picking API for machines**: `aim(name)`, `pickAt(x, y)`,
  `pickPoint(item)` (a screen point the raycast *really* selects — for
  parts it grid-searches around the biggest mesh's centre, because the
  middle of a tube frame or a wall with a door is empty or belongs to
  another item), `itemsAtLevel()`, `optionButtons()`, `confirmButton()`,
  `hovered()`, `meshesOf()`, `isFinalOpen()`, `cardText()`. The tour and
  the real page's mask use exactly these — one picking path for mouse,
  tour and mask.
- **Coordinate mappers**: `window.pickNdc` / `window.unpickPx`, installed
  by `real.js` when the view is a cover-cropped photo box; absent by
  default. Any effect that maps screen ↔ world must go through them or it
  breaks in non-16:9 windows (bug: the vertical tint cut).

## 6. Testing the whole flow (the harness)

The rule that saved every round: **the auto tour is the regression test.**
It plays the entire choice by itself through the same picking the mouse
uses, on a deterministic clock.

```
node serve.mjs 8000          # never python -m http.server (no Range → clips freeze)
node check.mjs               # "shots: …", "subject ready: …", "choice ready: …", "scene ready", no errors
node record.mjs tour.mp4     # records ?auto=1&rec=1 → mp4; prints "tour done: <part> · <option>, <s> s"
node record.mjs tour-real.mp4 "&real=1"
```

- **`?rec=1`** stops the real clock: time only moves via `window.step(n)`
  (1 step = 1/24 s). All waits are clock waits, never `setTimeout`, so a
  recording is frame-deterministic and `--virtual-time-budget` can't fight
  the rAF loop.
- **`?clean=1`** hides the interface with `opacity: 0`, never
  `display:none` — the tour must still be able to press the buttons.
- **`?free=1`** turns the choice off for plain look-around (used to
  capture clean 3D frames for photos).
- Tour checks built in: parks on a taken item until the card says *Taken*,
  clicks the free item whose pick point is nearest the screen middle,
  clicks two finishes then Confirm, holds the stamp 2 s, sets
  `window.tourDone`.
- Screenshots for the critic: `Chrome --headless=new --window-size=1600,900
  --virtual-time-budget=10000 --screenshot=docs/x.png "http://localhost:8000/?shot=hero"`.
- **Verify at the user's actual window aspect**, not just 16:9 — the
  cover-crop cut bug and the `lookAt` bug both hid in 16:9 recordings.
- Regression baseline after any engine change: `check.mjs` clean on plain
  and `?real=1`, tour re-recorded, `tour done` line unchanged.
## 7. Bug ledger — every redo, and the rule it became

| # | Symptom | Root cause | Rule |
|---|---|---|---|
| 1 | "can't choose any option" | stale browser tab | verify live before debugging code |
| 2 | drag also picked | OrbitControls + click shared the canvas | 6 px threshold: moved = orbit, still = pick |
| 3 | clip "zooms then dissolves" | flight endpoints sat across the subject → orbit swing | every clip flight is a true straight move; redefine shots, never prompt around geometry |
| 4 | tint offset at some window sizes | photo cover-cropped, mask/picking not | route screen↔world through `pickNdc`/`unpickPx` mappers |
| 5 | tint stuck beside part after landing | position jump without re-orienting | `land()` ends with `camera.lookAt(target)` |
| 6 | tint spilled onto backdrop | generated photo silhouette ≠ 3D silhouette | erode mask 2 px + feather the alpha, colour from the hard mask |
| 7 | tint cut by a straight vertical line | crop band ignored the cover box | band edges = inverse of the pixel loop; straight-line artifact ⇒ suspect bounds first |
| 8 | second part click did nothing while card open | `!fin.hidden` guard threw away picks | mouse keeps picking; click-swap rule (§4) |
| 9 | recorder froze on clip frame 0 | `python -m http.server` has no HTTP Range | always `node serve.mjs` |
| 10 | hidden `<video>` never loaded | browser skips media for hidden elements | keep the clip in the DOM, stacked under the still |
| 11 | tour clicked through while "flying" | `landed()` returned the resolver, not the promise | keep resolver and promise separate |
| 12 | UI sat on top of a playing clip | `body.real` class never added | every mode class must actually be set |
| 13 | mask written off-screen | tint canvas kept default 300×150 | size every canvas at init |
| 14 | animation loop died on first hover | debug var shadowed a material const (TDZ) | rename; console-clean check catches it |
| 15 | camera aligned to the wrong place | centroid metric misled by mass distribution | align on thin tinted features, not centroids |
| 16 | entry hid the UI forever | mid-glide pick stranded the landing promise | swallow input until landing |
| 17 | `hidden` buttons still visible | `display:flex` beats `[hidden]` | `[hidden] { display:none !important }` |
| 18 | top shot flipped | up-vector degenerates looking straight down | `shotPos` 1 mm nudge |
| 19 | cove rendered dark from inside | triangle winding vs normals mismatch | winding must match normals on DoubleSide sets |
| 20 | backdrop edge visible in a shot | set too small for the widest fov | size the set for every shot, not the hero |

Meta-lessons: **recordings hide bugs the live window shows** (16:9 hid #7
and #5); **a measurement that doesn't reproduce the complaint is not a
verification** — look at the user's window shape; **fix geometry, not
prompts**.

## 8. Generalizing: products → places

The engine already covers places; what changes is the tree and the
geometry budget. The course's own tests, applied here:

- **One gesture per build**: "choose your seat / floor / villa / cabin /
  colour". If you can't say it in three words starting *choose your*, the
  build isn't ready.
- **Stadium / cinema** (Lesson 13): one `InstancedMesh` of seats that knows
  stand, block, row, number; print the real seat count in the console.
  Tree = 4 levels: whole → stand → block → seat, using `children` (not
  `options`) for the first three. Targets use `{ mesh, ids: [...] }` —
  the instance-picking path (14 px nearest-centre) already exists. A few
  sold-out blocks + taken seats in grey make the free ones feel real; a
  page full of grey feels broken (places are the exception to "taken lives
  on the finishes"). Rows rise so every row sees over the one in front;
  pitch 105 × 68 m real.
- **Apartment building / tower** (Lesson 10): opens from below like a real
  street photo, camera tilted up, verticals straight; neighbours at their
  **real heights**. Floors as levels: whole → floor → room; hover band +
  card come from the same choice engine (`details`, `price` → area m²).
  "Enter" flies straight into the floor — one open space at real sizes
  (ceiling 2.5–3 m). Penthouse button = straight-up flight, no orbit.
- **Interior** (Lesson 11): real sizes or it reads fake — seat 45 cm, back
  80, island 92; chairs face the table (≤3 a side + ends, check chair
  backs); never empty (flowers, books, lemons); try 2–3 palettes.
- **Neighbourhood** (Lesson 13B): streets + building footprints from
  OpenStreetMap in real metres; villas as simple volumes; "Drop your pin"
  snaps to the nearest street, street lights up, villas get numbers. The
  lines/dots on any photo are **projected from the 3D with the same
  camera, never drawn by eye**.
- Scale note: at place scale, keep `context()` thin-surface sets, fit the
  sun shadow box per level (or accept soft shadows at distance), and let
  `shots` carry the hierarchy (aerial → stand → block → seat).

## 9. The real layer (optional Part 2): photos, clips, `?real=1`

Only after the 3D flow is verified. Costs credits; **ask before spending**.

- **Two inputs for every photo, never one**: image 1 = the clean 3D frame
  (geometry, framing), image 2 = the real reference (materials, light).
  Name everything in the frame; "photorealistic, no text/logos/watermark,
  do not change the composition".
- **Every photo from the 3D frame — never from the previous photo.** Each
  round drifts. Check every photo next to its 3D frame: same camera, same
  edges, nothing added.
- **Clips**: 3–4 s, one straight move; next clip starts from the **real
  last frame** of the previous clip (`ffmpeg -vf "select=eq(n\,N)"`).
  Seam hidden when mean difference < ~6/255 (the shipped seam measured
  40.5 dB PSNR). Shaky zoom-in can be generated close→far and reversed
  with ffmpeg, 0 credits.
- **The mask tint**: 3D renders a flat white/grey/black pass with the same
  camera, read back at 1920×1080, eroded 2 px, feathered, painted with
  `mix-blend-mode: multiply` so the photo's light survives. A generated
  photo is never pixel-identical to the 3D — the feather is the honest
  answer, not more camera nudging.
- **People only as traces** (blur, silhouette, from behind); **no real
  logos** in generated photos — replace with your own; the hook of a reel
  is a separate layer, never inside the video.
- Generation route today: **manual in the Gemini app** (API free tier has
  zero image quota; `gemini.key` git-ignored). The assistant prepares
  frame + reference + exact prompt and checks the result.

## 10. House rules (from the user, standing)

- **Never commit or push unless explicitly told to.**
- **`docs/` stays in `.gitignore` always** — no progress docs, screenshots,
  PDFs, transcripts or this playbook pushed (promote to the repo only on
  explicit word).
- Update the progress docs after every lesson; every measure sourced or
  marked ESTIMATE; images/videos manual in the Gemini app.
- The aim is the **website**, not the reel.

---

*Rebuilt for a new subject: copy this repo, write `subject.md`, rewrite
`subject.js` against §2, walk §3, run §6 until green. The engine does not
change.*