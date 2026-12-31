import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

// studio.js — the studio cove (Part D). Carved verbatim out of subject.js's
// context() so the GLB scene keeps the exact cove — cyclorama wall, glossy
// floor, contact-shadow blob, window RectAreaLights, cool fills — without
// importing the unwired hand-built subject. The old `subject` parameter was
// never used by the body; the cove is self-contained and size-agnostic
// (built around the ~5 m car footprint, which the GLB matches).

export function context(scene) {
  RectAreaLightUniformsLib.init(); // once, before any RectAreaLight renders
  const g = new THREE.Group();
  g.name = 'context';

  // the engine's 4 km ground: find it by its size and take it to studio grey
  scene.traverse(o => {
    if (o.isMesh && o.geometry?.parameters?.width === 4000) o.material.color.set('#b9b5ae');
  });

  // cyclorama wall — a FULL 360° cylinder (D2: the old 306° arc left its
  // open edge in frame for the rear camera; orbit is free, so any fixed
  // opening is eventually a seam — a closed cove has no seam at all).
  // BackSide only: from inside, every camera sees the far wall as backdrop
  // and the wall behind it is culled. The floor disc (r 15) tucks under the
  // wall (r 16, bottom y −0.02), and the engine's 4 km ground (y −0.1) sits
  // under the wall's foot, so no sky peeks through from any fixed shot.
  // The RectAreaLights and fills all stand INSIDE the cylinder (r ≈ 7–8.7
  // from the axis) and RectAreaLights are analytic — no geometry can block
  // them — so the closed cove changes the backdrop, not the lighting.
  const cyc = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 16, 14, 64, 1, true),
    new THREE.MeshStandardMaterial({ color: '#d8d5cf', roughness: 0.95, metalness: 0, side: THREE.BackSide })
  );
  cyc.position.set(0, 6.98, 0);
  g.add(cyc);

  // soft glossy studio floor under the car — glossy enough to catch the car's
  // reflection (the real-cove look); roughness down from 0.35
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(16.5, 64), // D2: reaches under the cyclorama wall (r 16) — no ring of engine ground at its foot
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