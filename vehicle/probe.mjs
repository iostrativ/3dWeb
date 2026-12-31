// probe.mjs — find the widest/deepest meshes in the subject.
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL = 'http://localhost:8000/vehicle/';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const userData = await mkdtemp(join(tmpdir(), 'probe-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', `--user-data-dir=${userData}`, '--remote-debugging-port=0',
  '--enable-unsafe-swiftshader', '--no-first-run', '--no-default-browser-check', '--window-size=1280,800', URL],
  { stdio: 'ignore' });
function closeChrome() { try { spawn('taskkill', ['/pid', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {} try { chrome.kill(); } catch {} }
process.on('exit', closeChrome);
let port = 0;
for (let i = 0; i < 150 && !port; i++) { await sleep(100); try { port = Number((await readFile(join(userData, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); } catch {} }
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
await sleep(4000);
const expr = `(() => {
  const out = [];
  window.scene.traverse(o => {
    if (!o.isMesh) return;
    const b = new window.THREE.Box3().setFromObject(o);
    const s = b.getSize(new window.THREE.Vector3());
    const c = b.getCenter(new window.THREE.Vector3());
    if (s.x > 1.9 || b.max.x > 0.98 || b.min.x < -0.98 || b.max.z > 2.55 || b.min.z < -2.55)
      out.push({ geo: o.geometry.type, par: o.geometry.parameters ? JSON.stringify(o.geometry.parameters).slice(0,80) : '',
        size: [s.x.toFixed(3), s.y.toFixed(3), s.z.toFixed(3)], min: [b.min.x.toFixed(3), b.min.z.toFixed(3)], max: [b.max.x.toFixed(3), b.max.z.toFixed(3)], pos: [c.x.toFixed(3), c.y.toFixed(3), c.z.toFixed(3)] });
  });
  return JSON.stringify(out, null, 1);
})()`;
const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(r.result?.result?.value ?? JSON.stringify(r.result));
closeChrome(); ws.close();
try { await rm(userData, { recursive: true, force: true }); } catch {}