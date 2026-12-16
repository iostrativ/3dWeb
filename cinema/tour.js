// tour.js — Lesson 06, the auto tour — cinema edition. The engine tour walks
// a multi-level product tree down to a final card; this page's choice is ONE
// level of 80 seats with no card, so the tour tells the cinema's own story
// instead: the opening shot breathes, the drawn cursor finds a seat through
// the choice's own picking, clicks it and sits (the camera glides to the
// seated eye pose), turns its head with the look pad, then presses the
// pane's Opening button and flies home.
//
// It reads only the choice (its tree, through the picking choice.js exposes),
// so it works for any single-level subject. Every move glides with smoothstep
// on the clock of flight.js, and every wait is a clock wait — with ?rec=1 the
// whole tour is deterministic and records frame by frame at 24 fps
// (record.mjs).

const smooth = x => x * x * (3 - 2 * x);

export function makeTour({ clock, choice, tree, flight }) {
  const canvas = document.querySelector('canvas');

  // the drawn cursor: not a .ui element, so ?clean=1 keeps it visible
  const dot = document.createElement('div');
  dot.id = 'tour-cursor';
  dot.hidden = true;
  document.body.appendChild(dot);
  let cx = innerWidth / 2, cy = innerHeight / 2;
  const place = () => {
    dot.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
  };

  // the events a user's mouse sends, on the canvas for the 3D…
  const move = (x, y) =>
    canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: y, bubbles: true }));
  const clickCanvas = (x, y) => {
    for (const t of ['mousedown', 'mouseup', 'click'])
      canvas.dispatchEvent(new MouseEvent(t, { clientX: x, clientY: y, bubbles: true }));
  };
  // …and on the interface buttons for the pane. A real press starts with
  // pointerdown, and the choice hides the hover card on any pointerdown
  // that lands on the interface — without it a synthetic pane press could
  // leave the last seat's card stuck under the drawn cursor. pointerId 7
  // is the tour's synthetic id everywhere (turnHead too); 1 is left for
  // real drags OrbitControls captures.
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
  const update = () => {
    if (!glide) return;
    const k = Math.min((clock.now() - glide.start) / glide.dur, 1);
    const e = smooth(k);
    cx = glide.x0 + (glide.x1 - glide.x0) * e;
    cy = glide.y0 + (glide.y1 - glide.y0) * e;
    place();
    move(cx, cy); // the seat light follows the cursor, like a real mouse
    if (k >= 1) { const r = glide.res; glide = null; r(); }
  };

  const wait = ms => clock.wait(ms); // never setTimeout

  // the seat whose pick point sits nearest the middle of the screen, and
  // that point — verified by the choice's own picking, so the click lands
  // on the seat the cursor is on
  const nearestSeat = () => {
    let best = null, bp = null, bd = Infinity;
    for (const it of choice.itemsAtLevel()) {
      const p = choice.pickPoint(it);
      if (!p) continue;
      const d = Math.hypot(p.x - innerWidth / 2, p.y - innerHeight / 2);
      if (d < bd) { bd = d; best = it; bp = p; }
    }
    return { item: best, point: bp };
  };

  // ---- a head-turn on the look pad: glide the cursor onto the pad, press
  // off-centre, hold, release. Synthetic pointers can't be captured, so the
  // pad's setPointerCapture is stubbed for the drag and restored after —
  // the contract the seat probe proved ----
  const turnHead = async (fraction, seconds) => {
    const pad = document.querySelector('#look-pad');
    if (!pad) return;
    const r = pad.getBoundingClientRect();
    const x = r.left + r.width / 2 + fraction * r.width / 2;
    const y = r.top + r.height / 2;
    await glideTo(x, y, 0.5);
    const native = pad.setPointerCapture;
    pad.setPointerCapture = () => {};
    const mk = type => pad.dispatchEvent(new PointerEvent(type, {
      bubbles: true, clientX: x, clientY: y, pointerId: 7,
      pointerType: 'mouse', buttons: 1, isPrimary: true,
    }));
    mk('pointerdown');
    mk('pointermove');
    await wait(seconds * 1000);
    mk('pointerup');
    pad.setPointerCapture = native;
  };

  async function run() {
    const t0 = clock.now();
    dot.hidden = false;
    place();
    await wait(400); // the opening shot breathes

    // ---- find a seat through the choice's own picking, and sit in it ----
    const { item, point } = nearestSeat();
    if (!item || !point) {
      console.log('tour: no pickable seat from the opening shot');
      window.tourDone = true;
      return;
    }
    await glideTo(point.x, point.y, 0.7);
    await wait(300); // the seat lights up under the cursor
    clickCanvas(point.x, point.y);
    await flight.landed(); // the glide to the seated eye pose (1.6 s)
    await wait(350);

    // ---- one slow head-turn on the pad, then home ----
    await turnHead(0.8, 0.9); // yaw pans ~37°, deliberately slow
    await wait(400);

    const open = document.querySelector('#look-open');
    if (open) {
      const r = open.getBoundingClientRect();
      await glideTo(r.x + r.width / 2, r.y + r.height / 2, 0.5);
      clickEl(open);
      await flight.landed(); // the glide back to the opening shot (1.6 s)
    }
    await wait(1400); // the opening shot breathes again

    const secs = clock.now() - t0;
    window.tourDone = true;
    console.log(`tour done: ${item.name}, ${secs.toFixed(1)} s`);
  }

  return {
    start: () => run(),
    update,
    stop: () => { glide = null; dot.hidden = true; },
  };
}