import * as THREE from 'three';

// IKEA RÖDFLIK desk lamp, gray-green (705.827.16), built at real scale.
// Every measure comes from subject.md; estimates are marked there.

export const info = { name: 'IKEA RÖDFLIK desk lamp, gray-green (705.827.16)' };

// The store page (the product panel, panel.js). Every line sourced from
// subject.md — published measures and materials from IKEA, the rest marked
// there as estimates.
export const product = {
  name: 'RÖDFLIK desk lamp',
  sub: 'Gray-green, powder-coated steel',
  article: '705.827.16',
  blurb: 'An old-enameled industrial classic: a curved tube arm with brass sleeve and ball joint, and a domed shade that tilts where you point it. Toggle switch on the neck.',
  specs: [
    ['Size W × H × D', '30 × 43 × 16 cm'],
    ['Base diameter', '16 cm'],
    ['Shade diameter', '14 cm'],
    ['Weight', '1.59 kg'],
    ['Bulb', 'max 8.6 W, E12 globe'],
    ['Materials', 'powder-coated steel, copper details'],
  ],
};

// Colours read from the pixels of the official photos (refs/) through a
// canvas in Chrome, checked against the white/grey parts of the same
// photos (see docs/lesson-03.md). Not guesses.
const C = {
  green: '#697c70', // gray-green enamel, final: matches the ref reads under studio light
  brass: '#8f7136', // copper-plated, final
  cream: '#dad6ce', // shade inside: lit cream read off main.jpg rim/inside
  black: '#1a1a1a', // cord, read on its shadow side
};

export function buildSubject() {
  const root = new THREE.Group();
  const parts = {};

  // Real metalness and roughness: painted metal 0.3/0.4, polished metal
  // 1/0.2, rubber 0/0.9.
  const greenMat = new THREE.MeshStandardMaterial({ color: C.green, roughness: 0.4, metalness: 0.3 });
  const brassMat = new THREE.MeshStandardMaterial({ color: C.brass, roughness: 0.2, metalness: 1 });
  const creamMat = new THREE.MeshStandardMaterial({ color: C.cream, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide });
  const cordMat  = new THREE.MeshStandardMaterial({ color: C.black, roughness: 0.9, metalness: 0 });

  const UP = new THREE.Vector3(0, 1, 0);

  // ---------- base: shallow dome, Ø 16 cm, h ≈ 3.3 cm ----------
  const baseProfile = [
    [0.000, 0.000], [0.080, 0.000], [0.080, 0.010], [0.072, 0.020],
    [0.050, 0.027], [0.025, 0.031], [0.010, 0.033], [0.000, 0.033],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const base = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 48), greenMat);
  const baseG = new THREE.Group();
  baseG.name = 'base';
  baseG.add(base);

  // ---------- arm: curved tube + brass sleeve + ball joint ----------
  // The lamp faces +x: the shade leans forward over +x.
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.000, 0.020, 0),
    new THREE.Vector3(0.005, 0.150, 0),
    new THREE.Vector3(0.014, 0.280, 0),
    new THREE.Vector3(0.024, 0.375, 0),
    new THREE.Vector3(0.033, 0.412, 0),
    new THREE.Vector3(0.048, 0.415, 0),
    new THREE.Vector3(0.061, 0.390, 0), // tube end = ball joint centre
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.0075, 16), greenMat);

  const ballC = new THREE.Vector3(0.061, 0.390, 0);
  const sleeveDir = new THREE.Vector3().subVectors(curve.getPoint(0.85), ballC).normalize();

  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.042, 24), brassMat);
  sleeve.position.copy(ballC).addScaledVector(sleeveDir, 0.021);
  sleeve.quaternion.setFromUnitVectors(UP, sleeveDir);

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.014, 24, 16), brassMat);
  ball.position.copy(ballC);

  const armG = new THREE.Group();
  armG.name = 'arm';
  armG.add(arm, sleeve, ball);

  // ---------- shade: neck, brass plate, toggle, dome, rolled rim ----------
  // Built in a local frame whose -y is the shade axis (down-forward),
  // then turned so -y points along `axis`.
  const axis = new THREE.Vector3(
    Math.sin(THREE.MathUtils.degToRad(40)),
    -Math.cos(THREE.MathUtils.degToRad(40)), 0);

  const shadeG = new THREE.Group();
  shadeG.name = 'shade';
  shadeG.position.copy(ballC).addScaledVector(axis, 0.052); // dome shoulder
  shadeG.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), axis);

  // neck: from just under the ball down to the dome shoulder
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.017, 0.048, 24), greenMat);
  neck.position.set(0, 0.028, 0);
  shadeG.add(neck);

  // oval brass plate on the neck (the MAX 9 W plate), on the far side (-z
  // local = away from the hero camera), as in the reference photos
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.003, 24), brassMat);
  plate.rotation.x = Math.PI / 2;
  plate.scale.set(1.3, 1, 1);
  plate.position.set(0, 0.030, 0.0155);
  shadeG.add(plate);

  // two rivets on the plate: one InstancedMesh, two instances
  const rivets = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.0016, 10, 8), brassMat, 2);
  const m = new THREE.Matrix4();
  rivets.setMatrixAt(0, m.makeTranslation(-0.009, 0.030, 0.017));
  rivets.setMatrixAt(1, m.makeTranslation(0.009, 0.030, 0.017));
  shadeG.add(rivets);

  // toggle switch on the near side of the neck (as in refs/roedflik_main.jpg)
  const switchLever = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.010, 12), brassMat);
  const switchDir = new THREE.Vector3(0.2, -0.5, -0.84).normalize();
  switchLever.position.set(0.003, 0.018, -0.014).addScaledVector(switchDir, 0.003);
  switchLever.quaternion.setFromUnitVectors(UP, switchDir);
  shadeG.add(switchLever);

  // dome outside: bell profile, shoulder (y=0) to rim (y=-0.107), Ø 14 cm
  const domeProfile = [
    [0.019, 0.000], [0.027, -0.006], [0.038, -0.016], [0.050, -0.030],
    [0.060, -0.048], [0.067, -0.068], [0.070, -0.088], [0.0705, -0.102],
    [0.0695, -0.107],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const dome = new THREE.Mesh(new THREE.LatheGeometry(domeProfile, 56), greenMat.clone());
  dome.material.side = THREE.DoubleSide;
  shadeG.add(dome);

  // dome inside: cream, a hair smaller
  const innerProfile = domeProfile.map(p => new THREE.Vector2(p.x * 0.965, p.y * 0.97 - 0.002));
  const domeInner = new THREE.Mesh(new THREE.LatheGeometry(innerProfile, 56), creamMat);
  shadeG.add(domeInner);

  // rolled rim: cream torus at the rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0695, 0.0022, 12, 56), creamMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.1055;
  shadeG.add(rim);

  // ---------- cord: black, trails from the back of the base ----------
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.050, 0.006, 0.020),
    new THREE.Vector3(-0.075, 0.004, 0.080),
    new THREE.Vector3(-0.070, 0.004, 0.150),
    new THREE.Vector3(-0.045, 0.004, 0.200),
  ]);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 48, 0.0028, 10), cordMat);
  const cordG = new THREE.Group();
  cordG.name = 'cord';
  cordG.add(cord);

  parts.base = baseG;
  parts.arm = armG;
  parts.shade = shadeG;
  parts.cord = cordG;
  root.add(baseG, armG, shadeG, cordG);

  // every mesh casts and receives shadows
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // the meshes that carry the painted finish (grey-green), for Lesson 05:
  // a chosen finish recolours these, the brass, cream and cord stay
  root.traverse(o => {
    if (o.isMesh && o.material?.color &&
        o.material.color.getHexString() === C.green.slice(1)) {
      o.userData.paintable = true;
    }
  });

  // stand on the ground (lowest point y = 0), centred on x = 0 and z = 0,
  // turned so the shade points to -x (the hero shot looks from +z, like
  // refs/roedflik_main.jpg where the shade faces left)
  root.rotation.y = Math.PI;
  root.updateMatrixWorld();
  const box = new THREE.Box3().setFromObject(root);
  const c = box.getCenter(new THREE.Vector3());
  root.position.set(-c.x, -box.min.y, -c.z);

  return { root, parts };
}

// ---------- Lesson 03: look, context, shots ----------

export const look = { time: 'studio' };

// A seamless studio backdrop: a floor plane, a quarter of an open cylinder
// curving up into a back wall. Thin surfaces, not a solid. The floor is at
// y = 0 where the subject stands; scene.js moves the 4 km ground to -0.1.
export function context(scene, subject) {
  const mat = new THREE.MeshStandardMaterial({
    color: '#d8d5cf', roughness: 0.9, metalness: 0, side: THREE.DoubleSide,
  });
  const g = new THREE.Group();

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), mat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -1.8); // spans z -4.8 .. 1.2, meets the cove
  g.add(floor);

  // quarter cove: floor (z 1.2, y 0) curving up to the wall (z 2.0, y 0.8).
  // 24 m wide so no shot ever sees past its edge into the sky.
  const R = 0.8, W = 24, SEG = 24;
  const pos = [], nor = [], idx = [];
  for (let i = 0; i <= SEG; i++) {
    const phi = (i / SEG) * Math.PI / 2;
    const y = R - R * Math.cos(phi);
    const z = 1.2 + R * Math.sin(phi);
    pos.push(-W / 2, y, z, W / 2, y, z);
    nor.push(0, Math.cos(phi), -Math.sin(phi), 0, Math.cos(phi), -Math.sin(phi));
    // winding must match the normals above (front face into the set), or
    // DoubleSide flips them and the cove renders dark from inside the set
    if (i < SEG) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const cove = new THREE.BufferGeometry();
  cove.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cove.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  cove.setIndex(idx);
  g.add(new THREE.Mesh(cove, mat));

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.2), mat);
  wall.rotation.y = Math.PI; // faces -z, into the set
  wall.position.set(0, 0.8 + 1.6, 2.0);
  g.add(wall);

  // keep the reflections of the backdrop low, or it washes out the shadow
  g.traverse(o => {
    if (o.isMesh) { o.receiveShadow = true; o.castShadow = false; o.material.envMapIntensity = 0.3; }
  });
  scene.add(g);
  return g;
}

// The main shot: the same angle as refs/roedflik_main.jpg — the lamp from
// the side, shade to the left, camera a little above the base. The keys 1,
// 2, 3… fly through the shots in this order.
export const shots = {
  hero:  { pos: [-0.25, 0.30, 0.90], target: [0, 0.20, 0], fov: 32 }, // the main shot: the same angle as refs/roedflik_main.jpg — the lamp from the side, shade to the left, camera a little above the base. The tube measures aligned with the opening photo to ±1 px; the silhouette centroid lies (the photo's base and shade carry different mass), so trust the tube
  shade: { pos: [-0.35, 0.45, 0.25], target: [-0.03, 0.34, -0.06], fov: 30 }, // close on the shade and the brass joint
  base:  { pos: [0.30, 0.30, 0.42], target: [0.07, 0.03, -0.04], fov: 35 },  // the base from the front
  top:   { pos: [0, 0.85, 0], target: [0, 0, 0], fov: 40 },                  // from straight above
  back:  { pos: [0.45, 0.35, -0.55], target: [0, 0.18, 0], fov: 35 },        // three-quarter from behind, the cord side
  arm:   { pos: [-0.1765, 0.3271, 0.5009], target: [-0.0565, 0.3071, 0.0009], fov: 30 }, // close on the shade and arm: a straight push-in from the hero side, so the Lesson 08 clip is one straight move, never an orbit. Nudged to land the 3D arm mask on the clip's end photo (Lesson 09)
};

// ---------- Lesson 05: the choice ----------
// The lamp gives three parts with four finishes. Prices and availability are
// sample data, seeded so they are the same on every load; a product with only
// a few parts carries its taken items on the finishes, not on whole parts.
function mulberry32(a) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function choices(subject) {
  const rnd = mulberry32(70582716); // the product number as the seed
  const FINISHES = [
    { name: 'Gray-green, as sold', swatch: '#697c70', price: 0 },
    { name: 'Chalk white',         swatch: '#e6e1d6', price: 4 },
    { name: 'Charcoal',            swatch: '#33322f', price: 4 },
    { name: 'Oxide red',           swatch: '#8a3b2e', price: 6 },
  ];
  const META = {
    base:  { details: 'Lathe base, Ø 16 cm, powder-coated steel', price: 12, shot: shots.base },
    arm:   { details: 'Curved tube 48 cm, brass sleeve and ball',  price: 18, shot: shots.arm },
    shade: { details: 'Dome Ø 14 cm, brass plate and toggle',     price: 22, shot: shots.shade },
  };

  const items = ['base', 'arm', 'shade'].map(part => {
    const meshes = [];
    subject.parts[part].traverse(o => { if (o.isMesh) meshes.push(o); });
    return {
      name: part[0].toUpperCase() + part.slice(1),
      details: META[part].details,
      price: META[part].price,
      taken: false, // a product with few parts: taken lives on the finishes
      targets: meshes.map(m => ({ mesh: m })),
      shot: META[part].shot,
      options: FINISHES.map(f => ({
        name: f.name, swatch: f.swatch, price: f.price,
        taken: rnd() < 0.4,
        // choice.js copied every material, so this recolors this part only
        apply: color => meshes.forEach(m => {
          if (m.userData.paintable) m.material.color.set(color);
        }),
      })),
    };
  });

  // about a third of all items taken (15 items: 3 parts + 12 finishes), so
  // exactly 5, at least one of them a finish
  const all = items.flatMap(i => i.options);
  let taken = all.filter(o => o.taken).length;
  while (taken < 5) { const o = all.find(o => !o.taken); if (!o) break; o.taken = true; taken++; }
  while (taken > 5) { const o = all.find(o => o.taken); if (!o) break; o.taken = false; taken--; }

  return {
    name: info.name,
    currency: '€',
    levels: ['part', 'finish'],
    start: shots.hero, // shows all three parts, the first level
    items,
  };
}