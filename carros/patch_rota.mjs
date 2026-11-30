// carro_teste.js: o personagem contorna o carro até a porta e a animação de andar toca de verdade (uma vez).
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('function rotaAteAPorta')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
// 1) funções de rota
rep("  function poe() {", `  // casas (relativas ao centro do carro) -> metros no quadro do carro (inverso de emCasas)
  function emMetros(ox, oy) { const sx = (ox - oy) * 64, sy = (ox + oy) * 32, xw = sx / PPM, zw = sy / (PPM * .5), a = ANG[c.dir] * Math.PI / 180; return [xw * Math.cos(a) - zw * Math.sin(a), xw * Math.sin(a) + zw * Math.cos(a)]; }
  // caixa do carro (com folga) que o personagem não atravessa
  const CX = 1.17 + .65, CZ = 2.75 + .65, dentro = (x, z) => Math.abs(x) < CX - .01 && Math.abs(z) < CZ - .01;
  const livre = (a, b) => { for (let i = 0; i <= 40; i++) { const u = i / 40; if (dentro(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)) return false; } return true; };
  const comp = ps => ps.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - ps[i][0], p[1] - ps[i][1]), 0);
  function rotaAteAPorta(de, para) {   // pontos (metros, quadro do carro) para contornar o carro; usa 1 ou 2 cantos da caixa
    if (livre(de, para)) return [para];
    const cantos = [[CX, CZ], [CX, -CZ], [-CX, -CZ], [-CX, CZ]].map(p => [p[0] * 1.001, p[1] * 1.001]); let melhor = null;
    for (const a of cantos) { const r1 = [de, a, para]; if (livre(de, a) && livre(a, para) && (!melhor || comp(r1) < comp(melhor))) melhor = r1;
      for (const b of cantos) { if (a === b) continue; const r2 = [de, a, b, para]; if (livre(de, a) && livre(a, b) && livre(b, para) && (!melhor || comp(r2) < comp(melhor))) melhor = r2; } }
    return (melhor || [de, para]).slice(1);
  }
  function poe() {`);
// 2) estado "indo" com rota e animação
const i0 = s.indexOf("    if (c.estado === 'indo') {\n      const dt"), i1 = s.indexOf("    if (c.estado === 'entrando' && now");
if (i0 < 0 || i1 < 0) throw new Error('bloco indo não achado');
s = s.slice(0, i0) + `    if (c.estado === 'indo') {
      const dt = Math.min(.05, (now - c.ult) / 1000); c.ult = now;
      const alvoM = c.rota[0], [ox, oy] = emCasas(alvoM[0], alvoM[1]), tx = c.x + ox, ty = c.y + oy, dx = tx - hx, dy = ty - hy, d = Math.hypot(dx, dy), ultimo = c.rota.length === 1;
      if (d < .06) { if (!ultimo) c.rota.shift(); else { hx = tx; hy = ty; c.estado = 'entrando'; c.t0 = now; api.escondido = true; } }
      else if (now - c.ini > 15000) { c.estado = 'parado'; aviso('Não consegui chegar até a porta'); }
      else {
        const sdx = ((tx - ty) - (hx - hy)) * 64, sdy = ((tx + ty) - (hx + hy)) * 32, k = Math.round(Math.atan2(sdy * 2, sdx) / (Math.PI / 4)), [kx, ky] = VET[['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][((k % 8) + 8) % 8]];
        const v = Math.min(d, VEL * dt); hx += dx / d * v; hy += dy / d * v; c.interno = true; PERS.step(P, kx, ky, false, now); c.interno = false;
      }
    }
` + s.slice(i1);
// 3) ao começar a ir, calcula a rota
rep("c.estado = 'indo'; c.ini = now; c.ult = now;", "c.estado = 'indo'; c.ini = now; c.ult = now; c.rota = rotaAteAPorta(emMetros(hx - c.x, hy - c.y), [AX - ENTRA_FIM[0], AZ - ENTRA_FIM[1]]);");
// 4) o passo automático não é desfeito pelo passo do jogo (ele chama step(0,0) todo quadro e zerava a animação de andar)
rep("  const desenha0 = PERS.draw, preso0 = PERS.preso;", "  const desenha0 = PERS.draw, preso0 = PERS.preso, step0 = PERS.step;\n  PERS.step = function (Pp, dx, dy, run, ts) { if (Pp === P && c.estado === 'indo' && !c.interno) { Pp.ts = ts; return; } return step0(Pp, dx, dy, run, ts); };");
fs.writeFileSync('carro_teste.js', s);
console.log('ok');
