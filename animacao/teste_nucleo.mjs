// Teste do núcleo: repouso == sprite original; e monta uma imagem com poses para olhar.  node animacao/teste_nucleo.mjs [saida.png]
import fs from 'node:fs'; import zlib from 'node:zlib'; import { createRequire } from 'node:module';
import { encodePNG } from '../pngenc.mjs';
const A = createRequire(import.meta.url)('./anim_nucleo.js');
function decPNG(buf) {
  let p = 8, w, h, idat = []; while (p < buf.length) { const n = buf.readUInt32BE(p), t = buf.toString('latin1', p + 4, p + 8); if (t === 'IHDR') { w = buf.readUInt32BE(p + 8); h = buf.readUInt32BE(p + 12); } if (t === 'IDAT') idat.push(buf.subarray(p + 8, p + 8 + n)); p += 12 + n; }
  const raw = zlib.inflateSync(Buffer.concat(idat)), bpp = 4, st = w * bpp, out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)]; for (let i = 0; i < st; i++) { const x = raw[y * (st + 1) + 1 + i], a = i >= bpp ? out[y * st + i - bpp] : 0, b = y ? out[(y - 1) * st + i] : 0, c = (i >= bpp && y) ? out[(y - 1) * st + i - bpp] : 0; let v = x; if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += (pa <= pb && pa <= pc) ? a : pb <= pc ? b : c; } out[y * st + i] = v & 255; } }
  return { w, h, d: out };
}
const rig = JSON.parse(fs.readFileSync('animacao/rig_manequim_SW.json', 'utf8')), imgs = {};
for (const p of rig.partes) if (p.img) { imgs[p.id] = decPNG(Buffer.from(p.img.split(',')[1], 'base64')); if (p.sombra) { const b = Buffer.from(p.sombra.v, 'base64'); imgs[p.id].v = new Int8Array(b.buffer, b.byteOffset, b.length); } }
const ref = decPNG(fs.readFileSync('manequim/quadros/parado/SW/0.png'));
const rep = A.renderiza(rig, imgs, {}); const sh = (rig.w - 48) / 2;   // o original é 48x64: compara com ele deslocado let dif = 0, tot = 0;
let dif = 0, tot = 0;
for (let y = 0; y < rig.h; y++) for (let x = 0; x < rig.w; x++) { const i = (y * rig.w + x) * 4, j = (y * ref.w + x - sh) * 4, ok = x - sh >= 0 && x - sh < ref.w, ra = ok ? ref.d[j + 3] : 0; if (ra || rep[i + 3]) tot++; if (ra !== rep[i + 3] || (rep[i + 3] && (ref.d[j] !== rep[i] || ref.d[j + 1] !== rep[i + 1] || ref.d[j + 2] !== rep[i + 2]))) { dif++; if (process.env.DIF) console.log("dif em", x, y, "ref", [ref.d[j], ref.d[j + 1], ref.d[j + 2]], "novo", [rep[i], rep[i + 1], rep[i + 2]]); } }
console.log('repouso x original: pixels diferentes =', dif, 'de', tot);
// poses para olhar
const poses = JSON.parse(process.argv[3] || 'null') || [
  {}, { Ecoxa: { r: -20 }, Dcoxa: { r: 25 }, bracoE: { r: 25 }, bracoD: { r: -25 } },
  { raiz: { dy: 8 }, Ecoxa: { sy: .45 }, Dcoxa: { sy: .45 }, Ecanela: { dy: 0 }, Dcanela: { dy: 0 } },
  { raiz: { r: 80, dx: 6, dy: 14 } }, { raiz: { dy: -6 }, bracoE: { r: -140 }, bracoD: { r: 140 }, Ecoxa: { r: 15 }, Dcoxa: { r: -15 } }];
const Z = 6, G = 2, cw = rig.w * Z + G, W = cw * poses.length, H = rig.h * Z, out = new Uint8Array(W * H * 4);
for (let i = 0; i < W * H; i++) { out[i * 4] = 180; out[i * 4 + 1] = 173; out[i * 4 + 2] = 162; out[i * 4 + 3] = 255; }
poses.forEach((po, k) => { const b = A.renderiza(rig, imgs, po); for (let y = 0; y < rig.h * Z; y++) for (let x = 0; x < rig.w * Z; x++) { const s = (((y / Z) | 0) * rig.w + ((x / Z) | 0)) * 4; if (!b[s + 3]) continue; const d = (y * W + k * cw + x) * 4; out[d] = b[s]; out[d + 1] = b[s + 1]; out[d + 2] = b[s + 2]; } });
fs.writeFileSync(process.argv[2] || 'animacao/_poses.png', encodePNG(W, H, out));
