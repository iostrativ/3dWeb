// record.mjs — Lesson 06: records the auto tour straight into a video.
// Node 22 or newer (WebSocket and fetch are built in), no npm.
//
//   node record.mjs tour.mp4
//
// Starts Google Chrome headless with its own profile and port 0, opens
// http://localhost:8000/?auto=1&rec=1 at 1920x1080, then for every frame
// calls window.step(1) (1/24 s on the virtual clock), takes a screenshot
// through the DevTools protocol and writes it straight into ffmpeg through
// a pipe. No frames are saved on disk. Chrome is killed when the script
// ends, even after an error.

import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// R7: the output resolves against THIS script's folder, not the shell's cwd
// — `node vehicle/record.mjs tour.mp4` used to drop the record wherever the
// shell happened to be standing (it landed at the repo root once, leaving
// the shipped tour in place). Absolute paths pass through unchanged.
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, process.argv[2] ?? 'tour.mp4');
const EXTRA = process.argv[3] ?? ''; // extra query, e.g. '&real=1' for the real version
// location config for this folder (the engine logic is unchanged): the app
// is served from the repo root server at /vehicle/
const PAGE = `http://localhost:8000/vehicle/?auto=1&rec=1${EXTRA}`;
const W = 1920, H = 1080, FPS = 24;
const MAX = FPS * 300; // five minutes of guard
const CHROME = process.env.CHROME_PATH
  ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const sleep = ms => new Promise(r => setTimeout(r, ms));

const userData = await mkdtemp(join(tmpdir(), 'record-chrome-'));
const chrome = spawn(CHROME, [
  '--headless=new',
  `--user-data-dir=${userData}`,
  '--remote-debugging-port=0',
  '--enable-unsafe-swiftshader',
  '--no-first-run',
  '--no-default-browser-check',
  `--window-size=${W},${H}`,
  'about:blank',
], { stdio: 'ignore' });

let chromeKilled = false;
function killChrome() {
  if (chromeKilled) return;
  chromeKilled = true;
  try { spawn('taskkill', ['/pid', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
  try { chrome.kill(); } catch {}
}

let ws = null;
try {
  // the real port, from the profile's DevToolsActivePort file
  let port = 0;
  for (let i = 0; i < 150 && !port; i++) {
    await sleep(100);
    try {
      port = Number((await readFile(join(userData, 'DevToolsActivePort'), 'utf8')).split('\n')[0]);
    } catch {}
  }
  if (!port) throw new Error('Chrome never wrote DevToolsActivePort');

  let wsUrl = null;
  for (let i = 0; i < 100 && !wsUrl; i++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) wsUrl = page.webSocketDebuggerUrl;
    } catch {}
    if (!wsUrl) await sleep(100);
  }
  if (!wsUrl) throw new Error('no page target');

  // the "open" listener is attached the moment the socket is created —
  // waiting for it afterwards is how a recorder ends up waiting forever
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('websocket open timeout')), 15000);
    ws.addEventListener('open', () => { clearTimeout(t); res(); }, { once: true });
    ws.addEventListener('error', () => { clearTimeout(t); rej(new Error('websocket error')); }, { once: true });
  });

  let seq = 0;
  const pending = new Map();
  ws.addEventListener('message', ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
    if (msg.method === 'Runtime.consoleAPICalled') {
      const text = (msg.params.args ?? []).map(a => a.value ?? a.description ?? '').join(' ');
      if (text) console.log('page: ' + text); // the tour's own lines come through
    }
  });
  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq;
    const t = setTimeout(() => { pending.delete(id); rej(new Error(`timeout: ${method}`)); }, 60000);
    pending.set(id, msg => { clearTimeout(t); res(msg); });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const ev = async expression => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    return r.result?.result?.value;
  };

  await send('Runtime.enable');
  await send('Page.enable');
  // the viewport must be exactly 1920x1080: --window-size includes the
  // browser chrome (headless still subtracts it), and libx264 needs even
  // dimensions. The override fixes innerWidth/innerHeight too.
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE });

  // wait for the page: ?rec=1 defines window.step as soon as the module ran
  // — and since Part D the module awaits the 225 MB GLB before its first
  // frame, so the guard is 120 s, not 30 s (swiftshader parses it slowly)
  let ready = false;
  for (let i = 0; i < 480 && !ready; i++) {
    await sleep(250);
    ready = await ev(`typeof window.step === 'function'`) === true;
  }
  if (!ready) throw new Error('the page never became ready');

  // frames go into ffmpeg through a pipe, nothing on disk. stderr is
  // drained continuously — an undrained pipe stalls ffmpeg and deadlocks
  // the whole recording.
  const ff = spawn('ffmpeg', [
    '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-vf', 'scale=out_range=tv:out_color_matrix=bt709',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    '-color_range', 'tv', '-colorspace', 'bt709',
    '-crf', '16', '-movflags', '+faststart', OUT,
  ]);
  let ffErr = '';
  ff.stderr.on('data', d => { ffErr = (ffErr + d).slice(-4000); });

  let frames = 0;
  const MAXF = Number(process.env.MAX ?? MAX);
  for (; frames < MAXF; frames++) {
    await ev(`window.step(1)`); // 1/24 s later
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95 });
    const buf = Buffer.from(shot.result.data, 'base64');
    if (process.env.DEBUG) console.log(`iter ${frames}: shot ${buf.length} B, ffmpeg stdin free=${ff.stdin.writableLength < 1048576}, ff alive=${ff.exitCode === null}`);
    if (!ff.stdin.write(buf)) {
      const drained = await Promise.race([
        new Promise(res => ff.stdin.once('drain', () => res(true))),
        sleep(10000).then(() => false),
      ]);
      if (!drained) throw new Error(`ffmpeg stdin stalled: exitCode=${ff.exitCode}, signal=${ff.signalCode}\n${ffErr.slice(-800)}`);
    }
    if (frames % 96 === 0) console.log(`frame ${frames}…`);
    if (await ev(`window.tourDone === true`)) { frames++; break; }
  }
  if (frames >= MAX) throw new Error('the tour never finished within the guard');
  ff.stdin.end();
  const code = await new Promise(res => ff.on('close', res));
  if (code !== 0) throw new Error(`ffmpeg exited with ${code}\n${ffErr}`);

  console.log(`${frames} frames → ${OUT} (${W}x${H} at ${FPS} fps, ${(frames / FPS).toFixed(1)} s)`);
} finally {
  killChrome();
  try { ws?.close(); } catch {}
  await sleep(200);
  try { await rm(userData, { recursive: true, force: true }); } catch {}
}