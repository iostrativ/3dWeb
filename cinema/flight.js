import * as THREE from 'three';

// flight.js — a clock and straight flights. scene.js uses it now, the auto
// tour of Lesson 06 will use it later. Works for any subject.

const params = new URLSearchParams(location.search);
export const rec = params.has('rec'); // ?rec=1 stops the real clock

// A clock: in normal mode it follows real time; with ?rec=1 it only moves
// when clock.tick() is called (window.step), one step = 1/24 of a second.
export function makeClock() {
  let virtual = 0;
  const waiters = [];
  const clock = {
    now: () => (rec ? virtual : performance.now() / 1000),
    tick: dt => {
      virtual += dt;
      for (let i = waiters.length - 1; i >= 0; i--) {
        if (clock.now() >= waiters[i].t) waiters.splice(i, 1)[0].res();
      }
    },
    // waits on this clock, never on setTimeout
    wait: ms => new Promise(res => {
      const w = { t: clock.now() + ms / 1000, res };
      waiters.push(w);
      if (!rec) {
        const check = () => {
          if (clock.now() >= w.t) {
            const i = waiters.indexOf(w);
            if (i >= 0) waiters.splice(i, 1);
            res();
          } else requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      }
    }),
  };
  return clock;
}

const smooth = x => x * x * (3 - 2 * x);

// A shot from straight above gets its camera moved 1 mm sideways, so the
// camera never flips. Returns the position to use for a shot.
export function shotPos(shot) {
  const p = new THREE.Vector3(...shot.pos);
  const t = new THREE.Vector3(...shot.target);
  const dir = p.clone().sub(t);
  if (dir.lengthSq() > 0 && Math.abs(dir.normalize().y) > 0.999) p.x += 0.001;
  return p;
}

// Portrait windows crop horizontally: the horizontal fov shrinks with the
// aspect, so a shot framed for a wide window overflows a phone. Pull the
// camera back along the same bearing until the horizontal coverage matches
// a 3:2 window, capped so close-ups stay close-ups. A no-op at 3:2 and
// wider — desktop and the recordings are untouched.
const FIT_ASPECT = 1.2, MAX_FIT = 2.6;
export function fitShot(shot, aspect) {
  // a shot already framed for this window (choice.js's bbox fallback) opts out
  if (!shot || shot.noFit || !(aspect < FIT_ASPECT)) return shot;
  const k = Math.min(FIT_ASPECT / aspect, MAX_FIT);
  const t = new THREE.Vector3(...shot.target);
  const p = new THREE.Vector3(...shot.pos).sub(t).multiplyScalar(k).add(t);
  return { ...shot, pos: p.toArray() };
}

export function makeFlight(camera, controls, clock) {
  let f = null;       // the flight in the air
  let landedP = null; // promise that resolves when the camera arrives
  const landers = []; // callbacks fired the moment a flight lands — the
  // view just moved under the mouse, so anything reading the view (the
  // choice's hover light) refreshes itself instead of going stale

  const api = {
    // flight.to(shot, seconds = 1.6) moves the camera position, the
    // OrbitControls target and the lens in ONE straight line with smoothstep
    // easing: no arcs, no turns, no overshoot.
    to(shot, seconds = 1.6) {
      const wasEnabled = controls.enabled; // restored after the flight
      controls.enabled = false;
      f = {
        p0: camera.position.clone(),
        t0: controls.target.clone(),
        f0: camera.fov,
        p1: shotPos(fitShot(shot, camera.aspect)),
        t1: new THREE.Vector3(...shot.target),
        f1: shot.fov ?? camera.fov,
        start: clock.now(),
        dur: seconds,
        wasEnabled,
        done: null,
      };
      landedP = new Promise(res => { f.done = res; });
      return landedP;
    },
    landed: () => landedP ?? Promise.resolve(),
    busy: () => !!f,
    // called every frame; in ?rec=1 the clock only moves with step()
    update: () => {
      if (!f) return;
      const k = Math.min((clock.now() - f.start) / f.dur, 1);
      const e = smooth(k);
      camera.position.lerpVectors(f.p0, f.p1, e); // position in a straight line
      controls.target.lerpVectors(f.t0, f.t1, e); // and the point it looks at
      camera.fov = f.f0 + (f.f1 - f.f0) * e;
      camera.updateProjectionMatrix();
      controls.update(); // the target moves together with the camera
      if (k >= 1) {
        const { done, wasEnabled } = f;
        f = null;
        controls.enabled = wasEnabled; // back to the state it had before
        done();
        for (const cb of landers) cb();
      }
    },
    // register a landing callback (choice.js: refresh the hover light)
    onLanded: cb => { landers.push(cb); },
  };
  return api;
}