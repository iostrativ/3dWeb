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