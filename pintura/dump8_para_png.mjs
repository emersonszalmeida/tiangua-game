// lê pintura/_dump8.txt e grava, para cada direção, o PNG nativo (88x88) e o ampliado 8x em pintura/
import fs from 'node:fs'; import zlib from 'node:zlib';
let txt = fs.readFileSync('pintura/_dump8.txt', 'utf8').trim().replace(/^pre: /, ''); const j = JSON.parse(JSON.parse(txt)); const { w, h, d } = j;
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, dd) => { const l = Buffer.alloc(4); l.writeUInt32BE(dd.length); const td = Buffer.concat([Buffer.from(t), dd]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function png(w, h, rgba) { const sl = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) { sl[y * (w * 4 + 1)] = 0; rgba.copy(sl, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); } const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(sl)), chunk('IEND', Buffer.alloc(0))]); }
fs.mkdirSync('pintura/para_pintar', { recursive: true }); const Z = 8;
for (const [n, b64] of Object.entries(d)) { const raw = Buffer.from(b64, 'base64'); if (raw.length !== w * h * 4) throw new Error('tam ' + n);
  fs.writeFileSync(`pintura/para_pintar/${n}_parado.png`, png(w, h, raw));
  const big = Buffer.alloc(w * Z * h * Z * 4); for (let y = 0; y < h * Z; y++) for (let x = 0; x < w * Z; x++) { const s = (Math.floor(y / Z) * w + Math.floor(x / Z)) * 4; raw.copy(big, (y * w * Z + x) * 4, s, s + 4); }
  fs.writeFileSync(`pintura/para_pintar/${n}_parado_x8.png`, png(w * Z, h * Z, big)); }
console.log('ok', Object.keys(d).join(' '));
