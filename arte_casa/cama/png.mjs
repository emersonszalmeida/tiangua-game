// leitor (o do projeto) + gravador de PNG, e recorte ampliado para conferência
import fs from 'node:fs'; import zlib from 'node:zlib';
export const { lePng } = await import('../../pintura/le_png.mjs');
const TAB = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = TAB[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const bloco = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
export function png(w, h, rgba) {
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  const cru = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(cru, y * (w * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', ih), bloco('IDAT', zlib.deflateSync(cru, { level: 9 })), bloco('IEND', Buffer.alloc(0))]);
}
// amplia (vizinho mais próximo) o recorte [x0, y0, w, h] e grava; linhas de grade a cada 'grade' pixels da origem
export function recorte(img, x0, y0, w, h, k, saida, grade = 0) {
  const W = w * k, H = h * k, out = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = x0 + Math.floor(x / k), sy = y0 + Math.floor(y / k), i = (sy * img.w + sx) * 4, o = (y * W + x) * 4;
    if (sx < 0 || sy < 0 || sx >= img.w || sy >= img.h) continue; img.rgba.copy(out, o, i, i + 4);
    if (grade && ((x % k === 0 && sx % grade === 0) || (y % k === 0 && sy % grade === 0))) { out[o] = 255; out[o + 1] = 0; out[o + 2] = 255; out[o + 3] = 255; } }
  fs.writeFileSync(saida, png(W, H, out));
}
