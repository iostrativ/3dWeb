// compare.mjs — Part R1: the realism comparison harness.
// Renders the 3D model at the eight turntable angles the GWM 360° viewer
// uses and composites REAL (scraped frame, refs/tank500/angles/) beside
// MINE, so every realism part is judged against the real car at the same
// angle — not against opinion.
//
//   node vehicle/compare.mjs            (dev server must be up on :8000)
//
// Angle conventions (verified against the site's own labels AND the model's
// axes: FRONT = +Z, so the car faces +Z and its OWN right side is −X):
//   GWM viewer:  0°=rear · 90°=leftSide · 180°=front · 270°=rightSide
//                (names in the frame filenames: front, frontLeftQuarter, …)
//   this scene:  azimuth a puts the camera at (R·sin a, y, R·cos a);
//                a=0 front · a=90 car's LEFT · a=180 rear · a=270 car's RIGHT
//                → a = (180 − G) mod 360   (NOT G+180: that mirrors L/R)
// Outputs: docs/compare/mine-NNN.png (raw renders) and
//          docs/compare/side-<angle>.png (real | mine, labelled).
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, mkdir, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PAGE = 'http://localhost:8000/vehicle/?clean=1&shot=hero';
const REFS = 'C:\\Strativ\\Projects\\3dWeb\\vehicle\\refs\\tank500\\angles';
const OUT = 'C:\\Strativ\\Projects\\3dWeb\\docs\\compare';
const W = 1920, H = 1080;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FONT = 'C\\\\:/Windows/Fonts/segoeui.ttf';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// frame filename fragment → GWM viewer degrees
const GWM_DEG = {
  front: 180, frontleftquarter: 135, leftside: 90, rearleftquarter: 45,
  rear: 0, rearrightquarter: 315, rightside: 270, frontrightquarter: 225,
};

await mkdir(OUT, { recursive: true });

// ---- 1. render my model at the eight angles ----
const userData = await mkdtemp(join(tmpdir(), 'compare-'));
const chrome = spawn(CHROME, ['--headless=new', `--user-data-dir=${userData}`, '--remote-debugging-port=0',
  '--enable-unsafe-swiftshader', '--no-first-run', '--no-default-browser-check', `--window-size=${W},${H}`,
  'about:blank'], { stdio: 'ignore' });
function closeChrome() { try { spawn('taskkill', ['/pid', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {} }
process.on('exit', closeChrome);

let port = 0;
for (let i = 0; i < 150 && !port; i++) { await sleep(100); try { port = Number((await readFile(join(userData, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); } catch {} }
if (!port) { console.log('FAIL: no port'); process.exit(1); }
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
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
const send = (method, params = {}) => new Promise(res => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send('Runtime.enable'); await send('Page.enable');
await send('Page.navigate', { url: PAGE });
// wait for the scene AND the subject: window.camera/controls/THREE are set
// only after the 236 MB GLB load (scene.js's module-level await), and
// sceneReady proves the first frame actually drew — the honest guard for
// both the GLB's weight and swiftshader's slow first frames
let ready = false;
for (let i = 0; i < 240 && !ready; i++) { await sleep(250); ready = await evalJs('!!(window.camera && window.controls && window.THREE && window.sceneReady)') === true; }
if (!ready) { console.log('FAIL: scene never came up'); process.exit(1); }
await sleep(800); // first frames settled

// the refs are WHITE cars (Snowy White cards cover 0-180°, Ivory White
// frames 225-315°): repaint mine to Ivory White first so every side-by-side
// compares like with like. The swatches use onclick — a plain .click() IS
// the real press (no pointerdown needed, unlike the entry-hint listeners).
await evalJs(`(() => {
  const b = [...document.querySelectorAll('.viewer-sw')].find(x => x.dataset.option === 'Ivory White');
  if (b) b.click();
  return !!b;
})()`);
await evalJs(`Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))), new Promise(r => setTimeout(() => r(false), 4000))])`);

// azimuth helper inside the page: rotate the hero pose around Y
await evalJs(`(() => {
  const T = window.THREE;
  window.__setAz = deg => {
    const t = new T.Vector3(0, 0.85, 0);
    // hero radius + height, measured from where the page loaded (shot=hero)
    const p = window.camera.position;
    const R = Math.hypot(p.x, p.z), Y = p.y;
    const a = deg * Math.PI / 180;
    window.camera.position.set(R * Math.sin(a), Y, R * Math.cos(a));
    window.controls.target.copy(t);
    window.camera.lookAt(t);
    window.controls.update();
  };
  return true;
})()`);

const mine = {};
for (let gwm = 0; gwm < 360; gwm += 45) {
  const deg = (180 - gwm + 360) % 360; // my convention: (180 − G) mod 360
  await evalJs(`window.__setAz(${deg})`);
  // wait for ONE FULL rendered frame with the new pose: under swiftshader a
  // 1920x1080 frame of the 6.6M-tri GLB can take seconds, so a fixed sleep
  // would capture the PREVIOUS angle. Two rAF ticks = one frame landed
  // (timeout-guarded so a stalled render loop can't hang the harness)
  await evalJs(`Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))), new Promise(r => setTimeout(() => r(false), 4000))])`);
  await evalJs('window.controls.update()');
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const file = join(OUT, `mine-${String(deg).padStart(3, '0')}.png`);
  const { writeFile } = await import('node:fs/promises');
  await writeFile(file, Buffer.from(shot.result.data, 'base64'));
  mine[gwm] = file;
  console.log(`rendered gwm ${gwm}° (mine ${deg}°) → ${file}`);
}
closeChrome(); ws.close();
try { await rm(userData, { recursive: true, force: true }); } catch {}

// ---- 2. composite each real frame beside its angle ----
// dedupe per angle: the largest file wins (the Snowy White cards are the only
// frames for 0–180°, the Ivory full frames for 225–315°); medium/thumbnail
// variants are skipped. The press shots FRONT.png / REAR.png (official black
// Tank PHEV studio shots) join as extras at their unambiguous angles.
import { stat } from 'node:fs/promises';
const files = await readdir(REFS);
const sortedKeys = Object.keys(GWM_DEG).sort((a, b) => b.length - a.length); // 'front' must not swallow 'frontrightquarter'
const best = new Map(); // gwm deg → { file, size }
for (const f of files) {
  if (/_medium\.|_thumbnail\./i.test(f)) continue;
  const low = f.toLowerCase();
  if (!low.includes('images360') && !low.includes('360_tank')) continue; // viewer frames only
  const key = sortedKeys.find(k => low.includes(k));
  if (key === undefined) continue;
  const st = await stat(join(REFS, f));
  const gwm = GWM_DEG[key];
  const cur = best.get(gwm);
  if (!cur || st.size > cur.size) best.set(gwm, { file: f, size: st.size, key });
}
const EXTRA = [['front.png', 180], ['rear.png', 0]]; // official press shots

const tx = s => s.replace(/,/g, '\\,').replace(/:/g, '\\:');
let n = 0;
const composite = async (refFile, gwm, label) => {
  const myFile = mine[gwm];
  if (!myFile) { console.log('skip (no render):', refFile); return; }
  const out = join(OUT, `side-${label.replace(/[^\w]+/g, '-').toLowerCase()}.png`);
  const vf = `[0:v]scale=-2:540[a];[1:v]scale=-2:540[b];[a][b]hstack=shortest=1,` +
    `drawtext=fontfile=${FONT}:text=${tx(label)}:fontsize=28:fontcolor=white:x=12:y=12:box=1:boxcolor=black@0.5:boxborderw=8`;
  const code = await new Promise(res => {
    const ff = spawn('ffmpeg', ['-y', '-i', join(REFS, refFile), '-i', myFile,
      '-filter_complex', vf, '-frames:v', '1', out]);
    ff.stderr.resume();
    ff.on('close', res);
  });
  if (code === 0) { console.log(`compared ${refFile} → ${out}`); n++; }
  else console.log(`FFMPEG FAIL (${code}):`, refFile);
};
for (const [gwm, { file, key }] of [...best.entries()].sort((a, b) => a[0] - b[0])) {
  await composite(file, gwm, `${key} · ${gwm}°  REAL | MINE`);
}
for (const [name, gwm] of EXTRA) {
  if (files.some(f => f.toLowerCase() === name)) await composite(name, gwm, `press ${name} · ${gwm}°  REAL | MINE`);
}
console.log(`compare done: ${n} side-by-sides in ${OUT}`);
