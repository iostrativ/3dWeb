// probe-glb.mjs — Part D verification: the licensed GLB in the scene.
// Polls for readiness (the page awaits the 225 MB GLB before its first
// frame — never sleep blindly), asserts the normalisation (height anchored
// to the published 1.905 m, tyres seated on y = 0, centred on the origin),
// the paint tagging (Craska meshes), the orientation convention (nose at
// +Z: headlight "svet" forward of tail "Stop_chrom") and no page errors.
// Then captures the four exterior shots for the eyeball pass.
// Run with the dev server up: node vehicle/probe-glb.mjs (~2 min worst case)
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL = 'http://localhost:8000/vehicle/?shot=hero&clean=1';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT = 'C:\\Strativ\\Projects\\3dWeb\\docs';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const userData = await mkdtemp(join(tmpdir(), 'probe-glb-'));
const chrome = spawn(CHROME, ['--headless=new', `--user-data-dir=${userData}`, '--remote-debugging-port=0',
  '--enable-unsafe-swiftshader', '--no-first-run', '--no-default-browser-check', '--window-size=1600,900', URL],
  { stdio: 'ignore' });
function closeChrome() { try { spawn('taskkill', ['/pid', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {} try { chrome.kill(); } catch {} }
process.on('exit', closeChrome);

let port = 0;
for (let i = 0; i < 150 && !port; i++) { await sleep(100); try { port = Number((await readFile(join(userData, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); } catch {} }
if (!port) { console.log('FAIL: no DevToolsActivePort'); closeChrome(); process.exit(1); }
let wsUrl = null;
for (let i = 0; i < 100 && !wsUrl; i++) {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const page = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
  if (page) wsUrl = page.webSocketDebuggerUrl;
  if (!wsUrl) await sleep(100);
}
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('socket')); });
let seq = 0; const pending = new Map();
const pageErrors = [];
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown')
    pageErrors.push(m.params.exceptionDetails?.text ?? 'exception');
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
    pageErrors.push(m.params.args?.map(a => a.value).join(' ') ?? 'console.error');
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'log') {
    const t = m.params.args?.map(a => a.value).join(' ');
    if (t?.startsWith('tank') || t?.startsWith('subject') || t?.startsWith('viewer') || t === 'scene ready') console.log('  page:', t);
  }
};
const send = (method, params = {}) => new Promise(res => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
await send('Runtime.enable');
const evalJs = async (expr, awaitPromise = false) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails?.exception?.description ?? r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
let failures = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
  if (!ok) failures++;
};

// ---- 1. readiness: the GLB loaded AND the first frame was drawn ----
let ready = false;
for (let i = 0; i < 240 && !ready; i++) {
  await sleep(500);
  ready = await evalJs(`!!(window.tank?.paint && window.sceneReady)`) === true;
}
if (!ready) {
  console.log('FAIL: scene never became ready (120 s)');
  if (pageErrors.length) console.log('page errors:', pageErrors.slice(0, 5).join(' | '));
  closeChrome(); ws.close(); try { await rm(userData, { recursive: true, force: true }); } catch {}
  process.exit(1);
}

// ---- 2. the numbers: size, seat, centring, paint tagging ----
const info = JSON.parse(await evalJs(`(() => {
  const b = new window.THREE.Box3().setFromObject(window.tank.root);
  const s = b.getSize(new window.THREE.Vector3());
  const c = b.getCenter(new window.THREE.Vector3());
  const cen = name => { // mean world-z of every mesh wearing a material
    let n = 0, z = 0;
    window.scene.traverse(o => {
      if (o.isMesh && o.material?.name === name) {
        const mb = new window.THREE.Box3().setFromObject(o);
        z += (mb.min.z + mb.max.z) / 2; n++;
      }
    });
    return n ? z / n : null;
  };
  return JSON.stringify({
    size: [s.x, s.y, s.z], min: [b.min.x, b.min.y, b.min.z], centre: [c.x, c.y, c.z],
    paintMeshes: window.tank.paintMeshes, meshCount: window.tank.meshCount, tris: Math.round(window.tank.tris),
    paintName: window.tank.paint?.name ?? null,
    svetZ: cen('svet'), tailZ: cen('Stop_chrom'),
    // D2: the windscreen pane must not be an emissive white slab any more
    ste: (() => {
      let f = null;
      window.scene.traverse(o => { if (!f && o.isMesh && o.material?.name === 'Steklo') f = o.material; });
      return f ? { em: f.emissive.getHexString(), op: f.opacity, rough: f.roughness } : null;
    })(),
    // Part C: the headlight cluster must not glow any more, and the window
    // surround must wear the dark clone instead of mirror chrome
    svte: (() => {
      let f = null;
      window.scene.traverse(o => { if (!f && o.isMesh && o.material?.name === 'svet') f = o.material; });
      return f ? { em: f.emissive.getHexString(), color: f.color.getHexString() } : null;
    })(),
    surround: (() => {
      let n = 0, name = null, color = null;
      window.scene.traverse(o => {
        if (o.isMesh && o.userData.surroundDark) { n++; name = o.material?.name ?? null; color = o.material?.color?.getHexString() ?? null; }
      });
      return { n, name, color };
    })(),
    // Part E: lamp interiors dark, and the door handles split out silver
    interior: (() => {
      let n = 0, name = null, color = null, zmax = -1e9;
      window.scene.traverse(o => {
        if (o.isMesh && o.userData.lampInterior) {
          n++; name = o.material?.name ?? null; color = o.material?.color?.getHexString() ?? null;
          zmax = Math.max(zmax, new window.THREE.Box3().setFromObject(o).max.z);
        }
      });
      return { n, name, color, zmax: +zmax.toFixed(2) };
    })(),
    handles: (() => {
      let n = 0, tris = 0, name = null, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
      window.scene.traverse(o => {
        if (o.isMesh && o.userData.handles) {
          n++; name = o.material?.name ?? null;
          tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
          const b = new window.THREE.Box3().setFromObject(o);
          minX = Math.min(minX, b.min.x); maxX = Math.max(maxX, b.max.x);
          minZ = Math.min(minZ, b.min.z); maxZ = Math.max(maxZ, b.max.z);
        }
      });
      return { n, tris: Math.round(tris), name, minX: +minX.toFixed(2), maxX: +maxX.toFixed(2), minZ: +minZ.toFixed(2), maxZ: +maxZ.toFixed(2) };
    })(),
    // Part F: rear badges recoloured satin silver, V6 row deleted
    badges: (() => {
      let n = 0, tris = 0, name = null, color = null, minX = 1e9, maxX = -1e9, minY = 1e9, minCy = 1e9;
      const v = new window.THREE.Vector3();
      window.scene.traverse(o => {
        if (!o.isMesh || !o.userData.badge) return;
        n++; name = o.material?.name ?? null; color = o.material?.color?.getHexString() ?? null;
        const g = o.geometry;
        tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
        const b = new window.THREE.Box3().setFromObject(o);
        minX = Math.min(minX, b.min.x); maxX = Math.max(maxX, b.max.x);
        minY = Math.min(minY, b.min.y);
        if (g.index) {
          o.updateWorldMatrix(true, false);
          const pos = g.attributes.position;
          const arr = g.index.array;
          for (let t = 0; t < arr.length / 3; t++) {
            let cy = 0;
            for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, arr[t * 3 + k]).applyMatrix4(o.matrixWorld); cy += v.y / 3; }
            minCy = Math.min(minCy, cy);
          }
        }
      });
      return { n, tris: Math.round(tris), name, color, minX: +minX.toFixed(2), maxX: +maxX.toFixed(2), minY: +minY.toFixed(3), minCy: +minCy.toFixed(4) };
    })(),
    // Part G: tailgate band — full-width satin slab in, wing island gone.
    // wingTris: leftover triangles on any Chrom mesh deep in the band zone
    // (all verts y >= 1.20, z <= -2.25, |x| <= 0.72) — must be zero.
    band: (() => {
      let n = 0, tris = 0, name = null, color = null, wingTris = 0;
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9;
      const b = new window.THREE.Box3();
      const v = new window.THREE.Vector3();
      window.scene.traverse(o => {
        if (!o.isMesh) return;
        if (o.userData.bandTrim) {
          n++; name = o.material?.name ?? null; color = o.material?.color?.getHexString() ?? null;
          tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
          b.setFromObject(o);
          minX = Math.min(minX, b.min.x); maxX = Math.max(maxX, b.max.x);
          minY = Math.min(minY, b.min.y); maxY = Math.max(maxY, b.max.y);
          minZ = Math.min(minZ, b.min.z);
          return;
        }
        if (![].concat(o.material).every(m => m?.name === 'Chrom')) return;
        const g = o.geometry;
        if (!g.index) return;
        o.updateWorldMatrix(true, false);
        const pos = g.attributes.position;
        const arr = g.index.array;
        for (let t = 0; t < arr.length / 3; t++) {
          let deep = true;
          for (let k = 0; k < 3; k++) {
            v.fromBufferAttribute(pos, arr[t * 3 + k]).applyMatrix4(o.matrixWorld);
            if (!(v.y >= 1.20 && v.z <= -2.25 && Math.abs(v.x) <= 0.72)) { deep = false; break; }
          }
          if (deep) wingTris++;
        }
      });
      return { n, tris: Math.round(tris), name, color, wingTris,
        minX: +minX.toFixed(3), maxX: +maxX.toFixed(3), minY: +minY.toFixed(3), maxY: +maxY.toFixed(3), minZ: +minZ.toFixed(3) };
    })(),
    // Part H: spare cover + name plate + keyhole + handle, trapezoid gone.
    // trapTris: leftover triangles on any Chrom mesh in the trapezoid zone
    // (all verts y 0.90..1.15, z <= -2.19, |x| <= 0.46) — must be zero.
    hatch: (() => {
      const out = { cover: null, plate: null, keyhole: null, handles: 0, handleBar: null, trapTris: 0 };
      const b = new window.THREE.Box3();
      const v = new window.THREE.Vector3();
      window.scene.traverse(o => {
        if (!o.isMesh) return;
        const u = o.userData;
        if (u.spareCover) {
          b.setFromObject(o);
          out.cover = { mat: o.material?.name ?? null, paintable: !!u.paintable,
            cx: +((b.min.x + b.max.x) / 2).toFixed(3), cy: +((b.min.y + b.max.y) / 2).toFixed(3),
            R: +((b.max.x - b.min.x) / 2).toFixed(3), zmin: +b.min.z.toFixed(3) };
        }
        if (u.coverBar) {
          b.setFromObject(o);
          out.plate = { mat: o.material?.name ?? null, cy: +((b.min.y + b.max.y) / 2).toFixed(3),
            w: +(b.max.x - b.min.x).toFixed(3), zmin: +b.min.z.toFixed(3) };
        }
        if (u.keyhole) out.keyhole = o.material?.name ?? null;
        if (u.tailHandle) {
          out.handles++;
          if (o.material?.name === 'Craska') {
            b.setFromObject(o);
            out.handleBar = { cx: +((b.min.x + b.max.x) / 2).toFixed(3), cy: +((b.min.y + b.max.y) / 2).toFixed(3) };
          }
        }
        if (o.material?.name === 'Chrom' && o.geometry.index) {
          o.updateWorldMatrix(true, false);
          const pos = o.geometry.attributes.position;
          const arr = o.geometry.index.array;
          for (let t = 0; t < arr.length / 3; t++) {
            let deep = true;
            for (let k = 0; k < 3; k++) {
              v.fromBufferAttribute(pos, arr[t * 3 + k]).applyMatrix4(o.matrixWorld);
              if (!(v.y >= 0.90 && v.y <= 1.15 && v.z <= -2.19 && Math.abs(v.x) <= 0.46)) { deep = false; break; }
            }
            if (deep) out.trapTris++;
          }
        }
      });
      return out;
    })(),
  });
})()`));
console.log('info:', JSON.stringify(info));
const [W, H, D] = info.size;
check('height anchored to the published 1.905 m', Math.abs(H - 1.905) <= 0.01, `H ${H.toFixed(3)}`);
check('tyres seated on the cove floor (min.y ≈ 0)', info.min[1] >= -0.02 && info.min[1] <= 0.02, `min.y ${info.min[1].toFixed(3)}`);
check('centred on the origin', Math.abs(info.centre[0]) <= 0.05 && Math.abs(info.centre[2]) <= 0.05, `centre ${info.centre.map(v => v.toFixed(3)).join(', ')}`);
check('paint tagged on the GLB meshes', info.paintMeshes >= 20 && info.paintName === 'Craska', `${info.paintMeshes} meshes, material "${info.paintName}"`);
check('nose faces +Z (svet ahead of Stop_chrom)', info.svetZ !== null && info.tailZ !== null && info.svetZ > 2 && info.tailZ < -2, `svet z ${info.svetZ?.toFixed(2)}, tail z ${info.tailZ?.toFixed(2)}`);
check('glass tamed: no emissive slab, real opacity (D2)', info.ste !== null && info.ste.em === '000000' && info.ste.op >= 0.5,
  info.ste ? `emissive #${info.ste.em}, opacity ${info.ste.op}, roughness ${info.ste.rough}` : 'no Steklo material found');
check('lamps tamed: svet emissive off, dark housing (C1)', info.svte !== null && info.svte.em === '000000',
  info.svte ? `emissive #${info.svte.em}, base #${info.svte.color}` : 'no svet material found');
const surR = info.surround.color ? parseInt(info.surround.color.slice(0, 2), 16) : 255;
check('window surround darkened: dark clone, not mirror chrome (C2)',
  info.surround.n >= 1 && info.surround.name === 'Chrom_okna' && surR < 64,
  `${info.surround.n} meshes, ${info.surround.name} #${info.surround.color}`);
const intR = info.interior.color ? parseInt(info.interior.color.slice(0, 2), 16) : 255;
check('lamp interiors darkened, grille untouched (E1)',
  info.interior.n >= 10 && info.interior.name === 'Svet_interior' && intR < 100 && info.interior.zmax <= 2.29,
  `${info.interior.n} meshes, ${info.interior.name} #${info.interior.color}, zmax ${info.interior.zmax}`);
check('door handles split out and silver (E2)',
  info.handles.n >= 1 && info.handles.tris >= 1500 && info.handles.name === 'Chrom_ruchki' &&
  info.handles.minX < -0.8 && info.handles.maxX > 0.8 && info.handles.minZ < -0.7 && info.handles.maxZ > -0.05,
  `${info.handles.n} meshes, ${info.handles.tris} tris, ${info.handles.name}, x ${info.handles.minX}..${info.handles.maxX}, z ${info.handles.minZ}..${info.handles.maxZ}`);
check('rear badges satin silver, V6 removed (F)',
  info.badges.n === 2 && info.badges.name === 'Chrom_emblema' &&
  info.badges.minX < -0.4 && info.badges.maxX > 0.4 && info.badges.minCy > 0.7225,
  `${info.badges.n} meshes, ${info.badges.tris} tris, ${info.badges.name} #${info.badges.color}, x ${info.badges.minX}..${info.badges.maxX}, min centroid y ${info.badges.minCy}`);
check('tailgate band: full-width satin cover, wing removed (G)',
  info.band.n === 1 && info.band.name === 'Chrom_polosa' && info.band.color === 'c7cbd1' &&
  info.band.minX <= -0.68 && info.band.maxX >= 0.66 && info.band.minY >= 1.12 && info.band.maxY <= 1.27 &&
  info.band.minZ <= -2.29 && info.band.wingTris === 0,
  `${info.band.name} #${info.band.color}, x ${info.band.minX}..${info.band.maxX}, y ${info.band.minY}..${info.band.maxY}, z.min ${info.band.minZ}, leftover wing tris ${info.band.wingTris}`);
check('spare cover: body-paint dome right of centre + name plate (H)',
  info.hatch.cover?.mat === 'Craska' && info.hatch.cover.paintable &&
  info.hatch.cover.cx <= -0.05 && info.hatch.cover.cx >= -0.21 &&
  info.hatch.cover.cy >= 0.98 && info.hatch.cover.cy <= 1.12 &&
  info.hatch.cover.R >= 0.34 && info.hatch.cover.R <= 0.42 &&
  info.hatch.cover.zmin <= -2.46 &&
  info.hatch.plate?.mat === 'Chrom_nakladka' && Math.abs(info.hatch.plate.cy - 1.21) <= 0.05 &&
  info.hatch.plate.w >= 0.5 && info.hatch.keyhole !== null,
  info.hatch.cover ? `cover ${info.hatch.cover.mat} c(${info.hatch.cover.cx}, ${info.hatch.cover.cy}) R ${info.hatch.cover.R} z.min ${info.hatch.cover.zmin}; plate ${info.hatch.plate.mat} cy ${info.hatch.plate.cy} w ${info.hatch.plate.w}; keyhole ${info.hatch.keyhole}` : 'no cover');
check('trapezoid gone, tailgate handle left of cover (H)',
  info.hatch.trapTris === 0 && info.hatch.handles >= 2 &&
  info.hatch.handleBar?.cx >= 0.38 && info.hatch.handleBar?.cx <= 0.58 &&
  info.hatch.handleBar?.cy >= 1.0 && info.hatch.handleBar?.cy <= 1.14,
  `trapezoid leftovers ${info.hatch.trapTris}, handle meshes ${info.hatch.handles}, bar at ${info.hatch.handleBar ? `(${info.hatch.handleBar.cx}, ${info.hatch.handleBar.cy})` : '?'}`);
console.log(`note: W ${W.toFixed(3)} m (incl. mirrors; published body-only 1.934) · D ${D.toFixed(3)} m (asset's own proportion; published 5.078) · ${info.meshCount} meshes · ~${Math.round(info.tris / 1000)}k tris`);

// ---- 3. the four exterior captures (clean mode: pure 3D) ----
for (const shot of ['hero', 'front', 'side', 'rear']) {
  if (shot !== 'hero') {
    await evalJs(`window.fly('${shot}')`, true); // the flight promise
    await sleep(600); // let the swiftshader frames land
  }
  const cap = await send('Page.captureScreenshot', { format: 'png' });
  const b64 = cap.result?.data;
  if (b64) { await writeFile(join(OUT, `vehicle-glb-${shot}.png`), Buffer.from(b64, 'base64')); console.log(`captured vehicle-glb-${shot}.png`); }
  else check(`screenshot ${shot}`, false, JSON.stringify(cap).slice(0, 120));
}

// ---- 4. no page errors ----
check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));

console.log(failures ? `probe-glb: ${failures} FAILURE(S)` : 'probe-glb: all green');
closeChrome(); ws.close();
try { await rm(userData, { recursive: true, force: true }); } catch {}
process.exit(failures ? 1 : 0);