// Escolhe os instantes de cada quadro das animações de entrar/sair pelo MOVIMENTO (mais quadros onde o corpo se mexe, menos onde está parado).
// uso: node carros/faz_tempos.mjs <entrar.json> <sair.json>   (os json vêm de pintura/fbx_para_clip.mjs)  -> carros/tempos.js
import fs from 'node:fs';
const UNIF = process.argv[4] === 'uniforme';   // quadros igualmente espaçados no clipe inteiro (o que o dono aprovou, com 30 quadros)
const cfg = { entrar: { arq: process.argv[2], a: 0, b: 5.1, n: 40 }, sair: { arq: process.argv[3], a: .6, b: 4.8, n: 36 } };
if (UNIF) { cfg.entrar = { ...cfg.entrar, a: 0, b: 164 / 30 - 1 / 30, n: 30 }; cfg.sair = { ...cfg.sair, a: 0, b: 174 / 30 - 1 / 30, n: 30 }; }
const out = {};
for (const [nome, c] of Object.entries(cfg)) {
  const j = JSON.parse(fs.readFileSync(c.arq, 'utf8')), f = j.frames, ks = Object.keys(f[0]), i0 = Math.round(c.a * 30), i1 = Math.round(c.b * 30);
  const cum = [0]; for (let i = i0 + 1; i <= i1; i++) { let m = 0; for (const k of ks) { const p = f[i][k], q = f[i - 1][k]; m += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); } cum.push(cum[cum.length - 1] + m + .02); }   // +.02: nem o trecho parado some de vez
  const tot = cum[cum.length - 1], t = [];
  if (UNIF) { for (let s = 0; s < c.n; s++) t.push(+(c.a + (c.b - c.a) * s / (c.n - 1)).toFixed(4)); out[nome] = t; console.log(nome, 'uniforme n=' + c.n); continue; }
  for (let s = 0; s < c.n; s++) { const alvo = tot * s / (c.n - 1); let i = 0; while (i < cum.length - 1 && cum[i + 1] < alvo) i++; const u = cum[i + 1] > cum[i] ? (alvo - cum[i]) / (cum[i + 1] - cum[i]) : 0; t.push(+((i0 + i + Math.min(1, u)) / 30).toFixed(4)); }
  out[nome] = t; console.log(nome, 'n=' + c.n, 'intervalo máx ' + Math.max(...t.slice(1).map((v, k) => v - t[k])).toFixed(2) + ' s, mín ' + Math.min(...t.slice(1).map((v, k) => v - t[k])).toFixed(2) + ' s');
}
fs.writeFileSync('carros/tempos.js', '// GERADO por carros/faz_tempos.mjs\nconst TEMPOS = ' + JSON.stringify(out) + ';\n');
