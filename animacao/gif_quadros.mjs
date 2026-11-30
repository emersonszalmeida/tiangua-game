// uso: node animacao/gif_quadros.mjs <gif> <saida_prefixo>  -> compõe os quadros (com descarte) e monta folha
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { encodePNG } from '../pngenc.mjs';
const require = createRequire(import.meta.url); const { GifReader } = require('omggif');
const r = new GifReader(fs.readFileSync(process.argv[2])), w = r.width, h = r.height, n = r.numFrames(), pre = process.argv[3];
let cv = new Uint8Array(w * h * 4); const quadros = [];
for (let i = 0; i < n; i++) { const fi = r.frameInfo(i), ant = cv.slice();
  const tmp = new Uint8Array(w * h * 4); r.decodeAndBlitFrameRGBA(i, tmp);
  for (let p = 0; p < w * h; p++) if (tmp[p * 4 + 3]) for (let c = 0; c < 4; c++) cv[p * 4 + c] = tmp[p * 4 + c];
  quadros.push(cv.slice());
  if (fi.disposal === 2) for (let y = fi.y; y < fi.y + fi.height; y++) for (let x = fi.x; x < fi.x + fi.width; x++) cv.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 4);
  else if (fi.disposal === 3) cv = ant; }
const cols = 11, rows = Math.ceil(n / cols), K = 1, W = cols * w, H = rows * h, out = new Uint8Array(W * H * 4);
for (let i = 0; i < W * H; i++) { out[i * 4] = 90; out[i * 4 + 1] = 90; out[i * 4 + 2] = 110; out[i * 4 + 3] = 255; }
quadros.forEach((q, i) => { const ox = (i % cols) * w, oy = Math.floor(i / cols) * h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (y * w + x) * 4, d = ((oy + y) * W + ox + x) * 4, a = q[s + 3] / 255; for (let c = 0; c < 3; c++) out[d + c] = q[s + c] * a + out[d + c] * (1 - a); } });
fs.writeFileSync(pre + '_folha.png', encodePNG(W, H, out)); fs.writeFileSync(pre + '_quadros.json', JSON.stringify({ w, h, n })); console.log(w, h, n);
