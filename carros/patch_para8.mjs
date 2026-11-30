// carro_teste.js: as direções intermediárias (22,5°) só valem em movimento; parado (ou descendo) o carro trava nas 8 principais. Folhas de entrar/sair têm só 8 linhas. Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('c.lado')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
rep("c.dir = (c.dir + (falta > 0 ? 1 : -1) + 16) % 16;", "c.lado = falta > 0 ? 1 : -1; c.dir = (c.dir + c.lado + 16) % 16;");
rep("    const [sx, sy] = emCasas(META.sair.raiz[0][0]", "    if (!(dx || dy) && c.v < .05 && c.dir % 2) { c.dir = (c.dir + (c.lado || 1) + 16) % 16; c.alvo = c.dir; c.rumo = ANG[c.dir]; }   // parou: trava numa das 8 direções principais\n    const [sx, sy] = emCasas(META.sair.raiz[0][0]");
rep("if (Math.abs(c.v) > 1.2) {", "if (Math.abs(c.v) > 1.2 || c.dir % 2) {");
rep("d * ch, cw, ch,", "Math.round(d * meta.dirs.length / 16) * ch, cw, ch,");
fs.writeFileSync('carro_teste.js', s); console.log('ok');
