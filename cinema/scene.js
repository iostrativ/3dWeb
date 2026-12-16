import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { info, buildSubject, look as subjectLook, context, shots, choices } from './subject.js';
import { makeClock, makeFlight, shotPos, fitShot, rec } from './flight.js';
import { makeChoice } from './choice.js';
import { makeTour } from './tour.js';
import { makeReal } from './real.js';
import { makeEntry } from './entry.js';
import { makeLook } from './look.js';

// Real metres everywhere: 1 unit = 1 metre.

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const SKY = new THREE.Color('#8fbde4');
scene.background = SKY;
scene.fog = new THREE.Fog(SKY, 30, 500);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 5000);
camera.position.set(2.6, 1.7, 3.2);

// Sun
const sun = new THREE.DirectionalLight('#fff6e8', 2.4);
sun.position.set(4, 6, -4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

// Sky and ground light
const hemi = new THREE.HemisphereLight('#cfe4ff', '#8a8478', 0.9);
scene.add(hemi);

// Flat ground, 4 km wide (Lesson 01)
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(4000, 4000),
  new THREE.MeshStandardMaterial({ color: '#a3a099', roughness: 0.95, metalness: 0 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.1; // room-scale subjects bring their own floor at y = 0; never Z-fight with it
ground.receiveShadow = true;
scene.add(ground);

// ---------- the subject ----------
const subject = buildSubject();
scene.add(subject.root);

// bounding box for framing, near/far and the shadow box
const box = new THREE.Box3().setFromObject(subject.root);
const size = box.getSize(new THREE.Vector3());
const centre = box.getCenter(new THREE.Vector3());
const R = size.length() / 2;
const dist = R / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.1;

// ---------- look: one preset per time of day ----------
const LOOKS = {
  studio: { sky: '#d9d6d0', ground: '#cfcac2', sun: '#fff4e6', sunI: 2.0, hemi: 0.7, dir: [0.5, 1, 0.7], env: 1 },
  day:    { sky: '#b9cde0', ground: '#a8a59c', sun: '#fff2df', sunI: 2.4, hemi: 0.45, dir: [0.6, 1, 0.4], env: 0.45 },
  golden: { sky: '#e8b98a', ground: '#8f7f66', sun: '#ffb46b', sunI: 2.6, hemi: 0.5, dir: [1, 0.35, 0.3], env: 0.6 },
  night:  { sky: '#0b1530', ground: '#1f2a1a', sun: '#9fb6ff', sunI: 0.5, hemi: 0.35, dir: [-0.5, 1, 0.3], env: 0.25 },
};
const look = LOOKS[subjectLook?.time ?? 'day'];

scene.background = new THREE.Color(look.sky);
scene.fog.color.set(look.sky);
ground.material.color.set(look.ground);
sun.color.set(look.sun);
sun.intensity = look.sunI;
hemi.intensity = look.hemi;

// reflections from RoomEnvironment through a PMREMGenerator
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
// three.js 0.160 has no scene.environmentIntensity: envMapIntensity per material
scene.traverse(o => {
  if (o.material) [].concat(o.material).forEach(m => { m.envMapIntensity = look.env; });
});

// sun follows the preset direction; its distance and the shadow box fit the
// subject's OWN scale — 1.5 m suits a hand-sized product, a 16 × 22 m room
// needs the sun outside its bounding sphere (step 1's engine note, fixed
// generically here: every subject gets a shadow box that contains it)
const half = Math.max(size.x, size.y, size.z) / 2 + 0.15;
const sunDist = Math.max(1.5, R + half + 1);
sun.position.copy(centre).addScaledVector(new THREE.Vector3(...look.dir).normalize(), sunDist);
sun.target.position.copy(centre);
scene.add(sun.target);
sun.shadow.camera.left = -half;
sun.shadow.camera.right = half;
sun.shadow.camera.top = half;
sun.shadow.camera.bottom = -half;
sun.shadow.camera.near = Math.max(0.3, sunDist - R - 1);
sun.shadow.camera.far = sunDist + R + 1;
sun.shadow.camera.updateProjectionMatrix();

// ---------- context, shots and the cameras ----------
if (context) {
  ground.position.y = -0.1; // never shows through the backdrop
  context(scene, subject);  // sets its own low envMapIntensity (0.3)
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
// free move-and-drag, deliberately calm (user feedback: "still fast"):
// rotation, pan and zoom all slowed to a walk. The look pad's own head-turn
// rate in look.js is a separate dial and stays as it is ("that speed is okay")
controls.rotateSpeed = 0.4;
controls.panSpeed = 0.6;
controls.zoomSpeed = 0.6;
// No maxPolarAngle: it moves shots that look upwards. Clamp the height instead.

camera.near = dist / 200;
camera.far = dist * 50;

const clock = makeClock();

const params = new URLSearchParams(location.search);

// Lesson 09, the real version: ?real=1 plays a clip for every flight. The
// flight object choice.js and tour.js use becomes a proxy that real.js
// answers with the clip player, so neither of them changes.
const real = params.get('real') === '1';
let realCtl = null;
const flight = real ? {
  to: (shot, seconds) => (realCtl ? realCtl.playShot(shot) : Promise.resolve()),
  landed: () => (realCtl ? realCtl.landed() : Promise.resolve()),
  busy: () => !!realCtl?.busy(),
  update: () => realCtl?.update(),
} : makeFlight(camera, controls, clock);

// the choice (Lesson 05): subject.js may export choices(); when it does,
// the page opens on the tree's start shot. OrbitControls stays on — a
// click picks, a press that moves orbits (choice.js tells them apart).
// ?free=1 turns the choice off for a plain look-around
const free = params.get('free') === '1';
const tree = choices && !free ? choices(subject) : null;
let choice = null;
if (tree) {
  choice = makeChoice({ camera, renderer, tree, flight });
  window.choice = choice;
  console.log(`choice ready: ${tree.levels.join(', ')}, ${choice.counts.items} items, ${choice.counts.taken} taken`);
}
if (real && tree) {
  // the photo is the view: no orbiting under it, the 3D only picks
  document.body.classList.add('real');
  controls.enabled = false;
  realCtl = makeReal({ scene, camera, renderer, subject, controls, clock, choice });
  window.real = realCtl;
  realCtl.ready.then(() => { realReady = true; document.body.classList.add('ready'); });
}

const shotNames = Object.keys(shots ?? {});
console.log('shots: ' + shotNames.join(', '));

// ?shot=name opens on that shot; otherwise the choice's start, then the hero shot
const openShot = (params.get('shot') && shots[params.get('shot')]) ? shots[params.get('shot')] : (tree?.start ?? shots?.hero);
if (openShot) {
  camera.fov = openShot.fov;
  camera.position.copy(shotPos(fitShot(openShot, camera.aspect)));
  controls.target.set(...openShot.target);
}
camera.updateProjectionMatrix();

// the front door (entry.js): the cinematic glide-in on a plain load. It
// plays only when nothing else owns the camera — not in ?real=1 (the
// photos fly), not in ?rec=1 (the recorder steps frames), not in ?auto=1
// (the tour flies), not in ?clean=1 (the interface-free capture mode),
// not on a ?shot= deep link.
const entry = openShot && !real && !rec && params.get('auto') !== '1' && params.get('clean') !== '1' && !params.get('shot')
  ? makeEntry({ camera, controls, flight, shot: openShot })
  : null;

// the scene and camera for console poking: raycast, inspect lights, debug
window.scene = scene;
window.camera = camera;
window.controls = controls;
window.THREE = THREE;

// the real page covers the canvas with photos and clips: drawing the 3D
// underneath every frame only steals time from the video, so once the
// opening still is up the main render stops (the mask pass draws on demand)
let realReady = false;

// the keys 1, 2, 3… fly through the shots in order; window.fly('name') from the console
window.fly = name => {
  const s = shots?.[name];
  if (!s) { console.log('no shot named ' + name); return Promise.resolve(); }
  return flight.to(s);
};
addEventListener('keydown', ev => {
  const n = parseInt(ev.key, 10);
  if (n >= 1 && n <= shotNames.length) window.fly(shotNames[n - 1]);
});

// ?clean=1 hides the interface for clean frames: opacity 0, never display:none,
// so the auto tour of Lesson 06 can still press the buttons
if (params.get('clean') === '1') document.body.classList.add('clean');

// ?auto=1: the Lesson 06 auto tour plays the whole choice by itself
let tour = null;
if (tree && params.get('auto') === '1') {
  tour = makeTour({ clock, choice, tree, flight });
  window.tour = tour;
  tour.start();
}

// fog fades the ground into the sky inside the far plane
scene.fog.near = Math.max(dist * 2, 2);
scene.fog.far = camera.far * 0.95;

// the look-around pane (step 5): drag the pad to pan the view 360° from
// where you stand — free move-and-drag, or while sitting in a chosen seat
// (then it is the only movement until the card is confirmed/closed). The
// render loop hands the camera to it while it holds. Not on the real page:
// there the photos own the camera. home = the room's focal point (the
// screen shot's target), so Re-centre faces the screen.
if (!real) window.lookCtl = makeLook({ camera, controls, clock, flight, home: shots?.screen?.target, openShot, stageShot: shots?.fromScreen });

// the confirm button (user feedback): while a selected seat awaits
// confirmation, the look pane shows "Confirm …" above Re-centre; pressing
// it CLEARS the selection — the tint goes away and the button hides, ready
// for the next pick. The pane stays subject-free: choice.js owns the
// selection, scene.js bridges
if (choice && window.lookCtl) {
  const look = window.lookCtl;
  const syncConfirm = () => {
    const sel = choice.selected();
    if (sel && !choice.selectionConfirmed()) look.showConfirm(`Confirm ${sel.name}`);
    else look.hideConfirm();
  };
  look.setConfirmHandler(() => choice.confirmSelection());
  addEventListener('choice:change', syncConfirm);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// sizes, compared with subject.md
console.log(`subject ready: ${info.name}, ${size.x.toFixed(3)} x ${size.y.toFixed(3)} x ${size.z.toFixed(3)} m (W x H x D)`);
for (const [name, part] of Object.entries(subject.parts)) {
  const b = new THREE.Box3().setFromObject(part);
  const s = b.getSize(new THREE.Vector3());
  console.log(`part ${name}: ${s.x.toFixed(3)} x ${s.y.toFixed(3)} x ${s.z.toFixed(3)} m`);
}

// the render loop is one frame() function: with ?rec=1 there is no
// animation loop, one frame is drawn at load and window.step(n) draws n
// frames; otherwise renderer.setAnimationLoop runs it
let announced = false;
function frame() {
  if (tour) tour.update(); // the drawn cursor glides on the same clock
  flight.update();
  window.lookCtl?.frame(); // the look pane pans the view (position never moves)
  if (!flight.busy() && !window.lookCtl?.hold()) controls.update();
  if (camera.position.y < 0.3) camera.position.y = 0.3; // never under the ground
  if (!realReady) renderer.render(scene, camera);
  if (!announced) { announced = true; console.log('scene ready'); }
}
const start = () => {
  if (rec) {
    frame(); // one frame at load
    window.step = (n = 1) => {
      for (let i = 0; i < n; i++) { clock.tick(1 / 24); frame(); }
    };
  } else {
    if (entry) entry.play(); // the glide-in owns the camera from the first frame
    renderer.setAnimationLoop(frame);
  }
};
// in real mode the loop waits until the opening still has decoded, so the
// first frame is the photo, never the 3D
if (realCtl) realCtl.ready.then(start); else start();