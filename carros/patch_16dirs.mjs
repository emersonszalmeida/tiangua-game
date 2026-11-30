// gera_carro.html e gera_entrar.html: 16 direções (passos de 22,5°) em vez de 8. Uma vez.
import fs from 'node:fs';
const N16 = "['S', 'SSE', 'SE', 'ESE', 'E', 'ENE', 'NE', 'NNE', 'N', 'NNW', 'NW', 'WNW', 'W', 'WSW', 'SW', 'SSW']";
let a = fs.readFileSync('carros/gera_carro.html', 'utf8');
if (a.includes('SSE')) { console.log('já aplicado'); process.exit(0); }
const rep = (s, x, y) => { if (!s.includes(x)) throw new Error('falta ' + x.slice(0, 50)); return s.replace(x, () => y); };
a = rep(a, "DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'], ANG = [0, 45, 90, 135, 180, -135, -90, -45];", "DIRS = " + N16 + ", ANG = DIRS.map((_, i) => i * 22.5);");
a = rep(a, "for (let r = 0; r < 8; r++)", "for (let r = 0; r < 16; r++)"); a = rep(a, "ch * 8;", "ch * 16;");
fs.writeFileSync('carros/gera_carro.html', a);
let e = fs.readFileSync('carros/gera_entrar.html', 'utf8');
e = rep(e, "DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'], ANGD = { S: 0, SE: 45, E: 90, NE: 135, N: 180, NW: -135, W: -90, SW: -45 };", "DIRS = " + N16 + ", ANGD = Object.fromEntries(DIRS.map((d, i) => [d, i * 22.5]));");
fs.writeFileSync('carros/gera_entrar.html', e); console.log('ok');
