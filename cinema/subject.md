# SUBJECT SPEC — Cinema 1: 80 La-Z-Boy James recliners + a 38 ft screen

Local-only (docs/ is git-ignored). Every measure is either **published** (with
source) or **ESTIMATE** (with method), per the playbook §2.

---

## 1. The recliner — La-Z-Boy James Power Rocking Recliner w/ Headrest & Lumbar

Model 10X521 · product page (user-provided):
`https://www.la-z-boy.com/p/living-room/recliners/rocking-recliners/james-power-rocking-recliner-w-headrest-lumbar/R-10X521`
(the page bot-blocks fetches; dimensions cross-checked on six retailer spec
sheets that agree with each other: Wayfair LZ10898, QVC, BlvdHome,
Longstreet Living, Maynard's, Smithe, Newman).

### Published measures (converted to metres, 1 unit = 1 m)

| Measure | in | m |
|---|---|---|
| Overall W × D × H | 37 × 38 × 42.5 | **0.940 × 0.965 × 1.080** |
| Fully reclined depth | 66 | 1.676 |
| Seat W × D × H | 21.5 × 21 × 20 | 0.546 × 0.533 × 0.508 |
| Arm height | 25 | 0.635 |
| Back, seat to top | 22.5 | 0.572 |
| Wall clearance to recline | 13.5 | 0.343 |
| Weight | 98.5 lb | 44.7 kg |
| Price | from $1,869 (was $2,499) | — |

### Published features (the silhouette to build)
Tall stitched **pillow back** + separate **headrest pillow**; **pillowtop
arms**; sculpted chaise seat cushion; fabric-wrapped base on low feet;
**power** back/legrest/headrest/lumbar (no lever — wireless remote in the
cupholder); **USB port**; cupholders; **rocker skids** underneath.
Upholstery: chenille performance fabric, solid colour.

## 2. The screen — user-given

- **38 ft × 17 ft = 11.582 × 5.182 m** (aspect 2.24:1, scope-style).
- Bottom edge above finished floor: **ESTIMATE 1.2 m** (standard raised
  screen wall; lets the first row sit under it without blocking).

## 3. Auditorium layout — all ESTIMATE, methods noted

- **80 seats = 8 rows (A–H, front → back) × 10 columns.**
  10 across because the seat zone then matches the 11.58 m screen width.
- **Column pitch 1.25 m** (chair 0.94 + 0.31 between-arm gap — luxury
  recliner houses run ~49 in centre-to-centre). Seat zone 12.0 m wide.
- **Row pitch 1.70 m** (chair depth 0.97 + 0.73 knee/leg room — recliners
  need more than cinema chairs).
- **Risers**: row 1 platform +0.40 m, each row behind +0.30 m → row 8 at
  +2.50 m. *Method*: seated eye ≈ platform + 1.25 m; row 8 eye 3.75 m
  lands on the screen centre (1.2 + 2.59 = 3.79 m) — sightlines resolve
  on the screen's own geometry.
- **Screen wall → row 1: 5.5 m** (≈ 0.47 × screen width — cosy luxury
  room, not a 40° THX hall).
- **Room inside**: 16.0 m W (12.0 seat zone + two 2.0 m side aisles)
  × 22.0 m D (5.5 front + 8 × 1.70 rows = 13.6 + 2.9 back).
- **Ceiling 7.5 m** flat, **front wall 8.0 m** (screen top 6.38 + 1.6
  mask/margin). *Step-3 revision: 8.0 → **10.5 m*** — an establishing frame
  from behind the house clears an 8 m wall into void; the proscenium wall
  keeps it inside the room, and the 7.5 m ceiling hides it from inside.
  Side and back walls raised to match for the same reason. Screen on the
  −Z wall, seats face −Z; hero camera looks from the back of the room
  toward the screen.

## 4. Blocks (for the step-5 choice tree — "choose your recliner")

4 blocks × 2 rows × 10 seats = 20 each, front → back:
**Front (A–B) · Middle (C–D) · Back (E–F) · Prime (G–H)**.
Tree: auditorium → block → recliner (lesson-13 pattern, `children` levels,
`{ mesh, ids }` targets on the instanced seat grid). A few sold-out blocks
+ grey taken seats (seeded RNG, ~⅓), finishes = chenille colours per seat.

**As built (step 5 + revision)** — deltas from this plan, both recorded:
- **One level, per seat**: the user sells *cinema seats*, not recliners,
  and wants no product/choice panes — so the tree is a single level of
  80 seats (`choice ready: seat, 80 items`). No sections, no fabrics, no
  prices, no taken seats. Click a seat → the camera glides to the seated
  eye pose behind it (1.05 m above the platform, 0.42 m behind the
  headrest, looking at the screen centre).
- Seat names `A1…H10` (row letter front → back, seat number left → right).
- The step-5 look pane remains (`cinema/look.js`): a slow 360° drag-pad
  that pans the view in place anywhere on the page; Re-centre faces the
  screen; on release the orbit target is re-planted straight ahead so
  move-and-drag hands back without a snap.
- The 4 blocks above (Front/Middle/Back/Prime) remain only as a naming
  convention for rows A–H; they are no longer pickable levels.

## 5. Materials & palette

- Recliner: chenille fabric — metalness 0, roughness 0.9. **Sampled in
  step 3** from refs/chair1.png: median of six 9×9 fabric patches =
  **#66635C** (warm grey-taupe; the shadowed side panel read 56/54/50,
  same dye lot). Carpet + walls carry a procedural speckle grain so the
  big flat surfaces read as fabric/carpet, not plastic.
- Screen: matte white, non-emissive until a "now playing" beat (step 3+).
- Walls/ceiling: dark charcoal acoustic fabric (0/0.95); floor dark grey
  carpet (0/1); **warm LED cove strips** (2700 K emissive) along the side
  walls and step noses — the luxury-recliner-house signature.
- Instancing rule (playbook §2): the 80 chairs are **one InstancedMesh**
  (multi-material geometry: fabric + dark base), seat count printed to the
  console; per-instance colour drives hover/taken/finish.

## 6. Console expectations (step 1–2 verification)

- `subject ready: Cinema 1 — …` with the room box ≈ **16 × 8 × 22 m**.
- A seat-count line: **80 recliners, 8 rows × 10**.
- `choice ready` when step 5 lands.

## 7. Reference photos — RECEIVED (cinema/refs/, local-only)

- **chair1.png** — grey microfiber/suede recliner, upright, ¾ view, studio
  white backdrop. This is the cover colourway family (D206659 "Powder"
  grey) — **the colour source for the 3D upholstery** (sample pixels in
  step 3, playbook lesson-03 rule).
- **chair2.webp** — dark brown leather, upright, ¾ view: the second finish.
- **chair3.webp** — same brown leather, **reclined** (footrest extended,
  back tilted): the reclined silhouette reference.

Silhouette notes from the photos (for step 2 geometry): boxy straight
side panels down to a low plinth; pillowtop arms slightly flared; tall
two-cushion back (lower cushion + headrest section, stitched seam
between); plump skirted seat cushion with a soft front fold; small light
control pad on the right outer arm; low dark base/feet barely visible.

## 8. Critic scores (hero shot, `?clean=1&shot=hero`, 1280×800)

| Round | Shape | Proportions | Materials | Light | Total /40 | Fixed |
|---|---|---|---|---|---|---|
| 1 | 6 | 7 | 5 | 6 | **24** | void band above the 8 m wall; blown screen centre → proscenium wall + spill at 18 |
| 2 | 5 | 6 | 5 | 6 | **22** | rejected pose: low + steep collapses the rows (sightline design puts chair tops at one angle) and the riser back dominates → pose rebuilt high-behind |
| 3 | 7 | 8 | 6 | 7 | **28** | 10.5 m proscenium: terraces + whole screen in frame, no central void |
| 4 | 7 | 8 | 6 | 8 | **29** | side/back walls to 10.5 → corner voids gone; graze light on the last platform's back |
| 5 | 7 | 8 | 6 | 8 | **29** | speckle grain too fine to read at hero distance → retuned coarser |
| 6 | 7 | 8 | 7 | 8 | **30** | grain reads on floor/walls; loop closed |

Remaining levers (deferred, not step-3 scope): chair silhouette + fabric
weave at close range (steps 4/5 shots), the screen's "now playing"
emissive beat, nose-LED readability from behind.

## 9. As-built (step 2, measured from the console + screenshots)

- Room box **16.000 × 8.000 × 22.000 m** (W × H × D) — matches §6.
- Seat count **80, 8 rows × 10**, one InstancedMesh; seat zone bbox
  12.205 × 3.197 × 12.845 m.
- Riser width **12.4 m**, not the 12.0 estimate: outer chairs reach
  ±6.095, so 12.0 would overhang; side aisles become 1.8 m each.
- Chair envelope as built ≈ **0.94 W × 0.91 D × 1.097 H** vs published
  0.940 × 0.965 × 1.080 — width exact, depth 5 cm shallow (upright pose,
  chaise curve unmodelled), height 1.7 cm tall (headrest pillow).
- Step-nose LEDs are hidden from low front angles by the row in front;
  they read from higher shots (step 4 cameras to place one).
- Step 3 revisions: front/side/back walls **10.5 m** (proscenium + corner
  voids; ceiling stays 7.5 and hides them inside) → room box now reports
  **16.000 × 10.500 × 22.000 m**; upholstery tint **#66635C** sampled
  from chair1.png; `look = night` base + interior `context()` (dark sky,
  eight warm/cool point lights standing in for the LED coves); `shots.hero`
  = the top-of-cinema establishing view the page opens on.