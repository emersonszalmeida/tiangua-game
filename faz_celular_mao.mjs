// MÃO COM O CELULAR (arte que o dono gerou no Gemini e escolheu, 2026-12-01): arte_casa/celular/gemini_mao_original.png
// 1) volta para a grade real de pixels (3,235 pontos da imagem = 1 pixel do desenho); 2) recorta a mão e o aparelho pelo contorno (o fundo era o jogo escurecido);
// 3) grava mundo_mapa_celular_mao.js. A tela do aparelho é desenhada pelo jogo por cima. Uso: node faz_celular_mao.mjs
import fs from 'node:fs';
const { lePng, png } = await import('./arte_casa/cama/png.mjs');
const a = lePng('arte_casa/celular/gemini_mao_original.png'), P = 3.235; const L = (x, y) => { const i = (y * a.w + x) * 4; return a.rgba[i] * .3 + a.rgba[i + 1] * .59 + a.rgba[i + 2] * .11; };
function fases(eixo) { const n = eixo === 'x' ? a.w : a.h, G = new Float64Array(n);
  const [x0, y0, x1, y1] = [430, 30, 1050, 766];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const d = eixo === 'x' ? Math.abs(L(x + 1, y) - L(x, y)) : Math.abs(L(x, y + 1) - L(x, y)); if (d > 14) G[(eixo === 'x' ? x : y) + 1] += d; }
  const pts = []; for (let c = 0; c <= n; c += 24) { let C = 0, S = 0, T = 0; for (let i = Math.max(0, c - 80); i < Math.min(n, c + 80); i++) { const f = 2 * Math.PI * i / P; C += G[i] * Math.cos(f); S += G[i] * Math.sin(f); T += G[i]; } pts.push([c, Math.atan2(S, C) / (2 * Math.PI) * P, T ? Math.hypot(C, S) / T : 0]); }
  // desenrola a fase e ignora janelas sem força (usa a vizinha)
  let ant = null; for (const p of pts) { if (p[2] < .25) { p[1] = null; continue; } if (ant !== null) { while (p[1] - ant > P / 2) p[1] -= P; while (ant - p[1] > P / 2) p[1] += P; } ant = p[1]; }
  const bons = pts.filter(p => p[1] !== null); return v => { if (v <= bons[0][0]) return bons[0][1]; for (let i = 1; i < bons.length; i++) if (v <= bons[i][0]) { const [c0, f0] = bons[i - 1], [c1, f1] = bons[i]; return f0 + (f1 - f0) * (v - c0) / (c1 - c0); } return bons[bons.length - 1][1]; }; }
function linhas(eixo) { const f = fases(eixo), n = eixo === 'x' ? a.w : a.h, l = []; let b = f(0); while (b > 0) b -= P; l.push(b);
  while (b < n) { let prox = b + P; const alvo = f(prox); let d = (alvo - prox) % P; if (d > P / 2) d -= P; if (d < -P / 2) d += P; prox += Math.max(-.35, Math.min(.35, d)); l.push(prox); b = prox; } return l; }
const X = linhas('x'), Y = linhas('y'), W = X.length - 1, H = Y.length - 1, out = Buffer.alloc(W * H * 4);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2, amostras = [];
  for (const dy of [-.7, 0, .7]) for (const dx of [-.7, 0, .7]) { const x = Math.max(0, Math.min(a.w - 1, Math.floor(cx + dx))), y = Math.max(0, Math.min(a.h - 1, Math.floor(cy + dy))), k = (y * a.w + x) * 4; amostras.push([a.rgba[k], a.rgba[k + 1], a.rgba[k + 2]]); }
  amostras.sort((p, q) => (p[0] + p[1] + p[2]) - (q[0] + q[1] + q[2])); const m = amostras[4]; out.set([m[0], m[1], m[2], 255], (j * W + i) * 4); }
fs.writeFileSync('arte_casa/celular/gemini_mao_pixel.png', png(W, H, out)); 
// ---- recorte (coordenadas na grade real) ----
const arte = { w: W, rgba: out }, X0 = 135, Y0 = 8, CW = 193, CH = 231;
const dentro = (pts, x, y) => { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d; } return d; };
// forma dada pelos pixels do contorno: vale o pixel de dentro do polígono ou em cima das linhas dele
const forma = pts => { const s = new Set(); for (let i = 0; i < pts.length; i++) { const [a1, b1] = pts[i], [a2, b2] = pts[(i + 1) % pts.length], n = Math.max(Math.abs(a2 - a1), Math.abs(b2 - b1), 1); for (let k = 0; k <= n; k++) s.add(Math.round(a1 + (a2 - a1) * k / n) + ',' + Math.round(b1 + (b2 - b1) * k / n)); } return (x, y) => s.has(x + ',' + y) || dentro(pts, x, y); };
// aparelho: de cada linha, da borda esquerda à direita (cantos em degraus), mais os botões laterais
const ESQ = { 12: 162, 13: 160, 14: 159, 15: 158, 16: 157, 17: 156, 18: 155, 19: 154, 20: 154, 208: 153, 209: 154, 210: 154, 211: 155, 212: 156, 213: 157, 214: 159, 215: 161 };
const aparelho = (x, y) => { if (y >= 12 && y <= 215) { const e = ESQ[y] ?? 153; if (x >= e && x <= 415 - e) return true; } return (y >= 48 && y <= 90 && x === 152) || (y >= 58 && y <= 89 && x >= 150 && x <= 152) || (y >= 62 && y <= 85 && x === 263); };
const dedos = [
  [[153, 110], [147, 110], [144, 111], [142, 112], [141, 114], [140, 115], [140, 120], [141, 122], [142, 123], [144, 124], [145, 125], [150, 125], [151, 126], [153, 126]],
  [[153, 132], [141, 132], [140, 133], [138, 135], [137, 137], [137, 143], [138, 145], [139, 146], [140, 147], [142, 148], [150, 149], [153, 149]],
  [[153, 154], [143, 154], [141, 155], [139, 157], [138, 160], [138, 165], [139, 167], [141, 168], [142, 169], [145, 170], [147, 171], [153, 171]],
  [[153, 177], [147, 177], [145, 179], [144, 182], [144, 187], [146, 189], [148, 190], [150, 191], [153, 192]]].map(forma);
const mao = forma([[267, 91], [274, 91], [276, 92], [277, 94], [278, 96], [279, 99], [279, 102], [280, 105], [282, 111], [284, 115], [286, 119], [288, 124], [290, 129], [292, 134], [294, 138], [296, 142], [298, 146], [299, 151], [300, 157], [301, 164], [302, 176], [303, 187], [304, 197], [305, 202], [307, 208], [310, 214], [311, 218], [316, 224], [321, 229], [325, 236], [327, 238],
  [250, 238], [246, 236], [240, 233], [235, 230], [231, 227], [228, 225], [225, 222], [222, 219], [219, 215], [240, 212], [260, 205], [261, 101], [262, 96], [264, 93]]);
const cor = (x, y) => { const k = (y * arte.w + x) * 4; return [arte.rgba[k], arte.rgba[k + 1], arte.rgba[k + 2]]; };
const cut = Buffer.alloc(CW * CH * 4);
for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = i + X0, y = j + Y0; let vale = aparelho(x, y) || dedos.some(d => d(x, y));
  if (!vale && mao(x, y)) { const [r, g, b] = cor(x, y); vale = !(r - b < 26 && r + g + b > 135); }   // dentro do contorno da mão, o que é cinzento é o chão que aparecia atrás
  if (vale) cut.set([...cor(x, y), 255], (j * CW + i) * 4); }
// franja: na beirada da mão sobra uma linha misturada com o chão (fora do contorno escuro); e a fresta junto do polegar
for (let passada = 0; passada < 2; passada++) { const tira = [];
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = i + X0, y = j + Y0, k = (j * CW + i) * 4; if (!cut[k + 3] || aparelho(x, y)) continue; const r = cut[k], g = cut[k + 1], b = cut[k + 2], claro = r + g + b > 230;
    const beira = [[1, 0], [-1, 0], [0, -1]].some(([a2, b2]) => { const I = i + a2, J = j + b2; return I >= 0 && J >= 0 && I < CW && J < CH && !cut[(J * CW + I) * 4 + 3]; }), fresta = x >= 262 && x <= 268 && y >= 120 && y <= 143 && r - b < 40 && claro;
    if (fresta || (beira && claro && r - b < 52)) tira.push(k); }
  for (const k of tira) cut[k + 3] = 0; }
// restos do chão embaixo dos dedos (cinza, sem a cor de pele)
for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = i + X0, y = j + Y0, k = (j * CW + i) * 4; if (cut[k + 3] && !aparelho(x, y) && cut[k] - cut[k + 2] < 41 && cut[k] + cut[k + 1] + cut[k + 2] > 230) cut[k + 3] = 0; }
fs.writeFileSync('arte_casa/celular/mao_recortada.png', png(CW, CH, cut));
// entalhe (alto-falante e câmera no alto da tela): só os pixels escuros e a lente, para ficarem por cima da tela desenhada pelo jogo
const entalhe = Buffer.alloc(CW * CH * 4); let n = 0;
for (let y = 20; y <= 31; y++) for (let x = 188; x <= 228; x++) { const i = ((y - Y0) * CW + x - X0) * 4, k = cor(x, y); if (k[0] + k[1] + k[2] < 175) { entalhe.set([...k, 255], i); n++; } }
// a lente (azulada) fica cercada pelo escuro: pega o que está entre pixels escuros na mesma linha
for (let j = 20 - Y0; j <= 31 - Y0; j++) { const l = []; for (let i = 0; i < CW; i++) if (entalhe[(j * CW + i) * 4 + 3]) l.push(i); if (l.length > 1) for (let i = l[0]; i <= l[l.length - 1]; i++) entalhe.set([...cor(i + X0, j + Y0), 255], (j * CW + i) * 4); }
const b64 = b => 'data:image/png;base64,' + png(CW, CH, b).toString('base64');
fs.writeFileSync('mundo_mapa_celular_mao.js', '// GERADO por faz_celular_mao.mjs: a mão segurando o celular. ux, uy = onde entra o desenho da tela (112 × 204); tela = área de vidro. NÃO editar à mão.\nconst MAO_CELULAR = ' + JSON.stringify({ w: CW, h: CH, ux: 152 - X0, uy: 12 - Y0, centro: 208 - X0, src: b64(cut), entalhe: b64(entalhe) }) + ';\n');
console.log('mundo_mapa_celular_mao.js', CW + 'x' + CH, 'entalhe', n);
