import * as THREE from 'three';
import { shotPos, fitShot } from './flight.js';

// entry.js — the front door of the website: the cinematic glide-in.
// On load the camera starts pulled back from the opening shot — further
// along the same straight line, a little higher, a little wider lens —
// and flies to the shot in ONE straight move (course rule: straight,
// 3–4 s, smoothstep; flight.js does the moving, entry.js does the
// staging). The title card fades in over the glide and away before the
// camera lands; the "drag to explore" hint arrives after and leaves on
// the first touch.
//
// It is pure 3D camera choreography: no photos, no clips, no credits.
// scene.js only calls play() when nothing else owns the camera (not in
// ?real=1, ?rec=1, ?auto=1, ?clean=1 or a ?shot= deep link).
export function makeEntry({ camera, controls, flight, shot, seconds = 3.2 }) {
  const root = document.getElementById('entry');
  // the hint speaks the visitor's input: scroll on a mouse, pinch on touch
  if (matchMedia('(pointer: coarse)').matches) {
    const hint = root.querySelector('.entry-hint');
    if (hint) hint.textContent = 'Drag to explore · pinch to zoom';
  }
  const t = new THREE.Vector3(...shot.target);
  const p1 = shotPos(fitShot(shot, camera.aspect));
  // the start pose: the same view direction, pulled back half as far
  // again, lifted a little, one notch wider — the glide reads as a
  // settle into the product, not a trick
  const p0 = t.clone().addScaledVector(p1.clone().sub(t), 1.5);
  p0.y += 0.22;
  const f0 = (shot.fov ?? camera.fov) + 6;

  const play = () => {
    camera.position.copy(p0);
    controls.target.copy(t);
    camera.fov = f0;
    camera.updateProjectionMatrix();
    // the page's own interface waits for the landing: the card is the
    // only voice during the glide
    document.body.classList.add('entrying');
    root.classList.add('show-card');
    // the glide owns the camera: a click or a key now would start another
    // flight that replaces this one and strands its landing promise (the
    // interface would stay hidden forever), so picks are swallowed until
    // the camera lands
    const swallow = ev => ev.stopPropagation();
    addEventListener('click', swallow, true);
    addEventListener('keydown', swallow, true);
    setTimeout(() => root.classList.remove('show-card'), (seconds - 1.0) * 1000);
    flight.to(shot, seconds).then(() => {
      removeEventListener('click', swallow, true);
      removeEventListener('keydown', swallow, true);
      document.body.classList.remove('entrying');
      root.classList.add('show-hint');
      const away = () => {
        root.classList.remove('show-hint');
        removeEventListener('pointerdown', away);
        removeEventListener('wheel', away);
        removeEventListener('touchstart', away);
        setTimeout(() => root.remove(), 700); // after the fade-out
      };
      addEventListener('pointerdown', away);
      addEventListener('wheel', away);
      addEventListener('touchstart', away);
    });
  };
  return { play };
}