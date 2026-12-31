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
  console.log(`tank tuned: ${byName.size} materials, ${lampBoxes.length ? lampGlass?.name ?? 'lamp glass' : 'no lamp covers found'}, surround ${surround.length ? `${surround.length} meshes → ${surroundMat.name}` : 'none found'}`);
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