import fs from 'node:fs'; import { createRequire } from 'node:module'; import { encodePNG } from '../pngenc.mjs';
const require = createRequire(import.meta.url); const { GifReader } = require('omggif');
const [gif, out, lista, K = '2'] = process.argv.slice(2), sel = lista.split(',').map(Number), k = +K;
const r = new GifReader(fs.readFileSync(gif)), w = r.width, h = r.height; let cv = new Uint8Array(w * h * 4); const q = [];
for (let i = 0; i < r.numFrames(); i++) { const fi = r.frameInfo(i), ant = cv.slice(), t = new Uint8Array(w * h * 4); r.decodeAndBlitFrameRGBA(i, t);
  for (let p = 0; p < w * h; p++) if (t[p * 4 + 3]) for (let c = 0; c < 4; c++) cv[p * 4 + c] = t[p * 4 + c]; q.push(cv.slice());
  if (fi.disposal === 2) for (let y = fi.y; y < fi.y + fi.height; y++) for (let x = fi.x; x < fi.x + fi.width; x++) cv.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 4); else if (fi.disposal === 3) cv = ant; }
const x0 = 30, cw = 180, W = sel.length * cw * k, H = h * k, o = new Uint8Array(W * H * 4);
for (let i = 0; i < W * H; i++) { o[i * 4] = 90; o[i * 4 + 1] = 90; o[i * 4 + 2] = 110; o[i * 4 + 3] = 255; }
sel.forEach((n, j) => { for (let y = 0; y < H; y++) for (let x = 0; x < cw * k; x++) { const s = (Math.floor(y / k) * w + x0 + Math.floor(x / k)) * 4, d = (y * W + j * cw * k + x) * 4, a = q[n][s + 3] / 255; for (let c = 0; c < 3; c++) o[d + c] = q[n][s + c] * a + o[d + c] * (1 - a); } });
fs.writeFileSync(out, encodePNG(W, H, o));
