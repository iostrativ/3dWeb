// tour.js — Lesson 06, the auto tour. The choice played by itself: a drawn
// cursor (a white dot) moves with real pointer events over the 3D and the
// interface. It reads only the choice (its tree, through the picking
// choice.js exposes), so it works for any subject.
//
// Every move glides with smoothstep on the clock of flight.js, and every
// wait is a clock wait — with ?rec=1 the whole tour is deterministic and
// records frame by frame at 24 fps (record.mjs).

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
  // …and on the interface buttons for the final card
  const clickEl = el => {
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
    move(cx, cy); // the hover card follows the cursor, like a real mouse
    if (k >= 1) { const r = glide.res; glide = null; r(); }
  };

  const wait = ms => clock.wait(ms); // never setTimeout

  // the free item of the level whose pick point sits nearest the middle of
  // the screen, and that point (verified by the choice's own picking)
  const nearestFree = items => {
    let best = null, bp = null, bd = Infinity;
    for (const it of items) {
      if (it.taken) continue;
      const p = choice.pickPoint(it);
      if (!p) continue;
      const d = Math.hypot(p.x - innerWidth / 2, p.y - innerHeight / 2);
      if (d < bd) { bd = d; best = it; bp = p; }
    }
    return { item: best, point: bp };
  };

  let t0 = 0;
  let chosenPart = null, chosenOption = null;

  async function run() {
    t0 = clock.now();
    dot.hidden = false;
    place();
    await wait(400); // the opening shot breathes

    // ---- through the levels in the 3D ----
    let guard = 0;
    while (!choice.isFinalOpen() && guard++ < tree.levels.length + 2) {
      const items = choice.itemsAtLevel();
      if (!items.length) break;
      const taken = items.find(i => i.taken);
      if (taken) {
        const p = choice.pickPoint(taken);
        if (p) {
          await glideTo(p.x, p.y, 0.7);
          await wait(900); // parked on it, the card says Taken
          if (!choice.cardText().includes('Taken'))
            console.log('tour: the card did not say Taken for ' + taken.name);
        }
      }
      const { item, point } = nearestFree(items);
      if (!item || !point) { console.log('tour: no free pickable item at this level'); break; }
      await glideTo(point.x, point.y, 0.7);
      await wait(300); // lit under the cursor
      clickCanvas(point.x, point.y);
      chosenPart = item.name;
      // the choice flies to the item (1.6 s) and opens the next level or
      // the final card
      await flight.landed();
      await wait(350);
    }
    if (!choice.isFinalOpen()) {
      console.log('tour: the final card never opened');
      window.tourDone = true;
      return;
    }

    // ---- the final card: one or two free options, then Confirm ----
    for (const b of choice.optionButtons().slice(0, 2)) {
      const r = b.getBoundingClientRect();
      await glideTo(r.x + r.width / 2, r.y + r.height / 2, 0.5);
      await wait(400); // the colour shows on the 3D
      clickEl(b);
      chosenOption = b.innerText.replace(/\s+/g, ' ').trim();
      await wait(250);
    }
    const btn = choice.confirmButton();
    const r = btn.getBoundingClientRect();
    await glideTo(r.x + r.width / 2, r.y + r.height / 2, 0.5);
    await wait(250);
    clickEl(btn);
    await wait(2000); // the CONFIRMED stamp stays, as the course asks

    const secs = clock.now() - t0;
    window.tourDone = true;
    console.log(`tour done: ${chosenPart} · ${chosenOption}, ${secs.toFixed(1)} s`);
  }

  return {
    start: () => run(),
    update,
    stop: () => { glide = null; dot.hidden = true; },
  };
}
