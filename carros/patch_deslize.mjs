// carro_teste.js: o carro anda exatamente na direção do desenho (sem deslizar de lado) e a direção só troca depois de passar bem da fronteira. Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('const dRumo')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
rep("c.rumo = (((c.rumo + 180) % 360) + 360) % 360 - 180; c.dir = ((Math.round(c.rumo / 45) % 8) + 8) % 8;",
"c.rumo = (((c.rumo + 180) % 360) + 360) % 360 - 180;\n    const dRumo = (((c.rumo - ANG[c.dir] + 180) % 360) + 360) % 360 - 180; if (Math.abs(dRumo) > 22.5 + 7) c.dir = ((Math.round(c.rumo / 45) % 8) + 8) % 8;   // só troca de desenho depois de passar 7° da fronteira (sem ficar piscando entre dois)");
rep("const a = c.rumo * Math.PI / 180, m = c.v * dt,", "const a = ANG[c.dir] * Math.PI / 180, m = c.v * dt,");   // anda na direção do desenho: o carro nunca parece deslizar de lado
fs.writeFileSync('carro_teste.js', s);
console.log('ok');
