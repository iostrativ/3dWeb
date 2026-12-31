# subject.md — GWM Tank 500 HEV (Lesson 12 · vehicle)

The spec that drives `vehicle/subject.js`. Every measure is either **published**
(with a source) or marked **ESTIMATE** (with the method). Nothing is a guess
without a note. Build order and engine contract: `docs/playbook.md`.

Source page: https://www.gwm-pakistan.com/models/tank-500 (a Vite/React SPA —
scraped with a headless-Chrome CDP probe, `%TEMP%\opencode\tank500-probe.mjs`
→ `tank500-data.json`). Dimensions cross-checked against official GWM
brochures (MY / TH / SA / AU / NZ), which are consistent with each other.

## Model credit (CC-BY-4.0 — REQUIRED, never remove)

The shipped viewer (`/vehicle/`) runs on a licensed third-party 3D asset
(the Part D pivot; the hand-built `subject.js` this spec drove is unwired
and kept on disk — current state: `docs/vehicle-rebuild-plan.md`):

- **Model:** "TANK 500 (Great Wall Motors)" —
  https://sketchfab.com/3d-models/tank-500-great-wall-motors-a1eb44302870472db31cacb2c1d9dd01
- **Author:** panderlaike_design — https://sketchfab.com/panderlaike_design
- **License:** CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/
- File: `vehicle/assets/tank_500_great_wall_motors.glb` (225 MB, git-ignored
  — never commit). The credit renders on the page, bottom-left
  (`index.html` `#credit`), and must never be removed — clean mode and
  recordings included.

---

## 0. The build at a glance

- **Gesture (one per build):** *choose your colour* — Onyx Black / Ivory White,
  live repaint. Reward path underneath: enter the cabin → choose your seat →
  confirm a **build sheet** (the Tank's boarding-pass equivalent).
  **Shipped (Part 3, 2026-12-30):** `choices()` = one level, one "Body" item
  targeting all 27 paintable panels, `apply()` repaints every tagged panel;
  verified end-to-end by `vehicle/probe-choice.mjs` (ivory frame:
  `docs/vehicle-p3-ivory.png`).
- **Reward path (Part 5, 2026-12-30):** the tree grew a second level
  (`['colour', 'seat']`). The **Cabin** item targets the glasshouse — from
  outside, the glass is the door in — its click flies to `shots.cabin` and
  descends to three seats built as tagged groups (`userData.seat`, sections
  10f/10g): Driver / Front passenger / Rear bench, each with its own framing
  shot (`shots.seatDriver/seatPassenger/seatRear`). A seat click SELECTS it
  (tint persists, the look pane offers "Confirm …"); Confirm records the
  seat and opens the **build sheet** in the final card (rows + total +
  CONFIRMED stamp). `panel.js` imported at last: the product panel shows
  identity (`product` export), published specs, the live selection and the
  total (grouped thousands, "PKR 20,500,000"). Verified by
  `vehicle/probe-seat.mjs` (18/18; frame `docs/vehicle-p5-sheet.png`).
- **Auto tour + record (Part 6, 2026-12-30):** `tour.js` rewritten for the
  real story — hero push-in → Body card → Ivory White live repaint →
  Confirm stamp → Cabin (the glass is the door in) → Driver seat →
  build sheet → Done / Back / home. Every point is the choice's own
  `pickPoint`, every move a straight smoothstep flight, every wait a clock
  wait, every beat logged with its clock time. `?auto=1` plays it on the
  real clock (verified by `vehicle/probe-tour.mjs`); `record.mjs` captures
  it at 1920×1080@24 → `vehicle/tour.mp4` (23.4 s, 561 frames) with the
  `vehicle/overlay-tour.mjs` drawtext pass adding the title and
  "FROM PKR 20,500,000" cards (raw kept as `tour-raw.mp4`).
- **Interior (Part 4, 2026-12-30):** full cabin built from refs
  (`interior.webp`, `seats.webp`, `infotainment.webp`, `sound.webp`):
  navy leather upper dash + cream perforated inserts, grey-brown wood trim,
  piano-black console, floating centre screen, digital cluster, two-spoke
  wheel (RHD), analog clock, piano-key switch row, rear HVAC panel,
  Infinity-style door speakers, teal ambient LED, cream headliner + pillar
  trim. `shots.cabin` added; 117 interior meshes, none paintable; cabin
  PointLight (warm, no shadow). Verified by `vehicle/probe-cabin.mjs`.
- **Interior colour option (R6, 2026-12-30):** the second customisation axis.
  The tree's seat level is now `['colour', 'seat & trim']` and carries a
  **Trim** item alongside the three seats: every interior leather/trim surface
  is tagged `userData.intRole` (upper / insert / carpet / headliner / wood —
  tagged in `buildSubject`), and the item's card offers the two published
  interiors — **Beige with Blue** (the refs: navy upper + cream insert) and
  **Pure Black** (all-black leather, dark headliner/carpet, wood gone dark
  satin; the metal + tech accents never change, same rule as the exterior's
  chrome). `apply()` repaints every role-tagged mesh live; both finishes are
  included (total stays PKR 20,500,000). Verified by `vehicle/probe-seat.mjs`
  (repaint both directions, sheet row, finish-never-selected-as-seat).
  Two engine fixes rode along: `choice.js` now selects only reward-path
  leaves (an options/children item can never put "Confirm Body/Trim" in the
  pane or record "Seat: …"), and the card heading reads the item's own level.
  **The fix that made all of this visible:** the body core used to be one
  solid box from sill to beltline over the whole car — its top face (y =
  BELT) was the cabin's "floor" from inside, burying the entire interior in
  the body mass (the cabin camera saw a black glossy slab with only headrests
  poking above). The core is now split around the cabin (front block keeps
  the grille surround, rear block keeps the tailgate, a plastic floor slab
  closes the bottom) — the exterior is byte-identical (compare re-ran). The
  pillar liners, buried in the painted pillars and at the wrong z for B/C,
  became thin panels standing on each pillar's cabin-side face, leaning and
  raking with it — so the cabin sees trim, not body colour, and the repaint
  covers them. Known small gaps: the firewall face (coreFront rear, z 1.40)
  is body colour in the footwell; seat hover details + sheet swatch still
  read the default navy; the piano console top reflects the bright cove hard
  (physically correct, pre-existing material).
- **Staging:** clean **studio cove** for the interactive page; **desert at
  golden hour** for the hero / pitch video.
- **Price shown:** published Pakistan price, **from PKR 20,500,000** ex-factory.
- **Variants:** HEV and PHEV (the page sells both; this build models the HEV).

---

## 1. Published dimensions (GWM brochures — all markets consistent)

| Measure | Value | Source |
|---|---|---|
| Length | **5,078 mm** | GWM Tank 500 HEV brochure (MY) |
| Width | **1,934 mm** | same |
| Height | **1,905 mm** | same |
| Wheelbase | **2,850 mm** | same |
| Wheel track (F / R) | **1,635 / 1,635 mm** | same |
| Ground clearance | **224 mm** | same |
| Wading depth | **800 mm** | same |
| Approach / rampover / departure | **30° / 22.5° / 24°** | same |
| Fuel tank | **75 L** | same |
| Seats | **7 (2 + 3 + 2)** | same |
| Luggage (seats up → folded) | **795 → 1,489 L** | same |

In metres (the engine's unit): **5.078 × 1.934 × 1.905**, wheelbase **2.850**,
track **1.635**, clearance **0.224**.

## 2. Powertrain & drivetrain

- **Engine:** 2.0 L inline-4 turbo direct-injection petrol-electric (GWM
  Dedicated Hybrid Technology, DHT), 1,998 cc.
- **Petrol:** 180 kW (244 PS) @ 5,500–6,000 rpm + 380 Nm @ 1,700–4,000 rpm.
- **Motor:** 78 kW (106 PS) + 268 Nm.
- **Combined:** **255 kW (346 PS) / 648 Nm** (the PK page markets "648 Nm
  torque, 246 HP").
- **Gearbox:** **9HAT** 9-speed hybrid automatic.
- **0–100 km/h:** ≈ 7.9–8.3 s (brochure range).
- **4×4:** **Hi-4T** with differential locks; modes 2H / 4H / 4L +
  Snow / Mud / Sand / Rock / Expert. The Pakistan page lists Sport / Snow / Sand.

## 3. Colours & trims (Pakistan page)

- **Exterior:** Onyx Black, Ivory White. *(Confirm the full palette in Part 2 —
  global brochures also list Hamilton White, Crystal Grey, Sun Black.)*
- **Interior:** Beige with Blue, Pure Black.
- **Wheels — CONFLICT to resolve in Part 2:** the Pakistan page says
  **18-inch** alloys; the global brochures say **20-inch 265/50 R20**. Model
  20-inch (the brochure number) unless the user wants the PK spec.

## 4. Features to copy in the shell (Part 2) — from the PK page + refs

- Bold **chrome-bar grille** with a centred **Tank** badge.
- **Rectangular LED** headlights (separate turn signals).
- **Flared fenders**, scoop-cut character lines.
- **Powered / automatic electric side steps** (a signature — deploy/retract).
- **Roof rails**; **rear full-size spare tyre** mounted on the tailgate.
- **Panoramic sunroof**; tinted glass (the cabin is the reward for clicking).
- Interior: Comfort-Tek leather, front **massage + ventilated / memory** seats,
  **12.3"** cluster + infotainment, Infinity / DTS sound, ADAS, downhill assist,
  off-road cruise, RCTA, 360° camera.

## 5. Materials plan (playbook §2 — real metalness / roughness per class)

| Class | metalness | roughness | notes |
|---|---|---|---|
| Painted metal (Onyx / Ivory) | 0.30 | 0.40 | `userData.paintable = true`; the repaint target |
| Polished chrome (grille bars, badge) | 1.00 | 0.20 | never repainted |
| Tinted glass (windows, sunroof) | 0.00 | 0.10 | dark, low opacity; never repainted |
| Rubber / tyre | 0.00 | 0.90 | |
| Alloy wheel | 0.90 | 0.35 | |
| Leather / fabric (interior) | 0.00 | 0.85 | Beige-blue / Pure Black |

Colours are read **from the pixels of the reference photos** through a canvas in
Chrome (Lesson 03 rule), checked against the white/grey parts of the same
photos — not guessed.

## 6. Reference set — `vehicle/refs/tank500/` (git-ignored)

Fetched from CloudFront (`djphncgl0uau7.cloudfront.net`), Google Storage
(`havalimages`) and S3 (`haval-website`); fetch proven (no auth, up to 15 MB):

- `hero.jpeg` (548 KB) — front ¾, Onyx Black. **The hero reference.**
- `exterior.png` (1.08 MB) — front ¾.
- `rear.png` (799 KB) — rear + full-size spare.
- `designed.jpg` (15.1 MB) — beauty shot.
- `interior.webp`, `seats.webp`, `infotainment.webp`, `sound.webp`,
  `driving.webp` — interior + feature refs.
- `tank-logo.png` — wordmark (swap for a logo of our own in any generated
  photo — course rule 05).

**Not yet captured:** the page's static **8-angle 360° turntable** ("Loading
0/8 views"). Bonus reference, not a blocker — the static set is enough to
begin. Capture in a later part if wanted.

## 7. ESTIMATEs (not published — method noted)

- **Greenhouse / beltline height, hood rake, fender flare width, side-step
  position, grille proportions:** ESTIMATE from photo comparison against the
  known 5.078 m length and 1.905 m height in `refs/tank500/`. Refine in the
  Part 2 critic loop.
- **Wheel size:** see §3 conflict — default to the brochure 20-inch.
- **Interior volumes (Part 4):** seat 45 cm, back 80, headroom — Lesson 11
  real-size rules; ESTIMATE cabin trim from `interior.webp` / `seats.webp`.

## 8. Critic scores (filled as rounds land — playbook §3)

| Round | Shape | Proportions | Materials | Light | Total | Fix |
|---|---|---|---|---|---|---|
| 1 | 2 | 3 | 3 | 3 | 11 | Tumblehome + high spare applied, but front was a solid black wall (grille/lamps buried inside the body box), sides were a slab with no wheel arches, windscreen vertical |
| 2 | 4 | 4 | 3 | 3 | 14 | Body rebuilt as core + side skins with arch openings + liners/brows; front pocket so grille/lamps/bumper form the face; windscreen + A-pillars sheared back (RAKE 0.18) |
| 3 | 4 | 4 | 3 | 3 | 14 | Tailgate shortened to belt→1.50 so the rear glass shows above the spare (rear.png); chrome beltline trim added to separate glass band from body slab. Accepted: remaining delta vs refs is staging (studio cove vs desert light) + micro-trim, not shell |

Scored /5 per column against the refs at the four fixed shots
(`vehicle/shot.ps1` → `docs/vehicle-p2-*.png`). **Part 2 loop complete** —
exact published dims hold (1.934 × 1.905 × 5.078 m, `check.mjs` green); the
four shots read as a Tank 500 at stylised massing+detail level. Paint system
staged for Part 3 (one shared `mat.paint`, `userData.paintable` tags).

---

*Rebuilt from `docs/playbook.md`: the engine (`scene.js`, `flight.js`,
`choice.js`, `tour.js`, `entry.js`, `look.js`, `real.js`, `panel.js`,
`style.css`) does not change per subject; only `subject.js` + this file +
`refs/` do. Part 1 ships a massing placeholder; Parts 2–6 sculpt the shell,
the colour choice, the cabin, the flights and the tour.*