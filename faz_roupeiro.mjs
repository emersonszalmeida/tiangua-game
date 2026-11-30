// Gera o GUARDA-ROUPA: arte_casa/guarda_roupa/guarda_roupa_jogo.png e mundo_mapa_roupeiro.js.
// Desenho próprio, feito por código no tamanho do jogo (dono, 2026-11-30: duas portas, sem adesivo; depois pediu para tirar a bola de basquete e as roupas penduradas).
// Para retocar à mão: editar o guarda_roupa_jogo.png no editor-pixel e salvar como guarda_roupa_editado.png na mesma pasta (mesmo tamanho). Uso: node faz_roupeiro.mjs
import fs from 'node:fs';
import { png, recorte } from './arte_casa/cama/png.mjs';
const PASTA = 'arte_casa/guarda_roupa/'; fs.mkdirSync(PASTA, { recursive: true });
// medidas no chão, em blocos (1 bloco = 2,5 m): 1,6 m de largura x 0,7 m de fundo; 2,2 m de altura (pixels do jogo)
const COMP = .64, LARG = .28, WP = COMP * 64, DP = LARG * 64, ALTO = 74;
const OX = Math.round(DP) + 10, OY = 96, W = OX + Math.ceil(WP) + 10, H = OY + Math.ceil((WP + DP) / 2) + 6;
const tela = Buffer.alloc(W * H * 4), CONTORNO = [34, 22, 18];
const poe = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) tela.set([c[0], c[1], c[2], 255], (y * W + x) * 4); };
const acaso = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
const tom = (c, d) => c.map(v => Math.max(0, Math.min(255, v + d)));
// veio da madeira: riscos ao comprido (b), em poucos tons
function madeira(base, a, b) { const col = Math.floor(a / 2), t = acaso(col, Math.floor(b / 11 + acaso(col, 3) * 5)); if (acaso(Math.floor(a), Math.floor(b / 15) + 40) > .93) return tom(base, -16); return tom(base, t < .22 ? -8 : t > .8 ? 7 : 0); }
// caixa em perspectiva 2:1: u ao longo da largura, v do fundo, z para cima (pixels). Cada face tem a própria textura; devolver null deixa o ponto vazio
function caixa(u0, v0, z0, du, dv, dz, tex) {
  const m = new Map(), u1 = u0 + du, v1 = v0 + dv, z1 = z0 + dz;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = x + .5 - OX, sy = y + .5 - OY; let c = null;
    const s = 2 * (sy + z1), tu = (s + sx) / 2, tv = (s - sx) / 2;
    if (tu >= u0 && tu <= u1 && tv >= v0 && tv <= v1) c = tex.topo(tu - u0, tv - v0, du, dv);
    else { const fu = sx + v1, fz = (fu + v1) / 2 - sy;
      if (fu >= u0 && fu <= u1 && fz >= z0 && fz <= z1) c = tex.frente(fu - u0, fz - z0, du, dz);
      else { const lv = u1 - sx, lz = (u1 + lv) / 2 - sy; if (lv >= v0 && lv <= v1 && lz >= z0 && lz <= z1) c = tex.lado(lv - v0, lz - z0, dv, dz); } }
    if (c) m.set(y * W + x, c); }
  for (const [q, c] of m) { const borda = [1, -1, W, -W].some(d => !m.has(q + d)); poe(q % W, q / W | 0, borda ? CONTORNO : c); }
}
const FRENTE = [124, 88, 58], LADO = [92, 64, 45], TOPO = [146, 108, 72];
// rodapé com pés (o meio é vazado)
caixa(1, 1, 0, WP - 2, DP - 2, 6, {
  topo: () => [70, 48, 34],
  frente: (a, z, l) => z < 2.6 && a > 5 && a < l - 5 ? null : madeira([76, 52, 36], z, a),
  lado: (a, z, l) => z < 2.6 && a > 4 && a < l - 4 ? null : madeira([58, 40, 30], z, a),
});
// corpo com as duas portas
caixa(0, 0, 5, WP, DP, ALTO - 10, {
  topo: () => TOPO,
  frente: (a, z, l, h) => {
    if (z > h - 1.5) return tom(FRENTE, -34);   // sombra debaixo da cimalha
    const meio = l / 2; if (Math.abs(a - meio) < .6) return CONTORNO; if (Math.abs(a - meio - 1) < .5) return tom(FRENTE, 22);
    // puxadores
    for (const px of [meio - 3.5, meio + 3.5]) if (Math.abs(a - px) < 1) { if (z > 27 && z <= 34) return z > 32 ? [222, 208, 172] : [170, 152, 118]; if (z > 25.5 && z <= 27) return [52, 34, 24]; }
    const porta = a < meio ? [1.5, meio - 1] : [meio + 1.5, l - 1.5], x = a - porta[0], lp = porta[1] - porta[0], zi = 3, zf = h - 4;
    if (x >= 0 && x <= lp && z >= zi && z <= zf) {
      const gx0 = x - 2.5, gx1 = lp - 2.5 - x, gz0 = z - zi - 3, gz1 = zf - 3 - z;
      if (gx0 >= -.5 && gx1 >= -.5 && gz0 >= -.5 && gz1 >= -.5) {   // almofada da porta: sulco escuro com um fio de luz
        if (gx0 < .5 || gz1 < .6) return tom(FRENTE, -30); if (gx1 < .5 || gz0 < .6) return tom(FRENTE, 24); return madeira(tom(FRENTE, 4), a, z); }
      return madeira(FRENTE, a, z); }
    return madeira(tom(FRENTE, -14), a, z);
  },
  lado: (a, z, l, h) => z > h - 1.5 ? tom(LADO, -28) : a < 1.2 || a > l - 1.2 ? tom(LADO, -12) : madeira(LADO, a, z),
});
// cimalha: passa só 1 pixel da largura do móvel de cada lado (dono, 2026-11-30)
caixa(-.5, -.5, ALTO - 5, WP + 1, DP + 1, 5, {
  topo: (a, b, l, p) => a < 2 || b < 2 || a > l - 2 || b > p - 2 ? tom(TOPO, 16) : madeira(TOPO, b, a),
  frente: (a, z) => z > 3.4 ? tom(FRENTE, 30) : z < 1.4 ? tom(FRENTE, -30) : tom(FRENTE, 2),
  lado: (a, z) => z > 3.4 ? tom(LADO, 24) : z < 1.4 ? tom(LADO, -24) : LADO,
});
// mala velha em cima
const COURO = [104, 82, 50];
caixa(21, 3, ALTO, 17, 12, 7, {
  topo: (a, b, l) => Math.abs(a - 4) < 1 || Math.abs(a - l + 4) < 1 ? [60, 44, 30] : tom(COURO, 18),
  frente: (a, z, l) => Math.abs(a - 4) < 1 || Math.abs(a - l + 4) < 1 ? [54, 38, 26] : Math.abs(a - l / 2) < 1.5 && z > 4 ? [196, 170, 110] : z > 4.4 && z < 5.4 ? tom(COURO, -26) : COURO,
  lado: (a, z) => z > 4.4 && z < 5.4 ? tom(COURO, -40) : tom(COURO, -22),
});
// alça da mala
caixa(26, 7.5, ALTO + 7, 7, 2, 2, { topo: () => [70, 48, 30], frente: (a) => a > 1.5 && a < 5.5 ? null : [56, 38, 24], lado: () => [44, 30, 20] });
const gerada = png(W, H, tela); fs.writeFileSync(PASTA + 'guarda_roupa_jogo.png', gerada);
recorte({ w: W, h: H, rgba: tela }, 0, 0, W, H, 7, PASTA + 'guarda_roupa_ampliado.png');
const EDITADO = PASTA + 'guarda_roupa_editado.png'; let arquivo = gerada;
if (fs.existsSync(EDITADO)) { const e = fs.readFileSync(EDITADO); if (e.readUInt32BE(16) !== W || e.readUInt32BE(20) !== H) { console.log(EDITADO + ' precisa ter ' + W + 'x' + H + ' pixels (não mudar o tamanho da tela no editor)'); process.exit(1); } arquivo = e; console.log('usando o guarda-roupa editado pelo dono'); }
fs.writeFileSync('mundo_mapa_roupeiro.js', `// GERADO por faz_roupeiro.mjs. NÃO editar à mão.
// vira ímpar: portas para SW (encostado na parede do fundo à direita, ao longo de x); par: espelhado, portas para SE (parede do fundo à esquerda)
const ROUPEIRO = (() => {
  const COMP = ${COMP}, LARG = ${LARG}, ALTURA = ${ALTO + 14}, OX = ${OX}, OY = ${OY};
  const tam = vira => vira % 2 ? [COMP, LARG] : [LARG, COMP];
  let img = null, esp = null; const sombras = {};
  function sombra(w, d) {   // sombra em pixels no chão, como a da cama: um pouco para a frente do móvel
    const k = w + 'x' + d; if (sombras[k]) return sombras[k]; const M2 = .07, cv = document.createElement('canvas'), ox = Math.ceil((d + M2) * 64) + 2; cv.width = ox + Math.ceil((w + M2) * 64) + 3; cv.height = Math.ceil((w + d + 2 * M2) * 32) + 2; const c = cv.getContext('2d');
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const sx = i + .5 - ox, sy = j + .5, x = (sx / 64 + sy / 32) / 2, y = (sy / 32 - sx / 64) / 2, borda = Math.min(x, y, w + M2 - x, d + M2 - y); if (borda < 0) continue; c.fillStyle = borda < .045 ? 'rgba(20,16,14,.14)' : 'rgba(20,16,14,.28)'; c.fillRect(i, j, 1, 1); }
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
console.log('guarda-roupa gerado: ' + COMP + ' x ' + LARG + ' blocos, desenho ' + W + 'x' + H);
