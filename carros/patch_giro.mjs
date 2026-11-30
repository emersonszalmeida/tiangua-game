// carro_teste.js: A/D giram o carro na hora, um passo de 45° por toque (repete se segurar), como o personagem muda de direção. Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('REPETE_MS')) { console.log('já aplicado'); process.exit(0); }
const i0 = s.indexOf("    const giro = (e ? 1 : 0) - (d ? 1 : 0);"), i1 = s.indexOf("    const a = ANG[c.dir]");
if (i0 < 0 || i1 < 0) throw new Error('bloco não achado');
s = s.slice(0, i0) + `    const giro = (e ? 1 : 0) - (d ? 1 : 0), agora = performance.now();   // A: esquerda (+45°), D: direita (-45°); em ré inverte
    if (giro && Math.abs(c.v) > .3 && (giro !== c.giroAnt || agora - c.tGiro > REPETE_MS)) { c.dir = ((c.dir + giro * Math.sign(c.v)) % 8 + 8) % 8; c.rumo = ANG[c.dir]; c.tGiro = agora; }   // gira na hora do toque; segurando, repete a cada REPETE_MS
    c.giroAnt = giro;
` + s.slice(i1);
s = s.replace("const VMAX = 12,", "const REPETE_MS = 260, VMAX = 12,");
s = s.replace("const c = { v: 0,", "const c = { giroAnt: 0, tGiro: 0, v: 0,");
fs.writeFileSync('carro_teste.js', s);
console.log('ok');
