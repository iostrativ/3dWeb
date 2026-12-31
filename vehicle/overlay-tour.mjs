// overlay-tour.mjs — Part 6, phase 2: the drawtext pass over the recorded
// tour (record.mjs → tour-raw.mp4 kept; overlay → tour.mp4). Title card on
// the opening push-in, price card on the final hero breathe, fade in/out.
// Escaping proven byte-for-byte through cinema/pitch.mjs (ffmpeg 8.1.2).
// Run right after a plain `node vehicle/record.mjs tour.mp4`: it overlays
// in place and keeps the raw alongside as tour-raw.mp4.
import { spawn } from 'node:child_process';
import { rename, rm } from 'node:fs/promises';

const DIR = 'C:\\Strativ\\Projects\\3dWeb\\vehicle';
const IN = `${DIR}\\tour.mp4`;
const RAW_KEEP = `${DIR}\\tour-raw.mp4`;
const TMP = `${DIR}\\tour-carded.mp4`;
const DUR = 29.75;
const FONT_B = 'C\\\\:/Windows/Fonts/segoeuib.ttf';
const FONT_R = 'C\\\\:/Windows/Fonts/segoeui.ttf';

const tx = s => s.replace(/,/g, '\\,');
const fade = (t0, t1, f = 0.5) =>
  `if(lt(t\\,${t0})\\,0\\,if(lt(t\\,${t0 + f})\\,(t-${t0})/${f}\\,if(lt(t\\,${t1 - f})\\,1\\,if(lt(t\\,${t1})\\,(${t1}-t)/${f}\\,0))))`;

const CARDS = [
  { t0: 0.5, t1: 4.6, main: 'GWM TANK 500 HEV', sub: 'Dominate every terrain · built in pure 3D' },
  // R7 re-record: the tour grew a trim beat (29.75 s now). Beat log: hero
  // push-in lands 2.62, the body card opens 5.46 — the title rides the
  // push-in. The seat-framing flight lands ≈27.3 and the hero breathes to
  // 29.75 — the price rides the breathe, exactly as before.
  { t0: 27.4, t1: 29.6, main: 'FROM PKR 20,500,000', sub: 'Tank 500 HEV · choose your colour · choose your seat' },
];

const chains = [];
for (const c of CARDS) {
  chains.push(`drawtext=fontfile=${FONT_B}:text=${tx(c.main)}:fontsize=84:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2-46:shadowcolor=black@0.6:shadowx=3:shadowy=3:alpha=${fade(c.t0, c.t1)}:enable=between(t\\,${c.t0}\\,${c.t1})`);
  chains.push(`drawtext=fontfile=${FONT_R}:text=${tx(c.sub)}:fontsize=40:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2+58:shadowcolor=black@0.6:shadowx=2:shadowy=2:alpha=${fade(c.t0, c.t1)}:enable=between(t\\,${c.t0}\\,${c.t1})`);
}
chains.push('fade=t=in:st=0:d=0.6', `fade=t=out:st=${(DUR - 0.7).toFixed(3)}:d=0.7`);
const graph = chains.join(',');

const ff = spawn('ffmpeg', [
  '-y', '-i', IN, '-vf', graph,
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
  '-crf', '18', '-movflags', '+faststart', TMP,
]);
let head = '', tail = '';
ff.stderr.on('data', d => {
  const s = d.toString();
  if (head.length < 3000) head = (head + s).slice(0, 3000);
  tail = (tail + s).slice(-4000);
});
const code = await new Promise(res => ff.on('close', res));
if (code !== 0) { console.error(`overlay pass exited with ${code}\n${head}\n${tail}`); process.exit(1); }
await rename(IN, RAW_KEEP); // keep the raw record alongside (git-ignored)
await rename(TMP, IN);
console.log(`overlay done: ${IN} (${DUR.toFixed(1)} s), raw kept at ${RAW_KEEP}`);
