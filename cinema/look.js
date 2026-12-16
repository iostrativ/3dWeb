import * as THREE from 'three';

// look.js — the navigation pane: a round pad, drag it and the view pans like
// a head turning — yaw all the way around, pitch clamped short of flipping,
// camera position never moves. It works anywhere on the page, on top of the
// free move-and-drag: on release the orbit target is re-planted straight
// ahead at the same distance, so OrbitControls hands back without a snap.
//
// Written against the camera and OrbitControls only — no subject knowledge.
// The Re-centre button faces `home` (the room's focal point), passed in.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function makeLook({ camera, controls, clock, home = null, flight = null, openShot = null, stageShot = null }) {
  // ---- the pane (class ui → ?clean=1 hides it, the tour can still press it)
  const pane = document.createElement('div');
  pane.className = 'ui';
  pane.id = 'look';
  pane.innerHTML = `
    <div id="look-pad" title="Drag to look around">
      <div id="look-dot"></div>
    </div>
    <button id="look-confirm" type="button" hidden></button>
    <div id="look-row">
      <button id="look-home" type="button" title="Face the screen from here">Re-centre</button>
      <button id="look-open" type="button" title="Fly back to the opening shot">Opening</button>
      <button id="look-stage" type="button" title="Look at the house from the screen">From screen</button>
    </div>
    <span id="look-label">drag to look · 360°</span>`;
  document.body.appendChild(pane);
  const pad = pane.querySelector('#look-pad');
  const dot = pane.querySelector('#look-dot');

  // ---- state ----
  let engaged = false;      // the pad is held
  let drag = { x: 0, y: 0 };
  let yaw = 0, pitch = 0, last = clock.now();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const fwd = new THREE.Vector3();

  // re-plant the orbit target straight ahead at the same distance: the
  // hand-over between pad and OrbitControls never snaps
  const replant = d => {
    fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    controls.target.copy(camera.position).addScaledVector(fwd, clamp(d, 1.5, 12));
  };

  const setDrag = ev => {
    const r = pad.getBoundingClientRect();
    drag.x = clamp((ev.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
    drag.y = clamp((ev.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
    dot.style.transform = `translate(${(drag.x * 32).toFixed(1)}px, ${(drag.y * 32).toFixed(1)}px)`;
  };

  pad.addEventListener('pointerdown', ev => {
    engaged = true;
    pad.setPointerCapture(ev.pointerId);
    euler.setFromQuaternion(camera.quaternion, 'YXZ');
    yaw = euler.y; pitch = euler.x;
    setDrag(ev);
  });
  pad.addEventListener('pointermove', ev => { if (engaged) setDrag(ev); });
  const release = () => {
    if (!engaged) return;
    engaged = false;
    drag = { x: 0, y: 0 };
    dot.style.transform = 'translate(0, 0)';
    replant(camera.position.distanceTo(controls.target));
  };
  pad.addEventListener('pointerup', release);
  pad.addEventListener('pointercancel', release);

  // Re-centre: face the room's focal point again (the screen) and put the
  // orbit target ON it, so move-and-drag orbits the screen and OrbitControls
  // agrees with the new facing — no snap, no NaN. `home` may arrive as an
  // array (a shot's target) or a Vector3; normalise it first.
  pane.querySelector('#look-home').onclick = () => {
    const p = home
      ? (home.isVector3 ? home.clone() : new THREE.Vector3(...home))
      : controls.target.clone();
    const d = new THREE.Vector3().subVectors(p, camera.position);
    const dist = d.length();
    if (!Number.isFinite(dist) || dist < 0.01) return; // degenerate: do nothing
    yaw = Math.atan2(-d.x, -d.z);
    pitch = clamp(Math.asin(clamp(d.y / dist, -1, 1)), -1.45, 1.45);
    euler.set(pitch, yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
    controls.target.copy(p);
  };

  // fly-to buttons: Opening (the shot the page opens on) and From screen
  // (the house seen from the screen). flight.to() moves position, target
  // and lens in one straight glide and hands controls back on landing;
  // without a flight (or on the real page) the pose is set directly.
  const goto = shot => {
    if (!shot) return;
    if (flight) { flight.to(shot); return; }
    camera.fov = shot.fov ?? camera.fov;
    camera.updateProjectionMatrix();
    camera.position.set(...shot.pos);
    controls.target.set(...shot.target);
    camera.lookAt(controls.target);
  };
  pane.querySelector('#look-open').onclick = () => goto(openShot);
  pane.querySelector('#look-stage').onclick = () => goto(stageShot);

  // the confirm button, above Re-centre (user feedback): hidden until the
  // page shows it — look.js knows nothing about WHAT is being confirmed,
  // scene.js wires the choice's selection to it
  const confirmBtn = pane.querySelector('#look-confirm');
  let confirmHandler = null;
  confirmBtn.addEventListener('click', () => confirmHandler?.());

  // ---- per frame (scene.js calls this; slow, deliberate head-turn speeds)
  const frame = () => {
    if (engaged) {
      const now = clock.now();
      const dt = Math.min(now - last, 0.1); // a stalled frame must not jump the view
      last = now;
      yaw -= drag.x * 0.9 * dt;                      // yaw: all the way around, slowly
      pitch = clamp(pitch - drag.y * 0.65 * dt, -1.45, 1.45); // pitch: no flips
      euler.set(pitch, yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(euler);
    } else {
      last = clock.now();
    }
  };

  return {
    frame,
    hold: () => engaged,        // scene.js: skip controls.update() while held
    engaged: () => engaged,
    showConfirm: (label = 'Confirm') => { confirmBtn.textContent = label; confirmBtn.hidden = false; },
    hideConfirm: () => { confirmBtn.hidden = true; },
    setConfirmHandler: cb => { confirmHandler = cb; },
  };
}
