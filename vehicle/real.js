import * as THREE from 'three';
import { rec, shotPos, fitShot } from './flight.js';
import { shots } from './subject.js';

// real.js — Lesson 09, the real page. With ?real=1 the page shows photos
// and clips instead of the 3D: a flight plays its clip full screen, and
// when the clip ends its real last frame stays as a still. The 3D keeps
// running underneath, invisible, with the same camera, so the mouse still
// knows which part it is over; the highlight is painted on the photo from
// a mask the 3D draws with that camera — the part under the mouse or the
// chosen one in orange #ff7a12, the taken ones in soft grey — and the
// photo's own light and shadows survive, because the tint only multiplies
// into it.
//
// The mask is a render target read back once per hover change; the erosion
// and the cover-crop run only over the lit bounding box, so a repaint costs
// tens of milliseconds instead of hundreds and the tint arrives with the
// hover.
//
// The manifest lists the flights in tour order: the opening still, then
// for each flight the clip it plays and the still it lands on. The landing
// still is the clip's real last frame, taken from the video file, never a
// photo. A new flight is one new entry here and nothing else changes.

const OPENING = 'stills/open.jpg';
const FLIGHTS = {
  // destination shot -> the clip that flies there, and the still it lands on
  arm: { clip: 'clips/C2_final.mp4', still: 'stills/C2_last.png' },
};

const MASK_W = 1920;           // mask at recording resolution: no fuzzy edges
const MASK_H = 1080;           // and the photo's 16:9 height
const ORANGE = [255, 122, 18]; // #ff7a12, the choice orange
const GREY = [194, 192, 187];  // soft grey for taken parts on the photo

export function makeReal({ scene, camera, renderer, subject, controls, clock, choice }) {
  // ---- the layers over the invisible 3D, bottom to top: the clip, the
  // still, the tint. The layer never takes the mouse — the canvas under it
  // still picks, so a click is a click on the part under the photo. The
  // clip is parked hidden: parked, it would sit on top of its first frame
  // and hide the photo and the tint underneath ----
  const layer = document.createElement('div');
  layer.id = 'real-layer';
  const video = document.createElement('video');
  video.id = 'real-video';
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.hidden = true;
  const still = document.createElement('img');
  still.id = 'real-still';
  still.alt = '';
  const tint = document.createElement('canvas');
  tint.id = 'real-tint';
  layer.append(video, still, tint);
  document.body.appendChild(layer);

  // ---- the mask: the 3D draws the part shapes with the photo's 16:9
  // camera; red channel is the class (white hovered or chosen, grey taken)
  const A = 16 / 9;
  const rt = new THREE.WebGLRenderTarget(MASK_W, MASK_H);
  let buf = new Uint8Array(MASK_W * MASK_H * 4);
  const tmp = new Uint8Array(MASK_W * MASK_H * 4);
  const soft = new Uint8Array(MASK_W * MASK_H * 4); // the feathered alpha
  const ctx = tint.getContext('2d');
  let img = ctx.createImageData(tint.width, tint.height);
  let box = { x: 0, y: 0, w: innerWidth, h: innerHeight };
  let prevBox = null; // the canvas box the last tint was painted into
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const grey = new THREE.MeshBasicMaterial({ color: 0x808080, fog: false });
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });

  let busy = false;
  let chosen = null; // the part the click chose, orange while its card is open
  let cur = null;    // the flight entry on screen now
  let landFn = null; // the resolve function of the clip promise
  let landP = null;  // the promise itself — what landed() returns
  let t = 0, last = 0;

  const repaint = () => {
    if (busy) return; // no highlight while a clip plays
    // the matrix must match the camera state at render time: aspect is the
    // photo's, and anything that touched fov or aspect since last frame is
    // baked in here
    camera.aspect = A;
    camera.updateProjectionMatrix();
    // the mask is the part shapes only: everything else in the scene goes
    // invisible, and the background and the tone mapping go off, so the
    // flat colours stay flat
    const vis = scene.children.map(o => o.visible);
    scene.children.forEach(o => { o.visible = o === subject.root; });
    const bg = scene.background;
    const tone = renderer.toneMapping;
    const env = scene.environment;
    scene.background = null;
    renderer.toneMapping = THREE.NoToneMapping;
    scene.environment = null; // the room reflections would tint the flat colours
    const originals = new Map();
    subject.root.traverse(o => { if (o.isMesh) originals.set(o, o.material); });
    for (const [o, m] of originals) o.material = black;
    for (const item of choice.itemsAtLevel()) {
      const m = item.taken ? grey
        : (item === choice.hovered() || item === chosen) ? white : black;
      for (const mesh of choice.meshesOf(item)) mesh.material = m;
    }
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(rt, 0, 0, MASK_W, MASK_H, buf);
    renderer.setRenderTarget(null);
    for (const [o, m] of originals) o.material = m;
    scene.children.forEach((o, i) => { o.visible = vis[i]; });
    scene.background = bg;
    renderer.toneMapping = tone;
    scene.environment = env;

    // where is the lit part? everything outside keeps what it was
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < MASK_H; y++) {
      const row = y * MASK_W * 4;
      for (let x = 0; x < MASK_W; x++) { // the box only, but to the last px
        const v = buf[row + x * 4];
        if (v < 24) continue;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    const d = img.data;
    const tw = tint.width, th = tint.height;
    // wipe the box the last tint was painted into
    if (prevBox) {
      for (let y = prevBox[1]; y < prevBox[3]; y++) {
        for (let x = prevBox[0]; x < prevBox[2]; x++) d[(y * tw + x) * 4 + 3] = 0;
      }
    }
    prevBox = null;
    if (x1 < 0) { ctx.putImageData(img, 0, 0); return; }
    // erode by 2 px around the box (separable min), so the tint never spills
    // onto the backdrop: a couple of px of the part's own edge stay green
    // and read as a soft highlight edge, while spill reads as a mistake
    const ex0 = Math.max(0, x0 - 4), ex1 = Math.min(MASK_W - 1, x1 + 4);
    const ey0 = Math.max(0, y0 - 4), ey1 = Math.min(MASK_H - 1, y1 + 4);
    for (let y = ey0; y <= ey1; y++) {
      const row = y * MASK_W;
      for (let x = ex0; x <= ex1; x++) {
        let m = 255;
        for (let k = -2; k <= 2; k++) {
          const xx = x + k;
          if (xx < 0 || xx >= MASK_W) continue;
          const v = buf[(row + xx) * 4];
          if (v < m) m = v;
        }
        tmp[(row + x) * 4] = m;
      }
    }
    for (let y = ey0; y <= ey1; y++) {
      for (let x = ex0; x <= ex1; x++) {
        let m = 255;
        for (let k = -2; k <= 2; k++) {
          const yy = y + k;
          if (yy < 0 || yy >= MASK_H) continue;
          const v = tmp[(yy * MASK_W + x) * 4];
          if (v < m) m = v;
        }
        buf[(y * MASK_W + x) * 4] = m;
      }
    }
    // feather the eroded edge into `soft`: a separable 3-tap box blur over
    // the band only, ~2 px of ramp. The photo is a generated re-render and
    // its silhouette sits a few px off the 3D one anywhere (measured: the
    // dome is up to 6 px in, with no rigid offset to correct), so a hard
    // tint edge reads as a cut while a soft ramp reads as a highlight.
    // Colour stays hard — it is read from `buf` — so an orange edge never
    // fringes grey; only the alpha softens.
    const fx0 = Math.max(0, ex0 - 3), fx1 = Math.min(MASK_W - 1, ex1 + 3);
    const fy0 = Math.max(0, ey0 - 3), fy1 = Math.min(MASK_H - 1, ey1 + 3);
    for (let y = fy0; y <= fy1; y++) {
      const row = y * MASK_W;
      for (let x = fx0; x <= fx1; x++) {
        const i = (row + x) * 4;
        const l = buf[x > fx0 ? i - 4 : i];
        const r = buf[x < fx1 ? i + 4 : i];
        tmp[i] = (l + buf[i] + r) / 3;
      }
    }
    for (let x = fx0; x <= fx1; x++) {
      for (let y = fy0; y <= fy1; y++) {
        const i = (y * MASK_W + x) * 4;
        const u = tmp[y > fy0 ? i - MASK_W * 4 : i];
        const dn = tmp[y < fy1 ? i + MASK_W * 4 : i];
        soft[i] = (u + tmp[i] + dn) / 3;
      }
    }
    // the cover crop: window pixel -> photo pixel -> mask pixel, over the
    // box only. WebGL reads bottom-up, ImageData is top-down. The band edges
    // are the inverse of the loop below — photo fraction through the cover
    // box into canvas pixels — not (ex/MASK_W)*tw: in any window whose
    // aspect is not the photo's the box is wider/taller than the canvas and
    // offset, and a band computed without it clipped the tint along a
    // straight vertical (or horizontal) line through the middle of the part.
    const px = f => (box.x + f * box.w) * tw / innerWidth;
    const py = f => (box.y + f * box.h) * th / innerHeight;
    const cx0 = Math.max(0, Math.floor(px(ex0 / MASK_W)) - 3);
    const cx1 = Math.min(tw - 1, Math.ceil(px((ex1 + 1) / MASK_W)) + 3);
    const cy0 = Math.max(0, Math.floor(py((MASK_H - 1 - ey1) / MASK_H)) - 3);
    const cy1 = Math.min(th - 1, Math.ceil(py((MASK_H - ey0) / MASK_H)) + 3);
    for (let cy = cy0; cy <= cy1; cy++) {
      const vy = (cy + 0.5) * innerHeight / th;
      const fy = (vy - box.y) / box.h;
      for (let cx = cx0; cx <= cx1; cx++) {
        const i = (cy * tw + cx) * 4;
        const vx = (cx + 0.5) * innerWidth / tw;
        const fx = (vx - box.x) / box.w;
        if (fx < 0 || fx > 1 || fy < 0 || fy > 1) { d[i + 3] = 0; continue; }
        const rx = Math.min(MASK_W - 1, (fx * MASK_W) | 0);
        const src = ((MASK_H - 1 - ((fy * MASK_H) | 0)) * MASK_W + rx) * 4;
        const v = buf[src];
        if (v < 24) { d[i + 3] = 0; continue; }
        const c = v < 192 ? GREY : ORANGE;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = soft[src];
      }
    }
    prevBox = [cx0, cy0, cx1 + 1, cy1 + 1];
    ctx.putImageData(img, 0, 0);
  };

  // ---- the clip player: with ?rec=1 it steps frame by frame on the clock,
  // live it plays in real time; either way it lands on the clip's last
  // frame and the camera jumps to the shot the still shows ----
  const land = () => {
    busy = false;
    const shot = cur.shot;
    camera.fov = shot.fov ?? camera.fov;
    camera.aspect = A;
    camera.position.copy(shotPos(fitShot(shot, camera.aspect)));
    controls.target.set(...shot.target);
    camera.updateProjectionMatrix();
    // real mode has no orbit controls to orient the camera, and a position
    // jump without a look leaves the old view direction in place
    camera.lookAt(controls.target);
    still.src = cur.still;
    still.hidden = false;
    tint.hidden = false;
    video.hidden = true;
    document.body.classList.remove('playing');
    repaint();
    const res = landFn; landFn = null;
    if (res) res();
  };

  const playShot = shot => {
    if (busy) return Promise.resolve();
    const name = Object.keys(shots).find(k => shots[k] === shot);
    const entry = name && FLIGHTS[name];
    if (!entry) {
      console.log('real: no clip for this flight — staying on the current still');
      return Promise.resolve();
    }
    chosen = choice.hovered();
    cur = { ...entry, shot };
    busy = true;
    still.hidden = true;
    tint.hidden = true;
    video.hidden = false;
    document.body.classList.add('playing');
    if (!video.src.endsWith(entry.clip)) video.src = entry.clip;
    if (rec) {
      t = 0; last = clock.now();
      video.currentTime = 0;
    } else {
      video.play().catch(() => {});
      video.addEventListener('ended', land, { once: true });
    }
    const p = new Promise(res => { landFn = res; });
    landP = p;
    return p;
  };

  const update = () => {
    // the mask and the picking both live in the photo's 16:9 frame
    if (camera.aspect !== A) { camera.aspect = A; camera.updateProjectionMatrix(); }
    if (busy) {
      if (rec) {
        if (!video.duration) return; // the metadata is not in yet
        t = Math.min(t + (clock.now() - last), video.duration);
        last = clock.now();
        // seek one step ahead: decoding and presenting lag the assignment by
        // one step, so the frame on screen at the screenshot is the one the
        // clock asks for — and the clip's last recorded frame is its last frame
        video.currentTime = Math.min(t + 1 / 24, video.duration);
        if (t >= video.duration - 1e-3) land();
      } else if (video.ended) land();
      return;
    }
    // repaint only when what lies under the photo changed: hover, chosen,
    // level or the camera
    const item = choice.hovered();
    const sig = [choice.level(), item?.name, chosen?.name, choice.isFinalOpen(),
      camera.position.x.toFixed(3), camera.position.y.toFixed(3),
      camera.position.z.toFixed(3), camera.fov.toFixed(2)].join('|');
    if (sig !== update.sig) { update.sig = sig; repaint(); }
  };

  // the 16:9 photo is cover-cropped inside the window: box is the window
  // region the photo actually covers, and both the tint and the picking
  // mappers are computed from it
  const resize = () => {
    const vw = innerWidth, vh = innerHeight;
    box = vw / vh > A
      ? { x: 0, y: (vh - vw / A) / 2, w: vw, h: vw / A }
      : { x: (vw - vh * A) / 2, y: 0, w: vh * A, h: vh };
    tint.width = MASK_W;
    tint.height = Math.max(2, Math.round(MASK_W * vh / vw));
    img = ctx.createImageData(tint.width, tint.height);
    prevBox = null;
    window.pickNdc = (x, y) => ({
      x: ((x - box.x) / box.w) * 2 - 1,
      y: -(((y - box.y) / box.h) * 2 - 1),
    });
    window.unpickPx = p => ({
      x: box.x + (p.x * 0.5 + 0.5) * box.w,
      y: box.y + (-p.y * 0.5 + 0.5) * box.h,
    });
    repaint();
  };
  addEventListener('resize', resize);
  resize();

  // the first clip loads now, so its first frame is decoded before the
  // tour can ever click; the stills decode before the loop starts
  video.src = Object.values(FLIGHTS)[0].clip;
  const stills = [OPENING, ...Object.values(FLIGHTS).map(f => f.still)];
  const ready = (async () => {
    still.src = OPENING;
    try { await still.decode(); } catch {}
    await Promise.all(stills.slice(1).map(s => {
      const i = new Image();
      i.src = s;
      return i.decode().catch(() => {});
    }));
    // the clip's metadata and first frame, so a recording never waits on them
    await new Promise(res => {
      if (video.readyState >= 2) return res();
      video.addEventListener('loadeddata', res, { once: true });
      setTimeout(res, 3000);
    });
  })();

  return {
    ready, update, playShot,
    busy: () => busy,
    landed: () => landP ?? Promise.resolve(),
  };
}