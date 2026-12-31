// tour.js — the auto tour, viewer edition (Part D re-cut: EXTERIOR ONLY —
// the interior axis is on hold, so the cabin beats are GONE, not skipped).
// The tour tells the Tank 500 viewer's real story — the same gestures a
// visitor makes:
//
//   the opening shot breathes (a slow push-in on the hero pose)
//   → the camera parks on the FACE, then the FLANK — the orbit a visitor
//     drags, told as three looks
//   → mid-flank, the drawn cursor finds the IVORY WHITE swatch in the bar
//     and clicks it: the whole body repaints live
//   → the TAIL, now in the new finish
//   → home: the hero shot breathes out.
//
// It reads the swatch bar's own buttons (choice.swatchButtons) and the
// same flight object the page uses, so every click is a click a user could
// make. Every camera move is a straight smoothstep flight (flight.js),
// every wait is a clock wait, and every beat is logged with its clock
// time — with ?rec=1 the whole tour is deterministic and records frame by
// frame at 24 fps (record.mjs), and the beat log is the timeline for any
// overlay pass.

const smooth = x => x * x * (3 - 2 * x);

export function makeTour({ clock, choice, tree, flight, shots }) {
  const t0 = clock.now();
  const beat = name => console.log(`tour beat: ${name} @ ${(clock.now() - t0).toFixed(2)}s`);

  // the drawn cursor: not a .ui element, so ?clean=1 keeps it visible.
  // It only appears when the bar has something to do (the swatch press) —
  // the walkaround beats are camera-only.
  const dot = document.createElement('div');
  dot.id = 'tour-cursor';
  dot.hidden = true;
  document.body.appendChild(dot);
  let cx = innerWidth / 2, cy = innerHeight / 2;
  const place = () => {
    dot.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
  };

  // the events a user's press sends on the bar's buttons. A real press
  // starts with pointerdown; pointerId 7 is the tour's synthetic id
  // everywhere; 1 is left for real drags OrbitControls captures.
  const clickEl = el => {
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, isPrimary: true }));
    el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  };

  // ---- glide: smoothstep on the clock, positioned every frame ----
  let glide = null;
  const glideTo = (x, y, seconds = 0.7) => new Promise(res => {
    glide = { x0: cx, y0: cy, x1: x, y1: y, start: clock.now(), dur: seconds, res };
  });
  const glideToEl = (el, seconds = 0.5) => {
    const r = el.getBoundingClientRect();
    return glideTo(r.x + r.width / 2, r.y + r.height / 2, seconds);
  };
  const update = () => {
    if (!glide) return;
    const k = Math.min((clock.now() - glide.start) / glide.dur, 1);
    const e = smooth(k);
    cx = glide.x0 + (glide.x1 - glide.x0) * e;
    cy = glide.y0 + (glide.y1 - glide.y0) * e;
    place();
    if (k >= 1) { const r = glide.res; glide = null; r(); }
  };

  const wait = ms => clock.wait(ms); // never setTimeout

  // the bar's swatches, by option name (exterior only — the bar has no
  // mode toggles any more, so there is nothing to toggle here)
  const swatch = optionName =>
    choice.swatchButtons().find(b => b.dataset.option === optionName) ?? null;
  // press a bar button and let it settle: a swatch press starts no camera
  // move (flight.landed() resolves at once), so the trailing wait IS the
  // repaint settling
  const press = async (el, glideSeconds = 0.5, after = 0.3) => {
    await glideToEl(el, glideSeconds);
    await wait(180);
    clickEl(el);
    await flight.landed();
    await wait(after);
  };

  // a parked look: fly to the shot, hold a breath
  const look = async (shot, seconds = 2.2, hold = 500) => {
    flight.to(shot, seconds);
    await flight.landed();
    await wait(hold);
  };

  async function run() {
    // ---- 1. the opening shot breathes: a slow push-in on the hero pose ----
    // one straight move, smoothstep — the same rule every clip obeys
    const hero = tree.start;
    await wait(200);
    const dir = hero.pos.map((v, i) => v - hero.target[i]);
    const pushIn = {
      pos: hero.pos.map((v, i) => hero.target[i] + dir[i] * 0.86),
      target: hero.target,
      fov: hero.fov - 3,
    };
    flight.to(pushIn, 2.4);
    await flight.landed();
    beat('hero pushed in');

    // ---- 2. the walkaround: the orbit a visitor drags, as parked looks ----
    await look(shots.front);
    beat('the face');

    // ---- 3. the flank — and mid-look, IVORY WHITE: the whole body
    //        repaints live while the camera is parked on the side, the
    //        angle where the change reads across the entire flank ----
    await look(shots.side);
    beat('the flank');
    const ivory = swatch('Ivory White');
    if (!ivory) { console.log('tour: no Ivory White swatch'); return finish(); }
    dot.hidden = false;
    place();
    await press(ivory, 0.5, 700);
    beat('repainted ivory');
    dot.hidden = true;

    // ---- 4. the tail, now in the new finish ----
    await look(shots.rear);
    beat('the tail');

    // ---- 5. home: the hero shot breathes out ----
    flight.to(hero, 2.4);
    await flight.landed();
    beat('home');
    await wait(2200);
    beat('done');
    finish();
  }

  const finish = () => {
    window.tourDone = true;
    console.log(`tour done: ${(clock.now() - t0).toFixed(1)} s`);
  };

  return {
    start: () => run(),
    update,
    stop: () => { glide = null; dot.hidden = true; },
  };
}