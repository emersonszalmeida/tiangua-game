// Lê a imagem do personagem base colada no chat (ampliada 8x, com xadrez de fundo) e devolve o desenho real, 1 pixel por célula.
import fs from 'node:fs';
import { decodePNG } from '../pngdec.mjs'; import { encodePNG } from '../pngenc.mjs';
const [,, arq, saida] = process.argv, im = decodePNG(arq), { w, h, data: d } = im, Z = 8, X0 = 4;   // células começam em x=4 (há meia célula cortada à esquerda), y=0
const px = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
const xadrez = c => (c[0] === c[1] && c[1] === c[2]) && [0xcf, 0xa8].includes(c[0]);
const cols = Math.floor((w - X0) / Z) + 1, rows = Math.ceil(h / Z);
const out = new Uint8Array(cols * rows * 4), pal = {};
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
  const x = c === 0 ? 1 : X0 + (c - 1) * Z + 4, y = Math.min(h - 1, r * Z + 4), p = px(Math.min(w - 1, x), y);
  if (xadrez(p)) continue; const i = (r * cols + c) * 4; out.set([p[0], p[1], p[2], 255], i); const k = '#' + p.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''); pal[k] = (pal[k] || 0) + 1;
}
console.log(cols + 'x' + rows, Object.entries(pal).sort((a, b) => b[1] - a[1]).map(e => e.join(':')).join(' '));
fs.writeFileSync(saida, encodePNG(cols, rows, out));
