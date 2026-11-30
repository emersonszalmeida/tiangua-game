// Gera mundo_mapa_cama.js a partir da arte da cama que o dono mandou (arte_casa/cama/cama_gemini.png, 2026-11-30):
// recorta a cama (contorno traçado), tira a toalha (cobrindo com o próprio edredom, deslocado ao longo da cama), reduz para o tamanho do jogo e embute o resultado.
// TAMANHO (dono, 2026-11-30): solteiro 1,00 x 2,10 m (a medida real de 0,88 x 1,88 ficou pequena no jogo); casal 1,42 x 2,10 m, cerca de 50 cm de altura com o colchão. A arte é reprojetada face por face (topo, lateral, pés) para essas medidas.
// Uso: node faz_cama.mjs [solteiro|casal]   (também grava arte_casa/cama/cama_jogo.png para conferir)
import fs from 'node:fs';
import { lePng, png, recorte } from './arte_casa/cama/png.mjs';
const img = lePng('arte_casa/cama/cama_gemini.png');

// ---- pontos traçados sobre a imagem original (pixels) ----
const CONTORNO = [[385,111],[403,111],[430,119],[456,126],[482,136],[512,149],[542,165],[552,172],[572,166],[590,159],[622,159],[645,167],[668,182],[690,202],[760,239],[880,302],[960,343],[1050,388],[1118,415],[1140,454],[1149,490],[1156,515],[1158,547],[1119,552],[1122,608],[1086,624],[1056,621],[1049,607],[970,655],[870,713],[767,766],[765,797],[716,810],[673,797],[667,753],[560,697],[450,637],[330,575],[210,511],[122,493],[102,495],[65,487],[63,443],[55,437],[55,388],[65,380],[63,304],[80,293],[101,279],[134,270],[127,246],[154,220],[205,188],[250,155],[299,135],[349,115]];
const TOALHA = [[686,478],[716,468],[744,480],[785,500],[815,524],[795,540],[760,562],[720,586],[693,604],[678,625],[672,662],[666,700],[662,734],[656,755],[634,754],[612,748],[576,730],[544,704],[544,650],[556,596],[566,552],[590,527],[642,502]];
const VIRADA = [[352,440],[396,378],[466,288],[528,212],[578,166],[640,160],[690,188],[606,262],[524,372],[450,486],[436,568],[394,580],[350,548]];
const dentro = (pol, x, y) => { let d = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d; } return d; };
const perto = (pol, x, y, f) => dentro(pol, x, y) || [[f, 0], [-f, 0], [0, f], [0, -f], [f * .7, f * .7], [-f * .7, f * .7], [f * .7, -f * .7], [-f * .7, -f * .7]].some(([a, b]) => dentro(pol, x + a, y + b));

// ---- 1) tira a toalha: cada pixel dela recebe o pixel do edredom (ou do estrado) deslocado no sentido do comprimento da cama (inclinação 0,52) ----
const limpa = Buffer.from(img.rgba), dx = 1, dy = .52;
const passos = [-108, -134, -86, -162, 128, 160, -192, -64, 196, -220];
for (let y = 440; y < 780; y++) for (let x = 520; x < 840; x++) {
  if (!perto(TOALHA, x, y, 9)) continue;
  for (const p of passos) { const qx = Math.round(x + p * dx), qy = Math.round(y + p * dy);
    if (perto(TOALHA, qx, qy, 11) || perto(VIRADA, qx, qy, 8) || (dentro(CONTORNO, x, y) && !dentro(CONTORNO, qx, qy))) continue;
    img.rgba.copy(limpa, (y * img.w + x) * 4, (qy * img.w + qx) * 4, (qy * img.w + qx) * 4 + 4); break; }
}

// ---- 2) reprojeta para o tamanho real e reduz. 1 bloco = 2,5 m na escala do personagem. Medidas com a armação (um pouco maiores que o colchão)
const TIPO = process.argv[2] === 'casal' ? 'casal' : 'solteiro';
const M_BLOCO = 2.5, [MC, ML] = { solteiro: [2.1, 1.0], casal: [2.1, 1.42] }[TIPO], COMP = +(MC / M_BLOCO).toFixed(2), LARG = +(ML / M_BLOCO).toFixed(2);
const ALT_JOGO = 17;   // chão até o alto do colchão, em pixels do jogo (≈ 50 cm)
// na imagem original: canto da frente no chão, comprimento, largura e altura do colchão (pixels dela); ARMACAO = altura do alto da madeira
const ORIG = { x: 720, y: 806, comp: 655, larg: 380, alt: 175, armacao: 84 };
const ESC = 6.67, OX = Math.ceil(LARG * 64) + 9, OY = ALT_JOGO + 15, W = OX + Math.ceil(COMP * 64) + 9, H = OY + Math.ceil((COMP + LARG) * 32) + 6, NO_JOGO = [OX + (COMP - LARG) * 64, OY + (COMP + LARG) * 32];
const NOVO = { comp: COMP * 64 * ESC, larg: LARG * 64 * ESC, alt: ALT_JOGO * ESC };
// ponto da cama nova (relativo ao canto da frente) -> ponto da imagem original, na mesma face
function daOriginal(dx, dy) {
  let s = -(dy + NOVO.alt) / .5, u = (s - dx) / 2, v = (s + dx) / 2, h = NOVO.alt, face = 'topo';
  if (u < 0 || v < 0) { if (dx < 0) { face = 'lado'; v = 0; u = -dx; h = -dy - .5 * u; } else { face = 'pes'; u = 0; v = dx; h = -dy - .5 * v; } }
  const U = u * ORIG.comp / NOVO.comp, V = v * ORIG.larg / NOVO.larg, A = h * ORIG.alt / NOVO.alt;
  return { x: ORIG.x - U + V, y: ORIG.y - .5 * U - .5 * V - A, face, alt: A };
}
const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
const cores = [], opaco = new Uint8Array(W * H);
for (let gy = 0; gy < H; gy++) for (let gx = 0; gx < W; gx++) {
  const am = []; let fora = 0;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const o = daOriginal((gx + (i + .5) / 7 - NO_JOGO[0]) * ESC, (gy + (j + .5) / 7 - NO_JOGO[1]) * ESC), x = Math.floor(o.x), y = Math.floor(o.y);
    if (x < 0 || y < 0 || x >= img.w || y >= img.h || !dentro(CONTORNO, x, y)) { fora++; continue; } const q = (y * img.w + x) * 4; am.push([limpa[q], limpa[q + 1], limpa[q + 2]]); }
  if (am.length < 25) continue;
  // cor dominante do quadradinho; se há bastante linha escura nele, fica a linha (para o contorno não sumir)
  const grupos = new Map(); for (const c of am) { const k = (c[0] >> 4) + ',' + (c[1] >> 4) + ',' + (c[2] >> 4); (grupos.get(k) || grupos.set(k, []).get(k)).push(c); }
  const med = l => [0, 1, 2].map(n => Math.round(l.reduce((s, c) => s + c[n], 0) / l.length));
  const todos = med(am), escuros = am.filter(c => lum(c) < lum(todos) * .55 && lum(c) < 75);
  const maior = [...grupos.values()].sort((a, b) => b.length - a.length)[0];
  const parecidos = am.filter(c => Math.abs(c[0] - maior[0][0]) + Math.abs(c[1] - maior[0][1]) + Math.abs(c[2] - maior[0][2]) < 45);
  cores[gy * W + gx] = escuros.length > am.length * .3 ? med(escuros) : med(parecidos); opaco[gy * W + gx] = 1;
}
// paleta enxuta (pixel art): 40 cores por agrupamento
const pts = cores.filter(Boolean); let centros = Array.from({ length: 40 }, (_, k) => [...pts].sort((a, b) => lum(a) - lum(b))[Math.floor((k + .5) * pts.length / 40)].slice());
const maisPerto = c => { let m = 1e9, k = 0; centros.forEach((q, i) => { const d = (c[0] - q[0]) ** 2 * .3 + (c[1] - q[1]) ** 2 * .59 + (c[2] - q[2]) ** 2 * .11; if (d < m) { m = d; k = i; } }); return k; };
for (let v = 0; v < 14; v++) { const soma = centros.map(() => [0, 0, 0, 0]); for (const c of pts) { const s = soma[maisPerto(c)]; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; s[3]++; } centros = centros.map((q, i) => soma[i][3] ? soma[i].slice(0, 3).map(n => Math.round(n / soma[i][3])) : q); }
const saida = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y * W + x; if (!opaco[q]) continue; let c = centros[maisPerto(cores[q])];
  const borda = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !opaco[(y + b) * W + x + a]);   // contorno fechado em volta da peça
  if (borda && lum(c) > 55) c = c.map(n => Math.round(n * .32));
  saida[q * 4] = c[0]; saida[q * 4 + 1] = c[1]; saida[q * 4 + 2] = c[2]; saida[q * 4 + 3] = 255; }
// ---- 3) os retoques que o dono fez à mão na primeira versão (arte_casa/cama/cama_editada_grande.png), repetidos aqui
const cor = q => [saida[q * 4], saida[q * 4 + 1], saida[q * 4 + 2]], poe = (q, c) => saida.set(c, q * 4), viz = [1, -1, W, -W];
// a) contorno de baixo com um pixel só
for (let y = H - 2; y > 0; y--) for (let x = 1; x < W - 1; x++) { const q = y * W + x; if (saida[q * 4 + 3] && !saida[(q + W) * 4 + 3] && saida[(q - W) * 4 + 3] && lum(cor(q)) < 40 && lum(cor(q - W)) < 40 && saida[(q - 2 * W) * 4 + 3]) saida.fill(0, q * 4, q * 4 + 4); }
// armação dos pés e os pés da cama: nesse tamanho a madeira fina da imagem sairia falhada (listras), então é preenchida pela geometria
const MADEIRA = [37, 22, 23], RIPA = [22, 100], PE = 62;   // alturas e largura em pixels da imagem original
{ const novos = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y * W + x, o = daOriginal((x + .5 - NO_JOGO[0]) * ESC, (y + .5 - NO_JOGO[1]) * ESC); if (o.face === 'topo') continue;
    const ao = o.face === 'pes' ? (o.x - ORIG.x) : (ORIG.x - o.x), tam = o.face === 'pes' ? ORIG.larg : ORIG.comp; if (ao < 0 || ao > tam) continue;
    const perna = o.alt >= 0 && o.alt < RIPA[0] && (ao < PE || ao > tam - PE), ripa = o.face === 'pes' && o.alt >= RIPA[0] && o.alt <= RIPA[1];
    if (ripa && !saida[q * 4 + 3]) novos.push(q); else if (perna) novos.push(q); }
  for (const q of novos) poe(q, [...MADEIRA, 255]);
  for (const q of novos) if (!saida[(q + W) * 4 + 3]) poe(q, [16, 4, 3, 255]); }
// furinhos de um pixel (cercados em 3 lados) tapados com o tom mais escuro em volta
for (let q = W; q < W * H - W; q++) { if (saida[q * 4 + 3]) continue; const v = viz.filter(d => saida[(q + d) * 4 + 3]); if (v.length >= 3) poe(q, [...v.map(d => cor(q + d)).sort((a, b) => lum(a) - lum(b))[0], 255]); }
// b) madeira dos pés da cama num marrom só
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y * W + x; if (!saida[q * 4 + 3] || viz.some(d => !saida[(q + d) * 4 + 3])) continue; const o = daOriginal((x + .5 - NO_JOGO[0]) * ESC, (y + .5 - NO_JOGO[1]) * ESC), c = cor(q);
  if (o.face === 'pes' && o.alt < ORIG.armacao && c[0] > c[2] && lum(c) > 22 && lum(c) < 100) poe(q, [37, 22, 23]); }
// c) linha escura em volta da virada do lençol
{ const creme = q => saida[q * 4 + 3] && saida[q * 4] > saida[q * 4 + 2] + 12 && lum(cor(q)) > 135, contorna = []; for (let q = W; q < W * H - W; q++) if (creme(q) && viz.some(d => saida[(q + d) * 4 + 3] && !creme(q + d) && lum(cor(q + d)) > 45)) contorna.push(q); for (const q of contorna) poe(q, [48, 44, 51]); }
const gerada = png(W, H, saida); fs.writeFileSync('arte_casa/cama/cama_jogo.png', gerada);
// se o dono retocou os pixels (cama_editada.png, exportado do editor-pixel, no MESMO tamanho), o jogo usa a versão dele
const EDITADA = 'arte_casa/cama/cama_editada.png'; let arquivo = gerada;
if (fs.existsSync(EDITADA)) { const e = fs.readFileSync(EDITADA); if (e.readUInt32BE(16) !== W || e.readUInt32BE(20) !== H) { console.log(EDITADA + ' precisa ter ' + W + 'x' + H + ' pixels (não mudar o tamanho da tela no editor)'); process.exit(1); } arquivo = e; console.log('usando a cama editada pelo dono'); }
recorte({ w: W, h: H, rgba: saida }, 0, 0, W, H, 8, 'arte_casa/cama/cama_ampliada.png');
recorte({ w: img.w, h: img.h, rgba: limpa }, 0, 60, 1211, 780, 1, 'arte_casa/cama/cama_sem_toalha.png');

fs.writeFileSync('mundo_mapa_cama.js', `// GERADO por faz_cama.mjs: a cama da arte do dono (sem a toalha), já no tamanho do jogo. NÃO editar à mão.
// Desenhada na vista com a cabeceira no fundo à esquerda (vira 3 e 1); as posições 0 e 2 são o espelho (cabeceira no fundo à direita).
const CAMA = (() => {
  const COMP = ${COMP}, LARG = ${LARG}, ALTURA = ${ALT_JOGO + 6}, OX = ${OX}, OY = ${OY};   // cama de ${TIPO}
  const tam = vira => vira % 2 ? [COMP, LARG] : [LARG, COMP];   // [w (x), d (y)] em blocos
  let img = null, esp = null; const sombras = {};
  // sombra no chão em PIXELS (degraus 2:1, sem borda borrada): fica debaixo da cama, dentro da linha dos pés, um pouco mais fraca na beirada
  function sombra(w, d) {
    const k = w + 'x' + d; if (sombras[k]) return sombras[k];
    const cv = document.createElement('canvas'), ox = Math.ceil(d * 64); cv.width = ox + Math.ceil(w * 64) + 1; cv.height = Math.ceil((w + d) * 32) + 1; const c = cv.getContext('2d');
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const sx = i + .5 - ox, sy = j + .5, tx = (sx / 64 + sy / 32) / 2, ty = (sy / 32 - sx / 64) / 2, borda = Math.min(tx, ty, w - tx, d - ty); if (borda < .015) continue; c.fillStyle = borda < .08 ? 'rgba(20,16,14,.14)' : 'rgba(20,16,14,.30)'; c.fillRect(i, j, 1, 1); }
    return (sombras[k] = { cv, ox });
  }
  function desenha(g, m) {
    if (!img) { img = new Image(); img.src = 'data:image/png;base64,${arquivo.toString('base64')}'; }
    if (!img.complete || !img.naturalWidth) return;
    if (!esp) { esp = document.createElement('canvas'); esp.width = img.naturalWidth; esp.height = img.naturalHeight; const e = esp.getContext('2d'); e.translate(esp.width, 0); e.scale(-1, 1); e.drawImage(img, 0, 0); }
    const espelho = !((m.vira || 0) % 2), x = Math.round((m.x - m.y) * 64 + M * 64), y = Math.round((m.x + m.y) * 32);
    const s = sombra(m.w, m.d); g.drawImage(s.cv, x - s.ox, y);
    g.drawImage(espelho ? esp : img, x - (espelho ? img.naturalWidth - OX : OX), y - OY);
  }
  return { desenha, tam, ALTURA };
})();
`);
console.log('mundo_mapa_cama.js gerado: ' + TIPO + ', ' + COMP + ' x ' + LARG + ' blocos, desenho ' + W + 'x' + H);
