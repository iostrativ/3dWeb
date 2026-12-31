// choice.js — the viewer's choice: an iCAUR-style swatch bar (Part B).
//
// The page is a 3D viewer, not a buying site: a full-bleed orbit viewport
// with ONE piece of interface — a bottom-centre swatch bar, the same
// shape the iCAUR panoramic viewer uses. It reads the tree subject.js
// returns from choices(): two groups, two options each —
//
//   exterior (Body) — Onyx Black · Ivory White      → repaint the body
//   interior (Trim) — Beige with Blue · Pure Black  → repaint the cabin
//
// A car/seat toggle switches groups and flies the camera between the two
// poses (tree.start / tree.inside — hero outside, cabin inside). Clicking
// a round swatch repaints live and marks the swatch selected; the name
// label above the row reads the current selection. The factory finish is
// each group's FIRST option: the model ships in it, so it is marked
// selected on load without applying anything.
//
// What is NOT here any more (Part B — the buying flow is gone): the hover
// tooltip, the emissive hover/selection glow, click-on-the-car picking,
// levels, the build sheet, prices, the Confirm button and the CONFIRMED
// stamp. The swatches are the only picker; everything else is orbit.
//
// Part D (the GLB swap): the tree is EXTERIOR-ONLY — the interior axis is
// on hold (the asset has no cabin). A mode toggle is rendered only for a
// group the tree actually has, so with one group the car/seat buttons
// leave the bar entirely; the tour's null guards skip them the same way.

export function makeChoice({ tree, flight }) {
  // ---- the two groups, straight off the tree ----
  const itemOfGroup = group => tree.items.find(i => i.group === group);

  // ---- state ----
  let mode = 'car';                 // 'car' = exterior swatches, 'seat' = interior
  const selected = {};              // group → the chosen option (factory finish on load)
  for (const item of tree.items) selected[item.group] = item.options[0];

  // ---- the bar: class="ui" so ?clean=1 hides it (opacity 0, still
  // clickable — the auto tour presses it), and body.entrying parks it
  // until the entry glide lands ----
  const CAR_ICON =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">' +
    '<rect x="2.5" y="10.5" width="19" height="4.6" rx="1.8"/>' +
    '<path d="M7 10.5 8.2 7.2c.2-.6.8-1 1.4-1h4.8c.6 0 1.2.4 1.4 1l1.2 3.3H7z"/>' +
    '<circle cx="7" cy="15.6" r="1.9"/><circle cx="17" cy="15.6" r="1.9"/></svg>';
  const SEAT_ICON =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">' +
    '<rect x="6.5" y="2.5" width="4" height="10.5" rx="1.6"/>' +
    '<rect x="6.5" y="12" width="11" height="3.6" rx="1.4"/>' +
    '<rect x="8.5" y="15.6" width="3" height="5" rx="1"/></svg>';

  const bar = document.createElement('div');
  bar.className = 'ui';
  bar.id = 'viewer';
  bar.innerHTML = `
    <div id="viewer-name" aria-live="polite"></div>
    <div id="viewer-row">
      <button class="viewer-mode" data-mode="car" title="Exterior" aria-label="Exterior view">${CAR_ICON}</button>
      <div id="viewer-swatches"></div>
      <button class="viewer-mode" data-mode="seat" title="Interior" aria-label="Interior view">${SEAT_ICON}</button>
    </div>`;
  // Part D: the tree decides which toggles exist — a button for a group
  // the tree does not have is removed before the bar is appended
  const groups = new Set(tree.items.map(i => i.group));
  for (const mb of [...bar.querySelectorAll('.viewer-mode')]) {
    if (!groups.has(mb.dataset.mode === 'car' ? 'exterior' : 'interior')) mb.remove();
  }

  document.body.appendChild(bar);
  const nameLabel = bar.querySelector('#viewer-name');
  const swatchRow = bar.querySelector('#viewer-swatches');
  const modeButtons = [...bar.querySelectorAll('.viewer-mode')];

  // ---- render: the current group's swatches + the label + the toggle state ----
  const current = () => itemOfGroup(mode === 'car' ? 'exterior' : 'interior') ?? itemOfGroup('exterior');

  const render = () => {
    const item = current();
    swatchRow.innerHTML = '';
    for (const o of item.options) {
      const b = document.createElement('button');
      b.className = 'viewer-sw';
      b.dataset.option = o.name;
      b.style.background = o.swatch;
      b.title = o.name;
      b.setAttribute('aria-label', o.name);
      if (selected[item.group] === o) b.classList.add('sel');
      b.onclick = () => pick(item, o);
      swatchRow.appendChild(b);
    }
    nameLabel.textContent = selected[item.group]?.name ?? '';
    for (const mb of modeButtons) mb.classList.toggle('on', mb.dataset.mode === mode);
  };

  // a swatch press: the option's apply() IS the live repaint, then the
  // swatch marks selected and the label follows
  const pick = (item, o) => {
    o.apply();
    selected[item.group] = o;
    render();
  };

  // ---- the toggle: switch groups and fly the camera between the two
  // poses. flight.to replaces any flight in the air (the same rule every
  // other move obeys); OrbitControls picks the view back up on landing ----
  const setMode = next => {
    if (next === mode || (next !== 'car' && next !== 'seat')) return Promise.resolve();
    mode = next;
    render();
    return flight.to(next === 'seat' ? tree.inside : tree.start);
  };
  for (const mb of modeButtons) mb.onclick = () => setMode(mb.dataset.mode);

  render();

  return {
    mode: () => mode,                              // 'car' | 'seat'
    setMode,                                       // switch group + fly (promise)
    selected: () => ({                             // the chosen option per group
      exterior: selected.exterior?.name ?? null,
      interior: selected.interior?.name ?? null,
    }),
    swatchButtons: () => [...swatchRow.children],  // the visible row (tour + probes click these)
    modeButtons: () => modeButtons,
    name: () => nameLabel.textContent,             // the label above the row
  };
}