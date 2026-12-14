// gemini.mjs — the Gemini API helper for the photo and video lessons.
// Node 22+, no npm: fetch is built in. The key is read from
// GEMINI_API_KEY or from gemini.key next to this file (git-ignored).
//
//   node gemini.mjs models                       what the key can use
//   node gemini.mjs image out.png "prompt" [in1.png in2.png ...]
//       turns the input images into one image with the prompt;
//       image 1 decides composition, later images materials (Lesson 07)
//   node gemini.mjs video out.mp4 "prompt" [start.png]
//       Veo, needs a billing-enabled key; long-running, polls to done
//
// model: GEMINI_MODEL env or the defaults below.

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const IMAGE_MODEL = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash-image';
const VIDEO_MODEL = process.env.VEO_MODEL ?? 'veo-3.0-generate-001';

const keyFile = join(HERE, 'gemini.key');
const key = (process.env.GEMINI_API_KEY ?? (existsSync(keyFile) ? await readFile(keyFile, 'utf8') : '')).trim();
if (!key) {
  console.error('no key: set GEMINI_API_KEY or put it in gemini.key (create one at https://aistudio.google.com/apikey)');
  process.exit(1);
}

const call = async (path, body, timeoutMs = 180000) => {
  const res = await fetch(`${BASE}/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${res.status} ${json.error?.message ?? JSON.stringify(json)}`);
  return json;
};

const mimeOf = f => (f.endsWith('.png') ? 'image/png' : f.endsWith('.webp') ? 'image/webp' : 'image/jpeg');

const [cmd, ...args] = process.argv.slice(2);

try {

if (cmd === 'models') {
  const json = await call('models?pageSize=200');
  for (const m of json.models ?? []) {
    const caps = (m.supportedGenerationMethods ?? []).join(',');
    if (/generateContent|predict/.test(caps)) console.log(`${m.name.replace('models/', '')}  —  ${m.displayName ?? ''}`);
  }
} else if (cmd === 'image') {
  const rest = args.filter(a => !a.startsWith('--'));
  const flag = (name, def) => (args.find(a => a.startsWith(`--${name}=`)) ?? '').split('=').slice(1).join('=') || def;
  const model = flag('model', IMAGE_MODEL);
  const ar = flag('ar', null);
  const [out, prompt, ...inputs] = rest;
  if (!out || !prompt) { console.error('usage: node gemini.mjs image out.png "prompt" [in1.png in2.png ...] [--model=name] [--ar=16:9]'); process.exit(1); }
  const parts = [{ text: prompt }];
  for (const f of inputs) {
    const data = (await readFile(f)).toString('base64');
    parts.push({ inline_data: { mime_type: mimeOf(f), data } });
  }
  const generationConfig = { responseModalities: ['TEXT', 'IMAGE'] };
  if (ar) generationConfig.imageConfig = { aspectRatio: ar };
  console.log(`model ${model} → ${out}`);
  const json = await call(`models/${model}:generateContent`, {
    contents: [{ parts }],
    generationConfig,
  });
  let saved = 0;
  for (const part of json.candidates?.[0]?.content?.parts ?? []) {
    if (part.text) console.log(part.text);
    if (part.inlineData ?? part.inline_data) {
      const inline = part.inlineData ?? part.inline_data;
      const name = saved === 0 ? out : out.replace(/(\.\w+)?$/, `-${saved}$1`);
      await writeFile(name, Buffer.from(inline.data ?? inline.data, 'base64'));
      console.log(`saved ${name} (${inline.mimeType ?? inline.mimeType})`);
      saved++;
    }
  }
  if (!saved) { console.error('no image came back'); process.exit(1); }
} else if (cmd === 'video') {
  const [out, prompt, start] = args;
  if (!out || !prompt) { console.error('usage: node gemini.mjs video out.mp4 "prompt" [start.png]'); process.exit(1); }
  const inst = { prompt };
  if (start) inst.image = { bytesBase64Encoded: (await readFile(start)).toString('base64'), mimeType: mimeOf(start) };
  console.log(`asking ${VIDEO_MODEL}… (Veo needs a billing-enabled key)`);
  const op = await call(`models/${VIDEO_MODEL}:predictLongRunning`, { instances: [inst] }, 60000);
  let name = op.name;
  for (let i = 0; ; i++) {
    await new Promise(r => setTimeout(r, 10000));
    const st = await call(name, undefined, 30000);
    if (st.error) throw new Error(st.error.message);
    if (st.done) {
      const uri = st.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;
      if (!uri) throw new Error('no video uri: ' + JSON.stringify(st.response ?? st));
      const vid = await fetch(uri, { headers: { 'x-goog-api-key': key } });
      await writeFile(out, Buffer.from(await vid.arrayBuffer()));
      console.log(`saved ${out}`);
      break;
    }
    if (i % 6 === 0) console.log('still rendering…');
  }
} else if (cmd === 'text') {
  const [prompt] = args;
  if (!prompt) { console.error('usage: node gemini.mjs text "prompt"'); process.exit(1); }
  const json = await call(`models/${process.env.GEMINI_TEXT_MODEL ?? 'gemini-flash-latest'}:generateContent`, {
    contents: [{ parts: [{ text: prompt }] }],
  });
  console.log((json.candidates?.[0]?.content?.parts ?? []).map(p => p.text ?? '').join(''));
} else {
  console.log('usage:\n  node gemini.mjs models\n  node gemini.mjs image out.png "prompt" [in1.png in2.png ...] [--model=name] [--ar=16:9]\n  node gemini.mjs text "prompt"\n  node gemini.mjs video out.mp4 "prompt" [start.png]');
}
} catch (err) {
  console.error('gemini: ' + (err.message ?? err));
  process.exitCode = 1;
}
