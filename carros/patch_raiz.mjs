// faz_sprites.mjs: E.raiz(p, t) devolve onde o personagem está (metros, quadro do carro) em cada instante do clipe de entrar/sair (para a câmera acompanhar). Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('faz_sprites.mjs', 'utf8');
if (s.includes('function raizCarro')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
rep("function posCarro(ang, p, t) {", `function raizCarro(p, t) {
  const ent = p === 'entrar', [c] = CL[p], f = Math.min(c.frames.length - 1, t * c.fps), h = _hips(c, f), h0 = c.frames[0].quadril, hf = c.frames[c.frames.length - 1].quadril, dx = h[0] - h0[0], dz = h[2] - h0[2];
  const dc = ent ? [-dz, dx] : [dx, dz], fim = ent ? [-(hf[2] - h0[2]), hf[0] - h0[0]] : [0, 0];
  return [CFG.ax - fim[0] + dc[0], CFG.az - fim[1] + dc[1]];
}
function posCarro(ang, p, t) {`);
rep("window.E = { CFG,", "window.E = { raiz: raizCarro, CFG,");
fs.writeFileSync('faz_sprites.mjs', s);
console.log('ok');
