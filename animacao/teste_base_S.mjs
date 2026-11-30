// Confere: o esqueleto do personagem base, na pose de repouso, tem que dar o desenho original (0 pixels diferentes).
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { decodePNG } from '../pngdec.mjs';
const A = createRequire(import.meta.url)('./anim_nucleo.js'), rig = JSON.parse(fs.readFileSync('animacao/rig_base_S.json', 'utf8')), imgs = {};
for (const p of rig.partes) if (p.img) { const f = decodePNG('animacao/pecas_base_S/' + p.id + '.png'); imgs[p.id] = { w: f.w, h: f.h, d: f.data }; }
const buf = A.renderiza(rig, imgs, {}), o = decodePNG('personagem_base/base_S.png'); let dif = 0;
for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const i = (y * o.w + x) * 4, X = x + 20, Y = y + 5, j = (Y * rig.w + X) * 4; const a = o.data[i + 3] ? [...o.data.slice(i, i + 3)] : null, b = buf[j + 3] ? [...buf.slice(j, j + 3)] : null; if (JSON.stringify(a) !== JSON.stringify(b)) { dif++; if (dif < 10) console.log('dif', x, y, a, b); } }
console.log('pixels diferentes:', dif);
