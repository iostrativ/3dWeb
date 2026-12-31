// probe-seat.mjs — Part B verification: the interior axis of the viewer.
// The seat toggle flies the camera into the cabin and swaps the swatch row
// to the interior finishes; Pure Black and Beige with Blue repaint the
// whole cabin live; the car toggle flies home. Captures the viewer frame
// (docs/vehicle-p5-sheet.png — the bar in its exterior state) and the
// black cabin (docs/vehicle-p6-trim-black.png). Run with the dev server
// up: node vehicle/probe-seat.mjs
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL = 'http://localhost:8000/vehicle/'; // no clean: the frame shows the bar
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT = 'C:\\Strativ\\Projects\\3dWeb\\docs\\vehicle-p5-sheet.png';
const OUT2 = 'C:\\Strativ\\Projects\\3dWeb\\docs\\vehicle-p6-trim-black.png';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const userData = await mkdtemp(join(tmpdir(), 'probe-seat-'));
const chrome = spawn(CHROME, ['--headless=new', `--user-data-dir=${userData}`, '--remote-debugging-port=0',
  '--enable-unsafe-swiftshader', '--no-first-run', '--no-default-browser-check', '--window-size=1600,900', URL],
  { stdio: 'ignore' });
function closeChrome() { try { spawn('taskkill', ['/pid', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {} try { chrome.kill(); } catch {} }
process.on('exit', closeChrome);

let port = 0;
for (let i = 0; i < 150 && !port; i++) { await sleep(100); try { port = Number((await readFile(join(userData, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); } catch {} }
if (!port) { console.log('FAIL: no port'); closeChrome(); process.exit(1); }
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
const pressSwatch = name =>
  evalJs(`document.querySelector('#viewer .viewer-sw[data-option="${name}"]').click()`);

await sleep(5500); // entry glide is 3.2 s and swallows clicks until it lands

// ---- 1. the bar opens on the exterior; both factory finishes selected ----
const bar0 = JSON.parse(await evalJs(`(() => {
  const sw = [...document.querySelectorAll('#viewer .viewer-sw')];
  return JSON.stringify({
    mode: window.choice.mode(),
    opts: sw.map(b => b.dataset.option),
    selected: window.choice.selected(),
  });
})()`));
check('bar opens on the exterior', bar0.mode === 'car' && JSON.stringify(bar0.opts) === '["Onyx Black","Ivory White"]', bar0.opts.join(', '));
check('factory finishes selected', bar0.selected.exterior === 'Onyx Black' && bar0.selected.interior === 'Beige with Blue',
  `ext ${bar0.selected.exterior}, int ${bar0.selected.interior}`);

// ---- 2. the seat toggle: fly inside, the row swaps to the interiors ----
await evalJs(`document.querySelector('#viewer .viewer-mode[data-mode="seat"]').click()`);
await sleep(2600); // the glide to the cabin shot
const inside = JSON.parse(await evalJs(`(() => {
  const sw = [...document.querySelectorAll('#viewer .viewer-sw')];
  return JSON.stringify({
    mode: window.choice.mode(),
    opts: sw.map(b => b.dataset.option),
    cam: [window.camera.position.x, window.camera.position.y, window.camera.position.z],
    interior: window.choice.selected().interior,
  });
})()`));
check('toggle switched to the interior', inside.mode === 'seat', `mode ${inside.mode}`);
check('interior finishes offered', JSON.stringify(inside.opts) === '["Beige with Blue","Pure Black"]', inside.opts.join(', '));
check('camera flew inside the cabin', inside.cam[1] > 1.0 && inside.cam[2] > -1.6 && inside.cam[2] < -0.6,
  `cam (${inside.cam.map(v => v.toFixed(2)).join(', ')})`);
check('interior selection carried across', inside.interior === 'Beige with Blue', `selected: ${inside.interior}`);

// ---- 3. Pure Black repaints every role; Beige with Blue restores ----
const roleColors = async () => JSON.parse(await evalJs(`(() => {
  const seen = {};
  window.scene.traverse(o => { if (o.isMesh && o.userData.intRole) seen[o.userData.intRole] = '#' + o.material.color.getHexString(); });
  return JSON.stringify(seen);
})()`));
const BEIGE = { upper: '#1e2d4a', insert: '#e8dfc8', carpet: '#2a2a2e', headliner: '#d9d3c4', wood: '#7a6f62' };
const BLACK = { upper: '#131316', insert: '#1b1b1f', carpet: '#141416', headliner: '#1d1d21', wood: '#17171a' };
const sameColors = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
await pressSwatch('Pure Black');
await sleep(300);
const blackSeen = await roleColors();
check('Pure Black repaints every role', sameColors(blackSeen, BLACK), JSON.stringify(blackSeen));
// capture the black cabin frame for the critic (bar in its interior state)
const shotB = await send('Page.captureScreenshot', { format: 'png' });
if (shotB.result?.data) { await writeFile(OUT2, Buffer.from(shotB.result.data, 'base64')); console.log(`captured ${OUT2}`); }
else check('screenshot (black cabin)', false, JSON.stringify(shotB).slice(0, 120));
await pressSwatch('Beige with Blue');
await sleep(300);
const beigeSeen = await roleColors();
check('Beige with Blue restores the cabin', sameColors(beigeSeen, BEIGE), JSON.stringify(beigeSeen));

// ---- 4. the car toggle: home again, exterior row back ----
await evalJs(`document.querySelector('#viewer .viewer-mode[data-mode="car"]').click()`);
await sleep(2600); // the glide home
const home = JSON.parse(await evalJs(`(() => {
  const sw = [...document.querySelectorAll('#viewer .viewer-sw')];
  return JSON.stringify({
    mode: window.choice.mode(),
    opts: sw.map(b => b.dataset.option),
    cam: [window.camera.position.x, window.camera.position.y, window.camera.position.z],
  });
})()`));
check('toggle returned to the exterior', home.mode === 'car' && JSON.stringify(home.opts) === '["Onyx Black","Ivory White"]', home.opts.join(', '));
check('camera flew home', home.cam[2] > 4 && home.cam[1] > 1, `cam (${home.cam.map(v => v.toFixed(2)).join(', ')})`);

// ---- 5. capture the viewer frame (the bar in its exterior state) ----
const shot = await send('Page.captureScreenshot', { format: 'png' });
const b64 = shot.result?.data;
if (b64) { await writeFile(OUT, Buffer.from(b64, 'base64')); console.log(`captured ${OUT}`); }
else check('screenshot', false, JSON.stringify(shot).slice(0, 120));

// ---- 6. no page errors ----
check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));

console.log(failures ? `probe-seat: ${failures} FAILURE(S)` : 'probe-seat: all green');
closeChrome(); ws.close();
try { await rm(userData, { recursive: true, force: true }); } catch {}
process.exit(failures ? 1 : 0);