// probe-choice.mjs — Part D verification: the viewer's swatch bar on the
// GLB scene. Drives the REAL ui path (DOM swatch press → choice.js apply()
// → the one Craska material), asserts the live repaint both ways and the
// selection/label follow, and captures the ivory hero frame for the critic.
// The page awaits the 225 MB GLB before its first frame, so readiness is
// polled (window.tank + window.sceneReady), never slept blindly.
// Run with the dev server up: node vehicle/probe-choice.mjs
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// ?shot=hero pins the camera (no entry glide); clean=1 hides the interface
// so the captured frame is pure 3D — the swatches stay clickable regardless
// (clean is opacity 0, never display:none)
const URL = 'http://localhost:8000/vehicle/?shot=hero&clean=1';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT = 'C:\\Strativ\\Projects\\3dWeb\\docs\\vehicle-glb-ivory.png';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const userData = await mkdtemp(join(tmpdir(), 'probe-choice-'));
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
};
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
// readiness: the GLB loaded, the bar built, the first frame drawn
let ready = false;
for (let i = 0; i < 240 && !ready; i++) {
  await sleep(500);
  ready = await evalJs(`!!(window.tank?.paint && window.sceneReady && document.querySelector('#viewer'))`) === true;
}
if (!ready) {
  console.log('FAIL: scene never became ready (120 s)');
  if (pageErrors.length) console.log('page errors:', pageErrors.slice(0, 5).join(' | '));
  closeChrome(); ws.close(); try { await rm(userData, { recursive: true, force: true }); } catch {}
  process.exit(1);
}

// ---- 1. the bar: car mode, two exterior finishes, factory one selected ----
const bar = JSON.parse(await evalJs(`(() => {
  const sw = [...document.querySelectorAll('#viewer .viewer-sw')];
  return JSON.stringify({
    mode: window.choice.mode(),
    opts: sw.map(b => b.dataset.option),
    sel: [...document.querySelectorAll('#viewer .viewer-sw.sel')].map(b => b.dataset.option),
    label: window.choice.name(),
    selected: window.choice.selected(),
  });
})()`));
check('bar opens on the exterior', bar.mode === 'car', `mode ${bar.mode}`);
check('two exterior finishes offered', JSON.stringify(bar.opts) === '["Onyx Black","Ivory White"]', bar.opts.join(' | '));
check('factory finish selected', JSON.stringify(bar.sel) === '["Onyx Black"]' && bar.selected.exterior === 'Onyx Black', bar.sel.join(' | '));
check('label reads the selection', bar.label === 'Onyx Black', bar.label);

// ---- 2. click Ivory White → every paintable panel repaints, UI follows ----
await evalJs(`document.querySelector('#viewer .viewer-sw[data-option="Ivory White"]').click()`);
await sleep(300);
const ivory = JSON.parse(await evalJs(`(() => {
  const seen = new Set();
  window.scene.traverse(o => { if (o.isMesh && o.userData.paintable) seen.add(o.material.color.getHexString()); });
  return JSON.stringify({
    colours: [...seen],
    sel: [...document.querySelectorAll('#viewer .viewer-sw.sel')].map(b => b.dataset.option),
    label: window.choice.name(),
  });
})()`));
check('Ivory White repaints every panel', ivory.colours.length === 1 && ivory.colours[0] === 'e8e4da', `colours seen: ${ivory.colours.join(', ')}`);
check('selection + label follow the pick', ivory.sel.length === 1 && ivory.sel[0] === 'Ivory White' && ivory.label === 'Ivory White', `${ivory.sel.join(' | ')} / ${ivory.label}`);

// ---- 3. capture the ivory hero frame (clean mode: pure 3D) ----
const shot = await send('Page.captureScreenshot', { format: 'png' });
const b64 = shot.result?.data; // send() resolves with the whole CDP message
if (b64) { await writeFile(OUT, Buffer.from(b64, 'base64')); console.log(`captured ${OUT}`); }
else check('screenshot', false, JSON.stringify(shot).slice(0, 120));

// ---- 4. click Onyx Black → the repaint reverses (the canonical Onyx
// #121316 — the same value loadTank() wrote at load, so the write is
// idempotent and the car never shifts between load and this click) ----
await evalJs(`document.querySelector('#viewer .viewer-sw[data-option="Onyx Black"]').click()`);
await sleep(300);
const onyx = JSON.parse(await evalJs(`(() => {
  const seen = new Set();
  window.scene.traverse(o => { if (o.isMesh && o.userData.paintable) seen.add(o.material.color.getHexString()); });
  return JSON.stringify([...seen]);
})()`));
check('Onyx Black repaints back', onyx.length === 1 && onyx[0] === '121316', `colours seen: ${onyx.join(', ')}`);

// ---- 5. no page errors ----
check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));

console.log(failures ? `probe-choice: ${failures} FAILURE(S)` : 'probe-choice: all green');
closeChrome(); ws.close();
try { await rm(userData, { recursive: true, force: true }); } catch {}
process.exit(failures ? 1 : 0);