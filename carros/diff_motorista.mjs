// compara duas folhas (mesma célula) em uma linha/quadro e imprime onde diferem (mapa 4x)
import fs from 'node:fs'; import zlib from 'node:zlib';
function dec(f) { const b = fs.readFileSync(f); let p = 8, W, H, ct, idat = []; while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('ascii', p + 4, p + 8); if (t === 'IHDR') { W = b.readUInt32BE(p + 8); H = b.readUInt32BE(p + 12); ct = b[p + 17]; } if (t === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + n)); p += 12 + n; }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), st = W * bpp, px = Buffer.alloc(H * st);
  for (let y = 0; y < H; y++) { const f = raw[y * (st + 1)]; for (let x = 0; x < st; x++) { const v = raw[y * (st + 1) + 1 + x], a = x >= bpp ? px[y * st + x - bpp] : 0, u = y ? px[(y - 1) * st + x] : 0, c = x >= bpp && y ? px[(y - 1) * st + x - bpp] : 0; px[y * st + x] = (v + (f === 0 ? 0 : f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : (() => { const pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c); return pa <= pb && pa <= pc ? a : pb <= pc ? u : c; })())) & 255; } }
  return { W, H, bpp, px }; }
const [fa, ra, qa, fb, rb, qb, cw, ch] = process.argv.slice(2); const A = dec(fa), B = dec(fb), CW = +cw, CH = +ch; const rows = [];
for (let gy = 0; gy < Math.ceil(CH / 4); gy++) { let s = ''; for (let gx = 0; gx < Math.ceil(CW / 4); gx++) { let n = 0; for (let y = gy * 4; y < gy * 4 + 4 && y < CH; y++) for (let x = gx * 4; x < gx * 4 + 4 && x < CW; x++) { const i = ((+ra * CH + y) * A.W + +qa * CW + x) * A.bpp, j = ((+rb * CH + y) * B.W + +qb * CW + x) * B.bpp; for (let k = 0; k < A.bpp; k++) if (A.px[i + k] !== B.px[j + k]) { n++; break; } } s += n ? (n > 7 ? '#' : '+') : '.'; } rows.push(s); }
console.log(rows.join('\n'));
