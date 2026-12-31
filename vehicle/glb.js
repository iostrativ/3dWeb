import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// glb.js — the licensed Tank 500 (Part D): load, normalise, seat, tag.
//
// Asset: vehicle/assets/tank_500_great_wall_motors.glb — 225 MB, CC-BY-4.0,
// Sketchfab, panderlaike_design (the credit line on the page is REQUIRED;
// see index.html / subject.md). Dossier: docs/vehicle-rebuild-plan.md §8.
// The binary is git-ignored (*.glb) — never commit it.
//
// Measured facts (2026-12-30, matrix-aware world-bbox diagnostic):
// - Orientation out of the box is ALREADY correct for this scene: nose at
//   +Z (headlight "svet" meshes at z ≈ +5.5, tail "Stop_chrom" at z ≈ −4.8),
//   up is +Y. No yaw needed. (The root node carries a Z-up→Y-up matrix and
//   57 nodes carry matrices — GLTFLoader applies them; local bounds are
//   meaningless, everything below measures the WORLD box.)
// - The asset's own proportions: tyre ø 1.882 u, track 3.992 u, wheelbase
//   6.756 u. At a uniform scale of ≈0.417 these land within ±2% of the
//   published figures (tyre ø 0.773 m, track 1.635 m, wheelbase 2.850 m) —
//   but the body is ~5% short in LENGTH (4.80 m vs the published 5.078 m).
//   So: ONE uniform scale, anchored to the published HEIGHT (1.905 m — the
//   stance is the dimension the eye reads on an SUV), and the length gap is
//   accepted as the asset's own proportion. Per-axis stretching to the full
//   published box was rejected: it would turn the round tyres into
//   ellipsoids (0.785 × 0.830 m) to buy a length nobody measures on screen.
// - Body paint material is "Craska" (ships dark slate — see ONYX below).
//   Only 2 nodes are literally named "carpaint": meshes are tagged by
//   MATERIAL identity, never by node name.
// - D2 material facts (measured from the GLB JSON): Steklo (windshield)
//   carries emissive 0.2 grey + alpha 0.14 — that grey emissive is what
//   blew it out white against the bright cove. Steklo_zad (rear glass) has
//   WHITE base + emissive #ff0000 × strength 10 — a glowing red slab. svet
//   (headlights) emissive 0.56 grey. All three are tuned in tuneMaterials().
// - Part C (2026-12-30, sweep vs the refs in docs/compare/): C1 turned the
//   svet emissive OFF and darkened its base — the shipped 0.56 grey read as
//   a uniform white blob at front/quarter, the refs' unlit lamps read as
//   crisp elements. C2 gave the window-surround loop (incl. B/C pillars,
//   one Chrom mesh) a dark-satin clone: at dead-side the shipped mirror
//   chrome showed bright pillar strips while the refs' greenhouse is one
//   continuous dark band. Both keyed by MATERIAL NAME / geometric bbox,
//   never node names.
// - Part E (2026-12-31, user request + census/sweep): E1 darkened the lamp
//   INTERIORS — on Ivory White the unlit clusters still read as white
//   blobs because the reflector meshes (Metal/Chrom/material_0) behind the
//   clear covers were mirror-bright; a ray census + captured sweep picked
//   a dark-grey clone for exactly the 13 reflector meshes, with a z.max
//   cut at 2.29 that keeps the grille chrome (bars reach z 2.39) untouched.
//   E2 gave the door handles silver: the census proved the handles are
//   UNWELDED islands inside the Craska door mesh (no separate node, no
//   protrusion past the door surface), so they are split out geometrically
//   (connected components + handle-band bbox rule) into a sibling mesh
//   wearing a satin-silver clone.
// - Part F (2026-12-31, user request + hide-test): the rear badges. Census
//   + hide test proved "TANK" and "500/V6" are two SEPARATE Chrom meshes
//   (the camera looks from BEHIND, so world +x is screen-left: the x>0 mesh
//   is TANK, the x<0 mesh is 500-over-V6). They wear the shared Chrom and
//   never repaint — but mirror chrome in a white cove reflects white, so on
//   Ivory White they read as vanishing (p1/p2). Fix: a dedicated satin-
//   silver clone (the Chrom_ruchki recipe) on both, and the V6 row DELETED
//   (triangles with centroid y < 0.7225 — the 500/V6 glyph gap is
//   0.718..0.728, and every TANK glyph sits at >= 0.725, so one uniform
//   rule only ever hits V6). Geometric rule, never node names: Chrom mesh,
//   bbox y 0.66..0.80, |cx| >= 0.4, z.max <= -2.22 — spares the plate
//   frame (y 0.91..1.14), the bumper step (y 0.62..0.66), the trim loop
//   (y 0.80..1.26) and all front chrome.
// - Part G (2026-12-31, user request + hide/ray census): the tailgate band.
//   The wing garnish between the tail lamps tapers at the sides (dark gaps
//   under the tapered ends), and the panel behind it is a FRAME — rays
//   through the band's middle pass into the cargo area — so the fill must
//   close the opening, not just tint it. The wing island (38,656 tris,
//   y 1.134..1.259, x -0.702..0.686, the most-proud chrome at z -2.313)
//   is REMOVED by an island rule (Chrom mesh + island bbox y 1.10..1.30 +
//   x span >= 1.2 + z.min <= -2.28 + island stays rear (z.max <= -2.15) +
//   y span <= 0.20 — the side panels (y from 0.80), the handle surround
//   (y from 0.91, x span 0.89), the sliver (696 tris) and any full-length
//   chrome strip all fail it) and a full-width satin slab takes its place
//   lamp-to-lamp: x -0.703..0.687, y 1.132..1.262, and the front face
//   DOMES with the body (z -2.315 at the centre — the old wing's own
//   prominence was -2.313 — to -2.240 at the ends; a flat box was built
//   first and rejected on pixels as a floating plate), 10 cm thick so
//   every edge stays buried in the body. The +5 mm shift clears the
//   frame's opening lip (measured to z -2.286 at x ~±0.40 — it poked
//   through a shallower dome). Material: Chrom_polosa, the E2
//   sweep-decided satin.
// - Part H (2026-12-31, user request: "rear like refs/tank500/rear.png —
//   tyre cover a little right of the middle + a trunk handle"): the press
//   rear shows an EXTERNAL SPARE under a body-coloured dome cover, right of
//   the centreline (measured off the shot at 344 px/m: centre world
//   x -0.128, y 1.05, R 0.375), a satin name plate at band height and a
//   horizontal handle left of it (x 0.34..0.62, y 1.00..1.13). The asset's
//   gate instead carries a chrome trapezoid (Object_111, 55k tris, the
//   most-proud chrome at z -2.321) in the middle — census-proven absent
//   from every press ref. The gate is LAYERED (skin Object_256 Craska
//   -2.22..-2.33, lower bulge Object_249 to -2.40, glass from y 1.35,
//   bumper chrome to -2.405), so: (1) the trapezoid is EMPTIED by a
//   geometric rule (all-Chrom mesh, bbox y 0.85..1.20, x span >= 0.8,
//   z.min <= -2.30, |cx| <= 0.25 — its ~30 decorative islands live inside
//   the same footprint and go with it); (2) the cover is a thin-rimmed
//   dome SHELL (front z -2.48 peak / -2.375 rim, thickness 0.225->0.015
//   rim-ward, back buried at the centre) wearing the CRASKA instance —
//   it repaints with the finish; (3) the name plate (Chrom_nakladka, the
//   E2 satin recipe) follows the dome at y 1.21; (4) a small dark keyhole
//   sits below the plate; (5) the handle is a SURFACE-FOLLOWING pair —
//   pocket plate (chernota — dark on both finishes, j4-proven) + grab bar
//   (Craska, paintable) raycast onto the skin at build time. No "GWM TANK"
//   lettering on the plate (honest gap — that needs a texture).
//   The asset ships no per-material envMapIntensity, so every surface also
//   gets one here (userData.envTuned — scene.js's preset pass then skips it).

// published measures (subject.md §1): 5.078 × 1.934 × 1.905 m (L × W × H)
const PUBLISHED_HEIGHT = 1.905;

// the project's canonical Onyx Black (hand-built era + the swatch UI). The
// asset does NOT ship in it: Craska's baseColorFactor is LINEAR
// [0.033, 0.043, 0.063] = sRGB ≈ #333A45, a dark slate (the dossier's
// "#030406" was a misread of the linear floats as hex digits). So the
// factory finish is written once at load — see loadTank().
const ONYX = '#121316';

// Camera poses — the same coordinates the hand-built era used (the GLB is
// normalised to the same measures and the same +Z-nose convention), so the
// entry glide, the keys 1…N and every deep link keep working. Exterior only:
// the interior axis is ON HOLD (the asset has no cabin), so the cabin/seat
// poses are gone with it.
export const shots = {
  // front ¾, the same bearing as refs/tank500/hero.jpeg
  hero:  { pos: [5.2, 1.75, 5.6],  target: [0, 0.85, 0],     fov: 38 },
  front: { pos: [0, 1.45, 7.6],    target: [0, 0.90, 0],     fov: 33 },
  side:  { pos: [7.8, 1.40, 0.1],  target: [0, 0.85, 0],     fov: 36 },
  rear:  { pos: [0.5, 1.60, -7.4], target: [0, 0.90, -0.2],  fov: 33 },
};
export const look = { time: 'studio' }; // clean studio cove (handoff decision)

// Load + normalise + seat + tag. Resolves with everything the page needs:
// { root, paint (the one Craska material instance), paintMeshes, meshes,
//   tris, size (the seated world size, m) }.
export async function loadTank(url) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const root = gltf.scene;
  root.updateMatrixWorld(true);

  // ---- normalise: world bbox → one uniform scale, anchored on height ----
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const s = PUBLISHED_HEIGHT / size.y;
  root.scale.setScalar(s);
  root.updateMatrixWorld(true);

  // ---- seat: centre X/Z on the origin, drop the tyres onto y = 0 ----
  const seated = new THREE.Box3().setFromObject(root);
  const centre = seated.getCenter(new THREE.Vector3());
  root.position.set(-centre.x, -seated.min.y, -centre.z);
  root.updateMatrixWorld(true);

  // ---- tag: paint by material identity (never node names) + shadows ----
  // GLTFResult carries no materials array — the paint material is found by
  // walking the scene: the material of the first mesh named "Craska"
  const meshes = [];
  root.traverse(o => { if (o.isMesh) meshes.push(o); });
  const paint = meshes.find(o => o.material?.name === 'Craska')?.material ?? null;
  // the factory finish IS written once (the asset ships in dark slate, not
  // our Onyx — see ONYX above); every later Onyx click writes the same
  // value, so the car never shifts between load and a repaint round-trip
  if (paint) paint.color.set(ONYX);
  let paintMeshes = 0, tris = 0;
  for (const o of meshes) {
    const g = o.geometry;
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    o.castShadow = true;
    o.receiveShadow = true;
    if (paint && o.material === paint) { o.userData.paintable = true; paintMeshes++; }
  }

  // ---- D2 material pass: glass, lenses, per-surface reflections ----
  tuneMaterials(root, meshes);

  // ---- Part E: lamp interiors + silver door handles (geometry surgery
  // for the handles — see silverHandles(); runs after the material pass) ----
  const handleIslands = silverHandles(root, meshes);

  // ---- Part F: rear badges — satin silver + V6 removed (see badges()) ----
  badges(root, meshes);

  // ---- Part G: tailgate band — wing out, full-width satin cover in ----
  bandTrim(root, meshes);

  // ---- Part H: spare-tyre cover + tailgate handle (see hatchTrim()) ----
  hatchTrim(root, meshes, paint);

  const finalBox = new THREE.Box3().setFromObject(root);
  const fs = finalBox.getSize(new THREE.Vector3());
  console.log(`tank glb: ${meshes.length} meshes, ~${Math.round(tris / 1000)}k tris, ${paintMeshes} paint meshes, scale ${s.toFixed(4)}`);
  // honest sizes: H is the anchor (exact); W includes the mirrors (the
  // published 1.934 is body-only); L is the asset's own ~5% short proportion
  console.log(`tank sized: ${fs.x.toFixed(3)} x ${fs.y.toFixed(3)} x ${fs.z.toFixed(3)} m (W x H x D; W incl. mirrors, L per asset)`);

  return { root, paint, paintMeshes, meshCount: meshes.length, tris, size: fs };
}

// ---- D2: the material pass (see the D2 facts in the header) ----
// The asset's glass and lens materials were authored for a turntable, not
// for this cove: Steklo's grey emissive + 14% alpha reads as a white slab
// against the bright cyclorama, Steklo_zad (tail lenses) is a white base
// under red emissive ×10 — pink wash — and nothing carries an
// envMapIntensity of its own. Everything below is keyed by MATERIAL NAME
// (the one identity the asset is consistent on), never node names.
function tuneMaterials(root, meshes) {
  // material name -> instance (first wearer wins; the GLB shares instances)
  const byName = new Map();
  for (const o of meshes) {
    for (const m of [].concat(o.material)) {
      if (m?.name && !byName.has(m.name)) byName.set(m.name, m);
    }
  }

  // the headlight covers wear Steklo like every other pane — but they sit
  // OVER the lit svet lamps, so they must stay clear glass or the lamps go
  // dark. Split rule is geometric, not by name: a Steklo mesh whose world
  // box touches a svet mesh's world box (grown a touch) is a lamp cover.
  const boxOf = o => new THREE.Box3().setFromObject(o).expandByScalar(0.15);
  const lampBoxes = meshes.filter(o => o.material?.name === 'svet').map(boxOf);
  const lampGlass = byName.get('Steklo')?.clone() ?? null;
  if (lampGlass) { lampGlass.name = 'Steklo_lampa'; byName.set('Steklo_lampa', lampGlass); }
  for (const o of meshes) {
    if (o.material?.name === 'Steklo' && lampGlass && lampBoxes.some(b => boxOf(o).intersectsBox(b))) {
      o.material = lampGlass;
    }
  }

  // C2 (Part C): the window-surround loop (frame + B/C pillars) ships in
  // Chrom — mirror-bright at dead-side, while the refs' greenhouse (leftside
  // + rearleftquarter cards) is one continuous dark band. Geometric rule,
  // census-proven unique on this asset: a Chrom mesh whose world box sits in
  // the window band (y.min > 1.1, y.max > 1.5) and spans both flanks
  // (x-span > 1.4). Dark satin metal clone — never a node name.
  const surround = meshes.filter(o => {
    if (![].concat(o.material).some(m => m?.name === 'Chrom')) return false;
    const b = new THREE.Box3().setFromObject(o);
    return b.min.y > 1.1 && b.max.y > 1.5 && (b.max.x - b.min.x) > 1.4;
  });
  const surroundMat = byName.get('Chrom')?.clone() ?? null;
  if (surroundMat && surround.length) {
    surroundMat.name = 'Chrom_okna';
    surroundMat.color.set('#26282b');
    surroundMat.metalness = 1;
    surroundMat.roughness = 0.32;
    surroundMat.envMapIntensity = 0.9;
    surroundMat.userData.envTuned = true;
    byName.set('Chrom_okna', surroundMat);
    for (const o of surround) { o.material = surroundMat; o.userData.surroundDark = true; }
  }

  // E1 (Part E): the lamp INTERIORS. C1 darkened the svet faces, but on
  // Ivory White the clusters still read as white blobs: the reflector
  // meshes behind the clear Steklo_lampa covers (Metal bowls, Chrom rings,
  // material_0 panels) are mirror-bright and bounce the cove straight
  // back. Census-proven rule (sweep g1, 2026-12-31): a mesh whose world
  // box touches a svet box (grown 0.12) AND whose material is entirely
  // {Metal, Chrom, material_0} AND whose z.max ≤ 2.29 — the z cut is what
  // keeps the GRILLE chrome (bars at z 2.2..2.39, surround at 2.36) out:
  // every lamp reflector ends by z 2.28. 13 meshes on this asset.
  const lightTouch = meshes.filter(o => o.material?.name === 'svet')
    .map(o => new THREE.Box3().setFromObject(o).expandByScalar(0.12));
  const interior = meshes.filter(o => {
    const names = [].concat(o.material).map(m => m?.name ?? '?');
    if (!names.every(n => n === 'Metal' || n === 'Chrom' || n === 'material_0')) return false;
    const b = new THREE.Box3().setFromObject(o);
    return b.max.z <= 2.29 && lightTouch.some(lb => lb.intersectsBox(b));
  });
  const interiorMat = byName.get('Metal')?.clone() ?? null;
  if (interiorMat && interior.length) {
    interiorMat.name = 'Svet_interior';
    interiorMat.color.set('#4a4d52');
    interiorMat.metalness = 0.6;
    interiorMat.roughness = 0.5;
    interiorMat.envMapIntensity = 0.6;
    interiorMat.userData.envTuned = true;
    byName.set('Svet_interior', interiorMat);
    for (const o of interior) { o.material = interiorMat; o.userData.lampInterior = true; }
  }

  // per-surface tuning. color/opacity/roughness/emissive fix the blowouts;
  // env is the per-material envMapIntensity (userData.envTuned — scene.js's
  // preset pass then leaves these alone). Values are the cove-tuned set:
  // paint a touch rougher than the asset's mirror 0.035 (the hard-edged
  // white RectAreaLight quads on the hood soften), chrome/metal crisp,
  // glass dark-tinted and glossy, lenses deep red instead of pink.
  const TUNE = {
    Craska:        { roughness: 0.08, env: 1.0 },
    Chrom:         { env: 1.3 },
    Chrom_krashy:  { env: 1.1 },
    Metal:         { env: 1.1 },
    Glynec:        { env: 1.0 },
    // glass env stays at sheen level (0.1, measured twice): RoomEnvironment's
    // emissive boxes radiate ~20, so 4% Fresnel x 20 x env reads as a flat
    // light-grey slab on any head-on pane (the side capture at 1.2 AND 0.35).
    // The studio streaks the glass needs come from the RectAreaLights'
    // DIRECT specular, which does not ride envMapIntensity — so low env
    // costs nothing there; what it costs is the env sheen, which was the
    // slab anyway.
    Steklo:        { color: '#10141a', opacity: 0.85, roughness: 0.07, emissive: '#000000', env: 0.1 },
    Steklo_lampa:  { color: '#cfd6dd', opacity: 0.35, roughness: 0.08, emissive: '#000000', env: 1.0 },
    Steklo_zad:    { color: '#7a0d0d', opacity: 0.55, roughness: 0.15, emissive: '#ff2020', emissiveIntensity: 0.8, env: 0.9 },
    Stop_chrom:    { emissiveIntensity: 1.0, env: 1.0 },
    // C1 (Part C): the shipped emissive #c5c5c5 (= linear 0.56) blew the
    // whole cluster to a white blob at front/quarter vs the refs' crisp
    // UNLIT 4-element lamps (sweep s0..s3, 2026-12-30): emissive OFF, base
    // to a dark housing grey — the Steklo_lampa cover's sheen plus the
    // geometry now read the elements instead of a glow.
    svet:          { color: '#3a3d42', emissive: '#000000', env: 0.6 },
    chernota:      { env: 0.6 },
    Plastic:       { env: 0.6 },
    'Tire.001':    { env: 0.5 },
    'Material.017': { env: 0.5 },
    material_0:    { env: 1.0 },
  };
  for (const [name, t] of Object.entries(TUNE)) {
    const m = byName.get(name);
    if (!m) { console.log(`tune: no material "${name}" (skipped)`); continue; }
    if (t.color !== undefined) m.color.set(t.color);
    if (t.opacity !== undefined) { m.transparent = true; m.opacity = t.opacity; }
    if (t.roughness !== undefined) m.roughness = t.roughness;
    if (t.emissive !== undefined) m.emissive.set(t.emissive);
    if (t.emissiveIntensity !== undefined) m.emissiveIntensity = t.emissiveIntensity;
    if (t.env !== undefined) { m.envMapIntensity = t.env; m.userData.envTuned = true; }
  }
  console.log(`tank tuned: ${byName.size} materials, ${lampBoxes.length ? lampGlass?.name ?? 'lamp glass' : 'no lamp covers found'}, surround ${surround.length ? `${surround.length} meshes → ${surroundMat.name}` : 'none found'}, interior ${interior.length ? `${interior.length} meshes → ${interiorMat.name}` : 'none found'}`);
}

// E2 (Part E): the door handles, made silver. The census (2026-12-31)
// proved the handles are NOT separate nodes and do NOT protrude past the
// door surface — they are unwelded connected-component islands inside the
// Craska door mesh, so a material swap can never reach them. This splits
// them out GEOMETRICALLY: connected components per Craska mesh in the
// handle band, handle rule = big island (≥ 400 tris — excludes the little
// seam tabs and mirror fragments the census also found), handle height
// (y centre 1.05..1.25), on a flank (|cx| ≥ 0.84), thin and Z-elongated
// (sx < 0.12, sy ≤ 0.06, 0.07 ≤ sz ≤ 0.4 — a handle bar, not a panel).
// On this asset that picks exactly the 8 islands of the 4 handles (2
// pieces each). The triangles are MOVED (index surgery — no vertices are
// altered, so there are no cracks) into a sibling mesh wearing a satin
// silver clone of Chrom; the source keeps its paintable tag, the sibling
// does NOT, so the handles stay silver under every repaint.
function silverHandles(root, meshes) {
  const box = new THREE.Box3();
  const inBand = o => {
    box.setFromObject(o);
    return box.max.y > 1.0 && box.min.y < 1.3 && box.max.z > -1.4 && box.min.z < 0.4 &&
      (box.max.x > 0.7 || box.min.x < -0.7);
  };
  const trunks = meshes.filter(o =>
    [].concat(o.material).every(m => m?.name === 'Craska') && inBand(o));
  const chrom = meshes.find(o => o.material?.name === 'Chrom')?.material;
  const silver = chrom?.clone() ?? null;
  if (silver) {
    silver.name = 'Chrom_ruchki';
    silver.color.set('#c7cbd1');
    silver.metalness = 1;
    // 0.35, sweep-decided (m-rough022/035/05): the handle islands are
    // low-poly, so mirror metal (0.22) sparkles facet-wise at close range;
    // 0.5 went chalky. 0.35 = satin silver, clean at viewing distance.
    silver.roughness = 0.35;
    silver.envMapIntensity = 1.0;
    silver.userData.envTuned = true;
  }
  const v = new THREE.Vector3();
  let islands = 0, movedTris = 0;
  for (const mesh of trunks) {
    const g = mesh.geometry;
    if (!g.index) continue;
    const arr = g.index.array;
    const nTri = arr.length / 3;
    // union-find over triangles sharing vertices
    const parent = new Int32Array(nTri);
    for (let i = 0; i < nTri; i++) parent[i] = i;
    const find = a => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
    const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[b] = a; };
    const byVert = new Map();
    for (let t = 0; t < nTri; t++) {
      for (let k = 0; k < 3; k++) {
        const vi = arr[t * 3 + k];
        let list = byVert.get(vi);
        if (!list) { list = []; byVert.set(vi, list); }
        list.push(t);
      }
    }
    for (const list of byVert.values())
      for (let i = 1; i < list.length; i++) union(list[0], list[i]);
    // component census in WORLD space
    mesh.updateWorldMatrix(true, false);
    const m4 = mesh.matrixWorld;
    const pos = g.attributes.position;
    const comps = new Map();
    for (let t = 0; t < nTri; t++) {
      const r = find(t);
      let e = comps.get(r);
      if (!e) { e = { tris: 0, min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }; comps.set(r, e); }
      e.tris++;
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(pos, arr[t * 3 + k]).applyMatrix4(m4);
        e.min[0] = Math.min(e.min[0], v.x); e.min[1] = Math.min(e.min[1], v.y); e.min[2] = Math.min(e.min[2], v.z);
        e.max[0] = Math.max(e.max[0], v.x); e.max[1] = Math.max(e.max[1], v.y); e.max[2] = Math.max(e.max[2], v.z);
      }
    }
    const handleRoots = new Set();
    for (const [r, e] of comps) {
      const sx = e.max[0] - e.min[0], sy = e.max[1] - e.min[1], sz = e.max[2] - e.min[2];
      const cx = (e.min[0] + e.max[0]) / 2, cy = (e.min[1] + e.max[1]) / 2;
      if (e.tris >= 400 && Math.abs(cx) >= 0.84 && cy > 1.05 && cy < 1.25 &&
          sx < 0.12 && sy <= 0.06 && sz >= 0.07 && sz <= 0.4) handleRoots.add(r);
    }
    if (!handleRoots.size || !silver) continue;
    // NB: the index arrays must hold VERTEX indices (setIndex semantics) —
    // triangle ids here would reference out-of-range vertices (the 2026-12-31
    // Part E bug: shattered handles + a corrupted source band).
    const keep = [], take = [];
    for (let t = 0; t < nTri; t++) {
      const dest = handleRoots.has(find(t)) ? take : keep;
      for (let k = 0; k < 3; k++) dest.push(arr[t * 3 + k]);
    }
    // extract into a sibling mesh sharing the source's attribute buffers
    const gTake = new THREE.BufferGeometry();
    for (const name of Object.keys(g.attributes)) gTake.setAttribute(name, g.attributes[name]);
    gTake.setIndex(take);
    gTake.computeBoundingBox();
    gTake.computeBoundingSphere();
    const handleMesh = new THREE.Mesh(gTake, silver);
    handleMesh.name = `${mesh.name}_handles`;
    handleMesh.position.copy(mesh.position);
    handleMesh.quaternion.copy(mesh.quaternion);
    handleMesh.scale.copy(mesh.scale);
    handleMesh.castShadow = true;
    handleMesh.receiveShadow = true;
    handleMesh.userData.handles = true;
    mesh.parent.add(handleMesh);
    g.setIndex(keep); // the source loses exactly the moved triangles
    g.computeBoundingBox();
    g.computeBoundingSphere();
    islands += handleRoots.size;
    movedTris += take.length / 3;
  }
  if (islands) console.log(`tank handles: ${islands} islands, ${movedTris} tris → ${silver.name}`);
  return islands;
}

// F (Part F): the rear badges — satin silver, and V6 gone. See the header
// facts: two separate Chrom meshes (TANK on the x>0 side, 500/V6 on the
// x<0 side as seen from behind), mirror chrome that vanishes on Ivory in a
// white cove. The rule below is geometric (bbox band + flank offset + z
// cut); the V6 deletion is the centroid-y split at 0.7225, which sits in
// the 0.718..0.728 glyph gap and below every TANK glyph (>= 0.725).
function badges(root, meshes) {
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  const picks = [];
  for (const o of meshes) {
    if (![].concat(o.material).every(m => m?.name === 'Chrom')) continue;
    box.setFromObject(o);
    const cx = (box.min.x + box.max.x) / 2;
    if (box.min.y < 0.66 || box.max.y > 0.80) continue;  // spares step / plate / trim
    if (Math.abs(cx) < 0.4 || box.max.z > -2.22) continue; // spares centre + front chrome
    picks.push(o);
  }
  if (!picks.length) { console.log('tank badges: none found'); return { meshes: 0, removed: 0 }; }
  const chrom = meshes.find(o => o.material?.name === 'Chrom')?.material;
  const badgeMat = chrom?.clone() ?? null;
  if (badgeMat) {
    badgeMat.name = 'Chrom_emblema';
    badgeMat.color.set('#c7cbd1');
    badgeMat.metalness = 1;
    badgeMat.roughness = 0.35; // the Chrom_ruchki recipe, sweep-decided in E2
    badgeMat.envMapIntensity = 1.0;
    badgeMat.userData.envTuned = true;
  }
  let removed = 0;
  for (const o of picks) {
    if (badgeMat) { o.material = badgeMat; o.userData.badge = true; }
    const g = o.geometry;
    if (!g.index) continue;
    const arr = g.index.array;
    const pos = g.attributes.position;
    o.updateWorldMatrix(true, false);
    const m4 = o.matrixWorld;
    const keep = [];
    let cut = 0;
    for (let t = 0; t < arr.length / 3; t++) {
      let cy = 0;
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(pos, arr[t * 3 + k]).applyMatrix4(m4);
        cy += v.y / 3;
      }
      // vertex indices, not triangle ids (setIndex semantics — the Part E bug)
      if (cy < 0.7225) cut++;
      else for (let k = 0; k < 3; k++) keep.push(arr[t * 3 + k]);
    }
    if (cut) { g.setIndex(keep); removed += cut; }
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }
  console.log(`tank badges: ${picks.length} meshes → ${badgeMat?.name ?? '?'}, ${removed} V6 tris removed`);
  return { meshes: picks.length, removed };
}

// G (Part G): the tailgate band. The wing garnish between the tail lamps
// tapers at the sides and the panel behind it is a FRAME (rays through the
// band's middle pass into the cargo area), so the fix is a real slab: the
// wing island is REMOVED and a full-width satin cover closes the band
// lamp-to-lamp. Island rule (geometric, never names): on a mesh whose
// material is entirely Chrom, an island with >= 10k tris, bbox y 1.10..1.30,
// x span >= 1.2, z.min <= -2.28, z.max <= -2.15 (stays in the rear zone —
// spares any full-length chrome strip) and y span <= 0.20 — picks exactly
// the wing (38,656 tris, y 1.134..1.259, x -0.702..0.686, z -2.313..-2.209).
// The side panels (y from 0.80), the handle surround (y from 0.91, x span
// 0.89) and the thin sliver (696 tris) all fail the rule.
function bandTrim(root, meshes) {
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  let host = null, removed = 0;
  for (const o of meshes) {
    if (![].concat(o.material).every(m => m?.name === 'Chrom')) continue;
    box.setFromObject(o);
    if (box.min.z > -2.1 || box.max.y < 1.05 || box.min.y > 1.35) continue; // not in the band
    const g = o.geometry;
    if (!g.index) continue;
    const arr = g.index.array;
    const pos = g.attributes.position;
    const n = arr.length / 3;
    // island census: union-find over the index, world-space bboxes
    const parent = Array.from({ length: pos.count }, (_, i) => i);
    const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[b] = a; };
    o.updateWorldMatrix(true, false);
    const m4 = o.matrixWorld;
    for (let t = 0; t < n; t++) for (let k = 1; k < 3; k++) union(arr[t * 3], arr[t * 3 + k]);
    const comps = new Map();
    for (let t = 0; t < n; t++) {
      const r = find(arr[t * 3]);
      let e = comps.get(r);
      if (!e) { e = { tris: 0, min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }; comps.set(r, e); }
      e.tris++;
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(pos, arr[t * 3 + k]).applyMatrix4(m4);
        e.min[0] = Math.min(e.min[0], v.x); e.min[1] = Math.min(e.min[1], v.y); e.min[2] = Math.min(e.min[2], v.z);
        e.max[0] = Math.max(e.max[0], v.x); e.max[1] = Math.max(e.max[1], v.y); e.max[2] = Math.max(e.max[2], v.z);
      }
    }
    const kills = new Set();
    for (const [r, e] of comps) {
      if (e.tris >= 10000 && e.min[1] >= 1.10 && e.max[1] <= 1.30 &&
          e.max[0] - e.min[0] >= 1.2 && e.min[2] <= -2.28 && e.max[2] <= -2.15 &&
          e.max[1] - e.min[1] <= 0.20) kills.add(r);
    }
    if (!kills.size) continue;
    const keep = [];
    for (let t = 0; t < n; t++) {
      if (kills.has(find(arr[t * 3]))) { removed++; continue; }
      // vertex indices, not triangle ids (setIndex semantics — the Part E bug)
      for (let k = 0; k < 3; k++) keep.push(arr[t * 3 + k]);
    }
    g.setIndex(keep);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    host = o;
  }
  if (!host) { console.log('tank band: wing not found'); return null; }
  const chrom = meshes.find(o => o.material?.name === 'Chrom')?.material;
  const mat = chrom?.clone() ?? null;
  if (mat) {
    mat.name = 'Chrom_polosa';
    mat.color.set('#c7cbd1');
    mat.metalness = 1;
    mat.roughness = 0.35; // the Chrom_ruchki recipe, sweep-decided in E2
    mat.envMapIntensity = 1.0;
    mat.userData.envTuned = true;
  }
  // the cover follows the tailgate's bow — a flat box was built first and
  // rejected on pixels (g5: a floating plate at 3/4, ends standing ~8 cm
  // off the curving body). Front face domes from z -2.315 at the centre
  // (the old wing's prominence was -2.313) to -2.240 at the ends (a tuck
  // into the lamp/frame junction), 10 cm thick so every edge stays buried:
  // world x -0.703..0.687 (the wing's own span, 1 mm off the lens edges),
  // y 1.132..1.262 (overlaps the frame/surround seams by ~2 mm). The +5 mm
  // forward shift vs the first dome is measured: the frame's opening lip
  // (Object_211) bulges to z -2.286 at x ~±0.40, y ~1.17 and poked through
  // a shallower dome (fine ray scan; the dashes in the first g3 captures).
  // Geometry is LOCAL (centred); placement is the world matrix below.
  const HX = 0.695, Y0 = -0.065, Y1 = 0.065, DEPTH = 0.10, DOME = 0.075;
  const zf = x => -0.070 + DOME * (x / HX) * (x / HX); // local front-face z
  const N = 32;
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const x = -HX + (2 * HX * i) / N;
    const f = zf(x), b = f + DEPTH;
    pos.push(x, Y0, f, x, Y1, f, x, Y0, b, x, Y1, b); // A B C D per ring
  }
  for (let i = 0; i < N; i++) {
    const a = i * 4, c = (i + 1) * 4;
    idx.push(a, c, c + 1, a, c + 1, a + 1);       // front (normal -z)
    idx.push(a + 1, c + 1, c + 3, a + 1, c + 3, a + 3); // top (+y)
    idx.push(a, a + 2, c + 2, a, c + 2, c);       // bottom (-y)
  }
  idx.push(0, 2, 3, 0, 3, 1);                     // left cap (-x)
  const e = N * 4;
  idx.push(e, e + 1, e + 3, e, e + 3, e + 2);     // right cap (+x)
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const slab = new THREE.Mesh(geo, mat);
  slab.name = 'tailgate_band';
  slab.userData.bandTrim = true;
  slab.castShadow = true;
  slab.receiveShadow = true;
  const desired = new THREE.Matrix4().compose(
    new THREE.Vector3(-0.008, 1.197, -2.245),
    new THREE.Quaternion(),
    new THREE.Vector3(1, 1, 1));
  root.add(slab);
  // root carries the normalisation transform: convert the desired WORLD
  // placement into the slab's local transform (decomposed — no flag games)
  const local = new THREE.Matrix4()
    .multiplyMatrices(new THREE.Matrix4().copy(root.matrixWorld).invert(), desired);
  local.decompose(slab.position, slab.quaternion, slab.scale);
  console.log(`tank band: wing removed (${removed} tris), full-width cover → ${mat?.name ?? '?'}`);
  return { removed };
}

// H (Part H): the spare-tyre cover + tailgate handle. Facts and measured
// numbers in the Part H header block. New geometry is built in WORLD
// coordinates and parented to root via the inverse-root matrix (the
// bandTrim pattern) — root carries the normalisation transform.
function hatchTrim(root, meshes, paint) {
  const worldMesh = (mesh, name, userData) => {
    mesh.name = name;
    mesh.userData = userData;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    inv.decompose(mesh.position, mesh.quaternion, mesh.scale);
    return mesh;
  };

  // ---- H1: empty the chrome trapezoid (census-proven unique: Object_111,
  // 55,296 tris — one 50k frame island + ~30 decorative islands, all inside
  // the same footprint). setIndex([]) leaves the bbox stale on purpose; the
  // triangle count is zero, which is what every scan keys on.
  const box = new THREE.Box3();
  let trap = null, trapTris = 0;
  for (const o of meshes) {
    if (![].concat(o.material).every(m => m?.name === 'Chrom')) continue;
    box.setFromObject(o);
    if (box.min.y < 0.85 || box.max.y > 1.20) continue;   // spares bumpers, band, trim
    if (box.max.x - box.min.x < 0.8) continue;            // spares narrow strips
    if (box.min.z > -2.30) continue;                      // rear zone only
    if (Math.abs((box.min.x + box.max.x) / 2) > 0.25) continue; // centred only
    if (!o.geometry.index) continue;
    trap = o;
    trapTris = Math.round(o.geometry.index.count / 3);
    break;
  }
  if (trap) { trap.geometry.setIndex([]); trap.geometry.computeBoundingSphere(); }
  else console.log('tank hatch: trapezoid not found');

  // ---- H2: the cover — thin-rimmed dome shell of revolution ----
  // Front: z(r) = ZPEAK + (ZRIM - ZPEAK)·(r/R)^1.8 (gentle centre, firm
  // shoulder). Thickness runs 0.24 at the centre (back buried in the gate
  // skin at ~-2.28) to 0.015 at the rim (a moulded cover edge). The rim
  // front (-2.375) clears everything it passes in front of: the band
  // (-2.315), the frame lip (-2.286), the glass (-2.24..-2.15) and the
  // lower bulge (-2.33 at the cover's bottom arc); the bulge's worst
  // (-2.40) sits at y 0.6, BELOW the cover's bottom edge (y 0.675).
  const CX = -0.128, CY = 1.05, R = 0.375, ZPEAK = -2.48, ZRIM = -2.375;
  const front = r => ZPEAK + (ZRIM - ZPEAK) * Math.pow(r / R, 1.8);
  const thick = r => 0.015 + 0.225 * Math.pow(1 - (r / R) * (r / R), 2);
  const J = 48, NP = 9;
  const pos = [], idx = [], rings = [];
  const addRing = (r, z) => {
    if (r <= 1e-9) { rings.push({ pole: pos.length / 3 }); pos.push(CX, CY, z); return; }
    const start = pos.length / 3;
    for (let j = 0; j < J; j++) {
      const a = (2 * Math.PI * j) / J;
      pos.push(CX + r * Math.cos(a), CY + r * Math.sin(a), z);
    }
    rings.push({ start });
  };
  for (let i = 0; i <= NP; i++) { const r = (R * i) / NP; addRing(r, front(r)); }        // front face
  addRing(R + 0.008, (ZRIM + ZRIM + thick(R)) / 2);                                      // rim bulge
  for (let i = NP; i >= 0; i--) { const r = (R * i) / NP; addRing(r, front(r) + thick(r)); } // back face
  // windings derived + verified: front-face normals come out -z (toward the
  // viewer), back-face +z; pole fans mirror accordingly
  const link = (A, B) => {
    if (A.pole !== undefined) {
      for (let j = 0; j < J; j++) idx.push(A.pole, B.start + ((j + 1) % J), B.start + j);
    } else if (B.pole !== undefined) {
      for (let j = 0; j < J; j++) idx.push(A.start + j, A.start + ((j + 1) % J), B.pole);
    } else {
      for (let j = 0; j < J; j++) {
        const k = (j + 1) % J;
        idx.push(A.start + j, A.start + k, B.start + k);
        idx.push(A.start + j, B.start + k, B.start + j);
      }
    }
  };
  for (let i = 0; i + 1 < rings.length; i++) link(rings[i], rings[i + 1]);
  const coverGeo = new THREE.BufferGeometry();
  coverGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  coverGeo.setIndex(idx);
  coverGeo.computeVertexNormals();
  const cover = new THREE.Mesh(coverGeo, paint); // the Craska instance — repaints with the finish
  worldMesh(cover, 'spare_cover', { spareCover: true, paintable: true });

  // ---- H3: the name plate — satin clone of Chrom, follows the dome ----
  const chrom = meshes.find(o => o.material?.name === 'Chrom')?.material;
  const plateMat = chrom?.clone() ?? null;
  if (plateMat) {
    plateMat.name = 'Chrom_nakladka';
    plateMat.color.set('#c7cbd1');
    plateMat.metalness = 1;
    plateMat.roughness = 0.35; // the E2 sweep-decided satin recipe
    plateMat.envMapIntensity = 1.0;
    plateMat.userData.envTuned = true;
  }
  const BY = 1.21, BHH = 0.06, BHW = 0.29, NB = 28; // band-aligned centre, half-height, half-width
  const bpos = [], bidx = [];
  for (let i = 0; i <= NB; i++) {
    const t = i / NB;
    const x = CX - BHW + 2 * BHW * t;
    const r = Math.hypot(x - CX, BY - CY);
    const f = front(r) - 0.018;                       // 18 mm proud of the dome
    const b = f + Math.min(0.046, thick(r) * 0.8);    // buried, but never through the shell
    let h = 1;                                        // chamfered ends: last/first 12%
    const edge = Math.min(t, 1 - t) / 0.12;
    if (edge < 1) h = 0.3 + 0.7 * edge;
    bpos.push(x, BY - BHH * h, f, x, BY + BHH * h, f, x, BY - BHH * h, b, x, BY + BHH * h, b);
  }
  for (let i = 0; i < NB; i++) {
    const a = i * 4, c = (i + 1) * 4;
    bidx.push(a, c, c + 1, a, c + 1, a + 1);             // front (-z)
    bidx.push(a + 1, c + 1, c + 3, a + 1, c + 3, a + 3); // top (+y)
    bidx.push(a, a + 2, c + 2, a, c + 2, c);             // bottom (-y)
  }
  bidx.push(0, 2, 3, 0, 3, 1);
  const e = NB * 4;
  bidx.push(e, e + 1, e + 3, e, e + 3, e + 2);
  const plateGeo = new THREE.BufferGeometry();
  plateGeo.setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3));
  plateGeo.setIndex(bidx);
  plateGeo.computeVertexNormals();
  worldMesh(new THREE.Mesh(plateGeo, plateMat), 'cover_plate', { coverBar: true });

  // ---- H4: the keyhole — small dark box below the plate ----
  const khMat = meshes.find(o => o.material?.name === 'chernota')?.material ?? null;
  const khR = Math.abs(1.065 - CY);
  const khFront = front(khR) - 0.012;
  const keyhole = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.05), khMat);
  const khDesired = new THREE.Matrix4().compose(
    new THREE.Vector3(CX, 1.065, khFront + 0.025), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
  root.add(keyhole);
  keyhole.name = 'cover_keyhole';
  keyhole.userData.keyhole = true;
  keyhole.castShadow = true;
  keyhole.receiveShadow = true;
  new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(khDesired)
    .decompose(keyhole.position, keyhole.quaternion, keyhole.scale);

  // ---- H5: the handle — raycast-following pocket + grab bar ----
  // The trapezoid is already empty, so rays hit the real skin (Object_256,
  // Craska, -2.21..-2.27 across the pocket). Pocket plate sits 6 mm proud
  // of the skin (a recess faked by darkness — the skin can't be booleaned);
  // the bar stands 40 mm proud of the skin, buried 4 mm into the plate.
  // The plate wears chernota (the asset's own dark trim — j4 evidence: the
  // first build wore Plastic and the pocket vanished on Ivory, the bar
  // floating on a plain gate; the refs' pocket reads dark on BOTH finishes).
  const rc = new THREE.Raycaster();
  const dir = new THREE.Vector3(0, 0, 1);
  const cast = (x, y) => {
    rc.set(new THREE.Vector3(x, y, -4), dir);
    const hits = rc.intersectObjects(meshes, false);
    return hits.length ? hits[0].point.z : null;
  };
  const PX0 = 0.335, PX1 = 0.625, PY0 = 1.0, PY1 = 1.13, NX = 10, NY = 5;
  const grid = [];
  for (let iy = 0; iy <= NY; iy++) {
    const row = [];
    for (let ix = 0; ix <= NX; ix++) {
      row.push(cast(PX0 + ((PX1 - PX0) * ix) / NX, PY0 + ((PY1 - PY0) * iy) / NY));
    }
    grid.push(row);
  }
  // fill any miss (shouldn't happen) with the mean of its finite neighbours
  for (let iy = 0; iy <= NY; iy++) for (let ix = 0; ix <= NX; ix++) {
    if (grid[iy][ix] !== null) continue;
    const near = [];
    for (const [dy, dx] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const v = grid[iy + dy]?.[ix + dx];
      if (v != null) near.push(v);
    }
    grid[iy][ix] = near.length ? near.reduce((a, b) => a + b, 0) / near.length : -2.25;
  }
  const ppos = [], pidx = [];
  for (let iy = 0; iy <= NY; iy++) for (let ix = 0; ix <= NX; ix++) {
    // outward is -z: "proud of the skin" means MINUS. The first build added
    // +0.006 and buried the plate inside the gate (invisible; diag-hatch3
    // ray proof: pocket -2.244 behind skin -2.25).
    ppos.push(PX0 + ((PX1 - PX0) * ix) / NX, PY0 + ((PY1 - PY0) * iy) / NY, grid[iy][ix] - 0.006);
  }
  for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < NX; ix++) {
    const a = iy * (NX + 1) + ix, b = a + 1, c = a + NX + 1, d = c + 1;
    // winding verified: (a, d, b) puts the normal at -z (toward the viewer)
    // — the first build used (a, b, d) and the plate was back-face culled
    // (invisible on Ivory, the bar floating on a plain gate; j4 evidence)
    pidx.push(a, d, b, a, c, d);
  }
  const pocketGeo = new THREE.BufferGeometry();
  pocketGeo.setAttribute('position', new THREE.Float32BufferAttribute(ppos, 3));
  pocketGeo.setIndex(pidx);
  pocketGeo.computeVertexNormals();
  const pocketMat = meshes.find(o => o.material?.name === 'chernota')?.material ?? null;
  worldMesh(new THREE.Mesh(pocketGeo, pocketMat), 'tailgate_handle_pocket', { tailHandle: true });

  const HY0 = 1.048, HY1 = 1.096, HX0 = 0.355, HX1 = 0.605, NH = 20;
  const hpos = [], hidx = [];
  for (let i = 0; i <= NH; i++) {
    const t = i / NH;
    const x = HX0 + (HX1 - HX0) * t;
    const ym = (HY0 + HY1) / 2;
    const z = cast(x, ym) ?? -2.25;
    const f = z - 0.040, b = z + 0.004;
    let h = 1;
    const edge = Math.min(t, 1 - t) / 0.12;
    if (edge < 1) h = 0.35 + 0.65 * edge;
    const yc = (HY0 + HY1) / 2, hh = (HY1 - HY0) / 2;
    hpos.push(x, yc - hh * h, f, x, yc + hh * h, f, x, yc - hh * h, b, x, yc + hh * h, b);
  }
  for (let i = 0; i < NH; i++) {
    const a = i * 4, c = (i + 1) * 4;
    hidx.push(a, c, c + 1, a, c + 1, a + 1);
    hidx.push(a + 1, c + 1, c + 3, a + 1, c + 3, a + 3);
    hidx.push(a, a + 2, c + 2, a, c + 2, c);
  }
  hidx.push(0, 2, 3, 0, 3, 1);
  const eh = NH * 4;
  hidx.push(eh, eh + 1, eh + 3, eh, eh + 3, eh + 2);
  const barGeo = new THREE.BufferGeometry();
  barGeo.setAttribute('position', new THREE.Float32BufferAttribute(hpos, 3));
  barGeo.setIndex(hidx);
  barGeo.computeVertexNormals();
  worldMesh(new THREE.Mesh(barGeo, paint), 'tailgate_handle_bar', { tailHandle: true, paintable: true });

  console.log(`tank hatch: trapezoid ${trap ? `emptied (${trapTris} tris)` : 'NOT FOUND'}, cover R ${R} at (${CX}, ${CY}), plate + keyhole + handle in`);
  return { trapTris };
}

// The viewer's tree (Part D): EXTERIOR ONLY — the interior axis is on hold
// (no cabin in the asset), so there is one group and the bar renders no
// toggles. The factory finish is the FIRST option: loadTank() writes Onyx
// into Craska at load, so Onyx Black is marked selected on load and its
// apply() writes the same colour (idempotent — the car never shifts).
export function treeFor(tank) {
  const setPaint = hex => { tank.paint.color.set(hex); };
  return {
    name: 'Tank 500 HEV',
    start: shots.hero, // the entry glide and the tour open here
    items: [
      {
        name: 'Body',
        group: 'exterior',
        options: [
          { name: 'Onyx Black',  swatch: '#121316', apply: () => setPaint(ONYX) },
          { name: 'Ivory White', swatch: '#e8e4da', apply: () => setPaint('#e8e4da') },
        ],
      },
    ],
  };
}