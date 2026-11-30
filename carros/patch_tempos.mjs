// gera_entrar.html passa a usar os instantes de tempos.js e a gravar a posição do personagem (raiz) por quadro; salva_entrar.mjs grava a raiz no json. Uma vez.
import fs from 'node:fs';
let h = fs.readFileSync('carros/gera_entrar.html', 'utf8');
if (h.includes('TEMPOS')) { console.log('já aplicado'); process.exit(0); }
const rep = (a, b) => { if (!h.includes(a)) throw new Error('falta: ' + a.slice(0, 60)); h = h.replace(a, () => b); };
rep('<script src="dados_carro.js"></script>', '<script src="dados_carro.js"></script><script src="tempos.js"></script>');
const i0 = h.indexOf("for (const [nome, cfg] of Object.entries(ANIMS)) {"), i1 = h.indexOf("const q = []; for (const d of SODIRS)");
if (i0 < 0 || i1 < 0) throw new Error('bloco não achado');
h = h.slice(0, i0) + `for (const nome of Object.keys(ANIMS)) { if (SO && SO !== nome) continue;
    const t = TEMPOS[nome], n = t.length, ms = [], raiz = t.map(tt => E.raiz(nome, tt).map(v => +v.toFixed(4))); for (let i = 0; i < n; i++) ms.push(i < n - 1 ? Math.round((t[i + 1] - t[i]) * 1000) : 700);
    ` + h.slice(i1);
rep("res.anims[nome] = { frames: n, ms,", "res.anims[nome] = { frames: n, ms, raiz,");
fs.writeFileSync('carros/gera_entrar.html', h);
let s = fs.readFileSync('carros/salva_entrar.mjs', 'utf8');
s = s.replace("frames: a.frames, ms: a.ms,", "frames: a.frames, ms: a.ms, raiz: a.raiz,");
fs.writeFileSync('carros/salva_entrar.mjs', s);
console.log('ok');
