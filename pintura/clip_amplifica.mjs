// uso: node pintura/clip_amplifica.mjs <clip.json> <NOME_CONST> <saida.js> [fator]  -> multiplica o desvio de cada junta em relação ao 1º quadro (animação muito sutil)
import fs from 'node:fs';
const [arq, nome, saida, fat = '4'] = process.argv.slice(2), k = +fat, d = JSON.parse(fs.readFileSync(arq, 'utf8'));
const slerp = (a, b, t) => { let d0 = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d0 < 0) { s = -1; d0 = -d0; } const th = Math.acos(Math.min(1, d0)); if (th < 1e-6) return b; const w0 = Math.sin((1 - t) * th) / Math.sin(th), w1 = Math.sin(t * th) / Math.sin(th) * s; const o = [0, 1, 2, 3].map(i => a[i] * w0 + b[i] * w1), n = Math.hypot(...o); return o.map(v => +(v / n).toFixed(5)); };
d.frames = d.frames.map(f => { const o = {}; for (const j in f) o[j] = f[j].map((v, i) => +(d.frames[0][j][i] + (v - d.frames[0][j][i]) * k).toFixed(4)); return o; });
d.q = d.q.map(f => { const o = {}; for (const j in f) o[j] = slerp(d.q[0][j], f[j], k); return o; });
fs.writeFileSync(saida, '// Movimento do Mixamo "Idle" (30 fps, ' + d.n + ' quadros, em ciclo), com o movimento multiplicado por ' + k + ' (o original é quase imperceptível em pixel art).\nconst ' + nome + ' = ' + JSON.stringify(d) + ';\n');
console.log('ok x' + k);
