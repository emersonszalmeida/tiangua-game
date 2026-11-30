// folha.mjs monta  : junta as 8 direções em UMA folha (4 colunas x 2 linhas: S SE E NE / N NW W SW)  -> pintura/FOLHA_para_pintar.png (352x176) e _x8.png (2816x1408)
// folha.mjs separa <folha.png> : separa a folha pintada (tamanho nativo ou ampliado) em pintura/pintado_<DIR>.png, só das direções que mudaram em relação ao original
import fs from 'node:fs'; import zlib from 'node:zlib'; import { lePng } from './le_png.mjs';
const NOMES = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'], W = 88, H = 88, COLS = 4, ROWS = 2;
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const png = (w, h, rgba) => { const sl = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) { sl[y * (w * 4 + 1)] = 0; rgba.copy(sl, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); } const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(sl)), chunk('IEND', Buffer.alloc(0))]); };
const cmd = process.argv[2];
if (cmd === 'monta') {
  const fw = W * COLS, fh = H * ROWS, f = Buffer.alloc(fw * fh * 4);
  NOMES.forEach((n, i) => { const { rgba } = lePng(`pintura/para_pintar/${n}_parado.png`), cx = (i % COLS) * W, cy = Math.floor(i / COLS) * H; for (let y = 0; y < H; y++) rgba.copy(f, ((cy + y) * fw + cx) * 4, y * W * 4, (y + 1) * W * 4); });
  fs.writeFileSync('pintura/FOLHA_para_pintar.png', png(fw, fh, f)); fs.writeFileSync('pintura/FOLHA_original.png', png(fw, fh, f));
  const Z = 8, big = Buffer.alloc(fw * Z * fh * Z * 4); for (let y = 0; y < fh * Z; y++) for (let x = 0; x < fw * Z; x++) { const s = (Math.floor(y / Z) * fw + Math.floor(x / Z)) * 4; f.copy(big, (y * fw * Z + x) * 4, s, s + 4); }
  fs.writeFileSync('pintura/FOLHA_para_pintar_x8.png', png(fw * Z, fh * Z, big)); console.log('folha ' + fw + 'x' + fh + ' (e x8) gerada');
} else if (cmd === 'separa') {
  const { w, h, rgba } = lePng(process.argv[3]), fw = W * COLS, fh = H * ROWS, Z = w / fw; if (!Number.isInteger(Z) || h !== fh * Z) throw new Error('tamanho ' + w + 'x' + h + ' não bate (esperado ' + fw + 'x' + fh + ' ou múltiplo inteiro)');
  const orig = lePng('pintura/FOLHA_original.png').rgba; let mudou = [];
  NOMES.forEach((n, i) => { const cx = (i % COLS) * W, cy = Math.floor(i / COLS) * H, cel = Buffer.alloc(W * H * 4); let dif = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((((cy + y) * Z + (Z >> 1)) * w) + (cx + x) * Z + (Z >> 1)) * 4, o = ((cy + y) * fw + cx + x) * 4; rgba.copy(cel, (y * W + x) * 4, s, s + 4); for (let k = 0; k < 4; k++) if (rgba[s + k] !== orig[o + k]) { dif++; break; } }
    if (dif) { fs.writeFileSync(`pintura/pintado_${n}.png`, png(W, H, cel)); mudou.push(n + ' (' + dif + ' px)'); } });
  console.log('direções com pintura: ' + (mudou.join(', ') || 'nenhuma'));
}
