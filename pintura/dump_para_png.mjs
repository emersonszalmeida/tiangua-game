// lê pintura/_dump.txt (largura,altura,base64 RGBA) e grava PNGs: nativo (transparente) e ampliado 8x
import fs from 'node:fs'; import zlib from 'node:zlib';
const txt = fs.readFileSync('pintura/_dump.txt', 'utf8').trim().replace(/^pre: "/, '').replace(/"$/, ''); const [w, h, b64] = [parseInt(txt.split(',')[0]), parseInt(txt.split(',')[1]), txt.split(',').slice(2).join(',')];
const raw = Buffer.from(b64, 'base64'); if (raw.length !== w * h * 4) throw new Error('tamanho errado ' + raw.length);
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function png(w, h, rgba) { const sl = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) { sl[y * (w * 4 + 1)] = 0; rgba.copy(sl, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); } const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(sl)), chunk('IEND', Buffer.alloc(0))]); }
fs.writeFileSync('pintura/personagem_S_parado.png', png(w, h, raw));
const Z = 8, big = Buffer.alloc(w * Z * h * Z * 4); for (let y = 0; y < h * Z; y++) for (let x = 0; x < w * Z; x++) raw.copy(big, (y * w * Z + x) * 4, (Math.floor(y / Z) * w + Math.floor(x / Z)) * 4, (Math.floor(y / Z) * w + Math.floor(x / Z)) * 4 + 4);
fs.writeFileSync('pintura/personagem_S_parado_x8.png', png(w * Z, h * Z, big));
console.log(w + 'x' + h + ' ok');
