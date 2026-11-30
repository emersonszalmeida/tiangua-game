// carro_teste.js: a posição do jogador (e a câmera) acompanha o personagem durante entrar/sair, usando META.<anim>.raiz; sem salto no fim. Uma vez.
import fs from 'node:fs';
let s = fs.readFileSync('carro_teste.js', 'utf8');
if (s.includes('function segue')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b, todos) => { if (!s.includes(a)) throw new Error('falta: ' + a.slice(0, 60)); s = todos ? s.split(a).join(b) : s.replace(a, () => b); };
// onde o clipe de entrar começa = primeira posição gravada
rep("[AX - ENTRA_FIM[0], AZ - ENTRA_FIM[1]]", "META.entrar.raiz[0]", true);
// segue o personagem
rep("  function poe() {", `  // posição do personagem (metros no quadro do carro) no instante t (ms já aceleradas) do clipe: interpola entre os quadros
  function segue(nome, t) { const m = META[nome], ms = m.ms; let k = 0, acc = 0; for (; k < ms.length - 1; k++) { if (t < acc + ms[k]) break; acc += ms[k]; } const u = k >= ms.length - 1 ? 0 : Math.max(0, Math.min(1, (t - acc) / ms[k])), a = m.raiz[k], b = m.raiz[Math.min(ms.length - 1, k + 1)];
    const [ox, oy] = emCasas(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); hx = c.x + ox; hy = c.y + oy; }
  function viraNoFim() { const r = META.sair.raiz, a = r[r.length - 1], b = r[Math.max(0, r.length - 4)], dx = a[0] - b[0], dz = a[1] - b[1], ang = ANG[c.dir] * Math.PI / 180, xw = dx * Math.cos(ang) + dz * Math.sin(ang), zw = -dx * Math.sin(ang) + dz * Math.cos(ang), k = Math.round(Math.atan2(zw, xw) / (Math.PI / 4)); P.dir = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][((k % 8) + 8) % 8]; }
  function poe() {`);
// durante entrando/saindo a câmera acompanha
rep("    const nome = c.estado === 'indo'", "    if (c.estado === 'entrando') segue('entrar', (now - c.t0) * ACEL); if (c.estado === 'saindo') segue('sair', (now - c.t0) * ACEL);\n    const nome = c.estado === 'indo'");
// fim da saída: onde o clipe termina (sem salto)
rep("const [ox, oy] = emCasas(AX + SAI_FIM[0], AZ + SAI_FIM[1]); hx = c.x + ox; hy = c.y + oy; c.estado = 'parado';", "segue('sair', 1e9); viraNoFim(); c.estado = 'parado';");
fs.writeFileSync('carro_teste.js', s);
console.log('ok');
