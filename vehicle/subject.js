// subject.js — GWM Tank 500 HEV (Lesson 12, vehicle).
//
// PART 4 — interior cabin. The real Tank 500 body built from the reference
// photos (refs/tank500/hero.jpeg + exterior.png + rear.png) at the published
// measures (subject.md §1): chrome-bar grille with centred Tank badge,
// rectangular LED headlights, flared fenders, powered side steps, roof rails,
// rear full-size spare, tinted glass, 20" alloys (265/50 R20, brochure spec —
// the PK page's 18" is the conflict resolved in subject.md §3).
//
// Interior (refs: interior.webp + seats.webp + infotainment.webp + sound.webp):
// navy leather upper dash + cream perforated leather inserts, grey-brown wood
// trim strip, piano-black console, floating 12.3" centre screen, digital
// instrument cluster, two-spoke steering wheel (RHD — Pakistan drives on the
// left), analog GWM TANK clock in the vent bank, piano-key switch row,
// crystal-look gear selector, rear HVAC panel, perforated Infinity-style door
// speakers, teal ambient LED strips, cream headliner + pillar trim.
//
// Orientation: the car's LENGTH runs along Z (front = +Z), WIDTH along X,
// HEIGHT along Y. The road surface is y = 0 (the engine's 4 km ground sits at
// -0.1, so the wheels never Z-fight it).
//
// Paint: every painted panel shares ONE material instance (mat.paint) and is
// tagged userData.paintable — the colour swatches (choices() below) repaint
// every tagged panel; chrome / glass / rubber / alloy / trim are never
// repainted. Interior meshes are tagged userData.interior = true and are
// never paintable.
//
// PART B — the page is a VIEWER, not a buying site (iCAUR-style panoramic
// viewer): a full-bleed 3D viewport with a bottom-centre swatch bar. Two
// groups, two options each — exterior (Body) and interior (Trim) — and a
// car/seat toggle that flies the camera in and out of the cabin. The choice
// tree below is what the swatch bar reads: items carry `group` + `options`
// (name, swatch, apply); there are no levels, no seats-as-items, no prices
// and no build sheet. (panel.js and real.js are unwired from scene.js and
// kept on disk as history.)
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

export const info = { name: 'GWM Tank 500 HEV' };

// the product panel's identity (panel.js contract): the store page beside
// the 3D. Specs are the published measures (subject.md §1); the price the
// panel shows is the tree's base (the published "from"), never a spec row.
export const product = {
  name: 'GWM Tank 500 HEV',
  short: 'Tank 500',
  sub: 'Hybrid luxury SUV · Pakistan spec',
  article: 'T500 HEV · 2026',
  blurb: 'Body-on-frame flagship with a hybrid drivetrain — the Tank that dominates every terrain.',
  empty: 'Click the paintwork to choose a colour · click the glass to step inside',
  specs: [
    ['Length', '5,078 mm'],
    ['Width', '1,934 mm'],
    ['Height', '1,905 mm'],
    ['Wheelbase', '2,850 mm'],
    ['Wheels', '20″ · 265/50 R20'],
    ['Drive', 'HEV · right-hand drive'],
  ],
};

// Camera poses. Keys 1…N fly these in order; hero is the opening shot (the
// entry glide-in settles here). The Tank is ~5 m long, so the cameras sit
// further back than a room-scale subject's.
export const shots = {
  // front ¾, the same bearing as refs/tank500/hero.jpeg
  hero:  { pos: [5.2, 1.75, 5.6],  target: [0, 0.85, 0],     fov: 38 },
  front: { pos: [0, 1.45, 7.6],    target: [0, 0.90, 0],     fov: 33 },
  side:  { pos: [7.8, 1.40, 0.1],  target: [0, 0.85, 0],     fov: 36 },
  rear:  { pos: [0.5, 1.60, -7.4], target: [0, 0.90, -0.2],  fov: 33 },
  // interior: from the rear seat looking forward (Part 4)
  cabin: { pos: [0, 1.42, -1.10], target: [0, 1.05, 0.60],   fov: 52 },
  // one pose per seat, for the Part 5 seat choice (each frames its seat from
  // inside the cabin; the rear bench is seen from the front footwells)
  seatDriver:    { pos: [0.75, 1.40, -1.00], target: [-0.38, 0.80, 0.20], fov: 46 },
  seatPassenger: { pos: [-0.75, 1.40, -1.00], target: [0.38, 0.80, 0.20], fov: 46 },
  seatRear:      { pos: [0, 1.40, 0.85],     target: [0, 0.80, -1.20],    fov: 46 },
  // the trim close-up (R6): from the rear bench, framing dash + console
  trimDash:      { pos: [0, 1.30, -0.70],    target: [0, 0.95, 0.75],     fov: 50 },
};
export const look = { time: 'studio' }; // clean studio cove (handoff decision)

// ---------- Part B: the viewer's choice ----------
// The page is an iCAUR-style panoramic viewer now, and this tree is what
// the swatch bar reads. Two groups, two options each — Body (exterior)
// repaints every paintable-tagged panel, Trim (interior) repaints every
// intRole-tagged mesh. No levels, no seat items, no prices, no targets:
// nothing is picked on the car any more — the swatches are the only
// picker. `start` / `inside` are the two poses the car/seat toggle flies
// between (exterior view / cabin view).
export function choices(subject) {
  const paints = [];
  subject.root.traverse(o => { if (o.isMesh && o.userData.paintable) paints.push(o); });
  const repaint = color => { for (const m of paints) m.material.color.set(color); };

  // R6 — the interior: every leather/trim surface carries userData.intRole
  // (tagged in buildSubject; roles map by material identity). The two
  // published finishes repaint by role; the metal and tech accents (piano,
  // alloy, chrome, screen, ambient LED) never change — the same rule as the
  // exterior's chrome and trim. Seat meshes are included: they wear the
  // same palette. (No per-mesh cloning any more: the repaint walks the
  // meshes and writes each role's colour, and a role's material instance is
  // shared by exactly that role — one write, idempotent.)
  const trimPaint = [];
  subject.parts.interior.traverse(o => {
    if (o.isMesh && o.userData.intRole) trimPaint.push(o);
  });

  // the two published interiors (GWM Pakistan): Beige with Blue — the refs
  // (interior.webp): navy upper + cream insert; Pure Black — all-black
  // leather, dark headliner and carpet, wood gone dark satin. [colour,
  // sheen] per role; null sheen = no sheen lobe on that role.
  const TRIM = {
    beigeBlue: { upper: ['#1e2d4a', '#41598a'], insert: ['#e8dfc8', '#fff6e0'], carpet: ['#2a2a2e', '#4a4a52'], headliner: ['#d9d3c4', '#ffffff'], wood: ['#7a6f62', null] },
    pureBlack: { upper: ['#131316', '#2e2e36'], insert: ['#1b1b1f', '#33333a'], carpet: ['#141416', '#26262c'], headliner: ['#1d1d21', '#3a3a42'], wood: ['#17171a', null] },
  };
  const repaintTrim = key => {
    for (const m of trimPaint) {
      const [c, s] = TRIM[key][m.userData.intRole];
      m.material.color.set(c);
      m.material.sheenColor?.set(s ?? '#000000');
    }
  };

  return {
    name: 'Tank 500 HEV',
    // the two poses the car/seat toggle flies between
    start: shots.hero,   // exterior view
    inside: shots.cabin, // cabin view
    items: [
      {
        name: 'Body',
        group: 'exterior',
        details: 'Live repaint — two finishes',
        // the factory finish is the FIRST option: the model ships in Onyx
        // Black, so the viewer marks it selected on load (no apply needed —
        // the paint already is that colour)
        options: [
          { name: 'Onyx Black',  swatch: '#121316', apply: () => repaint('#121316') },
          { name: 'Ivory White', swatch: '#e8e4da', apply: () => repaint('#e8e4da') },
        ],
      },
      {
        name: 'Trim',
        group: 'interior',
        details: 'Live interior repaint — two finishes',
        options: [
          { name: 'Beige with Blue', swatch: 'linear-gradient(135deg,#1e2d4a 0 48%,#e8dfc8 52% 100%)', apply: () => repaintTrim('beigeBlue') },
          { name: 'Pure Black', swatch: '#141417', apply: () => repaintTrim('pureBlack') },
        ],
      },
    ],
  };
}

// ---------- the published measures (subject.md §1) ----------
const L = 5.078, W = 1.934, H = 1.905;    // overall length / width / height (m)
const WB = 2.850, TRACK = 1.635;          // wheelbase, track (m)
// 20" alloy + 265/50 tyre: rim ø 0.508, sidewall 0.1325 → tyre ø 0.773
const RIM_R = 0.254, TYRE_R = 0.386, TYRE_W = 0.265;
const SILL = 0.30;                        // body underside above road (clearance 0.224 + sill)

// vertical split of the body (ESTIMATEs from the refs — subject.md §7)
const BELT = 1.05;                        // beltline / hood top
const ROOF = 1.86;                        // roof panel top (rails reach 1.905)
const CAB_FRONT = 1.00;                   // windshield base (z)
const CAB_REAR = -2.20;                   // rear-glass top edge (z) — glass runs
                                          // back to the tailgate (rear.png)
const TAIL = -L / 2;                      // -2.539 — the published tail (spare's outer face)
const RAKE = 0.18;                        // windscreen rake: top edge leans back this far (z)

export function buildSubject() {
  const root = new THREE.Group();
  const parts = {};

  // ---------- materials (subject.md §5) ----------
  // R2 (realism pass): every surface is a PHYSICAL material. Car paint gets a
  // real clear-coat (two specular lobes: flake base + lacquer); chrome is a
  // near-mirror; glass is dark tint that reads as a mirror from outside (the
  // real-car photos never show through it); lamp lenses get clear-coat over
  // the emissive element. Each material carries its OWN envMapIntensity and is
  // tagged userData.envTuned — the engine's look presets and the cove skip
  // tuned materials, so the mirror surfaces keep their reflections.
  // ONE painted instance shared by every body panel: Part 3 repaints this
  // single material. Onyx Black default; Ivory White is the other choice.
  const tuned = m => { m.userData.envTuned = true; return m; };
  const mat = {
    paint:  tuned(new THREE.MeshPhysicalMaterial({ color: '#121316', metalness: 0.30, roughness: 0.40, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.15 })),
    chrome: tuned(new THREE.MeshPhysicalMaterial({ color: '#e7eaef', metalness: 1.0, roughness: 0.05, envMapIntensity: 1.9 })),
    glass:  tuned(new THREE.MeshPhysicalMaterial({ color: '#0a0e14', metalness: 0.0, roughness: 0.12, transparent: true, opacity: 0.93, clearcoat: 1.0, clearcoatRoughness: 0.08, envMapIntensity: 0.6 })), // R5: env pulled down + roughness up — at 2.2/0.04 the mirror glass reflected the bright cove wall and softbox as white slabs; the refs show near-black glass with a soft sheen
    lampGlass: tuned(new THREE.MeshPhysicalMaterial({ color: '#10141c', metalness: 0.0, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.0 })), // R5: unlit headlamp lens — dark gloss, chrome-ringed projectors inside
    tyre:   tuned(new THREE.MeshPhysicalMaterial({ color: '#141416', metalness: 0.0, roughness: 0.78, envMapIntensity: 0.5, side: THREE.DoubleSide })), // DoubleSide: the R3 lathe profile doubles back at the beads, so some windings face inward — DoubleSide + three's backface normal flip shades them correctly
    alloy:  tuned(new THREE.MeshPhysicalMaterial({ color: '#b9bcc2', metalness: 0.90, roughness: 0.30, envMapIntensity: 1.1 })),
    trim:   tuned(new THREE.MeshPhysicalMaterial({ color: '#969aa1', metalness: 0.85, roughness: 0.38, envMapIntensity: 0.9 })), // brushed silver: skids, rails, steps
    plastic:tuned(new THREE.MeshPhysicalMaterial({ color: '#1a1b1e', metalness: 0.05, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.6, side: THREE.DoubleSide })), // satin black: bumper inserts, mirror caps; DoubleSide so the open wheel-well tubes shade from inside
    head:   tuned(new THREE.MeshPhysicalMaterial({ color: '#eef4ff', metalness: 0.0, roughness: 0.15, clearcoat: 1.0, clearcoatRoughness: 0.04, emissive: '#cfe0ff', emissiveIntensity: 0.9, envMapIntensity: 1.2 })),
    tail:   tuned(new THREE.MeshPhysicalMaterial({ color: '#7a1016', metalness: 0.0, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.05, emissive: '#c01820', emissiveIntensity: 0.55, envMapIntensity: 1.2 })),
    tailLed: tuned(new THREE.MeshPhysicalMaterial({ color: '#5a0c10', metalness: 0.0, roughness: 0.20, clearcoat: 1.0, clearcoatRoughness: 0.04, emissive: '#ff2833', emissiveIntensity: 1.0, envMapIntensity: 1.2 })), // R5: brighter inner LED strips in the tail lamps
    // R3 (wheels): machined rim face, dark barrel/pocket, brake steel, groove rubber
    rim:    tuned(new THREE.MeshPhysicalMaterial({ color: '#ccd0d6', metalness: 0.95, roughness: 0.18, envMapIntensity: 1.35 })),
    rimDark:tuned(new THREE.MeshPhysicalMaterial({ color: '#26282c', metalness: 0.60, roughness: 0.50, envMapIntensity: 0.6 })),
    steel:  tuned(new THREE.MeshPhysicalMaterial({ color: '#74777c', metalness: 0.90, roughness: 0.42, envMapIntensity: 0.9 })),
    groove: tuned(new THREE.MeshPhysicalMaterial({ color: '#0a0a0c', metalness: 0.0, roughness: 0.95, envMapIntensity: 0.3 })),
  };

  // ---------- helpers ----------
  const box = (w, h, d, m, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    return mesh;
  };
  const paintable = m => { m.userData.paintable = true; return m; };
  // A box whose TOP face is narrower than its bottom in X — the greenhouse
  // tumblehome. wBot/wTop are full widths; the taper is linear in Y.
  const taperedBox = (wBot, wTop, h, d, m) => {
    const g = new THREE.BoxGeometry(wBot, h, d);
    const pos = g.attributes.position;
    const k = wTop / wBot;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0) pos.setX(i, pos.getX(i) * k);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return new THREE.Mesh(g, m);
  };
  // A pillar that LEANS inward as it rises (top sheared toward -X by `lean`),
  // so it follows the greenhouse tumblehome. lean > 0 tips the top inboard.
  const leaningPillar = (w, h, d, lean, m) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0) pos.setX(i, pos.getX(i) - lean);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return new THREE.Mesh(g, m);
  };

  // ---------- R4: rounded-edge panels ----------
  // Real panels are never sharp 90° boxes: every edge carries a radiused
  // chamfer that catches the softbox. roundedBox = rounded-rect shape (corners
  // in the extrude plane) + extrude bevel (the other edges), so all twelve
  // edges come off at radius r. Used for hood / roof / bumpers.
  const roundedRect = (w, h, r) => {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x + w, y + h - r);
    s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
    s.lineTo(x + r, y + h);
    s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(x, y + r);
    s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  };
  const roundedBox = (w, h, d, r, m) => {
    const g = new THREE.ExtrudeGeometry(roundedRect(w, h, r), {
      depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r,
      bevelSegments: 2, curveSegments: 5,
    });
    g.translate(0, 0, -(d - 2 * r) / 2);          // centre the bevelled slab on z
    return new THREE.Mesh(g, m);
  };

  // ---------- shared wheel geometry (R3) ----------
  // The tyre is a LATHE revolve of the real cross-section — bead → bulging
  // sidewall → rounded shoulder → crowned tread — built once and shared by
  // all four wheels + the spare. Detail rings and rim parts are shared too.
  // (R2's flat cylinder tread + flat ring sidewalls are gone.)
  const HALF_W = TYRE_W / 2;                           // 0.1325 — tyre half-width
  const beadR = RIM_R - 0.002;                         // bead tucks inside the rim barrel
  const tyreProf = [
    new THREE.Vector2(beadR,          -HALF_W + 0.033), // inboard bead (rim seat)
    new THREE.Vector2(TYRE_R - 0.052, -HALF_W + 0.013), // sidewall bulge
    new THREE.Vector2(TYRE_R - 0.014, -HALF_W + 0.005), // shoulder (widest point)
    new THREE.Vector2(TYRE_R,         -HALF_W + 0.029), // shoulder radius → crown edge
    new THREE.Vector2(TYRE_R,          HALF_W - 0.029), // crown
    new THREE.Vector2(TYRE_R - 0.014,  HALF_W - 0.005), // shoulder
    new THREE.Vector2(TYRE_R - 0.052,  HALF_W - 0.013), // sidewall bulge
    new THREE.Vector2(beadR,           HALF_W - 0.033), // outboard bead
  ];
  const tyreGeo = new THREE.LatheGeometry(tyreProf, 72);
  tyreGeo.rotateZ(Math.PI / 2);                         // axis → X
  const ringX = g => { g.rotateY(Math.PI / 2); return g; }; // torus axis Z → X
  const ribGeo = ringX(new THREE.TorusGeometry(0.280, 0.003, 8, 48));     // rim-protector rib
  const bandGeo = ringX(new THREE.TorusGeometry(0.322, 0.003, 8, 48));    // lettering band
  const grooveGeo = ringX(new THREE.TorusGeometry(0.383, 0.0045, 8, 56)); // tread groove
  const lipGeo = ringX(new THREE.TorusGeometry(RIM_R + 0.003, 0.010, 10, 56)); // bead flange
  const barrelGeo = new THREE.CylinderGeometry(RIM_R, RIM_R, TYRE_W * 0.8, 48, 1, true);
  barrelGeo.rotateZ(Math.PI / 2);                       // open tube, axis → X
  const backGeo = new THREE.CircleGeometry(RIM_R, 36);  // recessed pocket back
  // one tapered spoke: radial along Y (hub→lip), tangential Z, axial X.
  // Narrower at the lip. Tips stop at r=0.247, INSIDE the bead radius (0.252),
  // so no spoke ever pokes through the tyre sidewall (the old build did).
  // R8: thin + numerous — the refs show a dense 20-spoke turbine wheel, not
  // 10 fat spokes; each spoke carries a tangential twist for the turbine read.
  const spokeGeo = new THREE.BoxGeometry(0.030, RIM_R - 0.085, 0.026);
  {
    const p = spokeGeo.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setZ(i, p.getZ(i) * 0.62);
    p.needsUpdate = true;
    spokeGeo.computeVertexNormals();
  }
  const discGeo = new THREE.CylinderGeometry(0.185, 0.185, 0.022, 40);   // brake disc
  discGeo.rotateZ(Math.PI / 2);
  const nutGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.012, 8);     // lug nut
  nutGeo.rotateZ(Math.PI / 2);

  // ---------- longitudinal datums ----------
  const FRONT = L / 2;                       // +2.539 — front (bumper / grille) face
  const REAR = -2.32;                        // tailgate face; the spare mounts ON it and
                                             // protrudes to TAIL (-2.539), so overall
                                             // length stays the published 5.078 m
                                             // (BODY_D / BODY_Z live with the body in §1)

  // =========================================================
  // 1. LOWER BODY — sill → beltline (R4 realism pass).
  //    A narrow core box carries the structure — split around the cabin (see
  //    the R6 fix below): the published width is now
  //    held by the FENDER FLARES (§6, ±0.967); the side skins sit inboard of
  //    them (±0.860 … ±0.940) as ONE extruded panel per side — a real
  //    side profile with semicircular wheel-arch openings cut from the sill
  //    line, plus genuine door shut-lines (A-cut and B-cut as notches in the
  //    outline, C-cut as a slot above the rear arch). Behind the shut-lines a
  //    dark liner plate gives the gaps a recessed black backdrop. The core
  //    stops 0.12 short of the published front so the grille / lamps / bumper
  //    form the front face in a pocket; the rear ends at the tailgate face.
  // =========================================================
  const BODY_FRONT = FRONT - 0.12;
  const BODY_D = BODY_FRONT - REAR;
  const BODY_Z = (BODY_FRONT + REAR) / 2;
  const bodyMidY = SILL + (BELT - SILL) / 2;

  // R6 FIX — the core used to be ONE solid box from sill to beltline over
  // the whole body, and its top face (y = BELT) became the cabin's "floor"
  // as seen from inside: the entire interior (carpet, dash, console, seats)
  // was buried in the body mass, and the cabin camera looked at a black
  // glossy slab with only headrests and the infotainment screen poking above
  // it. The core is now split around the cabin. The exterior is unchanged —
  // the core's only outside-visible faces were its front (the grille
  // surround, kept by the front block) and its rear (the tailgate, kept by
  // the rear block); its top and side faces were never visible from outside
  // (hood, glasshouse and roof cover the top, the side skins the sides):
  //   front block  z 1.40…BODY_FRONT — engine bay + cowl; the firewall face
  //                sits at z=1.40, clear behind the whole dash assembly (the
  //                dash top slab ends at z=1.38, every other dash panel at
  //                z ≤ 1.06) so it never intersects or z-fights them
  //   rear block   z REAR…CAB_REAR        — tailgate structure
  //   cabin region z CAB_REAR…1.40        — HOLLOW: enclosed by the carpet
  //                (floor), door cards + quarter trim (sides), dash + front
  //                block (front), bulkhead + rear block (rear), glasshouse +
  //                headliner (top)
  //   floor slab   a thin plastic slab under the carpet closes the cabin
  //                bottom so no light leaks through the floor edges
  // R8: the core is now ONLY the front block (engine bay + the firewall face).
  // Its top drops to 0.95 — under the lofted hood's underside — and its front
  // face stops 1 cm behind the tub's front cap so the two are never coplanar
  // (the cap is the pocket face the grille surround stands on). The rear block
  // is GONE: the loft's rear cap IS the tailgate face now, and a box behind it
  // would z-fight that face.
  const coreFront = box(1.70, 0.95 - SILL, BODY_FRONT - 1.40 - 0.01, mat.paint, 0, (SILL + 0.95) / 2, (1.40 + BODY_FRONT - 0.01) / 2);
  paintable(coreFront);
  const body = new THREE.Group();
  body.name = 'body';
  body.add(coreFront);
  body.add(box(1.70, 0.02, CAB_FRONT - CAB_REAR, mat.plastic, 0, SILL + 0.01, (CAB_FRONT + CAB_REAR) / 2));
  root.add(body);
  parts.body = body;
  // R7: the firewall (the front block's rear face at z=1.40) would read as
  // body colour in the footwell — a white strip under the dash on Ivory
  // White. A thin satin-black liner stands on it (z 1.38…1.40, 1 cm proud of
  // the face, clear of the dash assembly which ends at z=1.06) so the cabin
  // sees a dark firewall in every paint. Not paintable, no intRole: it stays
  // dark in both trims, like real under-dash shielding. Its back face is
  // coplanar-opposite with the firewall face and its front face touches the
  // dash top slab's end plane — neither pair is ever co-visible, no fight.
  root.add(box(1.70, BELT - SILL, 0.02, mat.plastic, 0, bodyMidY, 1.39));

  // --- R8: the lofted body tub — the boxy fix -------------------------
  // The old side was ONE flat extruded panel per side: every surface a plane,
  // every edge a hard chamfer — which is exactly what reads "boxy" against the
  // refs. The real Tank's sides are continuous curved surfaces carrying a soft
  // highlight from fender to door to rear quarter. The tub is now a LOFT:
  // 30 cross-sections swept along the length, each a closed curve — pan →
  // rounded bottom corner → side with a shoulder crease at handle height →
  // rounded belt edge → crowned top — interpolated and welded into ONE
  // smooth-shaded shell:
  //   · width w(z) swells over each fender and tucks slightly at the doors;
  //     the published ±0.967 stays on the §6 flare bands
  //   · at the wheel arches the side points pull INBOARD (a smooth recess) so
  //     the tyre + §6 flare band + dark well read as a real opening
  //   · over the cabin the section's top collapses to a narrow beltline ledge
  //     + inner wall + floor at 0.30 (under the carpet) — the R6 fix rebuilt
  //     into the loft, so the cabin stays open
  //   · two meshes share the grid: the tub (paint) and the cavity walls
  //     (plastic) — kept separate so the repaint walk never touches plastic
  const ARCH_R = 0.475;                         // arch opening radius (tyre r 0.386 + gap)
  const GAP_W = 0.014;                          // door shut-line width
  const CUT_A = 0.80, CUT_B = -0.31, CUT_C = -1.22;   // door shut-line z positions

  // station table: [z, halfWidth, topY] — cabin sections (z 1.00 … -2.20) get
  // the ledge+cavity top; the fenders swell to 0.960 over each axle
  const ST = [
    [BODY_FRONT, 0.860, 1.02], [2.30, 0.900, 1.025], [2.10, 0.930, 1.03],
    [1.85, 0.940, 1.035], [1.60, 0.948, 1.04], [WB / 2, 0.952, 1.04],
    [1.20, 0.945, 1.04], [CAB_FRONT, 0.945, 1.05], [0.60, 0.938, 1.05],
    [0.00, 0.935, 1.05], [-0.60, 0.935, 1.05], [-1.00, 0.938, 1.05],
    [-WB / 2, 0.952, 1.04], [-1.70, 0.945, 1.03], [-1.95, 0.928, 1.02],
    [-2.15, 0.920, 1.01], [REAR, 0.900, 1.00],
  ];
  const smooth = t => t * t * (3 - 2 * t);
  const stationAt = z => {
    let i = 0;
    while (i < ST.length - 2 && ST[i + 1][0] > z) i++;
    const [z0, w0, y0] = ST[i], [z1, w1, y1] = ST[i + 1];
    const t = smooth(Math.min(1, Math.max(0, (z0 - z) / (z0 - z1))));
    return [w0 + (w1 - w0) * t, y0 + (y1 - y0) * t, z <= CAB_FRONT && z >= CAB_REAR];
  };
  // arch recess: how far the side points pull inboard at this z (0 outside
  // the arch span, deepest at the axle centre, cosine falloff)
  const recessAt = z => {
    let r = 0;
    for (const az of [WB / 2, -WB / 2]) {
      const d = Math.abs(z - az);
      if (d < 0.52) r = Math.max(r, 0.10 * Math.cos((d / 0.52) * Math.PI / 2) ** 2);
    }
    return r;
  };
  // one cross-section, right half, bottom centre → top centre (cavity flag on
  // the inner wall + floor when the section is over the cabin)
  const sectionPts = (w, y1, cab, rx) => {
    const y0 = SILL + 0.01;
    const rw = y => y < 0.30 || y > 0.88 ? 0 : y < 0.42 ? (y - 0.30) / 0.12 : y > 0.74 ? (0.88 - y) / 0.14 : 1;
    const P = [
      [0.0, y0], [0.45 * w, y0 - 0.005], [0.80 * w, y0 + 0.005], [0.97 * w, y0 + 0.05],
      [w - rx * rw(0.50), 0.50], [w + 0.004 - rx * rw(0.80), 0.80],
      [w + 0.008 - rx * 0.9 * rw(1.00), 1.00], [w - 0.010 - rx * 0.6 * rw(1.00), 1.045],
    ];
    if (cab) P.push([w - 0.050, 1.05], [w - 0.050, 0.62], [0.0, 0.30]);
    else P.push([w - 0.045, y1], [0.55 * w, y1 + 0.012], [0.0, y1 + 0.018]);
    return P;
  };
  // the closed loop at this z: right half + mirrored interior points
  const loopAt = z => {
    const [w, y1, cab] = stationAt(z);
    const P = sectionPts(w, y1, cab, recessAt(z));
    const m = P.length;
    const pts = P.map(([x, y]) => ({ x, y, cav: cab && x > 0 && y < 1.0 }));
    for (let j = m - 2; j >= 1; j--) pts.push({ x: -P[j][0], y: P[j][1], cav: pts[j].cav });
    return pts;
  };
  const NS = 30;
  const loops = [];
  for (let s = 0; s < NS; s++) loops.push(loopAt(BODY_FRONT - (s * BODY_D) / (NS - 1)));
  const n = loops[0].length;
  // ONE vertex grid for the whole shell; the two material meshes then copy
  // their faces out of it (indexed, shared corners → smooth normals inside
  // each material, no blend across the paint/plastic boundary)
  const gridPos = [];
  for (let s = 0; s < NS; s++) {
    const z = BODY_FRONT - (s * BODY_D) / (NS - 1);
    for (const p of loops[s]) gridPos.push(p.x, p.y, z);
  }
  const cabAt = s => stationAt(BODY_FRONT - (s * BODY_D) / (NS - 1))[2];
  const tubPos = [], tubIdx = [], cavPos = [], cavIdx = [];
  const tubMap = new Map(), cavMap = new Map();
  const vert = (gi, map, pos) => {
    if (!map.has(gi)) {
      map.set(gi, pos.length / 3);
      pos.push(gridPos[gi * 3], gridPos[gi * 3 + 1], gridPos[gi * 3 + 2]);
    }
    return map.get(gi);
  };
  const face = (gi0, gi1, gi2, gi3, pos, idx, map) => {
    const a = vert(gi0, map, pos), b = vert(gi1, map, pos), c = vert(gi2, map, pos), d = vert(gi3, map, pos);
    idx.push(a, b, c, a, c, d);
  };
  for (let s = 0; s < NS - 1; s++) {
    const cab = cabAt(s);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = s * n + i, b = (s + 1) * n + i, c = (s + 1) * n + j, d = s * n + j;
      // cavity faces of a cabin section: loop edges 8-11 (inner wall + floor)
      if (cab && i >= 8 && i <= 11) face(a, b, c, d, cavPos, cavIdx, cavMap);
      else face(a, b, c, d, tubPos, tubIdx, tubMap);
    }
  }
  // end caps: fan to a centre vertex — front faces +z, rear faces -z
  const capPush = (ring, cz, fwd) => {
    const ci = tubPos.length / 3;
    tubPos.push(0, (ring[0][1] + ring[9][1]) / 2, cz);
    for (const [x, y] of ring) tubPos.push(x, y, cz);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (fwd) tubIdx.push(ci, ci + 1 + i, ci + 1 + j);
      else tubIdx.push(ci, ci + 1 + j, ci + 1 + i);
    }
  };
  capPush(loops[0].map(p => [p.x, p.y]), BODY_FRONT, true);
  capPush(loops[NS - 1].map(p => [p.x, p.y]), REAR, false);
  const mkGeo = (pos, idx) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const tub = new THREE.Mesh(mkGeo(tubPos, tubIdx), mat.paint);
  paintable(tub);
  const cavity = new THREE.Mesh(mkGeo(cavPos, cavIdx), mat.plastic);
  const bodyTub = new THREE.Group();
  bodyTub.name = 'tub';
  bodyTub.add(tub, cavity);
  body.add(bodyTub);
  parts.tub = tub;

  // door shut-lines: dark groove strips standing a hair proud of the curved
  // surface (the loft has no notches; the doors' edges read as shut-lines)
  for (const sx of [1, -1]) {
    for (const [sz, wAt] of [[CUT_A, 0.948], [CUT_B, 0.942]]) {
      root.add(box(0.006, 0.66, GAP_W, mat.groove, sx * (wAt + 0.004), 0.67, sz));
    }
    // C-cut stub above the rear flare: the door line re-emerges above the crease
    root.add(box(0.006, 0.145, GAP_W, mat.groove, sx * 0.962, 0.9725, CUT_C));
  }
  // underbody tray: closes the see-through gap under the sill from low angles
  root.add(box(1.62, 0.05, BODY_D - 0.2, mat.plastic, 0, 0.275, BODY_Z));

  // --- body-side sculpting (refs: leftSide) ---
  // shoulder crease at handle height, full length; rocker crease between the
  // arches above the side steps. Both are WEDGES, not rails: a real fold
  // stands proud at mid-height and tapers back into the panel above and
  // below, so it catches the softbox as a highlight line instead of reading
  // as a chrome strip. -X side = same geometry rotated π about Y.
  const wedge = (h, d) => {
    const a = h / 2;
    const s = new THREE.Shape();
    s.moveTo(-0.007, -a);
    s.lineTo(0.001, -a);
    s.lineTo(0.007, 0);            // the fold crest, mid-height
    s.lineTo(0.001, a);
    s.lineTo(-0.007, a);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);     // centre on z
    return g;
  };
  // R8: the shoulder crease is now part of the LOFT (the section's widest
  // point at handle height — a real fold that catches the softbox as a
  // highlight line). The rocker crease between the arches stays a proud
  // wedge, re-seated on the lofted surface.
  const rockerGeo = wedge(0.06, 1.90);
  for (const sx of [1, -1]) {
    const rocker = new THREE.Mesh(rockerGeo, mat.paint);
    rocker.position.set(sx * 0.918, 0.40, 0);
    if (sx < 0) rocker.rotation.y = Math.PI;
    paintable(rocker);
    root.add(rocker);
  }

  // R8: the hood IS the loft's crowned top over the front section — no slab.
  // windscreen wipers: two dark arms parked at the glass base, seated on the
  // lofted hood surface
  for (const sx of [1, -1]) {
    const wp = box(0.42, 0.014, 0.024, mat.plastic, sx * 0.20, 1.066, CAB_FRONT - 0.045);
    wp.rotation.y = sx * 0.22;                   // parked sweep
    wp.rotation.z = sx * 0.06;
    root.add(wp);
  }
  // cowl strip: a thin dark line lying on the loft at the glass base
  root.add(box(1.50, 0.012, 0.08, mat.plastic, 0, 1.062, CAB_FRONT - 0.04));

  // =========================================================
  // 2. GREENHOUSE — tinted-glass volume + body-colour pillars. The glass
  //    runs nearly flush with the body sides (the real Tank's greenhouse is
  //    wide and upright); no separate windscreen/rear panes — the glasshouse
  //    volume IS the glass, framed by the pillars and the roof.
  // =========================================================
  const cabL = CAB_FRONT - CAB_REAR;              // 3.20 — glass runs to the tailgate
  const cabZ = (CAB_FRONT + CAB_REAR) / 2;        // -0.60
  const cabW = 1.84;                              // wide, near-flush with the 1.934 body
  const cabTop = 1.66;                            // tumblehome: width at the roof line
  const cabH = ROOF - BELT;                       // 0.81

  // the glass volume itself — TAPERED: the sides lean in as they rise
  // (tumblehome), which is what stops the side view reading "pickup"
  const glasshouse = taperedBox(cabW, cabTop, cabH, cabL, mat.glass);
  glasshouse.position.set(0, BELT + cabH / 2, cabZ);
  // rake the windscreen edge: shear the top-front corners back so the screen
  // reads as a raked plane instead of a van-like vertical wall
  {
    const gp = glasshouse.geometry.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      if (gp.getY(i) > 0 && gp.getZ(i) > 0) gp.setZ(i, gp.getZ(i) - RAKE);
    }
    gp.needsUpdate = true;
    glasshouse.geometry.computeVertexNormals();
  }
  root.add(glasshouse); parts.glasshouse = glasshouse;

  // A/B/C/D pillars — body colour, leaning inboard as they rise to follow
  // the tumblehome (lean = half the total taper, per side)
  const pillarW = 0.10, pillarD = 0.14, lean = (cabW - cabTop) / 2;
  for (const sx of [1, -1]) {
    const x = sx * (cabW / 2 - pillarW / 2 + 0.01);
    const py = BELT + cabH / 2;
    // A-pillar (windscreen edge) — leans inboard AND back with the rake
    const a = leaningPillar(pillarW, cabH, pillarD, sx * lean, mat.paint);
    {
      const ap = a.geometry.attributes.position;
      for (let i = 0; i < ap.count; i++) if (ap.getY(i) > 0) ap.setZ(i, ap.getZ(i) - RAKE);
      ap.needsUpdate = true;
      a.geometry.computeVertexNormals();
    }
    a.position.set(x, py, CAB_FRONT - 0.06);
    paintable(a); root.add(a);
    // R8: the B and C pillars are GONE — on the real car they hide completely
    // behind the dark side glass, so as boxes inboard of it (outer edge 0.90
    // < glass 0.92) they contributed nothing visible; the glass volume itself
    // encloses the cabin and the chrome loop frames the band. (The 1px bright
    // seam at the pillar positions was NOT these — it was the cream interior
    // pillar liners standing proud of the glass; fixed in 10o below.)
    // D-pillar (rear edge)
    const d = leaningPillar(pillarW, cabH, pillarD + 0.06, sx * lean, mat.paint);
    d.position.set(x, py, CAB_REAR + 0.08);
    paintable(d); root.add(d);
  }

  // chrome beltline trim along the bottom of the side glass (hero.jpeg) —
  // the bright line that separates the glass band from the body slab.
  // R8: paired with a roofline strip just under the roof edge — together they
  // form the chrome loop around the side glass that the studio refs show
  for (const sx of [1, -1]) {
    root.add(box(0.02, 0.02, cabL - 0.30, mat.chrome, sx * 0.935, BELT + 0.015, cabZ));
    root.add(box(0.02, 0.022, cabL - 0.30, mat.chrome, sx * 0.847, 1.777, cabZ));
  }

  // roof panel — body colour, as wide as the tapered glass top; R8: fatter
  // edge radius (0.03) so the roofline catches a soft highlight instead of
  // drawing a hard 90° line against the sky
  const roof = roundedBox(cabTop + 0.02, 0.07, cabL - 0.10, 0.03, mat.paint);
  roof.position.set(0, ROOF - 0.035, cabZ);
  paintable(roof);
  root.add(roof); parts.roof = roof;

  // roof rails — brushed silver, front to back, feet on the roof panel,
  // tops reaching the published height (1.905)
  const rails = new THREE.Group();
  const railH = H - (ROOF - 0.07);                // 0.115 above the panel top
  for (const sx of [1, -1]) {
    rails.add(box(0.06, railH, cabL - 0.55, mat.trim, sx * (cabTop / 2 - 0.14), ROOF - 0.07 + railH / 2, cabZ));
  }
  root.add(rails); parts.rails = rails;

  // shark-fin antenna at the roof's rear (ref: rear_card), body colour, tip
  // kept under the published height (1.905)
  {
    const finProf = new THREE.Shape();
    finProf.moveTo(0, 0);
    finProf.lineTo(0.26, 0);
    finProf.lineTo(0.20, 0.045);
    finProf.lineTo(0.08, 0.040);
    finProf.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finProf, { depth: 0.05, bevelEnabled: false });
    finGeo.rotateY(Math.PI / 2);                 // length → Z, width → X
    const fin = new THREE.Mesh(finGeo, mat.paint);
    fin.position.set(-0.025, ROOF - 0.01, CAB_REAR + 0.42);
    paintable(fin);
    root.add(fin);
  }

  // panoramic sunroof — dark glass inset in the roof
  const sunroof = box(cabTop - 0.36, 0.02, cabL - 1.30, mat.glass, 0, ROOF + 0.005, cabZ - 0.05);
  root.add(sunroof);

  // =========================================================
  // 3. FRONT END — chrome-bar grille, Tank badge, rectangular LEDs
  //    (FRONT / REAR datums are defined in section 1)
  // =========================================================

  // grille frame: a chrome surround + 5 horizontal bars, centred badge.
  // R4: the matrix sits in a shallow reveal on the body front (≈5 cm proud,
  // not a 11 cm slab stuck on the face) so the nose reads as one surface.
  const grilleW = 1.06, grilleTop = 1.02, grilleBot = 0.60;
  const grille = new THREE.Group();
  // dark recess behind the bars (front face kept behind the published front)
  const recess = box(grilleW, grilleTop - grilleBot, 0.06, mat.plastic, 0, (grilleTop + grilleBot) / 2, FRONT - 0.115);
  grille.add(recess);
  // chrome frame: top, bottom, two sides — faces land ~5 cm proud of the body.
  // R8: the top bar sits at 0.965…1.015 — just UNDER the hood edge (1.02) —
  // so from a slightly-elevated side camera it no longer peeks above the hood
  // silhouette as a bright slat at the nose (the refs show the chrome ending
  // in a shadow gap below the hood line)
  const frameT = 0.05;
  grille.add(box(grilleW + 0.08, frameT, 0.06, mat.chrome, 0, 0.99, FRONT - 0.10));
  grille.add(box(grilleW + 0.08, frameT, 0.06, mat.chrome, 0, grilleBot - frameT / 2, FRONT - 0.10));
  grille.add(box(frameT, 0.46, 0.06, mat.chrome, (grilleW + 0.08) / 2 - frameT / 2, 0.78, FRONT - 0.10));
  grille.add(box(frameT, 0.46, 0.06, mat.chrome, -(grilleW + 0.08) / 2 + frameT / 2, 0.78, FRONT - 0.10));
  // 4 horizontal chrome bars (ref: front_card — four thick bars, dark gaps)
  const barGap = (grilleTop - grilleBot) / 5;
  for (let i = 1; i <= 4; i++) {
    grille.add(box(grilleW - 0.06, 0.065, 0.06, mat.chrome, 0, grilleBot + barGap * i, FRONT - 0.10));
  }
  // centred Tank badge: a chrome vertical shield with a dark centre
  const badge = box(0.16, 0.30, 0.05, mat.chrome, 0, (grilleTop + grilleBot) / 2, 2.455);
  grille.add(badge);
  grille.add(box(0.10, 0.22, 0.02, mat.plastic, 0, (grilleTop + grilleBot) / 2, 2.472));
  root.add(grille); parts.grille = grille;

  // rectangular LED headlights — dark housing (deepest) + chrome bezel +
  // bright LED block + two projector dots (ref: front_card), narrow units
  // flanking the grille. R8: pulled inboard (±0.715, housing ±0.575…±0.855)
  // so they sit INSIDE the lofted nose cap (±0.860 at BODY_FRONT) — the old
  // ±0.955 overhang stuck out past the tapered nose and read as floating
  // boxes; now the inner edge nearly kisses the chrome frame (±0.57) like
  // the real car, and the lamp top (1.01) meets the hood line (1.02)
  for (const sx of [1, -1]) {
    const hx = sx * 0.715;
    root.add(box(0.28, 0.18, 0.08, mat.plastic, hx, 0.92, FRONT - 0.145));
    root.add(box(0.25, 0.14, 0.03, mat.chrome, hx, 0.92, FRONT - 0.115));   // recessed bezel
    root.add(box(0.22, 0.11, 0.06, mat.lampGlass, hx, 0.92, FRONT - 0.10));
    for (const dx of [-0.06, 0.06]) {                                       // projector lenses
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.012, 16), mat.chrome);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(hx + dx, 0.92, FRONT - 0.066);
      root.add(ring);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 16), mat.plastic);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(hx + dx, 0.92, FRONT - 0.064);
      root.add(lens);
    }
  }

  // front bumper: body-colour upper face + recessed dark lower intake + slim
  // horizontal DRL strips with chrome underlines at the corners (ref:
  // front_card — no round fogs on this trim) + silver skid; every face kept
  // at or behind the published front (2.539)
  const bumper = roundedBox(W - 0.04, 0.20, 0.16, 0.03, mat.paint);
  bumper.position.set(0, 0.54, FRONT - 0.08);
  paintable(bumper);
  root.add(bumper);
  root.add(box(W - 0.30, 0.14, 0.16, mat.plastic, 0, 0.37, FRONT - 0.12));       // lower intake
  root.add(box(W - 0.46, 0.07, 0.12, mat.trim, 0, 0.245, FRONT - 0.08));          // silver skid plate
  for (const sx of [1, -1]) {
    root.add(box(0.26, 0.045, 0.04, mat.head, sx * 0.66, 0.455, FRONT - 0.07));   // DRL strip
    root.add(box(0.28, 0.012, 0.03, mat.chrome, sx * 0.66, 0.425, FRONT - 0.075)); // chrome underline
  }

  // =========================================================
  // 4. REAR END — full-size spare, vertical LEDs, chrome strip.
  //    The body ends at the REAR face (-2.32); the spare mounts ON it and
  //    protrudes to TAIL (-2.539), so overall length = the published 5.078.
  // =========================================================

  // tailgate lower panel — body colour, belt → mid-tailgate, tapered with the
  // greenhouse. It stops at 1.50 so the rear glass (the glasshouse back face)
  // shows above it, with the spare overlapping both — exactly rear.png
  const TG_TOP = 1.50;
  const tailgate = taperedBox(cabW, cabW - 0.14, TG_TOP - BELT, 0.17, mat.paint);
  tailgate.position.set(0, (BELT + TG_TOP) / 2, -2.235);   // spans -2.32 … -2.15
  paintable(tailgate);
  root.add(tailgate); parts.tailgate = tailgate;

  // full-size spare: rubber + body-colour cover + chrome ring + badge strip,
  // centred HIGH on the tailgate (centre y 1.20 — its top overlaps the rear
  // glass exactly as the real one does)
  const SPARE_Y = 1.20;
  const spare = new THREE.Group();
  // R3: the spare gets the same lathe tyre, squashed to its 0.14 m width —
  // proper shoulders on the visible tread ring instead of a 36-gon cylinder
  const spareTyreGeo = tyreGeo.clone();
  spareTyreGeo.scale(0.55, 1, 1);                 // 0.256 wide → 0.141, radii unchanged
  const spareTyre = new THREE.Mesh(spareTyreGeo, mat.tyre);
  spareTyre.rotation.y = Math.PI / 2;             // axis → Z
  spareTyre.position.set(0, SPARE_Y, -2.395);     // spans -2.325 … -2.465, on the tail face
  spare.add(spareTyre);
  const cover = new THREE.Mesh(new THREE.CylinderGeometry(TYRE_R - 0.05, TYRE_R - 0.05, 0.05, 36), mat.paint);
  paintable(cover);
  cover.rotation.x = Math.PI / 2;
  cover.position.set(0, SPARE_Y, -2.49);          // face at -2.515
  spare.add(cover);
  const spareRing = new THREE.Mesh(new THREE.TorusGeometry(TYRE_R - 0.05, 0.016, 10, 40), mat.paint);
  paintable(spareRing);
  spareRing.position.set(0, SPARE_Y, -2.51);
  spare.add(spareRing);
  // "GWM TANK" badge strip across the upper cover, face flush with the tail —
  // body-colour emboss (ref: rear_card), plus the small centre cap dot
  const emboss = box(0.42, 0.09, 0.02, mat.paint, 0, SPARE_Y + 0.12, -2.529);
  paintable(emboss);
  spare.add(emboss);
  const spareDot = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 16), mat.chrome);
  spareDot.rotation.x = Math.PI / 2;
  spareDot.position.set(0, SPARE_Y, -2.518);
  spare.add(spareDot);
  root.add(spare); parts.spare = spare;

  // vertical LED tail lamps, one each side, flanking the spare on the rear
  // face (ref: rear_card): red lens block on a chrome backing plate, with two
  // brighter LED strips standing proud of the lens + corner reflectors in
  // the bumper
  for (const sx of [1, -1]) {
    root.add(box(0.14, 0.46, 0.08, mat.tail, sx * 0.78, 1.02, REAR - 0.03));
    root.add(box(0.18, 0.50, 0.05, mat.chrome, sx * 0.78, 1.02, REAR - 0.005));   // surround
    for (const dx of [-0.035, 0.035]) {
      root.add(box(0.035, 0.36, 0.012, mat.tailLed, sx * 0.78 + dx, 1.02, REAR - 0.072));
    }
    root.add(box(0.10, 0.03, 0.015, mat.tail, sx * 0.78, 0.33, REAR - 0.132));    // reflector
  }
  // plate holder left of the spare + "500" badge right (rear.png)
  root.add(box(0.24, 0.11, 0.03, mat.plastic, -0.56, 0.92, REAR - 0.02));
  root.add(box(0.14, 0.06, 0.02, mat.chrome, 0.60, 1.00, REAR - 0.02));

  // rear bumper + silver skid + dual exhaust tips
  // rear bumper + silver skid — exhaust tips HIDDEN behind the bumper (ref:
  // rear_card shows none), so the under-bumper line stays clean
  const rbumper = roundedBox(W - 0.04, 0.30, 0.16, 0.03, mat.paint);
  rbumper.position.set(0, 0.42, REAR - 0.05);
  paintable(rbumper);
  root.add(rbumper);
  root.add(box(W - 0.46, 0.07, 0.14, mat.trim, 0, 0.245, REAR - 0.05));           // silver skid

  // =========================================================
  // 5. WHEELS — 20" alloys (R3 realism pass).
  //    Tyre: the shared lathe cross-section + raised rim-protector ribs,
  //    a lettering band and circumferential tread grooves.
  //    Rim: open dark barrel with a recessed pocket back, machined lip
  //    flanges, 10 tapered spokes, hub + cap + chrome ring + 6 lug nuts,
  //    and a brake disc + caliper visible through the spoke gaps.
  //    (Geometry lives with the shared wheel block above.)
  // =========================================================
  const FACE_X = TYRE_W * 0.41;                       // spoke face plane
  const wheels = new THREE.Group();
  for (const az of [WB / 2, -WB / 2]) {
    for (const sx of [1, -1]) {
      const w = new THREE.Group();
      // tyre: lathe crown + sidewalls, ribs, lettering band, grooves
      w.add(new THREE.Mesh(tyreGeo, mat.tyre));
      for (const side of [1, -1]) {
        const rib = new THREE.Mesh(ribGeo, mat.tyre);
        rib.position.x = side * (HALF_W - 0.026);
        w.add(rib);
        const band = new THREE.Mesh(bandGeo, mat.tyre);
        band.position.x = side * (HALF_W - 0.0155);
        w.add(band);
      }
      for (const gy of [-0.055, 0, 0.055]) {
        const gr = new THREE.Mesh(grooveGeo, mat.groove);
        gr.position.x = gy;
        w.add(gr);
      }
      // rim: open dark barrel, pocket back, lip flanges both sides
      w.add(new THREE.Mesh(barrelGeo, mat.rimDark));
      const back = new THREE.Mesh(backGeo, mat.rimDark);
      back.rotation.y = sx * Math.PI / 2;              // face outboard, through the spokes
      back.position.x = -sx * 0.092;
      w.add(back);
      for (const side of [1, -1]) {
        const lip = new THREE.Mesh(lipGeo, mat.rim);
        lip.position.x = side * 0.104;
        w.add(lip);
      }
      // 20 thin turbine spokes fanning from hub to lip, each twisted about
      // its own radial axis (refs 144839 / 144853)
      for (let i = 0; i < 20; i++) {
        const th = (i / 20) * Math.PI * 2;
        const g = new THREE.Group();
        g.rotation.x = th;
        g.position.set(sx * (FACE_X - 0.011), Math.cos(th) * 0.1625, Math.sin(th) * 0.1625);
        const s = new THREE.Mesh(spokeGeo, mat.rim);
        s.rotation.y = sx * 0.45;                // tangential twist
        g.add(s);
        w.add(g);
      }
      // hub, centre cap, chrome ring, 6 lug nuts
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.045, 24), mat.rim);
      hub.rotation.z = Math.PI / 2;
      hub.position.x = sx * 0.10;
      w.add(hub);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.014, 20), mat.rim);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = sx * 0.126;
      w.add(cap);
      const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.005, 8, 28), mat.chrome);
      capRing.rotation.y = Math.PI / 2;
      capRing.position.x = sx * 0.124;
      w.add(capRing);
      for (let i = 0; i < 6; i++) {
        const th = (i / 6) * Math.PI * 2 + 0.3;
        const nut = new THREE.Mesh(nutGeo, mat.steel);
        nut.position.set(sx * 0.126, Math.cos(th) * 0.056, Math.sin(th) * 0.056);
        w.add(nut);
      }
      // brakes through the spokes: disc + caliper over the dark pocket back
      const disc = new THREE.Mesh(discGeo, mat.steel);
      disc.position.x = sx * 0.045;
      w.add(disc);
      const cal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.105, 0.075), mat.rimDark);
      cal.position.set(sx * 0.045, 0.135, -0.075);     // top-rear of the disc
      w.add(cal);
      // tyre centre sits on the published track (centre-to-centre 1.635), so
      // the outer face stays inboard of the fender flares (±0.967)
      w.position.set(sx * (TRACK / 2), TYRE_R, az);
      wheels.add(w);
    }
  }
  root.add(wheels); parts.wheels = wheels;

  // =========================================================
  // 6. FENDER FLARES (R4) — the published width (1.934) is held by the
  //    flares, not the skins. Each arch gets a body-colour flare band: an
  //    extruded annular sector (r 0.44 … 0.545, ~204° of wrap) standing
  //    proud of the skin out to ±0.967, bevel-rounded like a real stamped
  //    flare. Behind it a dark open tube (the wheel-well liner) closes the
  //    gap between tyre and opening so no light leaks through the arch.
  // =========================================================
  const flareProf = new THREE.Shape();
  flareProf.absarc(0, 0, 0.545, -0.10, Math.PI + 0.10, false);
  flareProf.absarc(0, 0, 0.44, Math.PI + 0.10, -0.10, true);
  flareProf.closePath();
  const flareGeo = new THREE.ExtrudeGeometry(flareProf, {
    depth: 0.035, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01,
    bevelSegments: 2, curveSegments: 26,
  });
  flareGeo.rotateY(-Math.PI / 2);                // extrude axis → X
  const wellGeo = new THREE.CylinderGeometry(0.472, 0.472, 0.08, 28, 1, true, -0.18, Math.PI + 0.36);
  wellGeo.rotateZ(Math.PI / 2);                  // open tube, axis → X, opening arc only
  // the tube alone does NOT block oblique sight-lines (they enter the open end
  // and exit into the cabin) — this annulus closes the well from inside,
  // clearing the tyre (inner r 0.39 > tyre 0.386) and standing 1 cm outboard
  // of the door cards (their outer faces sit at ±0.86). Both are limited to
  // the opening arc (-0.18 … π+0.18) so nothing hangs below the sill.
  const wellRingGeo = new THREE.RingGeometry(0.39, 0.472, 28, 1, -0.18, Math.PI + 0.36);
  wellRingGeo.rotateY(Math.PI / 2);
  for (const az of [WB / 2, -WB / 2]) {
    for (const sx of [1, -1]) {
      const flare = new THREE.Mesh(flareGeo, mat.paint);
      flare.position.set(sx * 0.957, TYRE_R, az);   // spans ±0.912 … ±0.967
      paintable(flare);
      root.add(flare);
      const well = new THREE.Mesh(wellGeo, mat.plastic);
      well.position.set(sx * 0.885, TYRE_R, az);
      root.add(well);
      const wellRing = new THREE.Mesh(wellRingGeo, mat.plastic);
      wellRing.position.set(sx * 0.87, TYRE_R, az);
      root.add(wellRing);
    }
  }

  // =========================================================
  // 7. SIDE STEPS — powered running boards between the wheel arches
  // =========================================================
  for (const sx of [1, -1]) {
    const step = box(0.24, 0.06, 1.90, mat.trim, sx * 0.815, 0.30, 0);
    root.add(step);
    // dark underside
    root.add(box(0.20, 0.03, 1.86, mat.plastic, sx * 0.815, 0.255, 0));
  }

  // =========================================================
  // 8. DOOR HANDLES + MIRRORS
  // =========================================================
  for (const sx of [1, -1]) {
    // front + rear door handles, body-colour (ref: leftSide), riding on the
    // shoulder crease at the trailing edge of each door
    for (const [hz, hx] of [[-0.10, 0.940], [-1.02, 0.942]]) {
      const hd = box(0.02, 0.05, 0.20, mat.paint, sx * hx, 1.00, hz);
      paintable(hd);
      root.add(hd);
    }
    // mirror: stalk + cap at the A-pillar, kept inside the published width
    // (1.934 includes the mirrors — the caps finish at ±0.93)
    const stalk = box(0.10, 0.04, 0.04, mat.plastic, sx * 0.86, 1.16, CAB_FRONT - 0.05);
    root.add(stalk);
    const cap = box(0.07, 0.14, 0.22, mat.paint, sx * 0.895, 1.20, CAB_FRONT - 0.05);
    paintable(cap);
    root.add(cap);
  }

  // =========================================================
  // 9. GLASS — the greenhouse volume (section 2) IS the tinted glass, framed
  //    by the body-colour pillars and the roof. No separate raked windscreen
  //    / rear panes: on a boxy massing they protrude past the body like fins.
  //    The windscreen rake is a Part 3+ refinement (tumblehome + raked A-pillar).
  // =========================================================

  // =========================================================
  // 10. INTERIOR — PART 4
  //     Materials from refs: navy leather upper dash / door tops, cream
  //     perforated leather inserts + lower dash, grey-brown wood trim strip,
  //     piano-black gloss console, brushed-alloy accents, teal ambient LED.
  //     Cabin floor at SILL + 0.02 (≈0.32 m above road). All interior
  //     meshes are tagged userData.interior = true (never paintable).
  //     Glass: the tapered glasshouse is FrontSide by default — from the
  //     cabin camera (inside) its faces are backface-culled, so the interior
  //     view is unobstructed without any material change.
  // =========================================================

  // ---------- interior materials ----------
  // R2: the interior is physical too — leather gets a sheen lobe (the soft
  // edge-glow real hides have), wood and piano-black get lacquer clear-coat,
  // carpet and headliner get sheen so they stop reading as flat paper.
  const im = {
    navy:    tuned(new THREE.MeshPhysicalMaterial({ color: '#1e2d4a', roughness: 0.70, metalness: 0.0, sheen: 0.5, sheenRoughness: 0.55, sheenColor: '#41598a', envMapIntensity: 0.5 })), // deep navy leather
    cream:   tuned(new THREE.MeshPhysicalMaterial({ color: '#e8dfc8', roughness: 0.78, metalness: 0.0, sheen: 0.45, sheenRoughness: 0.6, sheenColor: '#fff6e0', envMapIntensity: 0.5 })), // cream perforated leather
    wood:    tuned(new THREE.MeshPhysicalMaterial({ color: '#7a6f62', roughness: 0.42, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.15, envMapIntensity: 0.8 })), // lacquered grey-brown wood
    piano:   tuned(new THREE.MeshPhysicalMaterial({ color: '#0d0d0f', roughness: 0.06, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.3 })), // piano-black gloss
    alloy:   tuned(new THREE.MeshPhysicalMaterial({ color: '#b0b5bc', roughness: 0.24, metalness: 0.85, envMapIntensity: 1.0 })), // brushed alloy
    carpet:  tuned(new THREE.MeshPhysicalMaterial({ color: '#2a2a2e', roughness: 0.95, metalness: 0.0, sheen: 0.3, sheenRoughness: 0.9, sheenColor: '#4a4a52', envMapIntensity: 0.3 })), // dark carpet
    headliner: tuned(new THREE.MeshPhysicalMaterial({ color: '#d9d3c4', roughness: 0.9, metalness: 0.0, sheen: 0.25, sheenRoughness: 0.8, envMapIntensity: 0.4 })), // cream headliner
    screen:  new THREE.MeshStandardMaterial({ color: '#0a0c10', roughness: 0.08, metalness: 0.05, emissive: '#1a3050', emissiveIntensity: 0.55 }), // infotainment glow (emissive, env-neutral)
    ambient: new THREE.MeshStandardMaterial({ color: '#0a1520', roughness: 0.30, metalness: 0.10, emissive: '#18d4c8', emissiveIntensity: 0.90 }), // teal LED strip
    chrome:  tuned(new THREE.MeshPhysicalMaterial({ color: '#cdd2d8', roughness: 0.08, metalness: 1.0, envMapIntensity: 1.6 })), // interior chrome
  };

  // floor plane: SILL + 0.02 = 0.32 m (just above the body underside)
  const FLOOR_Y = SILL + 0.02;
  // cabin interior width: inside the side skins (±0.887) minus a thin door card
  const CAB_IN_W = 1.60;   // interior clear width (door cards eat ~0.04 each side)
  // dashboard: top at BELT - 0.08 (≈0.97 m), runs from CAB_FRONT inward
  const DASH_TOP = BELT - 0.08;
  const DASH_D = 0.38;     // dash depth (z)
  const DASH_Z = CAB_FRONT + DASH_D / 2; // dash centre z

  // helper: add a box to the interior (or a seat group — Part 5 tags the
  // seats as pickable choice targets, so they build into their own groups)
  const ibox = (w, h, d, m, x, y, z, parent = interior) => {
    const mesh = box(w, h, d, m, x, y, z);
    mesh.userData.interior = true;
    parent.add(mesh);
    return mesh;
  };

  const interior = new THREE.Group();
  interior.name = 'interior';
  root.add(interior);
  parts.interior = interior;

  // ---------- 10a. Floor + footwells ----------
  // main carpet floor: full cabin length (CAB_FRONT to CAB_REAR), clear width
  ibox(CAB_IN_W, 0.02, CAB_FRONT - CAB_REAR, im.carpet, 0, FLOOR_Y + 0.01, (CAB_FRONT + CAB_REAR) / 2);
  // rear cargo floor (behind rear seat, same level)
  ibox(CAB_IN_W, 0.02, 0.60, im.carpet, 0, FLOOR_Y + 0.01, CAB_REAR + 0.30);

  // ---------- 10b. Headliner ----------
  // cream fabric slab just below the roof panel underside
  const HL_Y = ROOF - 0.07 - 0.01; // just below roof panel bottom (ROOF-0.07)
  ibox(CAB_IN_W - 0.04, 0.02, CAB_FRONT - CAB_REAR - 0.10, im.headliner, 0, HL_Y, (CAB_FRONT + CAB_REAR) / 2);

  // ---------- 10c. Dashboard ----------
  // upper dash (navy leather): a wide slab at DASH_TOP
  ibox(CAB_IN_W, 0.06, DASH_D, im.navy, 0, DASH_TOP - 0.03, DASH_Z);
  // dash face (navy, vertical face below the top slab)
  ibox(CAB_IN_W, 0.18, 0.04, im.navy, 0, DASH_TOP - 0.15, CAB_FRONT + 0.02);
  // wood trim strip: runs across the dash face at mid-height
  ibox(CAB_IN_W - 0.08, 0.03, 0.05, im.wood, 0, DASH_TOP - 0.22, CAB_FRONT + 0.02);
  // lower dash (cream): below the wood strip
  ibox(CAB_IN_W, 0.14, 0.04, im.cream, 0, DASH_TOP - 0.35, CAB_FRONT + 0.02);
  // glovebox outline (piano-black inset on passenger side)
  ibox(0.44, 0.10, 0.02, im.piano, 0.38, DASH_TOP - 0.35, CAB_FRONT + 0.01);

  // instrument cluster binnacle (driver side, behind steering wheel)
  const CLUST_X = -0.36; // driver side (RHD: driver at -X)
  ibox(0.32, 0.10, 0.06, im.piano, CLUST_X, DASH_TOP - 0.08, CAB_FRONT + 0.04);
  // cluster screen (small emissive rectangle)
  ibox(0.28, 0.07, 0.02, im.screen, CLUST_X, DASH_TOP - 0.08, CAB_FRONT + 0.06);

  // centre infotainment screen (12.3" — ~0.28 wide × 0.17 tall, floating)
  ibox(0.30, 0.19, 0.03, im.piano, 0, DASH_TOP + 0.04, DASH_Z - DASH_D / 2 + 0.02);
  ibox(0.27, 0.16, 0.02, im.screen, 0, DASH_TOP + 0.04, DASH_Z - DASH_D / 2 + 0.03);
  // screen stand (short pillar from dash top to screen base)
  ibox(0.06, 0.08, 0.04, im.piano, 0, DASH_TOP + 0.01, DASH_Z - DASH_D / 2 + 0.04);

  // centre vents: two horizontal slats flanking the screen
  for (const vx of [-0.22, 0.22]) {
    ibox(0.14, 0.03, 0.04, im.alloy, vx, DASH_TOP + 0.01, DASH_Z - DASH_D / 2 + 0.02);
  }

  // analog clock (centre, below vents — from sound.webp)
  ibox(0.08, 0.08, 0.03, im.alloy, 0, DASH_TOP - 0.10, CAB_FRONT + 0.03);
  ibox(0.06, 0.06, 0.02, im.screen, 0, DASH_TOP - 0.10, CAB_FRONT + 0.04);

  // piano-key button row (below clock — from sound.webp)
  for (let i = 0; i < 6; i++) {
    ibox(0.04, 0.02, 0.02, im.piano, -0.12 + i * 0.05, DASH_TOP - 0.20, CAB_FRONT + 0.03);
  }

  // teal ambient LED strip: runs along the dash-vent junction
  ibox(CAB_IN_W - 0.12, 0.01, 0.02, im.ambient, 0, DASH_TOP + 0.02, DASH_Z - DASH_D / 2 + 0.01);

  // ---------- 10d. Steering wheel (RHD: driver at -X) ----------
  const SW_X = -0.36;
  const SW_Y = DASH_TOP - 0.10;
  const SW_Z = CAB_FRONT + 0.22; // in front of the dash face, toward driver
  // wheel rim (torus)
  const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 10, 28), im.navy);
  swRim.rotation.x = Math.PI / 2 + 0.22; // tilted back ~12°
  swRim.position.set(SW_X, SW_Y, SW_Z);
  swRim.userData.interior = true;
  interior.add(swRim);
  // wheel spokes (3-spoke: left, right, bottom)
  for (const [sx, sy] of [[-1, 0], [1, 0], [0, -1]]) {
    const sp = ibox(0.10, 0.018, 0.018, im.alloy, SW_X + sx * 0.07, SW_Y + sy * 0.07, SW_Z);
    // orient spoke toward rim
    if (sy === -1) sp.rotation.z = Math.PI / 2;
  }
  // wheel hub (alloy disc)
  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 16), im.alloy);
  swHub.rotation.x = Math.PI / 2 + 0.22;
  swHub.position.set(SW_X, SW_Y, SW_Z);
  swHub.userData.interior = true;
  interior.add(swHub);
  // Tank badge on hub (small chrome disc)
  const swBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.01, 12), im.chrome);
  swBadge.rotation.x = Math.PI / 2 + 0.22;
  swBadge.position.set(SW_X, SW_Y, SW_Z + 0.015);
  swBadge.userData.interior = true;
  interior.add(swBadge);
  // steering column (short cylinder from dash to wheel)
  const swCol = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.030, 0.18, 10), im.piano);
  swCol.rotation.x = Math.PI / 2 + 0.22;
  swCol.position.set(SW_X, SW_Y - 0.02, SW_Z + 0.10);
  swCol.userData.interior = true;
  interior.add(swCol);

  // ---------- 10e. Centre console ----------
  // console box: from dash rear to mid-cabin, piano-black top + cream sides
  const CONSOLE_Z0 = CAB_FRONT - 0.04;   // starts just behind dash
  const CONSOLE_Z1 = -0.40;              // ends mid-cabin
  const CONSOLE_D = CONSOLE_Z0 - CONSOLE_Z1;
  const CONSOLE_CZ = (CONSOLE_Z0 + CONSOLE_Z1) / 2;
  const CONSOLE_TOP = FLOOR_Y + 0.22;    // console top height
  // main console body (cream sides)
  ibox(0.22, CONSOLE_TOP - FLOOR_Y - 0.02, CONSOLE_D, im.cream, 0, FLOOR_Y + (CONSOLE_TOP - FLOOR_Y) / 2, CONSOLE_CZ);
  // console top surface (piano-black)
  ibox(0.24, 0.02, CONSOLE_D, im.piano, 0, CONSOLE_TOP, CONSOLE_CZ);
  // gear selector (short cylinder — crystal-style from refs)
  ibox(0.04, 0.06, 0.04, im.alloy, 0, CONSOLE_TOP + 0.04, CONSOLE_CZ + 0.10);
  // rotary dial (behind gear selector)
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 18), im.alloy);
  dial.position.set(0, CONSOLE_TOP + 0.02, CONSOLE_CZ - 0.06);
  dial.userData.interior = true;
  interior.add(dial);
  // cup-holder rim (two shallow rings)
  for (const cz of [CONSOLE_CZ - 0.22, CONSOLE_CZ - 0.34]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.005, 6, 16), im.piano);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, CONSOLE_TOP + 0.01, cz);
    rim.userData.interior = true;
    interior.add(rim);
  }
  // armrest pad (cream leather, rear half of console top)
  ibox(0.22, 0.03, CONSOLE_D * 0.45, im.cream, 0, CONSOLE_TOP + 0.02, CONSOLE_CZ - CONSOLE_D * 0.22);

  // ---------- 10f. Front seats (RHD: driver -X, passenger +X) ----------
  // Seat geometry: base + backrest + headrest + side bolsters.
  // Navy leather outer, cream perforated insert on the seating surface.
  // PART 5: each seat builds into its OWN tagged group (userData.seat), so
  // choices() can target a whole seat as one pickable item. Groups sit at
  // the origin — world coordinates are unchanged.
  const seatGroup = name => {
    const g = new THREE.Group();
    g.name = `seat-${name}`;
    g.userData.seat = name;
    interior.add(g);
    return g;
  };
  const seatDriver = seatGroup('driver');
  const seatPassenger = seatGroup('passenger');
  const seatRearG = seatGroup('rear');
  const SEAT_W = 0.46;   // seat width
  const SEAT_D = 0.48;   // seat depth (z)
  const SEAT_BASE_Y = FLOOR_Y + 0.04; // base top
  const SEAT_BASE_H = 0.10;
  const SEAT_BACK_H = 0.52;
  const SEAT_BACK_D = 0.12;
  const SEAT_Z = 0.20;   // seat centre z (forward of console end)
  for (const sx of [-1, 1]) {
    const g = sx < 0 ? seatDriver : seatPassenger;
    const seatX = sx * 0.38;
    // seat base (navy)
    ibox(SEAT_W, SEAT_BASE_H, SEAT_D, im.navy, seatX, SEAT_BASE_Y + SEAT_BASE_H / 2, SEAT_Z, g);
    // cream perforated insert on base top
    ibox(SEAT_W - 0.08, 0.02, SEAT_D - 0.06, im.cream, seatX, SEAT_BASE_Y + SEAT_BASE_H + 0.01, SEAT_Z, g);
    // side bolsters (navy, raised edges)
    for (const bx of [-1, 1]) {
      ibox(0.05, 0.08, SEAT_D - 0.04, im.navy, seatX + bx * (SEAT_W / 2 - 0.025), SEAT_BASE_Y + SEAT_BASE_H + 0.04, SEAT_Z, g);
    }
    // backrest (navy, tilted back ~10°)
    const back = ibox(SEAT_W - 0.04, SEAT_BACK_H, SEAT_BACK_D, im.navy, seatX, SEAT_BASE_Y + SEAT_BASE_H + SEAT_BACK_H / 2, SEAT_Z - SEAT_D / 2 + SEAT_BACK_D / 2, g);
    back.rotation.x = -0.18; // lean back
    // cream insert on backrest face
    const backInsert = ibox(SEAT_W - 0.12, SEAT_BACK_H - 0.08, 0.02, im.cream, seatX, SEAT_BASE_Y + SEAT_BASE_H + SEAT_BACK_H / 2, SEAT_Z - SEAT_D / 2 + SEAT_BACK_D + 0.01, g);
    backInsert.rotation.x = -0.18;
    // headrest (navy, short cylinder-ish box)
    const hr = ibox(0.18, 0.14, 0.10, im.navy, seatX, SEAT_BASE_Y + SEAT_BASE_H + SEAT_BACK_H + 0.10, SEAT_Z - SEAT_D / 2 + SEAT_BACK_D / 2, g);
    hr.rotation.x = -0.18;
    // headrest posts (two thin alloy cylinders)
    for (const px of [-0.05, 0.05]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 6), im.alloy);
      post.position.set(seatX + px, SEAT_BASE_Y + SEAT_BASE_H + SEAT_BACK_H + 0.04, SEAT_Z - SEAT_D / 2 + SEAT_BACK_D / 2);
      post.userData.interior = true;
      g.add(post);
    }
    // seat rails (two alloy bars under the seat)
    for (const rz of [SEAT_Z - 0.14, SEAT_Z + 0.14]) {
      ibox(0.36, 0.02, 0.03, im.alloy, seatX, FLOOR_Y + 0.02, rz, g);
    }
  }

  // ---------- 10g. Rear bench seat ----------
  const REAR_SEAT_Z = -1.20;  // centre z of rear bench
  const REAR_SEAT_W = CAB_IN_W - 0.08;
  // base
  ibox(REAR_SEAT_W, SEAT_BASE_H, SEAT_D, im.navy, 0, SEAT_BASE_Y + SEAT_BASE_H / 2, REAR_SEAT_Z, seatRearG);
  // cream insert
  ibox(REAR_SEAT_W - 0.08, 0.02, SEAT_D - 0.06, im.cream, 0, SEAT_BASE_Y + SEAT_BASE_H + 0.01, REAR_SEAT_Z, seatRearG);
  // backrest (full width, tilted)
  const rBack = ibox(REAR_SEAT_W - 0.04, SEAT_BACK_H, SEAT_BACK_D, im.navy, 0, SEAT_BASE_Y + SEAT_BASE_H + SEAT_BACK_H / 2, REAR_SEAT_Z - SEAT_D / 2 + SEAT_BACK_D / 2, seatRearG);
  rBack.rotation.x = -0.15;
  // cream insert on backrest
  const rBackIns = ibox(REAR_SEAT_W - 0.12, SEAT_BACK_H - 0.08, 0.02, im.cream, 0, SEAT_BASE_Y + SEAT_BASE_H + SEAT_BACK_H / 2, REAR_SEAT_Z - SEAT_D / 2 + SEAT_BACK_D + 0.01, seatRearG);
  rBackIns.rotation.x = -0.15;
  // three headrests
  for (const hx of [-0.40, 0, 0.40]) {
    const hr = ibox(0.16, 0.12, 0.09, im.navy, hx, SEAT_BASE_Y + SEAT_BASE_H + SEAT_BACK_H + 0.08, REAR_SEAT_Z - SEAT_D / 2 + SEAT_BACK_D / 2, seatRearG);
    hr.rotation.x = -0.15;
  }
  // rear seat rails
  for (const rz of [REAR_SEAT_Z - 0.14, REAR_SEAT_Z + 0.14]) {
    ibox(REAR_SEAT_W - 0.10, 0.02, 0.03, im.alloy, 0, FLOOR_Y + 0.02, rz, seatRearG);
  }

  // ---------- 10h. Door cards (inner panels) ----------
  // Each door card: navy upper + cream lower + wood armrest strip + alloy speaker grille.
  // Door cards sit just inside the side skins (±0.887 → card face at ±0.84).
  const DC_X = 0.84;  // door card inner face x
  const DC_W = 0.04;  // door card thickness
  for (const sx of [-1, 1]) {
    const dx = sx * DC_X;
    // upper card (navy): belt height up to window base
    ibox(DC_W, BELT - FLOOR_Y - 0.02, CAB_FRONT - CAB_REAR - 0.20, im.navy, dx, FLOOR_Y + (BELT - FLOOR_Y) / 2, (CAB_FRONT + CAB_REAR) / 2);
    // armrest (wood strip, at elbow height)
    ibox(DC_W + 0.02, 0.05, 0.60, im.wood, dx - sx * 0.01, FLOOR_Y + 0.38, 0.20);
    // lower card (cream): below armrest
    ibox(DC_W, 0.30, CAB_FRONT - CAB_REAR - 0.20, im.cream, dx, FLOOR_Y + 0.17, (CAB_FRONT + CAB_REAR) / 2);
    // speaker grille (alloy disc, front door — from infotainment.webp)
    const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 18), im.alloy);
    spk.rotation.z = Math.PI / 2;
    spk.position.set(dx - sx * 0.02, FLOOR_Y + 0.22, 0.50);
    spk.userData.interior = true;
    interior.add(spk);
    // door pull handle (chrome, vertical)
    ibox(0.02, 0.14, 0.03, im.chrome, dx - sx * 0.02, FLOOR_Y + 0.32, 0.10);
    // window switch panel (piano-black, on armrest)
    ibox(0.06, 0.02, 0.10, im.piano, dx - sx * 0.02, FLOOR_Y + 0.40, 0.20);
    // teal ambient strip on door card (below armrest)
    ibox(0.02, 0.01, 0.50, im.ambient, dx - sx * 0.01, FLOOR_Y + 0.34, 0.20);
  }

  // ---------- 10i. Rear door cards + quarter trim ----------
  for (const sx of [-1, 1]) {
    const dx = sx * DC_X;
    // rear door card (same construction, shorter)
    ibox(DC_W, BELT - FLOOR_Y - 0.02, 0.90, im.navy, dx, FLOOR_Y + (BELT - FLOOR_Y) / 2, -1.00);
    ibox(DC_W + 0.02, 0.05, 0.40, im.wood, dx - sx * 0.01, FLOOR_Y + 0.38, -0.90);
    ibox(DC_W, 0.30, 0.90, im.cream, dx, FLOOR_Y + 0.17, -1.00);
    ibox(0.02, 0.12, 0.03, im.chrome, dx - sx * 0.02, FLOOR_Y + 0.32, -0.80);
    ibox(0.02, 0.01, 0.40, im.ambient, dx - sx * 0.01, FLOOR_Y + 0.34, -0.90);
    // C/D-pillar quarter trim (cream, behind rear door)
    ibox(DC_W, BELT - FLOOR_Y - 0.02, 0.60, im.cream, dx, FLOOR_Y + (BELT - FLOOR_Y) / 2, -1.80);
  }

  // ---------- 10j. Rear cargo area trim ----------
  // side panels (cream) flanking the spare wheel well
  for (const sx of [-1, 1]) {
    ibox(0.04, 0.50, 0.60, im.cream, sx * 0.70, FLOOR_Y + 0.27, CAB_REAR + 0.30);
  }
  // rear bulkhead (cream, behind rear seat)
  ibox(CAB_IN_W - 0.04, 0.50, 0.04, im.cream, 0, FLOOR_Y + 0.27, CAB_REAR + 0.02);
  // cargo floor mat (dark rubber)
  ibox(CAB_IN_W - 0.10, 0.02, 0.55, im.carpet, 0, FLOOR_Y + 0.02, CAB_REAR + 0.30);

  // ---------- 10k. Rear climate panel (from seats.webp) ----------
  // back of centre console, facing rear seats
  const RCP_Z = CONSOLE_Z1 - 0.02; // just behind console
  ibox(0.18, 0.12, 0.02, im.piano, 0, FLOOR_Y + 0.18, RCP_Z);
  // two rotary dials
  for (const dx of [-0.05, 0.05]) {
    const rd = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.015, 14), im.alloy);
    rd.rotation.x = Math.PI / 2;
    rd.position.set(dx, FLOOR_Y + 0.18, RCP_Z - 0.01);
    rd.userData.interior = true;
    interior.add(rd);
  }
  // USB-C + 12V outlet strip (small dark rectangles)
  ibox(0.04, 0.02, 0.01, im.piano, -0.04, FLOOR_Y + 0.10, RCP_Z - 0.01);
  ibox(0.04, 0.02, 0.01, im.piano,  0.04, FLOOR_Y + 0.10, RCP_Z - 0.01);

  // ---------- 10l. Rearview mirror ----------
  // small chrome rectangle at top of windscreen, inside
  ibox(0.22, 0.06, 0.02, im.piano, 0, DASH_TOP + 0.22, CAB_FRONT - 0.04);
  ibox(0.20, 0.05, 0.01, im.chrome, 0, DASH_TOP + 0.22, CAB_FRONT - 0.05);

  // ---------- 10m. Sun visors (two, cream) ----------
  for (const sx of [-1, 1]) {
    ibox(0.22, 0.02, 0.14, im.cream, sx * 0.50, DASH_TOP + 0.18, CAB_FRONT - 0.10);
  }

  // ---------- 10n. Cabin light (warm point light, no shadow) ----------
  // one light at ceiling centre — illuminates the cabin without casting
  // shadows through the glass (which would block the exterior sun)
  const cabinLight = new THREE.PointLight('#ffe8c8', 1.8, 3.5, 2);
  cabinLight.position.set(0, HL_Y - 0.04, (CAB_FRONT + CAB_REAR) / 2);
  cabinLight.castShadow = false;
  cabinLight.userData.interior = true;
  interior.add(cabinLight);
  // dome light housing (small cream box on headliner)
  ibox(0.08, 0.02, 0.06, im.headliner, 0, HL_Y - 0.01, (CAB_FRONT + CAB_REAR) / 2);

  // ---------- 10o. Pillar interior trim (cream liners) ----------
  // R6: the cabin sees the pillars' cabin-side (z) faces — the windscreen
  // edge, the door-shut-line pillars — not their inner (x) faces. The old
  // liners were thin x-facing strips buried inside the painted pillars (and
  // the B/C ones sat at the wrong z entirely), so the cabin always saw body
  // colour. Each liner is now a thin panel standing on the pillar's cabin-side
  // face: pillarW + 2 cm wide, 2 cm thick in z, leaning with the pillar (same
  // shear, so it tracks the tumblehome at every height), A-pillar also raked
  // with the windscreen. It stands 1.2 cm proud of the pillar face — no
  // coplanar fight — and runs y 1.06…1.85, clear of the door cards (which
  // stop at the beltline 1.05). Being headliner material, the trim repaint
  // covers them: cream in Beige with Blue, near-black in Pure Black.
  const pillarLean = (cabW - cabTop) / 2; // 0.09 — same lean as exterior pillars
  for (const sx of [-1, 1]) {
    // R8 FIX: px pulled inboard (0.84, outer edge 0.90) — at the old 0.88 the
    // liner's outer edge reached 0.94 while the side glass face is at 0.92
    // (tapering to 0.83), so the cream liner STOOD PROUD OF THE GLASS along
    // its whole outer edge and read from outside as a bright 1px seam at the
    // B/C/A positions (measured lum 218 = the cream headliner). Both lean the
    // same way, so 0.90 stays ~2 cm inboard of the glass at every height.
    const px = sx * (cabW / 2 - pillarW / 2 - 0.03);
    const py = BELT + cabH / 2;
    const liner = (zCentre, depth, rake) => {
      const l = leaningPillar(pillarW + 0.02, cabH - 0.02, 0.02, sx * pillarLean, im.headliner);
      if (rake) {
        const lp = l.geometry.attributes.position;
        for (let i = 0; i < lp.count; i++) if (lp.getY(i) > 0) lp.setZ(i, lp.getZ(i) - RAKE);
        lp.needsUpdate = true;
        l.geometry.computeVertexNormals();
      }
      // stand on the cabin-side face of the pillar, 1.2 cm proud of it
      l.position.set(px, py, zCentre - depth / 2 - 0.012);
      l.userData.interior = true;
      interior.add(l);
    };
    liner(CAB_FRONT - 0.06, pillarD, true);           // A-pillar (raked)
    liner(CUT_B, pillarD, false);                     // B-pillar
    liner(CUT_C, pillarD, false);                     // C-pillar
    liner(CAB_REAR + 0.08, pillarD + 0.06, false);    // D-pillar
  }

  // ---------- R6: interior role tags (the trim repaint) ----------
  // Every repaintable surface is tagged with the role its material wears:
  // navy/cream leather, carpet, headliner, wood. The accents (piano, alloy,
  // chrome, screen, ambient LED) carry no role and never change — the same
  // rule as the exterior's chrome, glass and trim. Seat meshes are tagged
  // too: the trim repaint walks meshes, so the seats repaint with the
  // shared palette.
  const ROLE_BY_MAT = new Map([
    [im.navy, 'upper'], [im.cream, 'insert'], [im.carpet, 'carpet'],
    [im.headliner, 'headliner'], [im.wood, 'wood'],
  ]);
  interior.traverse(o => {
    if (o.isMesh && ROLE_BY_MAT.has(o.material)) o.userData.intRole = ROLE_BY_MAT.get(o.material);
  });

  // ---------- shadows + paintable tags ----------
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // cabin light must not cast shadows (overrides the traverse above)
  interior.traverse(o => { if (o.isLight) o.castShadow = false; });
  return { root, parts };
}

// ---------- the studio cove (handoff decision: clean studio for the page) ----------
// A light cyclorama: curved backdrop behind the car, a soft glossy floor, an
// overhead softbox + two side "window" strips (RectAreaLights — the long
// streak reflections real car photography gets), and a contact-shadow pool
// under the car. The engine's sun + RoomEnvironment do the shaping; the cove
// removes the horizon and gives the paint something to reflect.
export function context(scene, subject) {
  RectAreaLightUniformsLib.init(); // once, before any RectAreaLight renders
  const g = new THREE.Group();
  g.name = 'context';

  // the engine's 4 km ground: find it by its size and take it to studio grey
  scene.traverse(o => {
    if (o.isMesh && o.geometry?.parameters?.width === 4000) o.material.color.set('#b9b5ae');
  });

  // curved cyclorama wall behind the car (a wide cylinder section, open side
  // facing the cameras at +Z / ±X) — brighter than before so the cove reads
  // as a lit studio, not a grey void
  const cyc = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 16, 14, 48, 1, true, Math.PI * 0.15, Math.PI * 1.7),
    new THREE.MeshStandardMaterial({ color: '#d8d5cf', roughness: 0.95, metalness: 0, side: THREE.BackSide })
  );
  cyc.position.set(0, 6.9, -3);
  g.add(cyc);

  // soft glossy studio floor under the car — glossy enough to catch the car's
  // reflection (the real-cove look); roughness down from 0.35
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(15, 48),
    new THREE.MeshPhysicalMaterial({ color: '#cac6bf', roughness: 0.16, metalness: 0.05, envMapIntensity: 0.7 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  g.add(floor);

  // R2: contact shadow — the soft AO pool a directional sun cannot make. A
  // radial-gradient blob under the car grounds it (classic studio trick);
  // sized to the car's footprint (5.08 × 1.93 m + margin), just above the floor.
  const cnv = document.createElement('canvas');
  cnv.width = cnv.height = 256;
  const c2 = cnv.getContext('2d');
  const grad = c2.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0.0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');
  c2.fillStyle = grad;
  c2.fillRect(0, 0, 256, 256);
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 6.4), // local X → world X (width), local Y → world Z (length)
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cnv), transparent: true, depthWrite: false })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(0, -0.011, 0.05);
  blob.renderOrder = 1;
  g.add(blob);

  // R2: window-like reflections — three RectAreaLight strips (overhead
  // softbox + two side windows) give paint, chrome and glass the long studio
  // streaks of the real-cove photos. RectAreaLights cast no shadows; the sun
  // still does. Intensities are in its physical units — tuned against the
  // RoomEnvironment so highlights read, not blow out.
  const win = (w, h, i, x, y, z) => {
    const l = new THREE.RectAreaLight('#eef2f8', i, w, h);
    l.position.set(x, y, z);
    l.lookAt(0, 0.9, 0);
    g.add(l);
  };
  win(9.0, 3.0, 5.0, 0, 8.0, 1.5);    // overhead softbox — roof + hood streak
  win(6.0, 1.6, 4.0, -7, 4.5, 4.0);   // left window strip
  win(6.0, 1.6, 3.2, 7, 4.5, -1.5);   // right window strip

  // two cool fills kept low so nothing goes dead flat (was 30/24 — the
  // RectAreaLights now carry the shaping)
  const fill = (x, y, z, i) => {
    const l = new THREE.PointLight('#dfe8ff', i, 40, 2);
    l.position.set(x, y, z);
    g.add(l);
  };
  fill(-7, 5, 4, 14);
  fill(7, 5, -2, 11);

  // R2: the cove no longer flattens the subject's env intensity — every
  // material carries its own tuned envMapIntensity (userData.envTuned), so
  // chrome and glass keep their mirror/studio reflections.

  scene.add(g);
  return g;
}