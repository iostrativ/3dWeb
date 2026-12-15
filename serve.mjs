// serve.mjs — Lesson 09: a static server with HTTP Range support.
// python -m http.server answers every request with the whole file and no
// Accept-Ranges, so Chrome marks a <video> unseekable (seekable stays
// [0,0]) and every currentTime write clamps to 0 — live playback works,
// but the frame-by-frame seek of ?rec=1 can never move. This server
// answers Range requests with 206 so the clip player can step frames.
//
//   node serve.mjs [port]     (default 8000, same as before)

import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';

const ROOT = process.cwd();
const PORT = Number(process.argv[2] ?? 8000);
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.mp4': 'video/mp4', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.md': 'text/markdown',
};

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = join(ROOT, normalize(path));
    if (!file.startsWith(ROOT + sep) && file !== ROOT) throw new Error('outside root');
    const st = await stat(file);
    if (st.isDirectory()) throw new Error('directory');
    const type = TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream';
    const total = st.size;
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      const start = m[1] ? Number(m[1]) : 0;
      const end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
      if (start > end || start >= total) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': type,
      });
      createReadStream(file, { start, end }).pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': total,
        'Accept-Ranges': 'bytes',
        'Content-Type': type,
      });
      createReadStream(file).pipe(res);
    }
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('not found');
  }
}).listen(PORT, () => console.log(`serving ${ROOT} on :${PORT} with Range support`));