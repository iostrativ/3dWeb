# Session handoff — 2026-12-15 (recovered context from the previous chats)

> **2026-12-30:** the active work plan now lives in **`docs/vehicle-rebuild-plan.md`**
> (Tank 500 → iCAUR-style 3D viewer: REA findings, Part A/B/C, constraints,
> current state). This file keeps the older R1–R7 history below.

## Why this file exists

**Chat 1** ("Project status", `ses_d8fb1836…`, Dec 13 → Dec 15 ~15:00) died
at a hard context limit (~131,827 tokens vs 131,072); recovery failed.

**Chat 2** ("Project status and next steps", `ses_d85d3365…`, Dec 15
~20:08 → ~21:16) recovered chat 1's context (see below), finished rounds
three and four of the Lesson 09 fixes, made the website-direction decisions
(see "Decisions" further down), and **died mid-build** of the entry
experience (`finish: error` on the last model call, outcome `interrupted`).
Its transcript is archived as `chat-archive-2026-12-15-session2.md`.

This document recovers both from the OpenCode session database
(`%USERPROFILE%\.local\share\opencode\opencode.db`, tables `session_v2` /
`session_message`); chat 1's raw transcript (Gemini API key redacted) is
`chat-archive-2026-12-15.txt`.

## The aim (user's words, Dec 15 12:30)

> "my final aim is not to make a reel for posting, my final aim is to make a
> website"

The reel was only the course's exercise — **dropped**. The website is the
product. Three directions were proposed and the user has NOT picked one yet:

1. Make the real page (`?real=1`) the front door, with a small "see it in 3D"
   switcher (or the reverse).
2. Ship it — static files, deployable to any static host (the only server
   requirement is HTTP Range support for the clips; `serve.mjs` covers local).
3. Grow the catalog — more parts/flights need one new clip + still each in the
   `real.js` manifest; the engine doesn't change.

## Standing rules from the user

- **Never commit or push unless explicitly told to** (said Dec 15 09:19; the
  first explicit "push latest" came Dec 15 after this handoff was requested).
- **`docs/` stays in `.gitignore` always** — no progress docs, screenshots,
  PDFs or transcripts ever pushed. *(Amended 2026-12-27 22:16 +05:00: the
  user explicitly ordered the course-material set committed — the PDF,
  lessons 01-09, `playbook.md`, root `course.md` and this file — force-added
  past the ignores. The rule stands for everything else in `docs/`.)*
- Update the progress docs after every lesson.
- Images/videos are generated **manually in the Gemini app** (the API free
  tier has zero image quota); the assistant prepares exact prompts + input
  files and checks the results against the 3D frames. Key lives in
  git-ignored `gemini.key`.
- Photo/clip craft rules from the course and `docs/lesson-07/08/09.md` still
  apply (two-input photos, never generate from a previous photo, straight
  moves only, trust thin tinted features not centroids when aligning cameras).

## Timeline (compact)

- **Dec 13** — Lessons 01–05 done and documented; `course.md` extracted from
  the paid PDF (pypdf); repo initialized and pushed to
  `github.com/iostrativ/3dWeb` with the no-binaries boundary.
- **Dec 14** — Lesson 06 (auto tour `?auto=1`, `record.mjs`, `tour.mp4`);
  drag-orbits/click-picks redesign; `gemini.mjs` helper; Lesson 07 photos
  (hero v1 ✅, arm v2 ✅ after v1 failed on composition, shade v1 ✅,
  base v1 ✅) + backdrop fixes (cove winding, 24 m backdrop).
- **Dec 15** — Lesson 08: C1 (Veo) failed — the old arm shot sat *behind* the
  lamp, making the "straight" flight an orbit swing. `shots.arm` redefined as
  a straight push-in from the hero's side; new armfront photo (v1 ✅); C2 beat
  C3 → `clips/C2_final.mp4` (exactly 4.000 s / 96 frames, 1080p) +
  `clips/C2_last.png`. Lesson 09: `real.js`, `serve.mjs` (HTTP Range), mask
  painting on the photo, `tour-real.mp4` (266 frames / 11.1 s), six build
  bugs fixed, then two rounds of live-browser fixes (all in
  `docs/lesson-09.md`). ~15:00 the old chat died.

## Bug ledger — what the user reported, and status

| # | Reported | When | Status |
|---|---|---|---|
| 1 | "can't choose any option in the browser" | Dec 13 | Fixed — stale tab; choice verified live |
| 2 | "cannot drag and move the lamp" | Dec 14 | Fixed — drag orbits (>6 px), click picks |
| 3 | Gemini video "zooms then suddenly fades to image 2" | Dec 15 am | Fixed — geometry (orbit swing), new arm shot + end photo; C2 accepted |
| 4 | "orange suddenly moves to a little right of the arm when the camera stops" + "really slow and laggy" | Dec 15 12:03 | Fixed — arm camera aligned to the photo (±1 px), cover-crop mappers in `real.js`/`choice.js`, hidden 3D render stopped |
| 5 | "orange overlay stays when the camera stops… fuzzy at the start" | Dec 15 12:30 | Fixed — `land()` ends with `camera.lookAt(target)`; mask at 1920×1080; mask eroded 2 px; bad hero-camera nudge reverted |
| 6a | "tint takes time to appear/disappear on hover; takes time to appear after the camera stops" | Dec 15 13:26 | **Fixed and verified** (round three): hover repaint 63–137 ms headless (GL share software-inflated; a few ms on a real GPU), landing tint synchronous. `docs/lesson-09.md` round three. |
| 6b | "the tint is only a little offset" | Dec 15 13:26 | **Fixed** (round four): the residual "offset" was the round-four cut bug — the crop band ignored the cover box, so in portrait-ish windows the tint was clipped along a straight vertical line. Band edges now use the inverse cover mapping; verified at 2300×1780 for shade/arm/base (`docs/l09-round4-portrait-*.png`). The earlier measured few-px photo-vs-3D shape difference remains and is feathered. |
| 7 | "when i click on any part, it moves to that (e.g base) but when i then click on the lamp dome or arm, the camera doesnt glide there" | Dec 15 evening | **Fixed** — the `!fin.hidden` guard in choice.js threw away every canvas pick while the finish card was open, so the second part click did nothing. The mouse now keeps picking while the card is open: clicking a different part glides to it and switches the card; clicking the part the card is open on is ignored (a stray click must not wipe a chosen finish). `finalItem` tracks the open card. Verified: probe-switch 12/12 (Base→Arm→Shade glides, same-part click ignored, Back closes), `check.mjs` clean on plain and `?real=1`, full auto tour re-recorded (`tour done: Arm · Charcoal · €4`, 206 frames). |

## Work state (updated 2026-12-15, round four done)

Round three: latency verified; dome offset measured (none); tint edge
feathered. Round four: the vertical-cut bug the user saw live was found and
fixed — the crop band in `real.js` ignored the cover `box`, clipping the
tint along straight lines in non-16:9 windows; band edges now map through
`box` (inverse of the pixel loop). Verified at 2300×1780 for shade/arm/base
(`docs/l09-round4-portrait-*.png`), console clean, latency 74–173 ms,
landing tint synchronous. `tour-real.mp4` not re-recorded (renders 16:9,
where the bug never existed). Committed and pushed later as `f49d7e4`
(together with the entry experience) when the user said "push latest".

## Next phase — the user's plan (stated 2026-12-15; superseded for the main page by the Hybrid decision — kept for the record / for `?real=1`)

> "make videos for all frames and generate more frames if needed. there are
> several possibilities that the user might take … go to arm first, then the
> dome then base, or dome then arm then base, or base then dome then arm …
> so we need to cater all those ultimately"

Meaning: the site must work for **every path a visitor takes**, so every
directed flight needs its own clip. Current state and what it implies:

- The `real.js` manifest has **one** flight (`arm`). `playShot` for any
  other shot logs "no clip for this flight — staying on the current still"
  and resolves: the card opens but the view never flies. That is the gap.
- Three parts (base, arm, shade) = 6 directed part→part flights, plus the
  opening hero→each part (3) = 9 flights if every first click flies; fewer if
  some pairs are allowed to stay on the still. Decide the graph with the user.
- Each flight needs: a 3D frame pair (capture or new shot), two photos
  (start = the still you land on now; end = new photo from the 3D frame +
  `refs/roedflik_main.jpg`), one clip (manual Gemini/Kling route — **costs
  credits; ask before spending**), and the clip's real last frame as the new
  still. One manifest entry per flight; the engine does not change.
- Order matters per the course: every photo from the 3D frame, never from the
  previous photo; every clip 3–4 s, one straight move; the next clip starts
  from the real last frame of the previous one.

## Decisions made in chat 2 (after round four)

- The user complained the photo tint still wasn't perfect, asked why the 3D
  page's tint is perfect, asked why `?real=1` can't be dragged, and floated
  **dropping AI photos/videos entirely and sticking to 3D**. The assistant
  recommended pure 3D (photo tint can never be pixel-perfect because Gemini
  re-rendered the lamp; a photo has no other angle to show; all paths already
  work in 3D for free). **The user chose Hybrid**: keep `?real=1` as the
  documented Lesson 09 experiment, but the main page becomes the product —
  polished 3D website, zero credits.
- Build order agreed (assistant's proposal, user proceeded with it):
  1. **Entry experience** — cinematic glide-in (user's pick): camera glides
     in ~3.2 s to the hero shot on load, title card fades in/out, "drag to
     explore" hint until first touch. **(Done and verified — see Work state.)**
  2. Product panel (name, article 705.827.16, dimensions, price, configurator
     summary, store-page styling).
  3. Polish pass (mobile/touch, resize, console clean), commit only on word.
- The cinematic clip idea survives only as a possible later add-on (one 3–4 s
  intro fly-in video); decided whenever the user wants, no rework either way.
- The all-paths-clips plan (below) is **superseded for the main page** by the
  Hybrid decision — in 3D every path works with no clips. It remains valid
  only if `?real=1` is ever productized.

## Work state — entry experience wired and verified (2026-12-15, chat 3)

Chat 2 died mid-build; chat 3 finished it. Uncommitted in the working tree
on top of `3e457e1`:

- `real.js` — round-four cover-box band fix (complete, verified).
- `entry.js` — complete: `makeEntry({camera, controls, flight, shot})`
  returns `{play}`; straight glide from a pulled-back/higher/wider start
  pose (p0 = t + 1.5·(p1−t), y +0.22 m, fov +6°) to the opening shot via
  `flight.to`, card → hint choreography, never takes the mouse.
- `index.html` — title "RÖDFLIK desk lamp"; `#entry` DOM (card: name,
  subtitle, `705.827.16 · from €52`; hint pill).
- `style.css` — entry styles; `body.entrying .ui` also `pointer-events:
  none` (chat 3) so the hidden interface cannot take the mouse mid-glide.
- `scene.js` — wired: `entry` created after the open-shot setup, played in
  `start()`'s live branch. Exclusions per the contract: `?real=1`,
  `?rec=1`, `?auto=1`, `?clean=1` (chat 3 addition — clean is the
  interface-free capture mode), `?shot=` deep link.
- Chat 3 additions beyond chat 2's code: **input swallow during the glide**
  (capture-phase `click`/`keydown` stopped until landing — without it a
  mid-glide pick would replace the flight, strand its landing promise and
  leave `body.entrying` stuck, hiding the page UI forever); `?clean=1`
  added to the exclusion list and to entry.js's header comment.

Verified (headless Chrome, 1280×800, `probe-entry` throwaway): glide
geometry exact (start `(-0.375, 0.57, 1.35)` fov 38 → mid → hero
`(-0.25, 0.30, 0.90)` fov 32), card fades in/out, hint shows after landing
and leaves on first touch with `#entry` removed after the fade, a click
mid-glide lands cleanly, all four exclusions skip the entry, `check.mjs`
clean, no page errors. Evidence: `docs/entry-1-glide-start.png`,
`docs/entry-2-glide-mid.png`, `docs/entry-3-landed-hint.png`,
`docs/entry-4-after-midglide-click.png`.

**Pushed as `f49d7e4`** (entry experience + round four) when the user said
"push latest". **The bug-7 fix (`choice.js` + README) pushed as `b8d01fb`**
when the user said "push latest" again. Remaining build order: 2. product
panel, 3. polish pass.

## Chat 3 ("Lost chat retrieval", `ses_d8582561…`, Dec 15 21:16 → 22:04)

Finished the lamp: round-four cover-box fix, entry experience, and the
bug-7 fix (click-swap while the finish card is open) — all committed and
pushed (`f49d7e4`, `b8d01fb`); tree clean, synced with `origin/main`. The
user then declared the lamp done and asked to **save the lessons and
techniques for any future product or place**. Chat 3 read all lessons,
`course.md`, `subject.md` and the engine, planned `docs/playbook.md` — and
then **died in a loop**: every attempt to emit the write call hit a 504
GatewayTimeout from the provider after ~60 s of reasoning (8+ retries,
21:52 → 22:03), each time producing only preamble, never the tool call.
The playbook was never written.

## Chat 4 (Dec 15, 22:04 →) — this file's current state

Chat 3's transcript was recovered from the session database and its
interrupted task finished here:

- **`docs/playbook.md` written** — the reusable playbook: engine/subject
  split, the `subject.js` contract, the 6-step build order, the full
  camera set (drag/click/6 px, straight smoothstep flights, entry glide +
  input swallow, click-swap), the choice-engine contract, the test harness
  (`check.mjs` / `?auto=1` / `record.mjs`), a 20-row bug ledger, the
  generalization to places (stadium/cinema, tower, interior,
  neighbourhood from course Lessons 10–13), the photo/clip craft rules,
  and the standing house rules.
- Lamp build is **done and pushed**; working tree clean.
- Remaining agreed build order (from "Decisions" above): 2. product panel,
  3. polish pass — not started.

## Work state — product panel (2026-12-16, chat 4, build order step 2)

- **`panel.js`** (new engine file) — the store page beside the 3D, left
  column: name, sub, article no., price (`from €52` → live total), blurb,
  six spec rows (every line from `subject.md`), and **Your RÖDFLIK** — the
  live configurator summary: swatch + part + finish + delta per chosen
  part, total, and a CONFIRMED tag that a new pick un-stamps.
- **`subject.js`** — new `product` export (the store data; the panel is
  written only against it, so any subject gets a panel).
- **`choice.js`** — new `selection()` + `confirmed()` API; dispatches
  `choice:change` on every selection change (option pick, Confirm).
- **`scene.js`** — creates the panel when `product` and a tree exist;
  `body.panel` retires the title pill (the panel carries name + article).
- **`style.css`** — light store-page styling; the panel is `pointer-events:
  none` (pure information — `elementFromPoint` over it is the canvas) and
  follows every `.ui` rule (hidden in `?clean=1`, during the entry glide,
  while a `?real=1` clip plays). **Fix:** `#choice-final` gained
  `left: auto` — `.ui`'s `left: 16px` over-constrained the box
  (left+right+width) and had pinned the finish card to the **left** edge
  since Lesson 05; it now sits on the right as its `right: 18px` always
  meant, clear of the panel.
- **Verified**: `check.mjs` clean on plain, `?clean=1` and `?real=1`;
  throwaway CDP probe (temp) 19/19 — content, non-blocking, the user path
  (Shade → Charcoal → €56 → Confirm → CONFIRMED → switch to gray-green →
  un-stamped, €52), no page errors. Screenshots: `docs/panel-1-landing.png`,
  `panel-2-configured.png`, `panel-3-confirmed.png`. `tour.mp4`
  re-recorded as the regression baseline.
- **Not committed** (waiting for the word). Next: step 3, the polish pass
  (mobile/touch, resize, console clean) — on hold until the user says go.

## Work state — polish pass (2026-12-16, chat 4, build order step 3)

The user said proceed; the polish pass is done and verified.

- **Touch**: taps work through the existing mouse-event path (compat
  events); the entry hint speaks the visitor's input (`pointer: coarse` →
  "Drag to explore · pinch to zoom"). Verified by touch events through
  CDP: tap Shade → card, tap Charcoal → recolour + summary, Back → panel
  returns.
- **Mobile layout** (≤700 px): the panel is a trimmed bottom sheet (name +
  price + summary only); while the finish card is open — itself a bottom
  sheet on mobile — the panel fades (`#choice-final:not([hidden]) ~
  #product`); Back moves to the top, clear of the sheet.
- **Portrait framing**: the authored close-ups crop on narrow windows (the
  horizontal fov shrinks with the aspect, and the shot targets sit off the
  part's visual mass). Rule now: on wide windows (aspect ≥ 1) clicks fly
  to the authored shot; on narrow ones they frame the part's own bounding
  box from the current view — centred and whole at any aspect, distance
  bound by the *narrower* of the vertical/horizontal half-fovs. The
  fallback shot carries `noFit` so `flight.js`'s aspect pull-back
  (`fitShot`, for open/hero/keys shots) doesn't double-compensate it —
  that double pull was measured at 3.4 m for a 1.3 m framing before the
  fix. `fitShot` itself: pulls narrow aspects back along the shot bearing
  (FIT_ASPECT 1.2, capped 2.6), a no-op at 1.2 and wider, so desktop and
  the 1920×1080 recordings are untouched.
- **Safari**: `-webkit-backdrop-filter` added next to every
  `backdrop-filter`.
- **Resize**: canvas follows the window in both directions (verified
  390×844 ↔ 1280×800); the panel swaps column ↔ sheet by breakpoint.
- **Verified**: polish probe 15/15 (touch path, sheet behaviour, hint,
  resize, no errors); panel probe 19/19 unchanged on desktop; `check.mjs`
  clean on plain, `?clean=1`, `?real=1`, `?free=1`, `?shot=base`;
  `tour.mp4` re-recorded as the baseline. Screenshots:
  `docs/polish-mobile-card.png`, `polish-mobile-panel.png`,
  `polish-mobile-landed.png`, `polish-resized-desktop.png`.
- **Not committed** — the whole product panel + polish round waits on the
  user's word.

## Work state — Cinema rounds landed; course materials committed (2026-12-27, 22:16 +05:00)

### What happened since the polish pass (Dec 16 → Dec 27)

- **Product panel + polish committed and pushed** as `3e9f86a` (build-order
  steps 2 and 3) when the user said "push latest". With that, every item of
  the lamp build order is done and on `origin/main`.
- **Cinema** — the playbook's generalization put into practice: a full
  second subject built in `cinema/` (own engine copy + `subject.js` /
  `subject.md`, a flat 80-seat floor choice), five commits, all pushed to
  `origin/main`:
  - `95ad496` Cinema 1: steps 0-1 — subject spec (published dims + layout
    estimates) and engine scaffold in `cinema/`
  - `e636a1c` Cinema 2: steps 2-3 — room shell, screen, 80 instanced
    recliners, interior look/context, hero establishing shot (critic loop
    24-30/40)
  - `51cf76a` Cinema 3: steps 4-5 — keys 1-6 camera flights, per-seat choice
    gliding to seated eye poses, slow 360° look pane (Re-centre / Opening /
    From screen); product panes and entry text removed
  - `0967d59` Cinema 3: step 6 + feedback round — auto tour (pick seat, sit,
    head-turn, fly home) with onLanded hover refresh; hover seat-info card,
    persistent seat selection with Confirm in the look pane, slowed free
    move-and-drag
  - `18704d0` Cinema 3: seat-pick bugfix round — hover card only while the
    pointer is over the 3D and never for the selected seat; a pick hides the
    card; Confirm now clears the tint **and** the selection; 0.25 m near-pick
    filter + behind-camera guard for the seated pose's 4 cm headrest clip;
    recliner name dropped from seat details; tour pane presses dispatch
    pointerdown. **Verified: seat probe 18/18, tour probe green**,
    screenshots checked. This was HEAD of the lamp repo at the time of this
    update.
- The Dec 16 session ("Recover last chat session") died mid-answer and was
  recovered from the OpenCode server API; its full transcript is archived
  locally as `docs/recovered-chat-2026-12-16.md` (transcripts stay local),
  and the status report it died on was delivered from there.
- Cinema verification probes (`cinema-seat-probe.mjs` 18/18,
  `cinema-tour-probe.mjs`, `cinema-ui-probe.mjs`) live in
  `%TEMP%\opencode\` — regenerable, not in the repo; they run headless
  Chrome via CDP against `http://localhost:8000/cinema/`, so
  `node serve.mjs 8000` must be up first. Open offer, not taken up: move
  them into the repo so temp cleanup can't eat them.

### 2026-12-27 22:16 +05:00 — course materials committed (the user's explicit order)

The user ordered the following committed — an explicit, scoped override of
the "nothing from docs / `course.md` ever pushed" rule:

- `docs/3d-ai-mastery.pdf` — the course PDF (13.5 MB)
- `docs/lesson-01.md` … `docs/lesson-09.md` — the nine lesson write-ups
- `docs/playbook.md` — the reusable playbook (committed as-is; its
  "local-only artifacts … never pushed" line is now stale for these files)
- `course.md` (project root) — the course text extracted from the PDF
- `docs/session-handoff.md` — this file

All were git-ignored (`docs/` and `course.md` in `.gitignore`); the twelve
material files were tracked with `git add -f` as commit `6608e8f`;
`.gitignore` was untouched at that commit and cleaned minutes later (see
the follow-up below). Everything else stays local: the rest of
`docs/` (screenshots, chat archives, recovered transcripts),
`cinema/docs/step-log.md`, `refs/`, `cinema/refs/`, `clips/`, `stills/`,
`*.mp4`, `gemini.key`.

Committed on the user's word at 22:16 +05:00. At **2026-12-27 22:17:56
+05:00** the user confirmed the push and re-declared the one formerly
forbidden file: *"yes, this is the course.md that i forbid about before,
but now i want to push it too"* — an explicit revocation of the ignore's
"never push" note for `course.md` specifically. Both commits (`6608e8f`
and the progress update carrying this note) were pushed to
`origin/main`; the branch is level with the remote.

Follow-up the same evening (**2026-12-27 22:33 +05:00**, on the user's
ok): the stale `.gitignore` entries were cleaned — the `course.md` line
and its now-revoked "never push" comment removed (the file is tracked, so
the line was moot), and the `docs/` comment revised to record the
committed set. Every ignore rule itself is untouched: `docs/` still hides
anything newer added there, and `refs/`, `cinema/refs/`, `clips/`,
`stills/`, `*.mp4`, `gemini.key` are as before.

## Work state — Vehicle (GWM Tank 500): Lesson 12, step 0 in flight (2026-12-29 22:39 +05:00)

### What happened

- After the cinema + pitch video landed, the user asked what the course teaches
  next. Parts 1–2 (Lessons 01–09, the lamp) are done; Part 3 (10–14: buildings /
  interiors / vehicles / places / the checklist) is what remains. The user chose
  **vehicles (Lesson 12)** as the next build.
- **Subject pivot:** first scoped to the iCAUR V27 (icaurglobal.com), which the
  user dropped — *"the icaur already has the 360 panoramic viewer"* — and
  switched to the **GWM Tank 500 HEV**, gwm-pakistan.com/models/tank-500. Note:
  the Tank 500 page *also* has a 360° view, but it is a static **8-angle**
  turntable ("Loading 0/8 views…"), not a live model; flagged to the user, who
  said proceed ("just do what is best").
- The GWM Pakistan page is a **Vite/React SPA** (≈1 KB shell, client-rendered);
  a plain fetch returns nothing. Content was scraped with a **headless-Chrome CDP
  probe** (`%TEMP%\opencode\tank500-probe.mjs` → `tank500-data.json` + a
  screenshot). The iCAUR global site, by contrast, was server-rendered.

### Decisions made (user delegated: "just do what is best")

- **Gesture:** "choose your colour" (Onyx Black / Ivory White, live repaint) as
  the headline; the reward path underneath = enter the cabin → choose your seat →
  confirm a **build sheet** (the Tank's boarding-pass equivalent). Mirrors the
  Lesson 12 plane's class→seat flow.
- **Staging:** clean studio cove for the interactive page; desert at golden hour
  for the hero / pitch video.
- **Price:** show the published Pakistan price (from PKR 20,500,000 ex-factory).

### Published spec (GWM brochures — MY / TH / SA / AU / NZ, all consistent)

- Dimensions **5078 × 1934 × 1905 mm**, wheelbase **2850**, track 1635/1635,
  ground clearance **224 mm**, wading **800 mm**, approach/ramp/departure
  **30° / 22.5° / 24°**, fuel **75 L**, **7 seats (2+3+2)**, luggage 795 L
  (→1489 L folded).
- Powertrain: 2.0L I4 turbo hybrid (VGT, direct injection), 1998 cc; petrol
  180 kW (244 PS) @5500–6000 + 380 Nm @1700–4000; motor 78 kW (106 PS) + 268 Nm;
  **combined 255 kW (346 PS) / 648 Nm**; **9HAT** 9-speed hybrid auto; 0–100
  ≈7.9–8.3 s.
- Drivetrain: **Hi-4T 4×4 with diff locks**; modes 2H/4H/4L + Snow/Mud/Sand/Rock/
  Expert (the Pakistan page lists Sport/Snow/Sand).
- Pakistan-page features: bold chrome-bar grille with centred Tank badge,
  rectangular LED headlights, flared fenders, powered electric side steps, roof
  rails, rear full-size spare, panoramic sunroof, Comfort-Tek leather, front
  massage + ventilated/memory seats, 12.3" cluster + infotainment, Infinity/DTS
  sound, ADAS, downhill assist, off-road cruise, RCTA, 360° camera. Wheels: the
  Pakistan page says **18-inch**, the global brochures say **20-inch 265/50 R20**
  — confirm per trim when building.
- Colours (Pakistan): exterior **Onyx Black, Ivory White**; interior **Beige with
  Blue, Pure Black**. Variants: **HEV** and **PHEV**.

### Reference set — downloaded to `vehicle/refs/tank500/` (git-ignored)

Fetched straight from CloudFront (`djphncgl0uau7.cloudfront.net`), Google
Storage (`havalimages`) and S3 (`haval-website`) — **fetch capability proven**
(no auth, no geo-block, images up to 15 MB):

- `hero.jpeg` (548 KB, front ¾ Onyx Black), `exterior.png` (1.08 MB, front ¾),
  `rear.png` (799 KB, rear + spare), `designed.jpg` (15.1 MB beauty shot — first
  batch was killed mid-transfer leaving a 10.1 MB truncation; re-pulled clean).
- `interior.webp`, `seats.webp`, `infotainment.webp`, `sound.webp`,
  `driving.webp` — the `%2520`-encoded CloudFront URLs work as-is.
- `tank-logo.png` (wordmark).

### Not done (rest of step 0, then step 1)

- **360° turntable frames** (the 8 views): not captured yet — the probe caught
  "Loading 0/8"; a re-run must wait for 8/8 and extract the frame URLs. Bonus
  reference, not a blocker (the static set is enough to begin).
- **`vehicle/subject.md`**: not written yet (every number above is ready for it).
- **Engine scaffold**: `vehicle/` currently holds only the ignored `refs/`. Plan
  is to copy the generic engine from `cinema/` (index.html, scene.js, choice.js,
  flight.js, tour.js, entry.js, panel.js, style.css, check.mjs, record.mjs) plus
  a new subject.js/subject.md, and drop/adapt the cinema-specific look.js,
  real.js, pitch.mjs for now. Then step 1 = the exterior shell.

### Housekeeping / environment

- **Nothing committed.** HEAD is still `2fa0e33`. `vehicle/` is untracked (only
  the ignored `refs/` inside it). `cinema/subject.js` remains modified-uncommitted
  and `cinema/pitch.mjs` untracked from the cinema round — untouched this session.
- Dev server `node serve.mjs 8000` is up in the background (HTTP 200 on
  `/cinema/`); `/vehicle/` will serve once an index.html exists.
- Standing rules unchanged: no commit/push without an explicit order; `refs/`,
  `*.mp4` and everything else in `docs/` (bar the committed course set) stay local.

## Work state — Vehicle: Part 1 (foundation) COMPLETE (2026-12-29 22:53 +05:00)

### The part plan (user: "divide into parts and report back after every part")

The Tank 500 build is divided into six parts; each ends with a report to the
user before the next begins.

- **Part 1 — Foundation** (DONE): `vehicle/subject.md` spec, engine scaffold
  copied from `cinema/`, placeholder massing at real measures, pipeline verified.
- **Part 2 — Exterior shell**: the real Tank 500 body (chrome-bar grille + Tank
  badge, rectangular LEDs, flared fenders, powered side steps, roof rails, rear
  full-size spare, tinted glass, 20" wheels), Onyx Black + Ivory White materials,
  studio cove. Resolves the 18"-vs-20" wheel conflict (default 20").
- **Part 3 — The colour choice**: "choose your colour" gesture, hover-lighting +
  live repaint of the `paintable` meshes, real-spec cards.
- **Part 4 — Interior cabin**: enter the cabin, real-size interior (Comfort-Tek
  seats, 12.3" screens, panoramic roof), Beige-blue / Pure-Black.
- **Part 5 — Seat → build sheet**: choose your seat, confirm → build sheet (the
  boarding-pass equivalent) with the PKR 20,500,000 price.
- **Part 6 — Flights, auto tour + record**: camera keys, smoothstep flights,
  `?auto=1` tour, `tour.mp4`; optional desert-golden-hour pitch.

### What Part 1 produced (`vehicle/`, all untracked)

- **Engine copied verbatim from `cinema/`** (the engine does not change per
  subject — playbook §0): `scene.js`, `flight.js`, `choice.js`, `tour.js`,
  `entry.js`, `look.js`, `real.js`, `panel.js`, `style.css`, `check.mjs`,
  `record.mjs`. Only `check.mjs` / `record.mjs` were edited to repoint the
  served path `/cinema/` → `/vehicle/`.
- **New `vehicle/index.html`** (title "GWM Tank 500 HEV · Dominate Every
  Terrain"; import map three@0.160; the `#entry` hint).
- **New `vehicle/subject.md`** — the full spec: published dims with sources,
  powertrain, colours, features, materials plan, ref list, ESTIMATEs, the
  wheel-size conflict, critic-score table (empty until Part 2).
- **New `vehicle/subject.js`** — a PART 1 PLACEHOLDER massing: lower body +
  dark greenhouse + four wheel cylinders at the published measures
  (5.078 × 1.934 × 1.905, WB 2.850, track 1.635), Onyx Black painted-metal
  placeholder, `look = studio`, shots { hero, front, side, rear }. No grille /
  lights / chrome / glass detail yet — that is Part 2.

### Engine couplings discovered (matters for Parts 2–6)

- `scene.js` named-imports `info, buildSubject, look, context, shots, choices`
  from `subject.js` at **link time**, so `context` and `choices` must be
  exported even while undefined (`export const context = undefined;` etc.);
  scene.js guards each with `if` / `&&`. A missing export is a hard SyntaxError.
- `cinema/tour.js` and `cinema/choice.js` are **cinema-modified** (single-level
  seat-pick + look-pane confirm, no product card). They are inert without a
  `choices()` tree, so Part 1 copies them safely; **Part 3 / Part 6 must
  re-shape them** for the product flow (colour swatches + final card + build
  sheet). The generic product-configurator behaviour lives in the repo-root
  (lamp) `choice.js` / `tour.js` / `panel.js` if a cleaner base is wanted.
- `look.js` (360° head-turn pane) and `real.js` (`?real=1` photo layer, cinema
  clip manifest) are copied verbatim and inert; `real.js`'s manifest is cinema's
  and must be replaced when the real layer is ever built. `panel.js` is copied
  but **not imported** by scene.js (dead in cinema) — available for the Part 5
  build sheet.
- Headless-Chrome `--screenshot` **requires an explicit `--user-data-dir`** in
  this environment (the default profile is locked by the running server's
  Chrome); without it the PNG is never written.

### Part 1 verification (all green)

- `node vehicle/check.mjs` → `shots: hero, front, side, rear`;
  `subject ready: GWM Tank 500 HEV, 1.934 x 1.880 x 5.078 m (W x H x D)`;
  part sizes body 1.934×0.780×5.078, cabin 1.700×0.800×2.800, wheels
  1.920×0.740×3.590; `scene ready`; **no page errors**. Width/length match the
  published 1,934 / 5,078 mm exactly; height 1.880 vs 1.905 target (roof rails
  arrive in Part 2).
- Hero + side screenshots (`docs/vehicle-p1-hero.png`, `docs/vehicle-p1-side.png`,
  git-ignored) show the Onyx-Black massing on the studio floor with soft
  shadows — a recognisable placeholder, not yet a car.
- Plain load (entry glide-in) and `?shot=` deep links both load clean.

### Housekeeping / environment

- **Nothing committed.** HEAD is still `2fa0e33`. `vehicle/` is untracked (the
  `refs/` inside it stays git-ignored via the `refs/` rule). `cinema/subject.js`
  remains modified-uncommitted and `cinema/pitch.mjs` untracked from the cinema
  round — untouched. `docs/session-handoff.md` is the only tracked file touched
  (this entry).
- Dev server `node serve.mjs 8000` is up (serves the repo root; `/vehicle/`
  resolves). Standing rules unchanged: no commit/push without an explicit
  order; `refs/`, `*.mp4`, and everything newer in `docs/` stay local.
- The 8-angle 360° turntable frames remain uncaptured (bonus reference, not a
  blocker); the static ref set in `vehicle/refs/tank500/` is enough to build.

## Work state — Vehicle: Part 2 (exterior shell) IN PROGRESS, paused (2026-12-29 23:10 +05:00) — SUPERSEDED by the completion entry below

User said **stop** mid-build. The file was brought back to a clean, working
state first (it had a transient SyntaxError from two duplicate `const`
declarations during the refactor — fixed and verified before pausing). **Part 2
is NOT complete**; this records exactly where it stands so the next session can
resume without re-deriving anything.

### What Part 2 has produced so far (all in `vehicle/subject.js`, uncommitted)

- **The real shell, not a massing.** Replaced the Part 1 placeholder with the
  Tank 500 body built from `refs/tank500/` (hero / exterior / rear):
  - **Front:** chrome surround + 5 horizontal chrome bars, centred Tank badge
    (chrome shield + dark centre), rectangular LED headlamps (dark housing +
    emissive LED block + chrome brow), body-colour bumper + dark lower intake +
    silver skid plate + fog lamps.
  - **Rear:** full-size spare (rubber + body-colour cover + chrome ring +
    "GWM TANK" badge strip) mounted ON the tailgate face, vertical LED tail
    lamps + chrome surrounds, connecting chrome strip, rear bumper + silver
    skid + dual chrome exhaust tips.
  - **Sides:** flared fenders, powered side steps (silver board + dark
    underside), chrome door handles, body-colour mirrors, tinted glasshouse,
    body-colour roof + panoramic sunroof inset, brushed-silver roof rails.
- **Wheels fixed (the big visual win).** They were solid black cylinders whose
  flat faces hid the rims ("flat black discs"). Rebuilt as proper rings: open
  tread band + two sidewall annuli + a recessed alloy barrel, face plate, 10
  spokes and hub cap that read from the side. 20″ alloy / 265/50 R20
  (rim ø 0.508, tyre ø 0.773) at the published track 1.635 (centre-to-centre),
  outer faces inboard of the flares.
- **Greenhouse widened** (cabW 1.72 → 1.84, near-flush with the body) and the
  two protruding raked windscreen/rear-glass panes **removed** — they stuck out
  past the body like fins on a boxy massing. The glasshouse volume IS the
  glass, framed by the pillars + roof.
- **Body re-laid-out lengthwise.** The body box now **ends at the tailgate face
  (`REAR = -2.32`)** instead of running the full 5.078 m — previously the spare
  / tailgate / lamps were *buried inside* the full-length body box (invisible).
  The spare now mounts on the face and protrudes to the published tail
  (`TAIL = -2.539`), so it is visible and the overall length is exact.
- **Paint system ready for Part 3.** Every painted panel shares ONE material
  instance (`mat.paint`, Onyx Black `#121316`, 0.38/0.30) and is tagged
  `userData.paintable`. Chrome / glass / tyre / alloy / trim / plastic / head /
  tail are separate and never repainted. Ivory White is the other choice.
- **Studio cove `context()`.** Light cyclorama (curved backdrop) + soft glossy
  floor + two cool fill points; sets subject `envMapIntensity = 0.5`. Exports
  `context`; `choices` still `undefined` (Part 3).
- **Dimensions now exact:** `check.mjs` reports
  **`1.934 x 1.905 x 5.078 m (W x H x D)`** — the published measures, no page
  errors. (Got there by pulling the hood / grille recess / chrome brow in from
  overshooting the front by 1–2 cm.)

### Helpers staged but NOT yet applied (next step)

Two geometry helpers were added for the greenhouse **tumblehome** and are
currently **unused** (harmless, no errors):
- `taperedBox(wBot, wTop, h, d, m)` — a box whose top face is narrower in X
  (linear taper in Y).
- `leaningPillar(w, h, d, lean, m)` — a pillar sheared inward as it rises, to
  follow the tumblehome.

### What Part 2 still needs to finish (resume here)

1. **Apply the tumblehome** — make the glasshouse a `taperedBox` (≈1.84 bottom
   → ≈1.66 top) and the pillars `leaningPillar`s that follow it, roof + rails
   narrowed to match. **This is the main remaining fix:** right now the
   greenhouse is a uniform dark box, which is what still makes the side view
   read "pickup / window-band" rather than Tank 500.
2. **Taller tailgate + raised spare** — the spare currently sits low
   (centre y = 0.78) on the lower body and pokes ~0.14 m above the beltline.
   The real Tank's spare is centred high on a full-height tailgate. Add a
   body-colour tailgate-upper panel (belt → roof) at the tail and raise the
   spare to ≈ y 1.2.
3. **Close the rear-deck gap** — the roof/glasshouse ends at z ≈ -1.90 but the
   tailgate structure is at ≈ -2.3, leaving an open slot above the belt between
   them (visible from high/rear angles). Extend the roof or add a rear deck.
4. **Critic loop** — re-shoot hero/side/front/rear, compare against
   `refs/tank500/`, refine proportions; then fill the `subject.md` §8 critic
   table and mark Part 2 COMPLETE.

### Verification + housekeeping

- `node vehicle/check.mjs` → green: `subject ready … 1.934 x 1.905 x 5.078 m`,
  `scene ready`, no page errors. Parts: body 1.934×0.750×4.859, glasshouse
  1.840×0.810×2.950, wheels 1.912×0.772×3.622, spare 0.772×0.772×0.219.
- Frames captured to `docs/vehicle-p2-{hero,side,front,rear}.png` (git-ignored)
  via `vehicle/shot.ps1` (headless Chrome `--screenshot`, explicit
  `--user-data-dir`, `--virtual-time-budget=6000`, `?shot=…&clean=1`).
- New untracked helper scripts: `vehicle/probe.mjs` (bounds prober) and
  `vehicle/shot.ps1` (frame capture). Both are dev-only, like `check.mjs`.
- **Nothing committed.** HEAD is still `2fa0e33`. `vehicle/` untracked (its
  `refs/` stays git-ignored). `cinema/subject.js` + `cinema/pitch.mjs`
  leftovers untouched. `docs/session-handoff.md` is the only tracked file
  touched (this entry).
- Dev server `node serve.mjs 8000` is up; `/vehicle/` resolves. Standing rules
  unchanged: no commit/push without an explicit order.

## Work state — Vehicle: Part 2 (exterior shell) COMPLETE (2026-12-29 23:18 +05:00)

Resumed on user's "continue". Every remaining Part 2 item landed in
`vehicle/subject.js` and three critic rounds were run and scored in
`vehicle/subject.md` §8. The paused entry above is kept for history.

### Changed since the pause

- **Tumblehome applied:** glasshouse `taperedBox(1.84 → 1.66)`, A/B/C/D
  pillars `leaningPillar`s (0.09 inboard per side), roof 1.68 wide, rails at
  ±0.69, sunroof 1.30. Glasshouse extended back to `CAB_REAR = -2.20` so the
  glass runs to the tailgate and the rear-deck gap is closed.
- **Windscreen rake:** `RAKE = 0.18` — glasshouse top-front corners and A-
  pillar tops sheared back; mirrors moved onto the raked plane.
- **Front pocket:** body core now stops at `FRONT - 0.12` so the grille
  recess / chrome frame / 5 bars / badge, LED housings (with LED blocks proud
  of the housing), bumper + recessed intake + fogs + skid form the front face
  in a pocket — previously ALL of it was buried behind the solid body face.
- **Side skins with wheel arches:** body = core (1.70 wide) + two thin skins
  (±0.887…±0.967) with 0.95-long arch openings at each axle + dark liners +
  body-colour brow lips; the old solid flare slabs are gone. Tyres now show
  through the arches instead of peeking from under a slab.
- **Tailgate + spare:** tapered lower panel belt → 1.50 (rear glass shows above
  it, spare overlaps the glass band exactly as in rear.png); spare raised to
  `SPARE_Y = 1.20`; badge strip + split chrome side strips at 1.32; tail lamps
  at 1.02; plate holder left of the spare + "500" badge right. Spare z-stack
  pushed 5 mm out and badge pulled back so depth stays exactly 5.078.
- **Chrome beltline trim** along the bottom of the side glass (hero.jpeg).

### Verification

- `node vehicle/check.mjs` → green: `1.934 x 1.905 x 5.078 m (W x H x D)`, no
  page errors. Parts: core 1.700×0.750×4.739, glasshouse 1.840×0.810×3.200,
  roof 1.680×0.070×3.100, tailgate 1.840×0.450×0.170, spare 0.772×0.772×0.214.
- Frames `docs/vehicle-p2-{hero,side,front,rear}.png` re-captured after each
  critic round (git-ignored, `vehicle/shot.ps1`).
- Critic verdict (§8): final 14/20; shell accepted at stylised massing+detail
  level — remaining delta vs refs is staging (studio cove vs desert light) +
  micro-trim, not shell.

### Housekeeping

- Nothing committed. HEAD `2fa0e33`. `vehicle/` untracked (refs git-ignored);
  the only tracked file touched is `docs/session-handoff.md`. Cinema leftovers
  (`cinema/subject.js` mod, `cinema/pitch.mjs` untracked) untouched.
- **Next: Part 3 — colour choice.** `choices()` is still `undefined` in
  `vehicle/subject.js`; the engine's `choice.js`/`panel.js` are linked but
  inert until the tree lands. Paint system is ready (one shared `mat.paint` +
  `userData.paintable` tags; Onyx Black default, Ivory White second).

## Work state — Vehicle: Part 3 (colour choice) COMPLETE (2026-12-30 00:03 +05:00)

Resumed on the user's "continue". The gesture landed and is verified through
the real ui path. `vehicle/subject.js` and `vehicle/choice.js` changed;
nothing committed (HEAD `2fa0e33`).

### What landed

- **`choices()` tree in `vehicle/subject.js`** (replaces `export const
  choices = undefined`): `{ name: 'Tank 500 HEV', currency: 'PKR', levels:
  ['colour'], start: shots.hero, base: 20500000 }` with ONE item **"Body"**
  (details "Live repaint — two finishes", price 20500000 so the final card
  totals from the car, shot hero) whose targets are every mesh tagged
  `userData.paintable` (27 panels), and two options — Onyx Black `#121316`,
  Ivory White `#e8e4da`, both price 0 — sharing one `apply()` that repaints
  every tagged panel. Chrome / glass / rubber / alloy / trim are never
  targeted.
- **choice.js reshapes** (the "Parts 3/6 must re-shape them" flag from the
  cinema copy): (1) an item owning >3 meshes lights at emissive 0.16 per mesh
  instead of 0.45 — 27 panels at 0.45 would be a beacon on every hover;
  (2) a zero-price option button reads "· Included", never "· PKR0".
- **Material note:** `makeChoice` clones each targeted mesh's material at
  init, so the repaint writes each clone's colour. The single shared
  `mat.paint` remains the tagging source of truth; nothing else changed.
- **New `vehicle/probe-choice.mjs`** — CDP probe driving the real ui path:
  aim point confirmed by `choice.pickAt` → synthetic hover (27/27 panels
  lit at 0.16) → click (final card: title "Choose your colour", two
  "Included" options) → Ivory click (all panels `e8e4da`) →
  `Page.captureScreenshot` → `docs/vehicle-p3-ivory.png` → Onyx click
  (back to `121316`). **All green.** Probe bug fixed en route: `send()`
  resolves with the whole CDP message, so the image is at
  `shot.result.data`.

### Verification

- `node vehicle/check.mjs` (plain load, entry glide + tree together): green,
  `choice ready: colour, 3 items, 0 taken`, no page errors, dims still
  1.934 × 1.905 × 5.078 m.
- Ivory frame eyeballed: every painted panel ivory, chrome grille / tinted
  glass / tyres / alloys untouched, no leftover hover sheen after the swatch
  pick.

### Next

- **Part 4 — interior cabin.** Refs in `vehicle/refs/tank500/`:
  interior.webp, seats.webp, infotainment.webp, sound.webp. The reward path
  (enter cabin → choose seat → build sheet) hangs off this part and Part 5;
  `panel.js` is still unimported until Part 5.

## Work state — Vehicle: Part 4 (interior cabin) COMPLETE (2026-12-30 00:27 +05:00)

Resumed on the user's "continue". The full cabin is built and verified.
`vehicle/subject.js` changed; nothing committed (HEAD `2fa0e33`).

### What landed

- **Section 10 in `vehicle/subject.js`** — the interior, built from the four
  refs (`interior.webp`, `seats.webp`, `infotainment.webp`, `sound.webp`):
  - **Materials** (`im` object): navy leather `#1e2d4a`, cream perforated
    `#e8dfc8`, grey-brown wood `#7a6f62`, piano-black `#0d0d0f`, brushed
    alloy, dark carpet, cream headliner, emissive screen `#1a3050`, teal
    ambient LED `#18d4c8`, interior chrome. None are paintable.
  - **Floor** at `SILL + 0.02` (0.32 m): carpet slab full cabin length +
    rear cargo mat.
  - **Headliner**: cream slab below the roof panel.
  - **Dashboard**: navy upper + wood trim strip + cream lower + glovebox
    inset; instrument cluster binnacle with emissive screen (driver side,
    RHD at `-X`); floating 12.3" centre screen on a stand; centre vents;
    analog clock; piano-key button row; teal ambient LED strip.
  - **Steering wheel** (RHD): torus rim (navy), 3 alloy spokes, alloy hub
    + chrome Tank badge, tilted column.
  - **Centre console**: cream body + piano-black top, gear selector,
    rotary dial, cup-holder rims, armrest pad.
  - **Front seats** (×2): navy base + cream perforated insert + side
    bolsters + tilted backrest + headrest + alloy rails.
  - **Rear bench**: full-width navy + cream insert + tilted backrest +
    three headrests + rails.
  - **Door cards** (×2 front + ×2 rear): navy upper + wood armrest + cream
    lower + alloy speaker grille + chrome door pull + window switch panel
    + teal ambient strip. Quarter trim behind rear doors.
  - **Rear cargo**: cream side panels + bulkhead + rubber mat.
  - **Rear climate panel** (from `seats.webp`): piano-black face + two
    alloy dials + USB-C/12V outlet strip on the console's back.
  - **Rearview mirror** + **two sun visors**.
  - **Cabin light**: one warm PointLight `#ffe8c8` intensity 1.8, range
    3.5 m, `castShadow = false` (overrides the global shadow traverse).
  - **Pillar interior trim**: cream lean-pillar liners inside every A/B/C/D
    pillar (same lean + rake as the exterior pillars) so the interior sees
    cream, not body-colour paint.
- **`shots.cabin`** added: `{ pos: [0, 1.42, -1.10], target: [0, 1.05, 0.60], fov: 52 }` — from the rear seat looking forward.
- **`parts.interior`** registered — `check.mjs` prints `part interior: 1.720 × 1.530 × 3.614 m`.
- **New `vehicle/probe-cabin.mjs`** — asserts: camera inside cabin, 117
  interior meshes, none paintable, cabin light present + no shadow, captures
  `docs/vehicle-p4-cabin.png`. **All green.**
- **New `vehicle/probe-cabin-wide.mjs`** — captures a wider interior angle
  (`docs/vehicle-p4-wide.png`) from the passenger door.

### Verification

- `node vehicle/check.mjs`: green, `shots: hero, front, side, rear, cabin`,
  no page errors, dims still 1.934 × 1.905 × 5.078 m.
- `node vehicle/probe-choice.mjs`: all green (Part 3 colour choice unbroken
  by the interior).
- `node vehicle/probe-cabin.mjs`: all green (5/5 PASS).
- Exterior shots re-captured (`docs/vehicle-p2-*.png`): normal file sizes,
  interior fully contained inside the glasshouse, no leak.

### Next

- **Part 5 — seat → build sheet.** Wire `panel.js` (product panel beside
  the 3D), reshape `choice.js`/`tour.js` seat semantics if needed. The
  reward path: enter cabin → choose seat → confirm → build sheet.
  `panel.js` is still unimported until this part.

## Work state — Vehicle: Part 5 (seat → build sheet) COMPLETE (2026-12-30 00:40 +05:00)

The reward path is live: enter the cabin → choose your seat → confirm →
**build sheet**. `vehicle/` changed; nothing committed (HEAD `2fa0e33`).

### What landed

- **`subject.js`**
  - `export const product` — the panel's identity: name, `short: 'Tank 500'`,
    sub, article, blurb, `empty` hint ("Click the paintwork to choose a
    colour · click the glass to step inside"), six published spec rows.
  - **Three seat shots**: `seatDriver` / `seatPassenger` (from the opposite
    rear corner, framing each front bucket) and `seatRear` (from the front
    footwells looking back over the console). 8 shots total.
  - **Seats became tagged groups** (Part 5): `ibox` grew a `parent`
    parameter; sections 10f/10g build each seat into `seat-driver`,
    `seat-passenger`, `seat-rear` groups tagged `userData.seat`. World
    coordinates unchanged (groups sit at the origin); 117 interior meshes,
    still none paintable.
  - **`choices()` is two levels** (`['colour', 'seat']`): level 0 keeps the
    shipped Body/colour gesture and adds **Cabin** — targeted at
    `parts.glasshouse` (from outside, the glass is the door in), shot
    `shots.cabin`, children = the three seats. Seat items carry a navy
    `swatch` for the sheet row; no options, no price — the seat is part of
    the published trim, never an upsell.
- **`choice.js`** (the reshaping the handoff allowed):
  - `confirmSelection` now RECORDS the seat (`confirmedSeat`) and opens the
    **build sheet** (`openSheet`) in the same card: path line, one row per
    chosen finish + the seat, the total, CONFIRMED stamp, Choose another /
    Done. `confirmed = true` (the sheet is a confirmed build).
  - A fresh pick closes a stale sheet (the recorded build stays in the
    panel until replaced). `closeFinal` clears the sheet flag.
  - `selection()` includes the confirmed seat row ("Seat · Driver seat ·
    incl."). Totals are grouped thousands everywhere ("PKR 20,500,000").
- **`panel.js`** imported at last (`scene.js`): money format, `product.short`
  and `product.empty` hooks. The panel mirrors the live selection + total
  + CONFIRMED through the existing `choice:change` event.
- **`style.css`**: `#choice-final .sheet-row` / `.total` styles for the sheet.
- **New `vehicle/probe-seat.mjs`** — 18 assertions, all green: Body + Cabin
  at level 0; Cabin pickable from the hero shot; click descends to the three
  seats; Driver seat pickable + selectable; look pane reads "Confirm Driver
  seat"; Confirm opens the sheet (card text, rows, total PKR 20,500,000,
  panel rows + CONFIRMED); Rear bench confirmed from its own shot; no page
  errors. Frame: `docs/vehicle-p5-sheet.png`; seat poses captured by the new
  `vehicle/shot5.ps1` → `docs/vehicle-p5-seatDriver|seatPassenger|seatRear.png`.

### Verification

- `node vehicle/check.mjs`: green — `choice ready: colour, seat, 7 items`,
  8 shots, dims still 1.934 × 1.905 × 5.078 m, no errors.
- `node vehicle/probe-seat.mjs`: 18/18 PASS.
- `node vehicle/probe-choice.mjs`: all green (the colour gesture is untouched).
- `node vehicle/probe-cabin.mjs`: all green (117 interior meshes, light ok).
- Throwaway smoke (`%TEMP%\opencode\smoke-auto.mjs`): `?auto=1` runs the old
  cinema tour to completion on the new tree (9.1 s, no errors) — its story
  is rewritten in Part 6.

### Next

- ~~Part 6 — flights, auto tour + record~~ — **DONE, see below.**

## Work state — Vehicle: Part 6 (flights, auto tour + record) COMPLETE (2026-12-30 00:47 +05:00)

The course is complete: the page tells the Tank's real story by itself, and
`vehicle/tour.mp4` is the record of it. `vehicle/` changed; nothing
committed (HEAD `2fa0e33`).

### What landed

- **`vehicle/tour.js` rewritten — the vehicle edition.** The beats, in
  order: hero **push-in** (one straight 2.4 s smoothstep flight — the shot
  breathes) → the drawn cursor finds **Body** through the choice's own
  `pickPoint` and clicks it (finish card opens) → **Ivory White** picked
  (`optionButtons()`), the whole body repaints live → the card's
  **Confirm** stamps it CONFIRMED, "Choose another" closes it → **Cabin**
  clicked (the glass is the door in): fly inside, descend to the three
  seats → **Driver seat** picked: camera glides to its framing, look pane
  offers "Confirm Driver seat" → **Confirm**: the **build sheet** opens
  (rows, total, stamp) and breathes 1.8 s → **Done**, **← Back** (the title
  returns to "Choose your colour"), **Opening**: fly home, 2.4 s breathe
  out. It reads only the choice's picking API (`itemsAtLevel`, `pickPoint`,
  `optionButtons`, `confirmButton`), every move is a straight smoothstep
  flight, every wait a clock wait, and every beat is logged with its clock
  time (`tour beat: … @ Xs`) — that log is the timeline for any overlay
  pass. The cinema edition's synthetic-cursor machinery (drawn dot,
  `clickCanvas` / `clickEl`, pointerId 7, `setPointerCapture` stubs) carried
  over unchanged; the head-turn pad is gone — the seat shots already frame
  the story.
- **`vehicle/probe-tour.mjs` (new)** — the real-clock verifier (~30 s):
  the tour completes; the build ends confirmed with the right rows
  (`Body: Ivory White`, `Seat: Driver seat`), the right total
  (PKR 20,500,000), the body really repainted (`#e8e4da`), back at level 0,
  no page errors. **7/7 PASS.**
- **`vehicle/overlay-tour.mjs` (new)** — the phase-2 drawtext pass
  (escaping proven byte-for-byte in `cinema/pitch.mjs`, ffmpeg 8.1.2):
  title card 0.5–4.6 s ("GWM TANK 500 HEV" / "Dominate every terrain ·
  built in pure 3D") on the push-in; price card 21.3–23.35 s ("FROM PKR
  20,500,000" / "Tank 500 HEV · choose your colour · choose your seat") on
  the final hero breathe; fade in 0.6 / out 0.7.
- **`vehicle/tour.mp4`** — `node vehicle/record.mjs tour.mp4`: 561 frames,
  23.4 s, 1920×1080 @ 24 fps, h264 yuv420p bt709, faststart. The overlay
  pass replaces it in place and keeps the raw as `vehicle/tour-raw.mp4`
  (both `*.mp4`, git-ignored, regenerable). Keyframes for eyeballing:
  `docs/tour-f1…f7*.png` + `docs/tour-c1-title.png` / `tour-c2-price.png`.

### Verification

- `node vehicle/check.mjs`: green after the rewrite.
- `node vehicle/probe-tour.mjs`: 7/7 PASS (beats, build state, repaint,
  no errors).
- `probe-choice.mjs`, `probe-cabin.mjs`, `probe-seat.mjs`: re-run after the
  rewrite — all green (the tour touches none of their contracts).
- `ffprobe`: h264 1920×1080, 24/1 fps, 23.375 s, 4.5 MB raw → 3.9 MB
  carded. Nine extracted frames (300–450 KB each, none blank) eyeballed in
  the Review pane.

### Next

- **Housekeeping only on the user's explicit order**: commit
  `cinema/pitch.mjs` + the `cinema/subject.js` tweak + all of `vehicle/`
  (its `refs/` stays ignored), push.
- Optional, if ever wanted: **desert-golden-hour staging** for a pitch film
  (`subject.md` §0) and the `?real=1` photo layer (documented experiment,
  zero credits unless the user generates clips manually). The website
  itself is done — all six parts shipped.

## Work state — Vehicle: the realism pass R1–R7 (2026-12-30 15:10 +05:00)

After Part 6 shipped, the user asked for a **realism pass judged part by part
against the real car** — angle-matched comparisons, a report after every part,
the user controlling the pacing (go/stop). Seven rounds ran; all of it lives
in `vehicle/` (untracked) + `vehicle/subject.md`. The shell was formally
accepted at **"stylised massing + detail level"** through R1–R6
(`subject.md` §8) — the remaining massing deltas are documented, not chased
(R7's decision, below).

- **R1 — refs + harness.** The GWM 360° turntable frames were captured
  (8 angles, `vehicle/refs/tank500/angles/`) and `vehicle/compare.mjs` builds
  10 side-by-sides (real | mine) into `docs/compare/`. Angle mapping: the GWM
  viewer's 0° is the rear, so `a = (180 − G) mod 360`; axis truth: the car
  faces +Z, its own right is −X (RHD driver correct at −X).
- **R2 — materials + lighting.** Every material carries its own
  `envMapIntensity` via `userData.envTuned`; the engine presets and the cove
  skip tuned materials so the subject's authored response survives every
  staging. Verified against the refs angle by angle.
- **R3 — wheels.** The tyre is a `LatheGeometry` revolve (sidewall bulge +
  tread), `mat.tyre` stays `THREE.DoubleSide`; rims/spokes/hub read from the
  side at every angle.
- **R4 — body surfaces.** The flares define the published width (±0.967);
  the side skins sit inboard (±0.860…±0.940); door shut-lines at
  CUT_A 0.80 / CUT_B −0.31 / CUT_C −1.22; the hood/door creases are extruded
  wedge folds, not decals.
- **R5 — micro-details.** Glass re-toned near-black (env 0.6, roughness
  0.12, opacity 0.93); the exhaust tips hidden; handles body-colour; the
  spare plain body-colour (no ring/badge clutter).
- **R6 — the interior colour option (the big one).** A **Trim** item joined
  the choice tree (level 1, `['colour', 'seat & trim']`): **Beige with Blue /
  Pure Black**, both included. Every interior leather/trim surface carries
  `userData.intRole` (upper / insert / carpet / headliner / wood);
  `repaintTrim` repaints by role live, metal and tech accents never change.
  The build sheet and product panel grew the Trim row. `choice.js` fixes
  landed with it: only reward-path **leaves** are selectable (an options or
  children item can never "Confirm" as a seat), and the card heading reads
  the item's own level. Two geometry fixes came out of the cabin shots:
  the **core split** (the old solid core's top face was burying the entire
  interior — the body core is now split around the cabin, exterior
  byte-identical) and the **pillar liners** (thin z-facing panels standing on
  each pillar's cabin-side face, leaning/raking with it). R6 close-out added
  the **firewall liner** (satin-black panel at z 1.38…1.40 so the footwell
  never shows body colour) and **dynamic seat swatch/details getters** (the
  seat rows read the live trim — a Pure Black cabin no longer shows a navy
  swatch).
- **R7 — final critic pass + tour re-record.** The side/quarter composites
  confirm the two known massing deltas (the greenhouse reads as a cap on a
  tall body slab; the rear glass is a flat slab vs the real wrap-around).
  **Decision: do NOT re-mass** — the shell was accepted at its level through
  six rounds, the changes cascade into roof/hood/pillars/liners/interior with
  no probe coverage; documented as known deltas instead. The real R7 work:
  - **Trim beat in `tour.js`** — the tour now opens the Trim card, picks Pure
    Black (the cabin repaints live on camera), confirms it, and moves on;
    `probe-tour.mjs` asserts the Trim row + the cabin `#131316`.
  - **The tour re-recorded**: 714 frames, **29.75 s**, 1920×1080 @ 24. The
    old shipped cut predates the core fix — its cabin beats showed the buried
    slab. Beat log (rec clock): hero 2.62, body card 5.46, ivory 6.88,
    confirmed 8.17, inside+trim 11.87, trim card 14.58, black 16.17, trim
    confirmed 17.46, seat 21.00, sheet 23.54, home 29.75.
  - **`record.mjs` path fix** — the output now resolves against the script's
    folder, not the shell's cwd (a relative `tour.mp4` had landed at the repo
    root once; the stray was removed).
  - **A real bug the re-record caught on tape**: Confirm clears the seat's
    orange selection tint, but the seat-framing flight was still in the air —
    when it landed, `updateHover` ran under the resting cursor and re-lit the
    **confirmed** seat in orange beneath the open build sheet. Fix in
    `choice.js`: the confirmed seat is excluded from hover lighting (`lit`
    now checks `confirmedSeat`); clicking it still selects and re-lights.
    `probe-seat.mjs` grew the regression assertion (hover the confirmed seat
    → its emissive stays black; the pickAt check proves the ray really
    landed on it). The tour was re-recorded **after** the fix — the sheet
    moment now shows a black seat.
  - **`overlay-tour.mjs` recalibrated** for the new duration: DUR 29.75,
    title card stays on the opening push-in (0.5–4.6), price card moves to
    the final hero breathe (27.4–29.6). The carded `vehicle/tour.mp4` is
    verified: 714 frames / 29.75 s, both cards read correctly on extracted
    frames, raw kept as `vehicle/tour-raw.mp4`.

### Verification (all green, 2026-12-30)

- `check.mjs`, `probe-choice`, `probe-cabin`, `probe-seat` (now with the
  hover-glow regression assertion), `probe-tour` (Trim row + `#131316`):
  **all pass**.
- `compare.mjs` re-run: 10 composites regenerated, exterior stable through
  R6/R7 (every change since R5 is interior or interaction).
- Frames eyeballed: the trim beat (card open, cabin black, panel rows), the
  build sheet (Body Ivory White | Trim Pure Black | Seat Driver seat,
  CONFIRMED, black seat, hover card "Black leather · black insert · RHD"),
  both overlay cards.

### Housekeeping

- **Nothing committed.** HEAD `2fa0e33`. `vehicle/` untracked (its `refs/`
  stays git-ignored); `cinema/subject.js` modified + `cinema/pitch.mjs`
  untracked from the cinema round; `docs/session-handoff.md` is the only
  tracked file touched. `cinema/pitch.mp4` is **approved** — never re-render
  or touch its source without an explicit request.
- `vehicle/tour.mp4` (carded) + `vehicle/tour-raw.mp4` are git-ignored and
  regenerable (`node vehicle/record.mjs tour.mp4` then
  `node vehicle/overlay-tour.mjs`). The old shipped tour is backed up at
  `%TEMP%\opencode\tour-shipped-backup.mp4`.
- Housekeeping (commit/push) only on the user's explicit order.

## Work state — Vehicle: Parts A + B COMPLETE, then THE PIVOT to a licensed GLB (2026-12-30)

> The full active plan lives in **`docs/vehicle-rebuild-plan.md`** — read it
> first. This entry is the compact handoff record.

**Part A (the car) — COMPLETE, then superseded.** Lofted curved tub,
continuous glass band with chrome loop (hidden B/C pillars), seated headlamps
+ lowered grille bars, flat hood, 20-spoke turbine wheels, cream-liner seam
fixed. All four probes green. But the user judged it "still almost that
boxy thing" — and asked the right question: the lamp/recliner replicas were
perfect, why not this? Honest answer (recorded in the plan doc §3 "The
ceiling"): those objects ARE primitives (revolutions, rounded boxes) so
parametric code renders them natively; a car body is a freeform swept
surface that cross-section code cannot reach — no character lines/shutlines,
20-point sections, a tapered-box greenhouse, and the uncanny valley on a
familiar vehicle. The loft was us fighting the medium. **Do not retry the
hand-built realism push.**

**Part B (the page) — COMPLETE.** The page is now an iCAUR-style viewer:
full-bleed orbit viewport + bottom-centre swatch bar (`choice.js` rewritten,
~120 lines): 2 exterior + 2 interior round swatches, name label, car/seat
toggle flying `tree.start` ↔ `tree.inside`. Detail card (`panel.js`), buying
flow, hover picker, `?real=1` (`real.js`): all unwired, files kept on disk.
`choices()` reshaped to two flat `group`+`options` items. Tour rewritten
(17.7 s: push-in → Ivory → cabin → Pure Black → home). Probes rewritten —
`probe-choice`/`probe-seat`/`probe-tour` (+ unchanged `probe-cabin`) **all
green**. Entry hint moved above the bar (`bottom: 118px`). Captures:
`docs/vehicle-viewer-{exterior,interior}.png`.

**THE PIVOT (user's call, Dec 30).** Replace the hand-built model with a
licensed third-party asset — exactly what iCAUR's own viewer does. The user
supplied **`vehicle/assets/tank_500_great_wall_motors.glb`** (225 MB,
Sketchfab, **CC-BY-4.0** — author panderlaike_design; attribution REQUIRED on
the page; user confirmed allowed). Inspected (full dossier in the plan doc
§8): 158 meshes / 290 nodes / 14 materials / ~6.62M tris / 0 skins /
0 animations; body paint material is **`Craska`** (ships dark slate ≈ #333A45
— the "#030406" was a linear-floats-as-hex misread, corrected in D1; Onyx
#121316 is written once at load); glass `Steklo`/`Steklo_zad` baked
translucent; root
node carries a Y-up→Z-up matrix and 57 nodes have transforms — normalize by
world bbox to the published 5.078 × 1.934 × 1.905 m at load. **Exterior
only — no interior; the interior axis is ON HOLD per the user.**

**Part D (planned, awaiting the user's go)** — in the plan doc §4:
GLTFLoader + normalization → repaint rewired to `Craska` → bar goes
exterior-only (seat toggle + interior swatches out, cabin beats out of the
tour) → CC-BY credit line → probes adapted → then Part C (re-verify vs refs,
now meaningful). Hand-built `subject.js` stays on disk, unwired (delete only
on explicit order). The GLB is git-ignored (`*.glb`) — never commit the
236 MB binary.

> **D1 COMPLETE (2026-12-30):** the GLB is the scene's subject — `glb.js`
> (uniform scale anchored to the published height, seated, tagged, Onyx
> written once at load because the asset ships in dark slate, not black) +
> `studio.js` (the cove, carved out of subject.js) + exterior-only bar +
> `probe-glb`/adapted probes, all green; captures `docs/vehicle-glb-*.png`.
> Sub-part checklist + dossier corrections: plan doc §4/§8.
>
> **D2 COMPLETE (2026-12-30):** `tuneMaterials()` in `glb.js` — glass de-
> blown (emissive off, dark tint, opacity 0.85; headlight covers split off
> to `Steklo_lampa` by a geometric world-box touch test so the lamps stay
> lit), tail lenses deep red instead of pink, paint roughness 0.08 (the hard
> RectAreaLight quad on the hood softens), per-material `envMapIntensity` on
> 15 materials (`userData.envTuned`). Glass env measured at 1.2/0.35/0.1:
> RoomEnvironment radiates ~20, so anything above ~0.1 is a grey slab on
> head-on panes — 0.1 final; the streaks are RectAreaLight DIRECT specular.
> Cyclorama closed to a full 360° (the rear camera's open-edge seam is
> gone). probe-glb gained a D2 glass assertion; all verifiers green;
> captures re-eyeballed (Onyx + Ivory).
>
> **D3 COMPLETE (2026-12-30):** the tour is re-cut EXTERIOR-ONLY — push-in
> → the face → the flank → Ivory White repainted mid-flank → the tail in
> the new finish → home (the cabin beats are gone, not skipped; probe-tour
> asserts the full 7-beat sequence in order). The CC-BY-4.0 credit rides on
> the page bottom-left at ALL times — `#credit` in `index.html`, styled in
> `style.css`, required block in `subject.md`; deliberately not class "ui",
> so it survives ?clean=1, captures and recordings (licence condition, not
> chrome). Also: the look pane's dead "From screen" button (hand-built-era
> `shots.fromScreen`) is removed by `look.js` when its shot is missing.
>
> **D4 COMPLETE (2026-12-30) — Part D DONE.** Verification sweep: full
> suite green (probe-glb/probe-choice/probe-tour/check.mjs), fresh
> captures, and compare.mjs hardened for the GLB (sceneReady readiness,
> double-rAF frame settle, Ivory repaint to match the refs' white cars)
> then run: 10 side-by-sides in docs/compare/. Verdict: the GLB reads as
> the same vehicle at every matched angle; the honest gaps are in the plan
> doc's §4 D4 block (no tailgate spare, headlight blob at dead-front, ~5%
> short length, harness framing, pillar chrome, staging). Next: Part C
> proper (the realism pass vs the refs). Nothing committed; the GLB stays
> git-ignored; the CC-BY credit line on the page is REQUIRED forever.

> **Part C COMPLETE (2026-12-31) — the realism pass.** Fed by the
> docs/compare/ side-by-sides; every change decided by a CAPTURED candidate
> sweep, never opinion. Tooling: throwaway `diag-partc.mjs` (live material
> census) + `diag-partc2.mjs` (raycast histogram + candidate sweeps,
> captures in `%TEMP%\opencode\partc\`) — reusable if the asset changes.
>
> - **C1 lamps:** `svet` emissive OFF (`#000000`), base `#3a3d42`. The
>   shipped emissive `#c5c5c5` (linear 0.56) read as a uniform white blob
>   at front/quarter vs the refs' crisp UNLIT lamps. Sweep s0–s3 (front +
>   FLQ captures per candidate) picked off/dark-housing: the cluster now
>   resolves into elements, the lower strip into discrete dots.
> - **C2 window surround:** the surround loop (frame + B/C pillars — ONE
>   `Chrom` mesh; geometric rule: Chrom AND world bbox y.min>1.1,
>   y.max>1.5, x-span>1.4, census-proven unique) got a dark-satin clone
>   `Chrom_okna` (`#26282b`, metal 1, rough 0.32, env 0.9). Sweep c0–c2
>   picked dark satin over gloss-black (gloss sheened grey at dead-side).
>   Refs' greenhouse (leftside + RLQ cards) is one continuous dark band.
>   Meshes tagged `userData.surroundDark` — never node names.
> - **Grille judged NO-CHANGE on evidence:** raycast histogram across the
>   grille face shows dark content already in the gaps (`chernota` 22/120
>   rays) — the pale read is the mirror-chrome bars reflecting the bright
>   cove; dulling chrome globally would cost grille/bumper-trim character.
>   Recorded as an honest remaining gap, not fixed with a guess.
> - Verification: `probe-glb.mjs` grew to **9 checks** (adds the C1 svet
>   emissive assertion + the C2 surround-clone assertion); full suite
>   green (probe-glb 9, probe-choice 8, probe-tour 6, check.mjs clean);
>   `compare.mjs` re-run (10 side-by-sides regenerated); front / FLQ /
>   leftside / RLQ eyeballed — lamps and greenhouse now match the refs'
>   read at every matched angle.
> - Honest remaining gaps after Part C: grille bars read brighter than the
>   refs' at dead-front (raycast evidence above); no tailgate spare (asset
>   geometry); ~5% short length (accepted); staging cove-vs-cutout;
>   harness framing wider/higher than the refs' crops. Nothing committed;
>   the GLB stays git-ignored; the CC-BY credit line is REQUIRED forever.
>   Next: the user's call — nothing scheduled.

> **Part E COMPLETE (2026-12-31) — user-requested legibility + trim pass.**
> Two asks on Ivory White: lamp interiors that read against the white body,
> and silver door handles. Census-first, sweep-decided (throwaway tooling
> `diag-handles*.mjs`, `diag-lamp4.mjs`, `diag-partc5/6/8/9.mjs`, captures
> in `%TEMP%\opencode\partc\`).
>
> - **E1 lamp interiors:** the white read was NOT the svet faces (dark
>   since C1) nor the glass cover (smoked-cover candidate: no pixel change)
>   — it was the REFLECTOR meshes behind the covers. Rule: world box
>   touches a svet box (grown 0.12) AND material entirely {Metal, Chrom,
>   material_0} AND z.max ≤ 2.29 (the z cut spares the grille chrome — a
>   first looser rule swallowed the bars, caught in the f1 captures).
>   13 meshes → `Svet_interior` (#4a4d52, metal 0.6, rough 0.5, env 0.6),
>   tagged `userData.lampInterior`.
> - **E2 silver handles (geometry surgery):** census proved the handles are
>   unwelded connected-component islands inside the Craska door mesh (no
>   separate node, zero ray hits outboard of |x| > 0.985). `silverHandles()`
>   in glb.js: union-find per Craska mesh in the handle band, handle rule
>   (≥ 400 tris, cy 1.05..1.25, |cx| ≥ 0.84, sx < 0.12, sy ≤ 0.06, sz
>   0.07..0.4 → exactly the 8 islands of the 4 handles), triangles MOVED
>   via index surgery (no cracks) into a sibling mesh wearing `Chrom_ruchki`
>   satin silver (#c7cbd1, metal 1, rough 0.35 — 0.22 sparkled on the
>   low-poly facets, 0.5 chalky). Sibling is NOT paintable → silver through
>   every repaint (Onyx→Ivory round-trip verified).
> - Verification: `probe-glb` at **11 checks** (E1 interior + E2 handle
>   assertions); full suite green (probe-glb 11, probe-choice 8, probe-tour
>   6, check.mjs clean); `compare.mjs` re-run; leftside/front eyeballed —
>   handles match the refs', interiors read on Ivory. Committed earlier in
>   `a635c3f` (Parts B/C/D); Part E is UNCOMMITTED pending the user's word.
> - Honest gaps: handle facets visible at extreme close range (asset
>   geometry, softened not erased) — CORRECTED in the Part F entry below:
>   that sparkle was shattered geometry from a `setIndex()` misuse, not
>   facets; smoked covers tested-and-rejected; Part C's gap list otherwise
>   stands.

> **Part F COMPLETE (2026-12-31) — rear badges: satin silver + V6 gone, and
> the Part E handle bug fixed.** User's ask: the TANK / 500 lettering
> vanishes on Ivory White, and V6 removed entirely. Census + hide tests
> (`diag-badges*.mjs`): two separate mirror-chrome meshes — `Object_56` =
> TANK (x 0.46..0.66) and `Object_168` = 500-over-V6 (glyphs y 0.728..0.759
> / 0.690..0.718). They wear the shared `Chrom` and were never repainted —
> the vanish is chrome mirroring the white cove (same physics as E2's Ivory
> handles). NOTE: the camera views the tail from BEHIND → world +x renders
> screen-LEFT (TANK reads screen-left).
>
> - **F1 recolor:** geometric rule (material entirely `Chrom` + bbox y
>   0.66..0.80 + |cx| ≥ 0.4 + z.max ≤ −2.22 — spares step/plate/trim and
>   all front chrome) picks exactly the 2 badge meshes → clone
>   `Chrom_emblema` (the E2 sweep-decided satin: #c7cbd1, metal 1, rough
>   0.35, env 1.0), tag `userData.badge`. Shared `Chrom` never modified.
> - **F2 V6 deletion:** triangles with world centroid y < 0.7225 cut (the
>   0.718..0.728 glyph gap — below every TANK/500 glyph): 9,016 tris gone,
>   no other glyph touched. DELETED, not hidden — cannot be repainted back.
> - **Part E bug found + fixed on the way:** the handle index surgery had
>   pushed TRIANGLE IDS into `setIndex()` (which takes VERTEX indices) →
>   out-of-range vertices → shattered handles; the "facet sparkle" Part E
>   shipped was this bug, misreported as low-poly facets. `silverHandles()`
>   and `badges()` now push `arr[t*3+k]` vertex indices and recompute
>   bbox/sphere after every `setIndex`. Handles verified as clean solid
>   satin bars (t1); honest count 8 islands / 5,472 tris.
> - Verification: `probe-glb` at **12 checks** (badge assertion incl. min
>   centroid y 0.7248 > the split = V6 provably gone); full suite green
>   (probe-glb 12, probe-choice 8, probe-tour 6, check.mjs clean);
>   `compare.mjs` re-run (10 side-by-sides), rear + both rear quarters
>   eyeballed; close-ups t1..t5 in `%TEMP%\opencode\partc\` — badges read
>   on BOTH finishes. Parts E + F UNCOMMITTED pending the user's word.
> - Honest gaps: on Ivory the satin badges read lower-contrast than on Onyx
>   (silver mirrors the white cove — physically what real chrome does in a
>   white studio); shapes stay legible via edge shadow, no tweak made on
>   spec. Part C/E gap lists otherwise stand.

> **Part G COMPLETE (2026-12-31) — tailgate band: full-width silver cover.**
> User's ask: the wing garnish between the tail lamps tapers at the sides —
> fill the whole band. Hide tests + island census + ray profiles
> (`diag-band*.mjs`): the wing = island 1 of `Object_213` (38,656 tris,
> y 1.134..1.259, x −0.702..0.686); the same mesh's side panels and the
> handle surround (`Object_111`) stay. The panel behind is a FRAME
> (`Object_211`) with an opening into the cargo area — the fill must CLOSE
> it, not tint it.
>
> - **G1:** wing island REMOVED by a geometric rule (Chrom mesh + island
>   bbox y 1.10..1.30 + x span ≥ 1.2 + z.min ≤ −2.28 + z.max ≤ −2.15 +
>   y span ≤ 0.20 — side panels / surround / sliver / full-length strips
>   all fail it), vertex-index surgery, bbox recomputed.
> - **G2:** `bandTrim()` in glb.js builds a DOMED strip cover: front face
>   z −2.315 centre → −2.240 ends, 10 cm thick, x −0.703..0.687, y
>   1.132..1.262, material `Chrom_polosa` (the E2 satin recipe). A flat
>   box was built first — rejected on pixels (floating plate at 3/4). The
>   frame's lip poked through the first dome (0–2 mm at x ≈ ±0.40, found
>   by a 1 cm ray scan after a shadow-acne hypothesis was rejected) →
>   +5 mm shift; full-span clearance scan: 1,794 rays, 0 violations.
> - Verification: `probe-glb` at **13 checks** (band bbox + material +
>   wing-gone scan: 0 leftover triangles); full suite green (probe-glb 13,
>   probe-choice 8, probe-tour 6, check.mjs clean); `compare.mjs` re-run;
>   g3/g4/g5/g7 captures — the full-width sweep reads on BOTH finishes.
>   UNCOMMITTED with Parts E + F, pending the user's word.
> - Honest gaps: the generated dome is smoother/simpler than the original
>   sculpted wing at extreme close range; the wing deletion is irreversible
>   without undoing the surgery. Part C/E/F gap lists stand.

> **Part H COMPLETE (2026-12-31) — spare-tyre cover + tailgate handle.**
> User's ask: "the rear.png in refs is not like the one model shows — make
> the model rear like that of the picture, with the tyre cover a little
> right of the middle and a handle for opening the trunk." Refs:
> `vehicle/refs/tank500/rear.png` + the 360 rear/quarter cards. Measured
> off the press shot (≈344 px/m, lamp axis = x 0): cover centre (−0.128,
> 1.05) R ≈ 0.38, plate 0.58 wide at band height, handle pocket x
> 0.34..0.62 / y 1.00..1.13 (world +x = screen-LEFT from behind — cover
> right, handle left, exactly the refs). Census (`diag-hatch.mjs`): the
> asset's gate carries a chrome TRAPEZOID (Object_111, 55k tris) in the
> middle — absent from every press ref — and the gate is layered (skin
> −2.22..−2.33, lower bulge to −2.40, glass from y 1.35, bumper chrome
> −2.405).
>
> - **H1:** trapezoid EMPTIED by a geometric rule (all-`Chrom` + bbox y
>   0.85..1.20 + x span ≥ 0.8 + z.min ≤ −2.30 + |cx| ≤ 0.25 — unique
>   match; `setIndex([])`, bbox stale on purpose).
> - **H2:** cover = thin-rimmed dome SHELL of revolution: front
>   z(r) = −2.48 + 0.105·(r/R)^1.8, thickness 0.24 centre → 0.015 rim;
>   rim front −2.375 clears band/frame-lip/glass/lower bulge. Wears the
>   CRASKA instance — repaints with the finish.
> - **H3:** name plate `Chrom_nakladka` (E2 satin) follows the dome at
>   y 1.21, chamfered ends. No lettering (honest gap — needs a texture).
> - **H4:** keyhole — 5.5 cm `chernota` box below the plate.
> - **H5:** handle = raycast-following pocket (chernota, dark on both
>   finishes) + grab bar (Craska, paintable) at x 0.34..0.62.
> - Pixel-caught bugs (`diag-hatch2/3.mjs`): pocket offset sign flipped
>   (+0.006 buried it — outward is −z); first pocket material `Plastic`
>   too light (vanished on Ivory); plate winding backwards (benign —
>   chernota is DoubleSide).
> - Verification: `probe-glb` at **15 checks** (cover Craska + centre +
>   R + z.min; plate; keyhole; handle bar (0.48, 1.072); trapezoid
>   leftovers 0); full suite green; `compare.mjs` re-run; j1–j6 captures
>   — the cover reads as an external spare and the handle on BOTH
>   finishes. Length now 4.897 m (spare +8.7 cm); centre z −0.043
>   (inside the ±0.05 probe tolerance, tight).
> - Honest gaps: no plate lettering; square pocket corners; generated
>   revolve surface (smooth, not sculpted); trapezoid deletion
>   irreversible without undoing surgery. Part C/E/F/G lists stand.
>   UNCOMMITTED with Parts E + F + G, pending the user's word.

**Housekeeping:** HEAD `a635c3f` (pushed — the GLB pivot, Parts B/C/D; the
GLB itself stays git-ignored). UNCOMMITTED on top: Parts E + F + G + H
(`vehicle/glb.js`, `vehicle/probe-glb.mjs`, this handoff). Pre-existing
and staying out of commits: `cinema/subject.js` modified, `cinema/pitch.mjs`
untracked. `docs/` edits local (this file + the plan doc are the
exceptions — handoff is tracked, force-added; the plan doc is inside
ignored `docs/`). `cinema/pitch.mp4` approved — never touch. Dev server
`node serve.mjs 8000`.

## Environment / commands

- Dev server: `node serve.mjs 8000` — **not** `python -m http.server` (no HTTP
  Range → clips unseekable → recorder freezes on frame 0).
- Checks: `node check.mjs` (prints `scene ready`, `choice ready`, no errors);
  `node record.mjs tour.mp4` and `node record.mjs tour-real.mp4 "&real=1"`.
- Local-only artifacts (regenerable, never pushed): everything else under
  `docs/` (screenshots, chat archives, recovered transcripts),
  `cinema/docs/`, `refs/`, `cinema/refs/`, `gemini.key`, `*.mp4`, `clips/`,
  `stills/`. **Exception (2026-12-27, user's order):**
  `docs/3d-ai-mastery.pdf`, `docs/lesson-01..09.md`, `docs/playbook.md`,
  `docs/session-handoff.md` and root `course.md` are tracked (the docs
  files force-added past the `docs/` ignore, which still covers everything
  else in `docs/`; the `course.md` ignore line was removed 2026-12-27 —
  the file is tracked).
- Node 24, ffmpeg 8.1.2, Chrome at the standard Windows path.