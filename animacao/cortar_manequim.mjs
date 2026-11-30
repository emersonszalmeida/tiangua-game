// Corta o quadro PARADO (vista SW) do manequim em peças para o esqueleto do editor-pixel.
// Uso (na pasta tiangua-game): node animacao/cortar_manequim.mjs   -> animacao/rig_manequim_SW.json + animacao/pecas/*.png
import fs from 'node:fs'; import path from 'node:path';
import { encodePNG } from '../pngenc.mjs';
const SPR7 = new Function(fs.readFileSync('sprites7.js', 'utf8') + '; return SPR7;')();
const IDLES = new Function(fs.readFileSync('idles.js', 'utf8') + '; return IDLES;')();
const { camadaDe } = new Function(fs.readFileSync('camadas.js', 'utf8') + '; return { camadaDe };')();
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), pal = Object.fromEntries(Object.entries(SPR7.pal).map(([k, v]) => [k, hex(v)]));
const COR = { pele: '#ff8fb8', cabelo: '#ffd21f', camiseta: '#2f9bff', calca: '#35d160', sapato: '#ff7a1a' };   // as mesmas do manequim.mjs
const lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2], maxLum = {};
for (const [ch, c] of Object.entries(pal)) { const k = camadaDe(ch); if (k !== 'contorno') maxLum[k] = Math.max(maxLum[k] || 0, lum(c)); }
const corDe = ch => { const k = camadaDe(ch); if (k === 'contorno') return pal[ch]; const f = Math.min(1, Math.max(.45, lum(pal[ch]) / maxLum[k])); return hex(COR[k] || '#a3a3a3').map(v => Math.round(v * f)); };

const g = IDLES.SW, rows = g.rows.map(r => r.split('')), GH = rows.length, GW = Math.max(...rows.map(r => r.length));
const FW = 64, FH = 64, OY = FH - 2 - GH;   // pés a 2 px da borda de baixo; horizontal: centro dos pés no meio (igual ao manequim.mjs)
let sx = 0, nx = 0; g.rows.slice(-6).forEach(r => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { sx += i; nx++; } });
const OX = Math.round(FW / 2 - (sx / nx + .5));
const cat = (x, y) => { const c = (rows[y] || [])[x]; return !c || c === '.' ? null : camadaDe(c); };
// ---- máscaras: cada célula do sprite vai para UMA peça ----
const dono = rows.map(r => r.map(() => null));
for (let y = 0; y < GH; y++) for (let x = 0; x < rows[y].length; x++) {
  const k = cat(x, y); if (!k) continue;
  let p;
  if (y <= 18 && k !== 'camiseta') p = 'cabeca';
  else if (y >= 23 && y <= 35 && x <= 3 && (k === 'pele' || k === 'contorno')) p = 'bracoE';
  else if (y >= 24 && y <= 40 && x >= 14 && k !== 'camiseta' && k !== 'calca') p = 'bracoD';
  else if (y >= 37 && y <= 40 && x >= 12 && k !== 'calca') p = 'bracoD';
  else if (y >= 36 && (k === 'calca' || k === 'sapato')) p = (x <= 9 ? 'E' : 'D') + (y <= 44 ? 'coxa' : 'canela');
  else p = 'tronco';
  dono[y][x] = p;
}
const nome = { E: 'perna esq.', D: 'perna dir.' };
const DEF = [   // id, nome, pai, pivô (no sprite, em pixels), ordem de desenho (z: maior = por cima)
  ['raiz', 'Quadril (raiz)', null, [9, 37], 0],
  ['tronco', 'Tronco', 'raiz', [8.5, 36], 5],
  ['cabeca', 'Cabeça', 'tronco', [9.5, 18], 8],
  ['bracoE', 'Braço (tela esq.)', 'tronco', [2, 23.5], 6],
  ['bracoD', 'Braço (tela dir.)', 'tronco', [16, 25], 7],
  ['Ecoxa', 'Coxa (tela esq.)', 'raiz', [6, 37], 1],
  ['Ecanela', 'Canela+pé (tela esq.)', 'Ecoxa', [6.5, 45], 0.5],
  ['Dcoxa', 'Coxa (tela dir.)', 'raiz', [13, 37], 3],
  ['Dcanela', 'Canela+pé (tela dir.)', 'Dcoxa', [13.5, 45], 2],
];
// "palpite" para o que ficava escondido: o tronco continua por trás dos braços e a camisa por baixo da barra
const preenche = [];
for (let y = 23; y <= 35; y++) preenche.push([2, y, 4, y], [3, y, 4, y]);       // ao lado do braço (tela esq.)
for (let y = 24; y <= 35; y++) preenche.push([14, y, 13, y], [15, y, 13, y]);    // ao lado do braço (tela dir.)
const extra = {};   // peça -> lista de [x, y, caractere]
for (const [x, y, sx, sy] of preenche) if (!dono[y][x] || dono[y][x].startsWith('braco')) (extra.tronco ||= []).push([x, y, rows[sy][sx]]);
fs.mkdirSync('animacao/pecas', { recursive: true });
const partes = [];
for (const [id, nm, pai, piv, z] of DEF) {
  if (id === 'raiz') { partes.push({ id, nome: nm, pai, pivo: [piv[0] + OX, piv[1] + OY], z }); continue; }
  const cel = [];
  for (let y = 0; y < GH; y++) for (let x = 0; x < rows[y].length; x++) if (dono[y][x] === id) cel.push([x, y, rows[y][x]]);
  // o que o braço cobria do tronco entra no tronco (atrás do braço), com a cor da camisa vizinha
  for (const [x, y, ch] of (extra[id] || [])) if (!cel.some(c => c[0] === x && c[1] === y)) cel.push([x, y, ch]);
  const x0 = Math.min(...cel.map(c => c[0])), y0 = Math.min(...cel.map(c => c[1])), x1 = Math.max(...cel.map(c => c[0])), y1 = Math.max(...cel.map(c => c[1])), w = x1 - x0 + 1, h = y1 - y0 + 1, buf = new Uint8Array(w * h * 4);
  // peças com SOMBRA DINÂMICA (piloto: braço da direita da tela): a imagem guarda só a cor normal da pele; a sombra/brilho sai da luz na hora de desenhar
  const SOMBRA = id === 'bracoD';
  const vmap = SOMBRA ? new Int8Array(w * h).fill(-128) : null, normal = SOMBRA ? corDe('C') : null;
  if (SOMBRA) {
    const lin = {}; for (const [x, y] of cel) if (cat(x, y) === 'pele') (lin[y] ||= []).push(x);
    const ext = {}; for (const [y, xs] of Object.entries(lin)) { const a = Math.min(...xs), b = Math.max(...xs); ext[y] = [(a + b + 1) / 2, (b - a + 1) / 2, xs.length]; }
    const ys = Object.keys(ext).map(Number).sort((a, b) => a - b);
    for (const y of ys) { let [cen, hw] = ext[y]; if (ext[y][2] <= 1) { const ab = ys.find(k => k > y && ext[k][2] > 1); if (ab !== undefined) [cen, hw] = ext[ab]; }   // linha de um pixel só (ponta): usa a largura da linha de baixo
      for (const x of lin[y]) vmap[(y - y0) * w + x - x0] = Math.round(Math.max(-1, Math.min(1, (x + .5 - cen) / hw)) * 127); }
    // ajuste fino: onde o repouso original discorda do modelo (pontas diagonais), o pixel recebe um valor que reproduz o desenho original
    const nivel = c => { const d = c * -.5 + Math.sqrt(Math.max(0, 1 - c * c)) * .7071; return d < -.1 ? 0 : d < .2 ? 1 : d < .9 ? 2 : 3; };
    for (const [x, y, ch] of cel) if (cat(x, y) === 'pele') { const i = (y - y0) * w + x - x0, escuro = lum(pal[ch]) < 110, quer = escuro ? 1 : 2; if (nivel(vmap[i] / 127) !== quer) vmap[i] = Math.round((escuro ? .83 : .3) * 127); }
  }
  for (const [x, y, ch] of cel) { const c = SOMBRA && cat(x, y) === 'pele' ? normal : corDe(ch), p = ((y - y0) * w + x - x0) * 4; buf[p] = c[0]; buf[p + 1] = c[1]; buf[p + 2] = c[2]; buf[p + 3] = 255; }
  const png = encodePNG(w, h, buf); fs.writeFileSync(path.join('animacao/pecas', id + '.png'), png);
  const parte = { id, nome: nm, pai, z, x: x0 + OX, y: y0 + OY, w, h, pivo: [piv[0] + OX, piv[1] + OY], img: 'data:image/png;base64,' + Buffer.from(png).toString('base64') };
  if (SOMBRA) {   // rampa: sombra forte, sombra (a "borda" do desenho original), normal, brilho; limites do brilho (normal·luz) entre os tons
    const esc = (c, f) => c.map(v => Math.round(v * f));
    parte.sombra = { np: [1, 0], rampa: [esc(corDe('G'), .7), corDe('G'), corDe('C'), corDe('j')], lim: [-.1, .2, .9], v: Buffer.from(vmap.buffer).toString('base64') };
  }
  partes.push(parte);
}
fs.writeFileSync('animacao/rig_manequim_SW.json', JSON.stringify({ versao: 2, nome: 'Manequim SW', w: FW, h: FH, luz: 225, partes }));
console.log('ok', partes.map(p => p.id + (p.w ? ' ' + p.w + 'x' + p.h : '')).join(' | '));
