import * as THREE from 'three';

// choice.js — Lesson 05, the choice. Written only against the tree that
// subject.js returns from choices(), so it works for any subject: the next
// subject is a new subject.js and this file never changes.
//
// tree:   { name, currency, levels, start, items, onLevel? }
// item:   { name, details, price, taken, targets, shot?, children? | options? }
// target: { mesh } or { mesh, ids: [instance numbers] }
// option: { name, swatch, price, taken, apply(color) }

const ORANGE = '#ff7a12';
const GREY = '#8f8e8a';

// real page (Lesson 09): the photo can be a 16:9 box inside the window,
// cover-cropped. real.js installs these two mappers so picking follows the
// photo; without them the view is the window and the maths stays as it was
const toNdc = (x, y) => (window.pickNdc ? window.pickNdc(x, y)
  : { x: (x / innerWidth) * 2 - 1, y: -(y / innerHeight) * 2 + 1 });
const toPx = p => (window.unpickPx ? window.unpickPx(p)
  : { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight });

const collect = (obj, out) => { obj.traverse(o => { if (o.isMesh) out.push(o); }); return out; };
const isDescendant = (a, b) => { let p = a; while (p) { if (p === b) return true; p = p.parent; } return false; };

export function makeChoice({ camera, renderer, tree, flight }) {
  const canvas = renderer.domElement;
  const M = new THREE.Matrix4();
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let mx = 0, my = 0;

  // ---- the tree, flattened: every item knows its level ----
  const entries = []; // { item, level }
  const walkItems = (list, lv) => {
    for (const item of list) {
      entries.push({ item, level: lv });
      if (item.children) walkItems(item.children, lv + 1);
    }
  };
  walkItems(tree.items, 0);

  // mesh -> { item, level, target }. A group's meshes belong to its item, but
  // not the meshes of another item of the same level nested inside it: when
  // two claims meet, the deeper container wins.
  const owner = new Map();
  for (const e of entries) for (const t of e.item.targets ?? []) {
    const meshes = t.mesh.isMesh ? [t.mesh] : collect(t.mesh, []);
    for (const m of meshes) {
      const cur = owner.get(m);
      if (!cur || isDescendant(t.mesh, cur.target.mesh)) owner.set(m, { ...e, target: t, mesh: m });
    }
  }

  // every mesh gets its own copy of its material first, so lighting one part
  // never lights every part that shares it
  for (const o of owner.values()) {
    o.mesh.material = o.mesh.material.clone();
    o.mesh.userData.baseColor = o.mesh.material.color.clone();
  }

  const meshesOf = item => [...owner.values()].filter(o => o.item === item).map(o => o.mesh);

  // taken items are grey from their own level down
  const grey = item => {
    for (const m of meshesOf(item)) m.material.color.set(GREY);
    for (const c of item.children ?? []) grey(c);
  };
  for (const e of entries) if (e.item.taken) grey(e.item);

  // ---- lighting: emissive on meshes, setColorAt on instances ----
  const setEmissive = (item, on) => {
    for (const o of owner.values()) {
      if (o.item !== item) continue;
      if (o.target.ids) {
        const c = new THREE.Color(on ? ORANGE : '#ffffff');
        for (const id of o.target.ids) o.mesh.setColorAt(id, c);
        o.mesh.instanceColor.needsUpdate = true;
      } else {
        o.mesh.material.emissive.set(on ? ORANGE : '#000000');
        o.mesh.material.emissiveIntensity = on ? 0.45 : 1;
      }
    }
  };

  // ---- the interface, all of it class="ui" so ?clean=1 hides it ----
  const mk = (tag, cls, id) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (id) el.id = id;
    document.body.appendChild(el);
    return el;
  };
  const title = mk('div', 'ui', 'choice-title');
  const card = mk('div', 'ui', 'choice-card');
  card.hidden = true;
  const back = mk('button', 'ui', 'choice-back');
  back.textContent = '← Back';
  back.hidden = true;
  const fin = mk('div', 'ui', 'choice-final');
  fin.hidden = true;

  // ---- state ----
  let level = 0;
  let hovered = null;
  let chosen = null;
  let finalItem = null; // the part the final card is open on, null when closed
  let confirmed = false; // the open card's Confirm has been pressed
  let mouse = { x: 0, y: 0 };

  const setTitle = () => { title.textContent = `Choose your ${tree.levels[level]}`; };
  setTitle();

  // ---- hover: raycast only the meshes of the current level, and when the
  // ray falls between small instances take the instance whose centre is
  // nearest the mouse on screen, within 14 px ----
  const pickMeshes = () => [...owner.values()].filter(o => o.level === level).map(o => o.mesh);

  const nearestInstanceItem = (x, y) => {
    let best = null, bd = 14;
    const v = new THREE.Vector3();
    for (const o of owner.values()) {
      if (o.level !== level || !o.target.ids) continue;
      for (const id of o.target.ids) {
        o.mesh.getMatrixAt(id, M);
        v.setFromMatrixPosition(M);
        o.mesh.localToWorld(v);
        v.project(camera);
        const s = toPx(v);
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < bd) { bd = d; best = o.item; }
      }
    }
    return best;
  };

  const updateHover = () => {
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickMeshes(), false);
    let next = hits.length ? owner.get(hits[0].object)?.item ?? null : null;
    if (!next) next = nearestInstanceItem(mx, my);

    const lit = i => i && !i.taken && !i.chosenOption; // a chosen finish shows its own colour
    if (next !== hovered) {
      if (lit(hovered)) setEmissive(hovered, false);
      hovered = next;
      if (lit(hovered)) setEmissive(hovered, true);
    }
    if (hovered) {
      card.hidden = false;
      card.innerHTML = hovered.taken
        ? `<b>${hovered.name}</b><br>Taken`
        : `<b>${hovered.name}</b><br>${hovered.details ?? ''}<br>${tree.currency}${hovered.price}`;
      card.style.left = Math.min(mouse.x + 16, innerWidth - 250) + 'px';
      card.style.top = Math.min(mouse.y + 16, innerHeight - 110) + 'px';
    } else {
      card.hidden = true;
    }
  };

  // drag and click live together: scene.js leaves OrbitControls on, so a
  // press that moves more than a few pixels is an orbit and never a pick;
  // hover freezes while the button is held and refreshes once on release
  let downX = 0, downY = 0, dragging = false;
  const track = (x, y) => {
    mx = mouse.x = x;
    my = mouse.y = y;
    const n = toNdc(x, y);
    ndc.set(n.x, n.y);
  };
  canvas.addEventListener('mousedown', ev => { downX = ev.clientX; downY = ev.clientY; dragging = true; });
  addEventListener('mouseup', ev => {
    dragging = false;
    if (ev.target !== canvas) return; // the release happened on the interface
    track(ev.clientX, ev.clientY);
    updateHover();
  });

  canvas.addEventListener('mousemove', ev => {
    track(ev.clientX, ev.clientY);
    if (!dragging) updateHover();
  });

  // ---- a click flies (flight.js) to the item's shot, or frames the item
  // from where you look now, and opens its children; on the last level it
  // opens the final card ----
  const flyTo = item => {
    // On wide windows the authored shot is the composition. On narrow ones
    // (phones, portrait tablets) a tight close-up crops, so frame the
    // part's own box from wherever you look — centred and whole at any
    // aspect.
    const shot = typeof item.shot === 'function' ? item.shot() : item.shot;
    if (shot && camera.aspect >= 1) { flight.to(shot); return; }
    const box = new THREE.Box3();
    for (const m of meshesOf(item)) box.expandByObject(m);
    const c = box.getCenter(new THREE.Vector3());
    const r = box.getSize(new THREE.Vector3()).length() / 2;
    // the binding angle is the narrower of the vertical and horizontal
    // half-fovs: on a portrait window the horizontal one binds
    const vh = THREE.MathUtils.degToRad(camera.fov / 2);
    const hh = Math.atan(Math.tan(vh) * camera.aspect);
    const dist = r / Math.sin(Math.min(vh, hh)) * 1.2;
    const dir = camera.position.clone().sub(c).normalize();
    // noFit: this shot is already framed for the current window
    flight.to({ pos: c.clone().addScaledVector(dir, dist).toArray(), target: c.toArray(), fov: camera.fov, noFit: true });
  };

  const closeFinal = () => {
    fin.hidden = true;
    finalItem = null;
    if (level === 0) back.hidden = true;
  };

  const openFinal = item => {
    chosen = null;
    finalItem = item;
    fin.hidden = false;
    back.hidden = false;
    fin.innerHTML = `
      <h2>Your ${tree.levels[tree.levels.length - 1]}</h2>
      <p class="path">${[tree.name, item.name].join(' · ')}</p>
      <div class="opts"></div>
      <p class="total"></p>
      <div class="row">
        <button class="act" data-a="another">Choose another</button>
        <button class="act" data-a="confirm">Confirm</button>
      </div>
      <div id="stamp" hidden>CONFIRMED</div>`;
    const opts = fin.querySelector('.opts');
    const renderTotal = () => {
      fin.querySelector('.total').textContent =
        `Total ${tree.currency}${(item.price ?? 0) + (chosen?.price ?? 0)}`;
    };
    for (const o of item.options) {
      const b = document.createElement('button');
      b.className = 'opt';
      b.disabled = o.taken;
      b.innerHTML = `<span class="sw" style="background:${o.swatch}"></span>` +
        `<span>${o.name}${o.taken ? ' · Taken' : ''} · ${tree.currency}${o.price}</span>`;
      b.onclick = () => {
        if (o.taken) return;
        chosen = o;
        item.chosenOption = o;
        setEmissive(item, false); // a chosen finish shows its own colour
        o.apply(o.swatch);
        opts.querySelectorAll('.opt').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel');
        renderTotal();
        confirmed = false; // a new pick un-stamps the previous confirmation
        fin.querySelector('#stamp').hidden = true; // …on the card too
        emit();
      };
      opts.appendChild(b);
    }
    fin.querySelector('[data-a=another]').onclick = closeFinal;
    fin.querySelector('[data-a=confirm]').onclick = () => {
      fin.querySelector('#stamp').hidden = false;
      confirmed = true;
      emit();
    };
    renderTotal();
  };

  const descend = item => {
    level++;
    setTitle();
    back.hidden = false;
    tree.onLevel?.(level);
  };

  canvas.addEventListener('click', ev => {
    if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return; // that press was an orbit
    if (!hovered || hovered.taken) return;
    // while the final card is open the mouse still picks: clicking another
    // part flies to it and switches the card to its finishes — the camera
    // glides to whichever part is selected, at any time. Clicking the part
    // the card is open on is ignored: the picks there are its options, and
    // a stray click must not wipe a chosen finish
    if (!fin.hidden && hovered === finalItem) return;
    flyTo(hovered);
    if (hovered.options) openFinal(hovered);
    else if (hovered.children) descend(hovered);
  });

  // ---- Back and Esc go one level up ----
  const up = () => {
    if (!fin.hidden) { closeFinal(); return; }
    if (level > 0) {
      level--;
      setTitle();
      back.hidden = level === 0;
      tree.onLevel?.(level);
    }
  };
  back.onclick = up;
  addEventListener('keydown', ev => { if (ev.key === 'Escape') up(); });

  // ---- aim(name): the screen point of the part's biggest mesh, for the
  // Lesson 06 tour and for checks; the tour verifies it with the same
  // raycast before it clicks ----
  const aim = name => {
    let best = null, bv = -1;
    for (const o of owner.values()) {
      if (o.item.name !== name || o.target.ids) continue;
      const s = new THREE.Box3().setFromObject(o.mesh).getSize(new THREE.Vector3());
      const v = s.x * s.y * s.z;
      if (v > bv) { bv = v; best = o.mesh; }
    }
    const c = new THREE.Box3().setFromObject(best).getCenter(new THREE.Vector3()).project(camera);
    const s = toPx(c);
    return { x: s.x, y: s.y };
  };

  // ---- counts for the console line: every item of every level, options
  // included ----
  let nItems = 0, nTaken = 0;
  const count = list => {
    for (const i of list) {
      nItems++;
      if (i.taken) nTaken++;
      nItems += i.options?.length ?? 0;
      nTaken += (i.options ?? []).filter(o => o.taken).length;
      if (i.children) count(i.children);
    }
  };
  count(tree.items);

  // ---- what the auto tour of Lesson 06 reads, all through the same
  // picking the mouse uses, so a point it clicks is a point that lights
  // that very item ----
  const project = v => {
    const p = v.clone().project(camera);
    return toPx(p);
  };

  // the item under the screen point (x, y), no side effects
  const pickAt = (x, y) => {
    const n = toNdc(x, y);
    const v = new THREE.Vector2(n.x, n.y);
    ray.setFromCamera(v, camera);
    const hits = ray.intersectObjects(pickMeshes(), false);
    let item = hits.length ? owner.get(hits[0].object)?.item ?? null : null;
    if (!item) item = nearestInstanceItem(x, y);
    return item;
  };

  const volOf = m => {
    const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
    return s.x * s.y * s.z;
  };

  // the screen point of an item this picking really selects: for instances
  // the instance centre nearest the item's middle; for a part a point of
  // its biggest mesh nearest the middle that pickAt confirms — the middle
  // of a tube frame or of a wall with a door is empty or belongs to another
  // item. Null when nothing of the item is pickable (off-screen, covered).
  const pickPoint = item => {
    const os = [...owner.values()].filter(o => o.item === item);
    if (!os.length) return null;
    const inst = os.find(o => o.target.ids);
    if (inst) {
      const world = (o, id) => {
        o.mesh.getMatrixAt(id, M);
        const v = new THREE.Vector3().setFromMatrixPosition(M);
        return o.mesh.localToWorld(v);
      };
      const middle = new THREE.Vector3();
      let n = 0;
      for (const o of os) if (o.target.ids) for (const id of o.target.ids) { middle.add(world(o, id)); n++; }
      if (n) middle.divideScalar(n);
      let best = null, bd = Infinity;
      for (const o of os) if (o.target.ids) for (const id of o.target.ids) {
        const d = world(o, id).distanceTo(middle);
        if (d < bd) { bd = d; best = world(o, id); }
      }
      if (best) {
        const p = project(best);
        if (pickAt(p.x, p.y) === item) return p;
      }
    }
    const GRID = [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12], [24, 0], [-24, 0], [0, 24], [0, -24],
      [36, 12], [-36, -12], [12, 24], [-12, -24], [48, 0], [-48, 0], [0, 48], [0, -48]];
    const byVol = os.filter(o => !o.target.ids).sort((a, b) => volOf(b.mesh) - volOf(a.mesh));
    for (const o of byVol) {
      const c = project(new THREE.Box3().setFromObject(o.mesh).getCenter(new THREE.Vector3()));
      for (const [dx, dy] of GRID) {
        const p = { x: c.x + dx, y: c.y + dy };
        if (pickAt(p.x, p.y) === item) return p;
      }
    }
    return null;
  };

  const itemsAtLevel = () => entries.filter(e => e.level === level).map(e => e.item);
  const optionButtons = () => [...fin.querySelectorAll('.opt')].filter(b => !b.disabled);
  const confirmButton = () => fin.querySelector('[data-a=confirm]');

  // ---- the live selection, for the product panel (panel.js): one row per
  // item with a chosen option; the total is the level-0 base plus every
  // chosen option's price. Every change dispatches choice:change, so the
  // panel re-renders without polling ----
  const basePrice = () => tree.items.reduce((s, i) => s + (i.price ?? 0), 0);
  const selection = () => {
    const rows = [];
    for (const e of entries) {
      const o = e.item.chosenOption;
      if (o) rows.push({ name: e.item.name, option: o.name, swatch: o.swatch, delta: o.price ?? 0 });
    }
    return { rows, base: basePrice(), total: basePrice() + rows.reduce((s, r) => s + r.delta, 0) };
  };
  const emit = () => window.dispatchEvent(new CustomEvent('choice:change', { detail: selection() }));

  return {
    counts: { items: nItems, taken: nTaken },
    aim, pickAt, pickPoint, itemsAtLevel, optionButtons, confirmButton,
    hovered: () => hovered, // the item under the mouse, for the real page's mask
    meshesOf,              // the meshes an item owns, for the same mask
    level: () => level,
    isFinalOpen: () => !fin.hidden,
    cardText: () => (card.hidden ? '' : card.innerText),
    selection,             // the configurator summary for the product panel
    confirmed: () => confirmed,
  };
}