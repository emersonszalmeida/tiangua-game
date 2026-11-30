// decodificador mínimo de PNG (8 bits, cor tipo 2/6/3, sem entrelaçamento) -> {w,h,rgba}
import fs from 'node:fs'; import zlib from 'node:zlib';
export function lePng(arq) {
  const b = fs.readFileSync(arq); let p = 8, w, h, ct, bd, idat = [], pal = null, trns = null;
  while (p < b.length) { const l = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + l); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; if (d[12]) throw new Error('entrelaçado'); } else if (t === 'IDAT') idat.push(d); else if (t === 'PLTE') pal = d; else if (t === 'tRNS') trns = d; p += 12 + l; }
  if (bd !== 8) throw new Error('bits ' + bd); const bpp = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ct], raw = zlib.inflateSync(Buffer.concat(idat)), st = w * bpp, out = Buffer.alloc(st * h);
  for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)], r = raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1)); for (let x = 0; x < st; x++) { const a = x >= bpp ? out[y * st + x - bpp] : 0, u = y ? out[(y - 1) * st + x] : 0, c = (x >= bpp && y) ? out[(y - 1) * st + x - bpp] : 0; let v = r[x]; if (f === 1) v += a; else if (f === 2) v += u; else if (f === 3) v += (a + u) >> 1; else if (f === 4) { const pp = a + u - c, pa = Math.abs(pp - a), pb = Math.abs(pp - u), pc = Math.abs(pp - c); v += (pa <= pb && pa <= pc) ? a : pb <= pc ? u : c; } out[y * st + x] = v & 255; } }
  const rgba = Buffer.alloc(w * h * 4); for (let i = 0; i < w * h; i++) { if (ct === 6) out.copy(rgba, i * 4, i * 4, i * 4 + 4); else if (ct === 2) { rgba[i * 4] = out[i * 3]; rgba[i * 4 + 1] = out[i * 3 + 1]; rgba[i * 4 + 2] = out[i * 3 + 2]; rgba[i * 4 + 3] = 255; } else if (ct === 3) { const k = out[i]; rgba[i * 4] = pal[k * 3]; rgba[i * 4 + 1] = pal[k * 3 + 1]; rgba[i * 4 + 2] = pal[k * 3 + 2]; rgba[i * 4 + 3] = trns && k < trns.length ? trns[k] : 255; } else throw new Error('tipo ' + ct); }
  return { w, h, rgba };
}
