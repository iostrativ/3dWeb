// check.mjs — Node 22 or newer, no npm.
// Starts Google Chrome headless with its own --user-data-dir in a temporary
// folder and --remote-debugging-port=0, reads the real port from the
// DevToolsActivePort file in that folder, opens the address (default
// http://localhost:8000), and through the DevTools protocol prints every
// console message and every page error for 5 seconds, then closes Chrome.
// Run: node check.mjs [url]

import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// location config for this folder (the engine logic is unchanged): the app
// is served from the repo root server at /vehicle/
const URL = process.argv[2] ?? 'http://localhost:8000/vehicle/';
const CHROME = process.env.CHROME_PATH
  ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const sleep = ms => new Promise(r => setTimeout(r, ms));

const userData = await mkdtemp(join(tmpdir(), 'check-chrome-'));
const chrome = spawn(CHROME, [
  '--headless=new',
  `--user-data-dir=${userData}`,
  '--remote-debugging-port=0',
  '--enable-unsafe-swiftshader', // software WebGL when there is no GPU
  '--no-first-run',
  '--no-default-browser-check',
  '--window-size=1280,800',
  URL,
], { stdio: 'ignore' });

let closed = false;
function closeChrome() {
  if (closed) return;
  closed = true;
  try { spawn('taskkill', ['/pid', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
  try { chrome.kill(); } catch {}
}
process.on('exit', closeChrome);

// Read the real port from DevToolsActivePort in the user-data-dir.
let port = 0;
for (let i = 0; i < 150 && !port; i++) {
  await sleep(100);
  try {
    port = Number((await readFile(join(userData, 'DevToolsActivePort'), 'utf8')).split('\n')[0]);
  } catch {}
}
if (!port) { console.log('FAILED: no DevToolsActivePort file appeared'); closeChrome(); process.exit(1); }
console.log(`devtools port: ${port}`);

// Find the page target for our URL.
let wsUrl = null;
for (let i = 0; i < 100 && !wsUrl; i++) {
  try {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    const page = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
    if (page) wsUrl = page.webSocketDebuggerUrl;
  } catch {}
  if (!wsUrl) await sleep(100);
}
if (!wsUrl) { console.log('FAILED: no page target found'); closeChrome(); process.exit(1); }

const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('socket error')); });

let seq = 0;
const pending = new Map();
ws.onmessage = ev => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  if (msg.method === 'Runtime.consoleAPICalled') {
    const text = (msg.params.args ?? [])
      .map(a => a.value ?? a.description ?? a.unserializableValue ?? `[${a.type}]`).join(' ');
    console.log(`console.${msg.params.type}: ${text}`);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    console.log(`PAGE ERROR: ${d.exception?.description ?? d.text} ${d.url ?? ''}`);
  } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    const e = msg.params.entry;
    console.log(`LOG ERROR: ${e.text} ${e.url ?? ''}`);
  }
};
const send = (method, params = {}) => new Promise(res => {
  const id = ++seq;
  pending.set(id, res);
  ws.send(JSON.stringify({ id, method, params }));
});

await send('Runtime.enable');
await send('Log.enable');

console.log(`watching ${URL} for 5 seconds...`);
await sleep(5000);

closeChrome();
ws.close();
try { await rm(userData, { recursive: true, force: true }); } catch {}
console.log('check done: Chrome closed');