// Gera a BANCADA DA OFICINA (a opção A que o dono escolheu em 2026-11-30, com o rádio em cima): arte_casa/bancada/bancada_jogo.png e mundo_mapa_bancada.js.
// Gera também a CÔMODA do quarto, de duas gavetas (2026-11-30, no lugar da bancada antiga): comoda_jogo.png e mundo_mapa_comoda.js.
// Para retocar à mão: editar bancada_jogo.png no editor-pixel e salvar como bancada_editada.png (mesmo tamanho). Uso: node faz_bancada.mjs
import fs from 'node:fs';
import { png, lePng, recorte } from './arte_casa/cama/png.mjs';
const PASTA = 'arte_casa/bancada/'; fs.mkdirSync(PASTA, { recursive: true });
// medidas: 2,0 m de largura x 0,8 m de fundo x 0,9 m de altura (1 bloco = 2,5 m). A atual do jogo mede 4,25 x 1,75 m
const COMP = .8, LARG = .32, WP = COMP * 64, DP = LARG * 64, TAMPO = 30;
const OX = Math.round(DP) + 12, OY = 74, W = OX + Math.ceil(WP) + 12, H = OY + Math.ceil((WP + DP) / 2) + 8, CONTORNO = [30, 22, 20];
const acaso = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
const tom = (c, d) => c.map(v => Math.max(0, Math.min(255, v + d)));
const madeira = (base, a, b) => { const col = Math.floor(a / 2), t = acaso(col, Math.floor(b / 12 + acaso(col, 3) * 5)); if (acaso(Math.floor(a), Math.floor(b / 16) + 40) > .93) return tom(base, -16); return tom(base, t < .22 ? -8 : t > .8 ? 7 : 0); };

function pintor() {
  const tela = Buffer.alloc(W * H * 4);
  const poe = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) tela.set([c[0], c[1], c[2], 255], (y * W + x) * 4); };
  const pt = (u, v, z) => [OX + u - v, OY + (u + v) / 2 - z];
  function caixa(u0, v0, z0, du, dv, dz, tex) {
    const m = new Map(), u1 = u0 + du, v1 = v0 + dv, z1 = z0 + dz;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = x + .5 - OX, sy = y + .5 - OY; let c = null; const s = 2 * (sy + z1), tu = (s + sx) / 2, tv = (s - sx) / 2;
      if (tu >= u0 && tu <= u1 && tv >= v0 && tv <= v1) c = tex.topo(tu - u0, tv - v0, du, dv);
      else { const fu = sx + v1, fz = (fu + v1) / 2 - sy; if (fu >= u0 && fu <= u1 && fz >= z0 && fz <= z1) c = tex.frente(fu - u0, fz - z0, du, dz);
        else { const lv = u1 - sx, lz = (u1 + lv) / 2 - sy; if (lv >= v0 && lv <= v1 && lz >= z0 && lz <= z1) c = tex.lado(lv - v0, lz - z0, dv, dz); } }
      if (c) m.set(y * W + x, c); }
    for (const [q, c] of m) { const borda = [1, -1, W, -W].some(d => !m.has(q + d)); poe(q % W, q / W | 0, borda && m.size > 24 ? CONTORNO : c); }
  }
  const lisa = (base, claro = 16, escuro = -20) => ({ topo: () => tom(base, claro), frente: () => base, lado: () => tom(base, escuro) });
  function linha(a, b, c, grossa = 1) { const [x0, y0] = pt(...a), [x1, y1] = pt(...b), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let k = 0; k < grossa; k++) poe(x, y + k, c); } }
  return { tela, poe, pt, caixa, lisa, linha };
}
const FERRO = [66, 70, 78], CLARO = [176, 182, 190], MAD = [128, 90, 56];
function bancada() {
  const { tela, poe, pt, caixa, lisa, linha } = pintor();
  const perna = (u, v) => caixa(u, v, 0, 3.5, 3.5, TAMPO - 4, lisa(FERRO, 10, -18));
  perna(1, 1); perna(WP - 4.5, 1); perna(1, DP - 4.5);
  // prateleira de baixo, com caixa de ferramentas e caixa de papelão
  caixa(2, 2, 6, WP - 4, DP - 4, 2.5, { topo: (a, b) => madeira([110, 78, 50], b, a), frente: () => [84, 58, 40], lado: () => [66, 46, 32] });
  caixa(7, 5, 8.5, 17, 10, 8, { topo: (a, b, l, p) => Math.abs(b - p / 2) < 1 && a > 4 && a < l - 4 ? [60, 60, 66] : [196, 66, 52], frente: (a, z, l) => z > 5 && z < 6.2 ? [96, 28, 24] : Math.abs(a - l / 2) < 1.5 && z > 3 && z < 5 ? CLARO : [164, 46, 38], lado: () => [124, 32, 28] });
  caixa(30, 4, 8.5, 13, 12, 10, { topo: (a, b, l) => Math.abs(a - l / 2) < 1 ? [150, 116, 70] : [188, 150, 96], frente: (a, z, l) => Math.abs(a - l / 2) < 1 && z > 6 ? [130, 98, 58] : [160, 124, 78], lado: () => [124, 94, 60] });
  perna(WP - 4.5, DP - 4.5);
  // gaveta
  caixa(WP - 24, 3, TAMPO - 10, 19, DP - 4, 6, { topo: () => MAD, frente: (a, z, l) => z > 2.4 && z < 3.8 && Math.abs(a - l / 2) < 3.5 ? [206, 196, 170] : a < 1.2 || a > l - 1.2 || z > 4.8 ? [78, 54, 36] : madeira([112, 78, 50], z, a), lado: () => [78, 54, 36] });
  // tampo grosso com cinta de ferro na frente
  caixa(-1, -1, TAMPO - 4, WP + 2, DP + 2, 4, {
    topo: (a, b, l, p) => { if (b > p - 1.5) return [150, 154, 162]; if (Math.hypot(a - 33, (b - 12) * 1.4) < 4.5) return [112, 80, 54]; if (Math.abs(b % 7) < .6) return [118, 84, 54]; return madeira([150, 108, 68], b, a); },
    frente: (a, z) => z > 2.6 ? [160, 164, 172] : madeira([108, 76, 50], z, a), lado: (a, z) => z > 2.6 ? [112, 116, 126] : [82, 58, 40] });
  // morsa na ponta esquerda
  const AZUL = [54, 84, 112];
  caixa(3, DP - 10, TAMPO, 9, 8, 2.5, lisa(AZUL)); caixa(4, DP - 9, TAMPO + 2.5, 2.5, 6, 6, lisa(AZUL, 24)); caixa(9, DP - 9, TAMPO + 2.5, 2.5, 6, 6, lisa(AZUL, 24));
  linha([11.5, DP - 6, TAMPO + 4], [16, DP - 6, TAMPO + 4], CLARO); linha([16, DP - 6, TAMPO + 1.5], [16, DP - 6, TAMPO + 7], CLARO);
  // ferramentas soltas no tampo
  const z = TAMPO + .6;
  linha([20, 6, z], [31, 12, z], [60, 62, 70], 2); linha([20, 6, z + .6], [30, 11.5, z + .6], CLARO); caixa(18, 3.5, TAMPO, 3.5, 3.5, 1.2, lisa(CLARO));   // chave inglesa
  linha([33, 15, z], [39, 18, z], [232, 186, 58], 2); linha([39, 18, z], [45, 19.5, z], CLARO);   // chave de fenda
  caixa(20, 14, TAMPO, 8, 5, 1.2, { topo: (a, b) => (a + b) % 4 < 1.4 ? [96, 40, 36] : [140, 62, 52], frente: () => [96, 40, 36], lado: () => [80, 32, 30] });   // pano
  for (const [u, v] of [[31, 11], [34, 12.5], [30, 8]]) { const [x, y] = pt(u, v, z); poe(Math.round(x), Math.round(y), [214, 208, 196]); poe(Math.round(x) + 1, Math.round(y), [110, 108, 104]); }
  caixa(18, 1.5, TAMPO, 4.5, 4.5, 8, lisa([88, 112, 70])); caixa(19.5, 3, TAMPO + 8, 1.5, 1.5, 2.5, lisa([200, 196, 184]));   // lata de óleo
  // rádio de bancada, com antena
  caixa(36, 2, TAMPO, 13, 7, 10, { topo: () => [98, 104, 92], lado: () => [52, 56, 49], frente: (a, z, l) => a > 1.5 && a < 7.5 && z > 1.5 && z < 8 ? (Math.floor(z) % 2 ? [34, 36, 32] : [62, 66, 58]) : Math.abs(a - 10) < 1.2 && z > 5 && z < 7.5 ? [226, 168, 76] : Math.abs(a - 10) < 1.2 && z > 2 && z < 3.5 ? [190, 192, 196] : [74, 80, 70] });
  linha([47, 3, TAMPO + 10], [50, 1, TAMPO + 24], CLARO); { const [x, y] = pt(50, 1, TAMPO + 24); poe(Math.round(x), Math.round(y) - 1, [226, 226, 230]); }
  return tela;
}
// grava a peça (PNG, ampliação) e o módulo do jogo; se existir <nome>_editada.png do mesmo tamanho, o jogo usa a edição do dono
function grava(nome, base, pixels, w, h, ox, oy, comp, larg, altura) {
  const gerada = png(w, h, pixels); fs.writeFileSync(PASTA + base + '_jogo.png', gerada);
  recorte({ w, h, rgba: pixels }, 0, 0, w, h, 7, PASTA + base + '_ampliada.png');
  const EDITADA = PASTA + base + '_editada.png'; let arquivo = gerada;
  if (fs.existsSync(EDITADA)) { const e = fs.readFileSync(EDITADA); if (e.readUInt32BE(16) !== w || e.readUInt32BE(20) !== h) { console.log(EDITADA + ' precisa ter ' + w + 'x' + h + ' pixels (não mudar o tamanho da tela no editor)'); process.exit(1); } arquivo = e; console.log('usando a edição do dono: ' + EDITADA); }
  fs.writeFileSync('mundo_mapa_' + base + '.js', `// GERADO por faz_bancada.mjs. NÃO editar à mão.
// vira ímpar: frente para SW (encostada na parede do fundo à direita, ao longo de x); par: espelhada, frente para SE
const ${nome} = (() => {
  const COMP = ${comp}, LARG = ${larg}, ALTURA = ${altura}, OX = ${ox}, OY = ${oy};
  const tam = vira => vira % 2 ? [COMP, LARG] : [LARG, COMP];
  let img = null, esp = null; const sombras = {};
  function sombra(w, d) {   // sombra em pixels debaixo do tampo
    const k = w + 'x' + d; if (sombras[k]) return sombras[k]; const M2 = .05, cv = document.createElement('canvas'), ox = Math.ceil((d + M2) * 64) + 2; cv.width = ox + Math.ceil((w + M2) * 64) + 3; cv.height = Math.ceil((w + d + 2 * M2) * 32) + 2; const c = cv.getContext('2d');
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const sx = i + .5 - ox, sy = j + .5, x = (sx / 64 + sy / 32) / 2, y = (sy / 32 - sx / 64) / 2, borda = Math.min(x, y, w + M2 - x, d + M2 - y); if (borda < 0) continue; c.fillStyle = borda < .045 ? 'rgba(20,16,14,.12)' : 'rgba(20,16,14,.24)'; c.fillRect(i, j, 1, 1); }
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
  console.log(base + ': ' + comp + ' x ' + larg + ' blocos, desenho ' + w + 'x' + h);
}
grava('BANCADA', 'bancada', bancada(), W, H, OX, OY, COMP, LARG, TAMPO + 14);
// ---- cômoda do quarto, de duas gavetas (dono, 2026-11-30: no lugar da mesinha): 0,8 x 0,5 m, 0,7 m de altura, na madeira do guarda-roupa,
// com o que antes ficava na bancada antiga em cima: caderno, curativo, chave de roda e dinheiro
function comoda() {
  const { tela, poe, pt, caixa, linha } = pintor(), L = .32 * 64, P = .2 * 64, A = 24, z = A + .6;
  const FRENTE = [124, 88, 58], LADO = [92, 64, 45], TOPO = [146, 108, 72];
  // rodapé com pés (o meio é vazado)
  caixa(.5, .5, 0, L - 1, P - 1, 4, { topo: () => [70, 48, 34], frente: (a, z, l) => z < 2 && a > 3.5 && a < l - 3.5 ? null : madeira([76, 52, 36], z, a), lado: (a, z, l) => z < 2 && a > 3 && a < l - 3 ? null : madeira([58, 40, 30], z, a) });
  caixa(0, 0, 3, L, P, A - 6, {
    topo: () => TOPO,
    frente: (a, z, l, h) => {
      if (z > h - 1.2) return tom(FRENTE, -34);
      const meio = h / 2 - .4, g0 = z < meio ? [1, meio - .6] : [meio + .6, h - 1.8], x = a - 1.5, lg = l - 3, y = z - g0[0], ag = g0[1] - g0[0];
      if (x < 0 || x > lg || y < 0 || y > ag) return tom(FRENTE, -30);   // vão entre as gavetas
      if (Math.abs(a - l / 2) < 2.6 && Math.abs(y - ag / 2) < .9) return y > ag / 2 ? [222, 208, 172] : [150, 134, 104];   // puxador
      if (Math.abs(a - l / 2) < 2.6 && Math.abs(y - ag / 2 + 1.5) < .7) return [56, 38, 26];
      if (y > ag - 1 || x < 1) return tom(FRENTE, 24); if (y < 1 || x > lg - 1) return tom(FRENTE, -18);
      return madeira(tom(FRENTE, 4), z, a); },
    lado: (a, z, l, h) => z > h - 1.2 ? tom(LADO, -28) : a < 1.2 || a > l - 1.2 ? tom(LADO, -12) : madeira(LADO, a, z),
  });
  // tampo: passa só 1 pixel do corpo
  caixa(-.5, -.5, A - 3, L + 1, P + 1, 3, { topo: (a, b, l, p) => a < 1.5 || b < 1.5 || a > l - 1.5 || b > p - 1.5 ? tom(TOPO, 16) : madeira(TOPO, b, a), frente: (a, z) => z > 1.6 ? tom(FRENTE, 30) : tom(FRENTE, -8), lado: (a, z) => z > 1.6 ? tom(LADO, 22) : tom(LADO, -10) });
  caixa(1.5, 2, A, 7, 8, 1.4, { topo: a => a < 1.5 ? [90, 34, 30] : [154, 60, 50], frente: () => [226, 218, 196], lado: () => [190, 182, 162] });   // caderno
  caixa(12, 1, A, 5.5, 4.5, 3, { topo: (a, b, l, p) => Math.abs(a - l / 2) < .8 || Math.abs(b - p / 2) < .8 ? [196, 56, 48] : [226, 222, 212], frente: () => [196, 190, 178], lado: () => [166, 160, 150] });   // curativo
  caixa(11, 7, A, 5, 4, .8, { topo: (a, b) => (a + b) % 3 < 1 ? [88, 112, 74] : [124, 150, 102], frente: () => [88, 112, 74], lado: () => [70, 90, 60] });   // dinheiro
  linha([15.5, 5.5, z], [19.5, 11, z], [70, 74, 82], 2); linha([19, 6.5, z], [15.5, 9.5, z], [160, 166, 176]);   // chave de roda
  for (const [u, v] of [[9.5, 10.5], [18, 3]]) { const [x, y] = pt(u, v, z); poe(Math.round(x), Math.round(y), [226, 184, 76]); }   // moedas
  return tela;
}
// recorta a cômoda com 6 pixels de margem
{ const t = comoda(); let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t[(y * W + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  x0 -= 6; y0 -= 6; const w = x1 - x0 + 7, h = y1 - y0 + 7, c = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) t.copy(c, y * w * 4, ((y + y0) * W + x0) * 4, ((y + y0) * W + x0 + w) * 4);
  grava('COMODA', 'comoda', c, w, h, OX - x0, OY - y0, .32, .2, 32); }
