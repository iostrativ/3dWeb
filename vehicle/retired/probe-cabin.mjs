// probe-cabin.mjs — Part 4 verification: fly to the cabin shot, capture the
// interior frame for the critic. Run with the dev server up: node vehicle/probe-cabin.mjs
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL = 'http://localhost:8000/vehicle/?shot=cabin&clean=1';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT = 'C:\\Strativ\\Projects\\3dWeb\\docs\\vehicle-p4-cabin.png';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const userData = await mkdtemp(join(tmpdir(), 'probe-cabin-'));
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
ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise(res => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
await send('Runtime.enable');
const evalJs = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
let failures = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
  if (!ok) failures++;
};
await sleep(5000); // scene ready + camera settled on cabin shot

// ---- 1. assert: camera is inside the cabin (y > 1.0, z between CAB_REAR and CAB_FRONT) ----
const cam = JSON.parse(await evalJs(`JSON.stringify({ y: window.camera.position.y, z: window.camera.position.z })`));
check('camera inside cabin', cam.y > 1.0 && cam.z > -2.2 && cam.z < 1.0, `y=${cam.y.toFixed(2)}, z=${cam.z.toFixed(2)}`);

// ---- 2. assert: interior meshes exist and are not paintable ----
const inv = JSON.parse(await evalJs(`(() => {
  let interiorMeshes = 0, paintableInterior = 0;
  window.scene.traverse(o => {
    if (o.isMesh && o.userData.interior) {
      interiorMeshes++;
      if (o.userData.paintable) paintableInterior++;
    }
  });
  return JSON.stringify({ interiorMeshes, paintableInterior });
})()`));
check('interior meshes present', inv.interiorMeshes > 30, `${inv.interiorMeshes} interior meshes`);
check('no interior mesh is paintable', inv.paintableInterior === 0, `${inv.paintableInterior} paintable interior (should be 0)`);

// ---- 3. assert: cabin light exists and casts no shadow ----
const lt = JSON.parse(await evalJs(`(() => {
  let light = null;
  window.scene.traverse(o => { if (o.isLight && o.userData.interior) light = { intensity: o.intensity, castShadow: o.castShadow }; });
  return JSON.stringify(light);
})()`));
check('cabin light present', lt !== null, lt ? `intensity ${lt.intensity}, castShadow ${lt.castShadow}` : 'missing');
check('cabin light casts no shadow', lt?.castShadow === false);

// ---- 4. capture the cabin frame (clean mode: pure 3D) ----
const shot = await send('Page.captureScreenshot', { format: 'png' });
const b64 = shot.result?.data;
if (b64) { await writeFile(OUT, Buffer.from(b64, 'base64')); console.log(`captured ${OUT}`); }
else check('screenshot', false, JSON.stringify(shot).slice(0, 120));

console.log(failures ? `probe-cabin: ${failures} FAILURE(S)` : 'probe-cabin: all green');
closeChrome(); ws.close();
try { await rm(userData, { recursive: true, force: true }); } catch {}
process.exit(failures ? 1 : 0);