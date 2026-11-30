// Importa uma folha de cabeças desenhada no editor (PNG, pixels ampliados) -> animacao3d/cabecas_dados.js
// uso: node pintura/cabecas_importa.mjs <folha.png> [ordem separada por vírgula, em ordem de leitura: esquerda->direita, cima->baixo]
// cores: contorno marrom, pele clara, orelha (pele mais escura); cabelo (cinza) vira PELE (o cabelo era só para identificar a direção); transparente = vazio
import fs from 'node:fs'; import { lePng } from './le_png.mjs';
const arq = process.argv[2], ordem = (process.argv[3] || 'S,SE,E,N,NW,W').split(',');
const { w, h, rgba } = lePng(arq);
const px = (x, y) => { const k = (y * w + x) * 4; return [rgba[k], rgba[k + 1], rgba[k + 2], rgba[k + 3]]; };
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
const REF = { O: [110, 78, 57], S: [221, 184, 163], E: [193, 146, 118], H: [64, 64, 64] };
const cinzaClaro = p => Math.abs(p[0] - p[1]) < 8 && Math.abs(p[1] - p[2]) < 8 && p[0] > 120;   // o xadrez de fundo do editor (cinzas claros) conta como vazio
const classe = p => { if (p[3] < 128 || cinzaClaro(p)) return '.'; let m = 'S', d = 1e9; for (const [k, c] of Object.entries(REF)) { const dd = dist(p, c); if (dd < d) { d = dd; m = k; } } return m; };
// tamanho da célula: menor corrida de uma mesma cor
let menor = 1e9; for (let y = 0; y < h; y += 3) { let run = 1; for (let x = 1; x < w; x++) { const a = px(x, y), b = px(x - 1, y); if (a[3] > 128 && b[3] > 128 && dist(a, b) < 12) run++; else { if (a[3] > 128 !== (b[3] > 128) || dist(a, b) >= 12) { if (run > 1 && run < menor) menor = run; run = 1; } } } }
let cel = [8, 10, 12, 16, 6, 4, 5].find(c => w % c === 0 || true); // palpite inicial
// mais robusto: tenta tamanhos e escolhe o que deixa cada célula uniforme
function uniformidade(c) { let ok = 0, tot = 0; for (let y0 = 0; y0 + c <= h; y0 += c) for (let x0 = 0; x0 + c <= w; x0 += c) { const p0 = px(x0 + (c >> 1), y0 + (c >> 1)); let igual = true; for (const [dx, dy] of [[0, 0], [c - 1, 0], [0, c - 1], [c - 1, c - 1]]) { if (dist(px(x0 + dx, y0 + dy), p0) > 12 && !(px(x0 + dx, y0 + dy)[3] < 128 && p0[3] < 128)) igual = false; } tot++; if (igual) ok++; } return ok / tot; }
// a grade pode começar fora do múltiplo de c: acha a origem pela primeira coluna/linha com conteúdo
let x0 = w, y0 = h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px(x, y)[3] > 128 && classe(px(x, y)) !== '.') { x0 = Math.min(x0, x); y0 = Math.min(y0, y); }
let melhor = 8, mu = 0; for (const c of [20, 16, 14, 12, 10, 8, 6, 5, 4]) { let ok = 0, tot = 0; for (let yy = y0; yy + c <= h; yy += c) for (let xx = x0; xx + c <= w; xx += c) { const p0 = px(xx + (c >> 1), yy + (c >> 1)); let ig = true; for (const [dx, dy] of [[1, 1], [c - 2, 1], [1, c - 2], [c - 2, c - 2]]) { const q = px(xx + dx, yy + dy); if (!((q[3] < 128 && p0[3] < 128) || dist(q, p0) < 14)) ig = false; } tot++; if (ig) ok++; } const u = ok / tot; if (u >= .985 && !(mu >= .985)) { mu = u; melhor = c; } else if (mu < .985 && u > mu) { mu = u; melhor = c; } }
cel = melhor; console.log('célula =', cel, 'px; origem', x0, y0, 'uniformidade', mu.toFixed(3));
const cols = Math.ceil((w - x0) / cel), rows = Math.ceil((h - y0) / cel), g = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => classe(px(Math.min(w - 1, x0 + c * cel + (cel >> 1)), Math.min(h - 1, y0 + r * cel + (cel >> 1))))));
// componentes conexos (8-vizinhos, dilatado em 2 células para juntar peças da mesma cabeça)
const vis = Array.from({ length: rows }, () => Array(cols).fill(-1)), comps = [];
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (g[r][c] === '.' || vis[r][c] >= 0) continue; const id = comps.length, pilha = [[r, c]], cs = []; vis[r][c] = id; while (pilha.length) { const [rr, cc] = pilha.pop(); cs.push([rr, cc]); for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const nr = rr + dr, nc = cc + dc; if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || g[nr][nc] === '.' || vis[nr][nc] >= 0) continue; vis[nr][nc] = id; pilha.push([nr, nc]); } } comps.push(cs); }
const info = comps.map(cs => ({ r0: Math.min(...cs.map(v => v[0])), r1: Math.max(...cs.map(v => v[0])), c0: Math.min(...cs.map(v => v[1])), c1: Math.max(...cs.map(v => v[1])) })).filter(b => (b.r1 - b.r0 + 1) * (b.c1 - b.c0 + 1) > 60);
// ordem de leitura: linhas (agrupadas por proximidade) e depois colunas
info.sort((a, b) => (Math.abs(a.r0 - b.r0) > 8 ? a.r0 - b.r0 : a.c0 - b.c0));
if (info.length !== ordem.length) console.log('ATENÇÃO: achei', info.length, 'cabeças e a ordem tem', ordem.length, 'nomes');
const out = {}; info.forEach((b, i) => { const nome = ordem[i] || ('X' + i), linhas = []; for (let r = b.r0; r <= b.r1; r++) linhas.push(g[r].slice(b.c0, b.c1 + 1).join('')); out[nome] = { w: b.c1 - b.c0 + 1, h: b.r1 - b.r0 + 1, linhas }; console.log(nome, out[nome].w + 'x' + out[nome].h); });
fs.writeFileSync('animacao3d/cabecas_dados.js', '// GERADO por pintura/cabecas_importa.mjs a partir de ' + arq.split(/[\/]/).pop() + '\n// O contorno, S pele, H cabelo, E orelha, . vazio. Cada cabeça tem o próprio tamanho; o centro é o meio da largura e o queixo é a última linha.\nconst CABECAS = ' + JSON.stringify(out) + ';\n');
