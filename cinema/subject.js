// subject.js — Cinema 1: 80 La-Z-Boy James power rocking recliners + a
// 38 ft × 17 ft screen. Every measure from subject.md (published or
// ESTIMATE, methods there). Real metres everywhere: 1 unit = 1 m.
//
// Room: 16 × 22 m inside, z ∈ [-11, +11], screen on the −Z wall, seats face
// −Z. Walls are single-sided planes facing IN, so any camera outside the
// room sees straight through the near wall — no cutaways needed.
//
// The 80 recliners are ONE InstancedMesh (playbook §2/§8): multi-material
// geometry (chenille fabric + dark base as two merged groups), per-instance
// colour drives hover/taken/finish from step 5 on.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const info = { name: 'Cinema 1 — 80 James recliners + 38 ft screen' };

// real.js imports `shots` as a bare named export (the real layer flies
// between shots), and scene.js imports all seven names at link time — so
// every subject.js must provide all of them; the optional ones stay
// undefined until their step (scene.js guards each with ?. / if)
export const shots = {
  // The page opens here (scene.js: openShot = tree?.start ?? shots.hero, and
  // the entry glide-in flies to it): the top of the cinema — high behind the
  // last row, looking down the stepped rows at the screen. The back wall and
  // ceiling are single-sided facing in, so from outside they cull away.
  // The frame is pinned by geometry: from outside, the top edge must land
  // below the front-wall-top angle (+3.3° from this pose) or the frame clears
  // the wall into void, and above the screen-top angle (-3.9°) or the screen
  // crops — hence fov 41 on a steep axis. The 10.5 m proscenium wall is what
  // makes that window exist (step 3 revision of the 8.0 m estimate).
  hero: { pos: [0, 8.6, 22], target: [0, 0.3, -4], fov: 41 },
  // Step 4 camera set — the keys 1…6 fly these in this order, every flight
  // one straight line (flight.js). The story: the house → the screen from an
  // audience eye → the terraces from the aisle → the front row → one
  // recliner up close (step 5's choice tree lands here) → over the last row.
  screen: { pos: [0, 3.0, 3.0], target: [0, 3.9, -11], fov: 46 }, // audience eye mid-house, clears row 5
  rows:   { pos: [6.9, 3.6, 6.5], target: [-2, 1.4, -4], fov: 40 }, // right aisle, down the terraces
  // Stage point of view: camera in front of row 1 (row fronts run z -5.5 …
  // 9.2; screen face at z ≈ -10.9), 3.8 up — well over row 1's chair tops
  // (1.497) — looking back across the front row into the house. An earlier
  // pose sat at y 1.5 between chairs and was buried in back panels.
  front:  { pos: [-3.6, 3.8, -8.6], target: [0.8, 1.0, -3.0], fov: 42 },
  // Product three-quarter on the row-4 / col-6 recliner (chair centre
  // 0.625, 2.15, 2.15; riser top 1.60). Camera front-LEFT at ~2.4 m, fov
  // 30 so the chair nearly fills the frame and the 1.25 m-pitch neighbours
  // fall outside it. Two rejects before this: one behind the back edge
  // (back panel filled the frame), one at 3 m (neighbours crowded).
  chair:  { pos: [-1.13, 3.02, 0.46], target: [0.625, 2.15, 2.15], fov: 32 },
  back:   { pos: [0, 3.4, 9.6], target: [0, 2.4, -6], fov: 55 }, // over the last row, the whole house
  // From the screen looking out at the house (the pane's "From screen"
  // button; added AFTER the six so the keys 1…6 order is untouched). High
  // at the screen's top corner, looking down the terraces to the last row.
  fromScreen: { pos: [0, 5.6, -10.2], target: [0, 1.6, 6.5], fov: 52 },
};
export const look = { time: 'night' }; // dark base; context() sets the room's own look
export function choices(subject) {
  // Per-seat picking: one level of 80 seats, no sections. Seats live in ONE
  // InstancedMesh, so every target is { mesh, ids: [instance] } — choice.js's
  // cinema copy picks by nearest instance. Clicking a seat flies the camera
  // to the seated eye pose behind it; no card, no panel (this is a cinema
  // page, not a product configurator).
  const seats = subject.parts.seats;
  const LETTER = 'ABCDEFGH'; // rows front → back
  const idx = (r, c) => r * COLS + c;

  // seated eye: a head's height above the platform, a hand's width behind
  // the headrest — the view over your own seat, at the screen
  const seatShot = (r, c) => {
    const x = (c - (COLS - 1) / 2) * COL_PITCH;
    return {
      pos: [x, rowTopH(r) + 1.05, rowFrontZ(r) + ROW_PITCH / 2 + 0.42],
      target: [x * 0.3, SCREEN_CY, -ROOM_D / 2 + 0.15],
      fov: 50,
    };
  };

  const items = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    items.push({
      name: `Seat ${LETTER[r]}${c + 1}`,
      details: `Row ${LETTER[r]} · Seat ${c + 1} of ${COLS} · James recliner`,
      targets: [{ mesh: seats, ids: [idx(r, c)] }],
      shot: () => seatShot(r, c),
    });
  }

  return {
    name: 'Cinema 1',
    levels: ['seat'],
    start: shots.hero,
    items,
  };
}

export const product = undefined; // no store panel: this sells seats, not products


// The room's own set (scene.js calls this after the look preset): kill the
// outdoor sky and ground for the interior, then light the house the way a
// luxury recliner house does at showtime — warm cove washes down the side
// walls, a cool spill off the screen, footlights at the front row. The LED
// coves in the subject are emissive-only; these point lights are what they
// stand for. No shadow casting: the engine's dim cool sun already shapes
// the chairs, and seven unshadowed points keep the render cheap.
export function context(scene, subject) {
  const g = new THREE.Group();
  g.name = 'context';
  scene.background = new THREE.Color('#070605');
  scene.fog?.color.set('#070605');
  // the engine's 4 km ground: find it by its size and take it to near-black
  scene.traverse(o => {
    if (o.isMesh && o.geometry?.parameters?.width === 4000) o.material.color.set('#0d0d0c');
  });
  const point = (color, intensity, distance, x, y, z) => {
    const l = new THREE.PointLight(color, intensity, distance, 2);
    l.position.set(x, y, z);
    g.add(l);
  };
  point('#ff9d5c', 55, 20, -7.4, 6.6, -3);  // left cove wash, front half
  point('#ff9d5c', 55, 20, -7.4, 6.6, 5);   // left cove wash, back half
  point('#ff9d5c', 55, 20, 7.4, 6.6, -3);   // right cove wash, front half
  point('#ff9d5c', 55, 20, 7.4, 6.6, 5);    // right cove wash, back half
  point('#b9c8ff', 18, 30, 0, 4.6, -7.5);   // cool spill off the screen (r1: 30 at -8.5 blew the centre out)
  point('#ffb066', 25, 14, 0, 1.0, -6.0);   // footlights at the front row
  point('#ff9d5c', 40, 18, 0, 6.8, 9.5);    // warm wash over the back aisle
  point('#ff9d5c', 18, 10, 0, 3.2, 9.6);    // graze on the last platform's back face (r3: flat slab)
  scene.add(g);
  return g;
}

// ---------- the layout numbers (subject.md §3) ----------
const ROOM_W = 16, ROOM_D = 22, CEIL = 7.5, FRONT_WALL = 10.5; // inside dims;
// front wall raised 8.0 → 10.5 in step 3: the establishing frame from behind
// the house clears an 8 m wall into void, and a 10.5 m proscenium wall keeps
// it inside the room (the ceiling hides it from inside views). See §9.
const ROWS = 8, COLS = 10;                 // 80 seats
const COL_PITCH = 1.25, ROW_PITCH = 1.70;  // m, chair + gaps
const SEAT_W = 12.4;                       // riser width — widened from the
                                           // 12.0 estimate so the outer
                                           // chairs (±5.625 ± 0.47) don't
                                           // overhang; aisles become 1.8 m
const FRONT_CLEAR = 5.5;                   // screen wall → row 1
const ROW1_H = 0.40, ROW_RISE = 0.30;      // riser heights: +0.40 then +0.30/row
const SCREEN_W = 11.582, SCREEN_H = 5.182; // 38 ft × 17 ft
const SCREEN_BOTTOM = 1.2;                 // ESTIMATE (subject.md §2)
const SCREEN_CY = SCREEN_BOTTOM + SCREEN_H / 2; // 3.791 — screen centre

// row geometry: r = 0..7, front → back
const rowFrontZ = r => -ROOM_D / 2 + FRONT_CLEAR + r * ROW_PITCH;
const rowTopH = r => ROW1_H + r * ROW_RISE;

export function buildSubject() {
  const root = new THREE.Group();
  const parts = {};

  // ---------- materials (subject.md §5) ----------
  // Speckle noise on the big flat surfaces (critic r4: floor/walls read as
  // flat plastic): canvas grain, ~240 ± spread so it multiplies the material
  // colour instead of replacing it. Grain, not data — no seed needed.
  const noise = (base, spread, repeat) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const im = x.createImageData(128, 128);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = base + (Math.random() - 0.5) * spread;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
      im.data[i + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  // Fabric base colour is WHITE on purpose: the per-instance colour (set
  // below) IS the upholstery. Sampled from refs/chair1.png in step 3.
  const fabricMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0 });
  const baseMat = new THREE.MeshStandardMaterial({ color: '#232326', roughness: 0.7, metalness: 0.1 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: '#3b3b40', roughness: 1, metalness: 0, map: noise(225, 90, 16) });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#26262c', roughness: 0.95, metalness: 0, map: noise(232, 60, 7) });
  const ceilMat = new THREE.MeshStandardMaterial({ color: '#222228', roughness: 0.95, metalness: 0, map: noise(232, 60, 7) });
  const maskMat = new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.9, metalness: 0 });
  const screenMat = new THREE.MeshStandardMaterial({ color: '#f4f2ec', roughness: 0.85, metalness: 0 });
  // 2700 K warm LED coves — emissive only, the lighting pass (step 3) reads
  // them as the room's signature; no light sources yet.
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#201409', emissive: '#ffab5e', emissiveIntensity: 2.5, roughness: 0.6, metalness: 0,
  });

  const plane = (w, h) => new THREE.PlaneGeometry(w, h);
  const add = (name, mesh, { cast = false, receive = true } = {}) => {
    mesh.castShadow = cast; mesh.receiveShadow = receive;
    root.add(mesh); if (name) parts[name] = mesh;
    return mesh;
  };

  // ---------- the room shell ----------
  // Floor: dark grey carpet, y = 0 (the engine's 4 km ground sits at -0.1).
  const floor = new THREE.Mesh(plane(ROOM_W, ROOM_D), carpetMat);
  floor.rotation.x = -Math.PI / 2;
  add('floor', floor);

  // Walls + ceiling: inward-facing planes. Front (screen) wall is 8.0 m —
  // screen top 6.38 + mask/margin (subject.md §3); the rest 7.5 m.
  const shell = new THREE.Group();
  const mkWall = (w, h, pos, rotY, mat) => {
    const m = new THREE.Mesh(plane(w, h), mat);
    m.position.set(...pos); m.rotation.y = rotY;
    m.receiveShadow = true;
    shell.add(m);
    return m;
  };
  mkWall(ROOM_D, FRONT_WALL, [-ROOM_W / 2, FRONT_WALL / 2, 0], Math.PI / 2, wallMat);   // left, faces +x
  mkWall(ROOM_D, FRONT_WALL, [ROOM_W / 2, FRONT_WALL / 2, 0], -Math.PI / 2, wallMat);   // right, faces -x
  mkWall(ROOM_W, FRONT_WALL, [0, FRONT_WALL / 2, ROOM_D / 2], Math.PI, wallMat);        // back, faces -z
  mkWall(ROOM_W, FRONT_WALL, [0, FRONT_WALL / 2, -ROOM_D / 2], 0, wallMat); // front (screen wall), faces +z
  const ceiling = new THREE.Mesh(plane(ROOM_W, ROOM_D), ceilMat);
  ceiling.rotation.x = Math.PI / 2; // faces down
  ceiling.position.y = CEIL;
  ceiling.receiveShadow = true;
  shell.add(ceiling);
  add('shell', shell);

  // ---------- risers: 8 platforms, +0.40 then +0.30/row ----------
  // One box per row from the floor up to its top, merged into one geometry.
  const riserGeos = [];
  for (let r = 0; r < ROWS; r++) {
    const h = rowTopH(r);
    const g = new THREE.BoxGeometry(SEAT_W, h, ROW_PITCH);
    g.translate(0, h / 2, rowFrontZ(r) + ROW_PITCH / 2);
    riserGeos.push(g);
  }
  add('risers', new THREE.Mesh(mergeGeometries(riserGeos), carpetMat), { cast: true });

  // ---------- the screen (38 ft × 17 ft on the −Z wall) ----------
  const screenG = new THREE.Group();
  const mask = new THREE.Mesh(new THREE.BoxGeometry(SCREEN_W + 0.6, SCREEN_H + 0.6, 0.10), maskMat);
  mask.position.set(0, SCREEN_CY, -ROOM_D / 2 + 0.07);
  const screen = new THREE.Mesh(plane(SCREEN_W, SCREEN_H), screenMat); // matte white, non-emissive until step 3+
  screen.position.set(0, SCREEN_CY, -ROOM_D / 2 + 0.13);
  mask.receiveShadow = true; screen.receiveShadow = true;
  screenG.add(mask, screen);
  add('screen', screenG);

  // ---------- LED coves: step noses + side-wall washes (2700 K) ----------
  const coveGeos = [];
  for (let r = 0; r < ROWS; r++) { // one strip along every step nose
    const g = new THREE.BoxGeometry(SEAT_W, 0.035, 0.035);
    g.translate(0, rowTopH(r) - 0.03, rowFrontZ(r) + 0.02);
    coveGeos.push(g);
  }
  for (const x of [-ROOM_W / 2 + 0.07, ROOM_W / 2 - 0.07]) { // side-wall coves
    const g = new THREE.BoxGeometry(0.04, 0.04, ROOM_D - 0.4);
    g.translate(x, CEIL - 0.2, 0);
    coveGeos.push(g);
  }
  add('coves', new THREE.Mesh(mergeGeometries(coveGeos), ledMat), { receive: false });

  // ---------- the recliner: one geometry, two material groups ----------
  // James power rocking recliner, published 0.940 W × 0.965 D × 1.080 H m
  // (subject.md §1). Built UPRIGHT facing −Z, origin at floor centre; the
  // silhouette follows the refs (§7): boxy side panels down to a low plinth,
  // pillowtop arms, tall two-cushion back (lower cushion + headrest pillow),
  // plump seat cushion, rocker skids, control pad on the right outer arm.
  // RoundedBoxGeometry (r160) is non-indexed, BoxGeometry is indexed — every
  // part is flattened to non-indexed so the merges below accept them all.
  const flat = g => (g.index ? g.toNonIndexed() : g);
  const box = (w, h, d, x, y, z, rx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    g.translate(x, y, z);
    return flat(g);
  };
  const pillow = (w, h, d, r, x, y, z, rx = 0) => {
    const g = new RoundedBoxGeometry(w, h, d, 3, r);
    if (rx) g.rotateX(rx);
    g.translate(x, y, z);
    return flat(g);
  };

  const BACK_TILT = 0.14; // ≈ 8°, the powered recline lean of an upright chair
  const fabric = [
    box(0.13, 0.37, 0.88, -0.40, 0.335, 0), box(0.13, 0.37, 0.88, 0.40, 0.335, 0), // side panels
    box(0.68, 0.30, 0.12, 0, 0.30, -0.38),                                          // front apron
    pillow(0.68, 0.20, 0.56, 0.06, 0, 0.415, -0.03),                                // seat cushion, top ≈ 0.51
    box(0.81, 0.66, 0.14, 0, 0.74, 0.39, BACK_TILT),                                // back structure
    pillow(0.64, 0.42, 0.17, 0.05, 0, 0.66, 0.28, BACK_TILT),                       // lower back cushion
    pillow(0.60, 0.26, 0.16, 0.05, 0, 0.965, 0.30, 0.10),                           // headrest pillow
    pillow(0.14, 0.15, 0.82, 0.05, -0.40, 0.555, -0.02),                            // arms, top ≈ 0.63 (25 in)
    pillow(0.14, 0.15, 0.82, 0.05, 0.40, 0.555, -0.02),
  ];
  const baseParts = [
    box(0.09, 0.05, 0.88, -0.33, 0.025, 0), box(0.09, 0.05, 0.88, 0.33, 0.025, 0),  // rocker skids
    box(0.88, 0.10, 0.88, 0, 0.10, 0),                                              // fabric-wrapped plinth
    box(0.02, 0.09, 0.14, 0.475, 0.55, -0.12),                                      // control pad, right arm
  ];
  // merge per material, then merge the two into ONE geometry with two groups
  // → InstancedMesh([fabricMat, baseMat]) draws both in one instanced pass.
  const chairGeo = mergeGeometries([mergeGeometries(fabric), mergeGeometries(baseParts)], true);

  // ---------- 80 seats: 8 rows × 10, one InstancedMesh ----------
  const RECLINERS = ROWS * COLS;
  const seats = new THREE.InstancedMesh(chairGeo, [fabricMat, baseMat], RECLINERS);
  const m = new THREE.Matrix4();
  const tint = new THREE.Color('#66635c'); // sampled from refs/chair1.png: median
                                           // of six 9×9 fabric patches (Lesson-03
                                           // rule); the critic loop may tune it
  let i = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      m.makeTranslation((c - (COLS - 1) / 2) * COL_PITCH, rowTopH(r), rowFrontZ(r) + ROW_PITCH / 2);
      seats.setMatrixAt(i, m);
      seats.setColorAt(i, tint);
      i++;
    }
  }
  seats.instanceMatrix.needsUpdate = true;
  seats.instanceColor.needsUpdate = true;
  seats.castShadow = true; seats.receiveShadow = true;
  root.add(seats); parts.seats = seats;
  console.log(`${RECLINERS} recliners, ${ROWS} rows × ${COLS} — one InstancedMesh, facing the −Z screen`);

  return { root, parts };
}
