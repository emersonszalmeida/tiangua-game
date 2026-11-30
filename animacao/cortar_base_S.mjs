// Corta o personagem BASE desenhado pelo dono (vista S, de frente) em peças para o esqueleto.
// Entrada: personagem_base/base_S.png (1 pixel por célula; saiu da imagem colada no chat, ver personagem_base/le_imagem.mjs)
// Uso (na pasta tiangua-game): node animacao/cortar_base_S.mjs  -> animacao/rig_base_S.json + animacao/pecas_base_S/*.png
import fs from 'node:fs'; import path from 'node:path';
import { decodePNG } from '../pngdec.mjs'; import { encodePNG } from '../pngenc.mjs';
const im = decodePNG('personagem_base/base_S.png'), GW = im.w, GH = im.h;
const px = (x, y) => { if (x < 0 || y < 0 || x >= GW || y >= GH) return null; const i = (y * GW + x) * 4; return im.data[i + 3] ? [im.data[i], im.data[i + 1], im.data[i + 2]] : null; };
const ys = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (px(x, y)) ys.push(y);
const yMax = Math.max(...ys), FW = 64, FH = 64, OY = FH - 2 - 1 - yMax, OX = 20;   // pés a 2 px da borda de baixo
const PELE = [0xdd, 0xb8, 0xa3], CONT = [0x6e, 0x4e, 0x39];
const ELB = 31;     // o antebraço começa nesta linha (cotovelo)
const KNEE = 50;    // a canela começa nesta linha (o joelho fica bem abaixo da barra da cueca)
// ---- de quem é cada pixel ----
const dono = Array.from({ length: GH }, () => Array(GW).fill(null));
const bracoE = (x, y) => y >= 22 && y <= 40 && x <= (y <= 26 ? 5 : y <= 31 ? 6 : y <= 39 ? 5 : 4);
const bracoD = (x, y) => y >= 22 && y <= 39 && x >= (y <= 30 ? 17 : y <= 38 ? 18 : 19);
for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
  if (!px(x, y)) continue; let p;
  if (y <= 18 || (y === 19 && x >= 8 && x <= 14)) p = 'cabeca';
  else if (bracoE(x, y)) p = y >= ELB ? 'antebE' : 'bracoE';
  else if (bracoD(x, y)) p = y >= ELB ? 'antebD' : 'bracoD';
  else if (y >= 41) p = (x <= 11 ? 'E' : 'D') + (y < KNEE ? 'coxa' : 'canela');
  else p = 'tronco';
  dono[y][x] = p;
}
// ---- o que ficava escondido (cobertura por baixo das peças vizinhas; no repouso nada disso aparece) ----
const extra = {};   // peça -> Map "x,y" -> cor
const poe = (id, x, y, c) => { if (!c) return; const m = (extra[id] ||= new Map()); m.set(x + ',' + y, c); };
for (let y = 17; y <= 18; y++) for (let x = 7; x <= 15; x++) poe('tronco', x, y, px(x, y));                    // pescoço por baixo da cabeça
for (let y = 22; y <= 37; y++) {                                                                               // borda do tronco por trás dos braços
  const xe = y <= 26 ? 5 : y <= 31 ? 6 : 5, xd = y <= 30 ? 17 : 18;
  if (y <= 36) poe('tronco', xe, y, CONT); poe('tronco', xd, y, CONT);
  if (y <= 36) poe('tronco', xe + 1, y, px(xe + 1, y) ? null : PELE);
}
for (let y = 38; y <= 40; y++) for (let x = 5; x <= 19; x++) { const c = px(x, y); if (!c || dono[y][x] !== 'tronco') continue; if (x <= 12) poe('Ecoxa', x, y, c); if (x >= 12) poe('Dcoxa', x, y, c); }   // topo das coxas (por baixo da cueca)
for (let y = KNEE - 2; y < KNEE; y++) for (let x = 0; x < GW; x++) { const c = px(x, y); if (c && dono[y][x]) poe(dono[y][x].startsWith('E') ? 'Ecanela' : 'Dcanela', x, y, c); }   // fim da coxa por baixo da canela
for (let y = ELB - 2; y < ELB; y++) for (let x = 0; x < GW; x++) { const c = px(x, y); if (c && (dono[y][x] === 'bracoE' || dono[y][x] === 'bracoD')) poe(dono[y][x] === 'bracoE' ? 'antebE' : 'antebD', x, y, c); }   // fim do braço por baixo do antebraço
const DEF = [   // id, nome, pai, pivô, z (maior = por cima)
  ['raiz', 'Quadril (raiz)', null, [12, 40], 0],
  ['tronco', 'Tronco', 'raiz', [12, 37], 5],
  ['cabeca', 'Cabeça', 'tronco', [11, 19], 8],
  ['bracoE', 'Braço (tela esq.)', 'tronco', [4, 23], 6],
  ['bracoD', 'Braço (tela dir.)', 'tronco', [20, 23], 7],
  ['antebE', 'Antebraço (tela esq.)', 'bracoE', [3.5, ELB], 5.5],
  ['antebD', 'Antebraço (tela dir.)', 'bracoD', [20.5, ELB], 6.5],
  ['Ecoxa', 'Coxa (tela esq.)', 'raiz', [8, 41], 1],
  ['Ecanela', 'Canela+pé (tela esq.)', 'Ecoxa', [8, KNEE - .5], 0.5],
  ['Dcoxa', 'Coxa (tela dir.)', 'raiz', [16, 41], 3],
  ['Dcanela', 'Canela+pé (tela dir.)', 'Dcoxa', [16, KNEE - .5], 2],
];
fs.mkdirSync('animacao/pecas_base_S', { recursive: true });
const partes = [];
for (const [id, nm, pai, piv, z] of DEF) {
  if (id === 'raiz') { partes.push({ id, nome: nm, pai, pivo: [piv[0] + OX, piv[1] + OY], z }); continue; }
  const cel = new Map(); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (dono[y][x] === id) cel.set(x + ',' + y, px(x, y));
  for (const [k, c] of (extra[id] || [])) if (!cel.has(k)) cel.set(k, c);
  const L = [...cel.keys()].map(k => k.split(',').map(Number)), x0 = Math.min(...L.map(c => c[0])), y0 = Math.min(...L.map(c => c[1])), w = Math.max(...L.map(c => c[0])) - x0 + 1, h = Math.max(...L.map(c => c[1])) - y0 + 1, buf = new Uint8Array(w * h * 4);
  for (const [k, c] of cel) { const [x, y] = k.split(',').map(Number), p = ((y - y0) * w + x - x0) * 4; buf.set([c[0], c[1], c[2], 255], p); }
  const png = encodePNG(w, h, buf); fs.writeFileSync(path.join('animacao/pecas_base_S', id + '.png'), png);
  partes.push({ id, nome: nm, pai, z, x: x0 + OX, y: y0 + OY, w, h, pivo: [piv[0] + OX, piv[1] + OY], img: 'data:image/png;base64,' + Buffer.from(png).toString('base64') });
}
fs.writeFileSync('animacao/rig_base_S.json', JSON.stringify({ versao: 2, nome: 'Personagem base (S)', w: FW, h: FH, luz: 225, partes }));
console.log('ok', 'OX', OX, 'OY', OY, partes.map(p => p.id + (p.w ? ' ' + p.w + 'x' + p.h : '')).join(' | '));
