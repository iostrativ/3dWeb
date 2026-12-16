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
  mask/margin). Screen on the −Z wall, seats face −Z; hero camera looks
  from the back of the room toward the screen.

## 4. Blocks (for the step-5 choice tree — "choose your recliner")

4 blocks × 2 rows × 10 seats = 20 each, front → back:
**Front (A–B) · Middle (C–D) · Back (E–F) · Prime (G–H)**.
Tree: auditorium → block → recliner (lesson-13 pattern, `children` levels,
`{ mesh, ids }` targets on the instanced seat grid). A few sold-out blocks
+ grey taken seats (seeded RNG, ~⅓), finishes = chenille colours per seat.

## 5. Materials & palette

- Recliner: chenille fabric — metalness 0, roughness 0.9. Colour to be
  **sampled from the ref photo** in step 3 (pending, see §7).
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

## 8. Critic scores (filled from step 3 on)

| Round | Shape | Proportions | Materials | Light | Total /40 | Fixed |
|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — |