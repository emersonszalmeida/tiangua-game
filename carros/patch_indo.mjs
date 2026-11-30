// Aplica em carro_teste.js: o personagem anda até a porta antes de entrar (uma vez).
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('LONGE_MAX')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
rep("// E perto do carro = entra (animação do Mixamo, lado do motorista); E de novo = sai.", "// E perto do carro (até LONGE_MAX casas) = o personagem ANDA até a porta do motorista e então entra (animação do Mixamo); E de novo = sai. E durante a caminhada cancela.");
rep("const c = { on: false,", "const LONGE_MAX = 7, VEL = 1.2;   // casas; casas por segundo (mesma velocidade de andar do jogo)\n  const c = { ult: 0, ini: 0, on: false,");
rep(`        if (Math.hypot(hx - c.x, hy - c.y) > 3.2) { aviso('Chegue mais perto do carro'); return; }
        const [ox, oy] = emCasas(AX - ENTRA_FIM[0], AZ - ENTRA_FIM[1]); hx = c.x + ox; hy = c.y + oy;   // começa onde o clipe começa, do lado do motorista
        c.estado = 'entrando'; c.t0 = now; api.escondido = true;
      } else if`, `        if (Math.hypot(hx - c.x, hy - c.y) > LONGE_MAX) { aviso('Chegue mais perto do carro'); return; }
        c.estado = 'indo'; c.ini = now; c.ult = now;   // anda até onde o clipe começa, do lado do motorista
      } else if (c.estado === 'indo') { c.estado = 'parado'; PERS.step(P, 0, 0, false, now); }
      else if`);
rep("    if (c.estado === 'entrando' && now", `    if (c.estado === 'indo') {
      const dt = Math.min(.05, (now - c.ult) / 1000); c.ult = now;
      const [ox, oy] = emCasas(AX - ENTRA_FIM[0], AZ - ENTRA_FIM[1]), tx = c.x + ox, ty = c.y + oy, dx = tx - hx, dy = ty - hy, d = Math.hypot(dx, dy);
      if (d < .06 || now - c.ini > 12000) { if (d < .3) { hx = tx; hy = ty; c.estado = 'entrando'; c.t0 = now; api.escondido = true; } else { c.estado = 'parado'; aviso('Não consegui chegar até a porta'); } }
      else {
        const sdx = ((tx - ty) - (hx - hy)) * 64, sdy = ((tx + ty) - (hx + hy)) * 32, k = Math.round(Math.atan2(sdy * 2, sdx) / (Math.PI / 4)), [kx, ky] = VET[['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][((k % 8) + 8) % 8]];
        const v = Math.min(d, VEL * dt); hx += dx / d * v; hy += dy / d * v; PERS.step(P, kx, ky, false, now);
      }
    }
    if (c.estado === 'entrando' && now`);
rep("const nome = c.estado === 'entrando'", "const nome = c.estado === 'indo' ? 'parado' : c.estado === 'entrando'");
rep("const q = c.estado === 'parado' ? 0 :", "const q = c.estado === 'parado' || c.estado === 'indo' ? 0 :");
fs.writeFileSync('carro_teste.js', s);
console.log('ok');
