// carro_teste.js: C coloca o carro no lugar livre mais próximo do ponto à frente (não dentro de parede/árvore). Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('procuraLivre')) { console.log('já aplicado'); process.exit(0); }
const a = "c.x = hx + (sx / 64 + sy / 32) / 2 * 110; c.y = hy + (sy / 32 - sx / 64) / 2 * 110; c.on = true; c.estado = 'parado';";
if (!s.includes(a)) throw new Error('falta poe');
s = s.replace(a, () => "const px = hx + (sx / 64 + sy / 32) / 2 * 110, py = hy + (sy / 32 - sx / 64) / 2 * 110, ang = ANG[c.dir] * Math.PI / 180;\n    const procuraLivre = () => { let melhor = null, md = 1e9; for (let ox = -7; ox <= 7; ox += .5) for (let oy = -7; oy <= 7; oy += .5) { const d = ox * ox + oy * oy; if (d < md && carroLivre(px + ox, py + oy, ang)) { md = d; melhor = [px + ox, py + oy]; } } return melhor || [px, py]; };\n    [c.x, c.y] = procuraLivre(); c.on = true; c.estado = 'parado';");
fs.writeFileSync('carro_teste.js', s);
console.log('ok');
