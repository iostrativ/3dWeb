// probe-tour.mjs — Part D verification: the auto tour on the real clock,
// end to end, on the GLB scene. The tour is the exterior-only story (the
// Part D re-cut): hero push-in → the face → the flank → Ivory White
// repaint mid-flank → the tail in the new finish → home. Verifies the beat
// sequence ran in order, the repaint really landed on the GLB's Craska
// paint, the tour ended on the exterior, and no page errors. The page
// awaits the 225 MB GLB before the tour can start, so the guard is
// generous.
// Run with the dev server up: node vehicle/probe-tour.mjs (~2 min worst case)
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL = 'http://localhost:8000/vehicle/?auto=1&clean=1';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const userData = await mkdtemp(join(tmpdir(), 'smoke-tour-'));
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
const errors = [];
const beats = [];
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.text ?? 'exception');
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console.error');
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'log') {
    const t = m.params.args?.map(a => a.value).join(' ');
    if (t?.startsWith('tour')) console.log('  page:', t);
    if (t?.startsWith('tour beat: ')) beats.push(t.slice('tour beat: '.length).split(' @ ')[0]);
  }
};
const send = (method, params = {}) => new Promise(res => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
await send('Runtime.enable');
const evalJs = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;

// poll until the tour is done (guard 120 s — the GLB load alone can take
// most of that under swiftshader)
let done = false;
for (let i = 0; i < 240 && !done; i++) {
  await sleep(500);
  done = await evalJs(`window.tourDone === true`) === true;
}
const state = JSON.parse(await evalJs(`JSON.stringify({
  tourDone: !!window.tourDone,
  mode: window.choice?.mode?.() ?? null,
  selected: window.choice?.selected?.() ?? null,
  bodyColor: (() => {
    let c = null;
    window.scene?.traverse?.(o => { if (c === null && o.isMesh && o.userData.paintable) c = '#' + o.material.color.getHexString(); });
    return c;
  })(),
})`));
console.log('state:', JSON.stringify(state, null, 1));
let failures = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`); if (!ok) failures++; };
check('tour completed', state.tourDone);
const EXPECTED = ['hero pushed in', 'the face', 'the flank', 'repainted ivory', 'the tail', 'home', 'done'];
check('the full exterior story ran, in order', JSON.stringify(beats) === JSON.stringify(EXPECTED), beats.join(' → ') || 'no beats logged');
check('body repainted ivory', state.bodyColor === '#e8e4da', state.bodyColor);
check('finish recorded', state.selected?.exterior === 'Ivory White',
  `ext ${state.selected?.exterior}`);
check('tour ended on the exterior', state.mode === 'car', `mode ${state.mode}`);
check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(failures ? `probe-tour: ${failures} FAILURE(S)` : 'probe-tour: all green');
closeChrome(); ws.close();
try { await rm(userData, { recursive: true, force: true }); } catch {}
process.exit(failures ? 1 : 0);