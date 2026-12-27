# Session handoff — 2026-12-15 (recovered context from the previous chats)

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