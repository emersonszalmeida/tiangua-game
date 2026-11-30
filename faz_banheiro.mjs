// Gera o BANHEIRO da oficina (versão aprovada pelo dono em 2026-11-30): mundo_mapa_banheiro.js, com uma imagem por peça em arte_casa/banheiro/.
// Peças: chuveiro (canto com azulejo e divisória de vidro), pia em gabinete, espelho, armário de remédios, vaso, lixeira, tapete, toalha caída e o piso de ladrilho.
// Para retocar à mão: editar arte_casa/banheiro/<peça>_jogo.png no editor-pixel e salvar como <peça>_editada.png (mesmo tamanho). Uso: node faz_banheiro.mjs
import fs from 'node:fs';
import { png } from './arte_casa/cama/png.mjs';
import { pintor, acaso, tom, CONTORNO } from './arte_casa/pintor.mjs';
const PASTA = 'arte_casa/banheiro/'; fs.mkdirSync(PASTA, { recursive: true });
const W = 120, H = 130, OX = 55, OY = 90;
const LOUCA = [218, 216, 206], CROMO = [196, 204, 212], ESC = [112, 118, 128], MADEIRA = [118, 74, 52], SUJO = [128, 108, 82];
const encardido = (c, a, b, q = .25) => acaso(Math.floor(a) + 13, Math.floor(b) + 7) > .9 ? c.map((v, i) => Math.round(v + (SUJO[i] - v) * q)) : c;
const lados = base => (f, z) => encardido(tom(base, f < -.5 ? 6 : f < .5 ? -14 : -36), f * 9, z);
function oficina() {
  const p = pintor(W, H, OX, OY), { poe, pt } = p;
  const linha = (a, b, c, g = 1) => { const [x0, y0] = pt(...a), [x1, y1] = pt(...b), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) for (let k = 0; k < g; k++) poe(Math.round(x0 + (x1 - x0) * i / n) + k, Math.round(y0 + (y1 - y0) * i / n), c); };
  // coluna redonda: centro (cu, cv), raios ru x rv, de z0 até z0 + alt
  function redondo(cu, cv, z0, ru, rv, alt, topo, lado) {
    const m = new Map(), z1 = z0 + alt;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = x + .5 - OX, sy = y + .5 - OY, st = 2 * (sy + z1), tx = ((st + sx) / 2 - cu) / ru, ty = ((st - sx) / 2 - cv) / rv; let c = null;
      if (tx * tx + ty * ty <= 1) c = topo(tx, ty);
      else { const a = 1 / (4 * ru * ru) + 1 / (4 * rv * rv), u0 = sx / 2 - cu, v0 = -sx / 2 - cv, b = u0 / (ru * ru) + v0 / (rv * rv), k = u0 * u0 / (ru * ru) + v0 * v0 / (rv * rv) - 1, d = b * b - 4 * a * k; if (d >= 0) { const s = (-b + Math.sqrt(d)) / (2 * a), z = s / 2 - sy; if (z >= z0 && z <= z1) c = lado(((s + sx) / 2 - cu) / ru - ((s - sx) / 2 - cv) / rv, z - z0); } }
      if (c) m.set(y * W + x, c); }
    for (const [q, c] of m) { const borda = [1, -1, W, -W].some(d => !m.has(q + d)); poe(q % W, q / W | 0, borda && m.size > 20 ? CONTORNO : c); }
  }
  return { ...p, linha, redondo };
}
const azulejo = (a, z, d) => a % 8 < .9 || z % 8 < .9 ? [142, 136, 122] : encardido(tom([196, 192, 178], d + (acaso(Math.floor(a / 8), Math.floor(z / 8)) > .75 ? -10 : 0)), a, z, .3);
const PECAS = {
  chuveiro({ tela, poe, caixa, linha, redondo }) {
    caixa(0, 0, 0, 29, .6, 70, { topo: () => [168, 162, 148], frente: (a, z) => azulejo(a, z, 0), lado: () => [150, 146, 132] }, [120, 112, 100]);
    caixa(0, 0, 0, .6, 29, 70, { topo: () => [150, 146, 132], frente: () => [150, 146, 132], lado: (a, z) => azulejo(a, z, -22) }, [100, 92, 82]);
    caixa(.6, .6, 0, 27, 27, 3, { topo: (a, b, l, q) => { if (a > l - 2 || b > q - 2) return [212, 210, 200]; const d = Math.hypot(a - 13, b - 14); if (d < 2.6) return d < 1.4 || Math.floor(a + b) % 2 ? [58, 60, 66] : [170, 176, 182]; return a % 6 < .8 || b % 6 < .8 ? [120, 124, 120] : encardido([154, 162, 156], a, b, .35); }, frente: (a, z) => z > 1.8 ? [196, 194, 184] : [140, 138, 128], lado: (a, z) => z > 1.8 ? [166, 164, 154] : [116, 114, 106] });
    linha([1.2, 14, 31], [1.2, 14, 63], CROMO, 2); linha([1.2, 15.6, 31], [1.2, 15.6, 62], ESC);   // cano que sobe dos registros
    linha([1.2, 14, 63], [9, 14, 63], CROMO, 2); linha([1.2, 14, 62], [9, 14, 62], ESC); linha([9, 14, 63], [9.5, 14, 59], CROMO, 2);   // braço
    redondo(10, 14.5, 55.5, 5, 5, 3, (x, y) => x * x + y * y < .5 ? tom(CROMO, -6) : tom(CROMO, 22), (f, z) => z < 1 ? [70, 74, 82] : tom(CROMO, f < -.4 ? -6 : f < .4 ? -30 : -62));   // crivo
    for (const [v, cor] of [[9, [176, 62, 52]], [19, [70, 110, 162]]]) { linha([1.2, v, 31], [1.2, 14, 31], CROMO, 2); caixa(.6, v - 1.8, 29, 2.6, 3.6, 4, { topo: () => tom(CROMO, 24), frente: () => CROMO, lado: (a, z) => a > 1.2 && a < 2.4 && z > 1.4 && z < 2.8 ? cor : tom(CROMO, -22) }); }   // registros: quente e fria
    caixa(17, .6, 30, 10, 4.5, 1.4, { topo: () => tom(CROMO, 10), frente: () => ESC, lado: () => [90, 94, 102] });   // saboneteira
    caixa(18.5, 1.5, 31.4, 2.6, 2.6, 7, { topo: () => [220, 218, 210], frente: (a, z) => z > 5 ? [220, 218, 210] : [92, 132, 108], lado: () => [62, 94, 76] }); caixa(22.5, 1.8, 31.4, 3.5, 2.4, 1.8, { topo: () => [222, 186, 196], frente: () => [188, 148, 160], lado: () => [154, 116, 128] });
    // divisória de vidro (transparente: mistura com o que está atrás) com moldura de alumínio
    const u = 28, v0 = .6, v1 = 27.5, z0 = 3, z1 = 52;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = x + .5 - OX, sy = y + .5 - OY, v = u - sx, z = (u + v) / 2 - sy; if (v < v0 || v > v1 || z < z0 || z > z1) continue; const q = (y * W + x) * 4, moldura = v < v0 + 1.2 || v > v1 - 1.2 || z < z0 + 1.4 || z > z1 - 1.4, brilho = Math.abs(v * .9 + z * .6 - 34) < 2.2 || Math.abs(v * .9 + z * .6 - 41) < .8;
      if (moldura) poe(x, y, v < v0 + 1.2 || z > z1 - 1.4 ? [214, 220, 226] : [128, 134, 144]); else { const f = brilho ? .55 : .26, cor = brilho ? [232, 244, 248] : [156, 198, 206]; if (tela[q + 3]) for (let i = 0; i < 3; i++) tela[q + i] = Math.round(tela[q + i] + (cor[i] - tela[q + i]) * f); else tela.set([...cor, Math.round(f * 255)], q); } }
  },
  pia({ caixa, linha, redondo }) {   // desenhada com a frente para a direita; a folha é espelhada ao gravar
    caixa(0, 1, 0, 14, 28, 22, { topo: () => MADEIRA, frente: () => tom(MADEIRA, -6),
      lado: (a, z, l, h) => { if (z < 2) return [48, 30, 24]; if (z > h - 1.4) return tom(MADEIRA, -34);
        if (a < 10) { if (z % 7 < 1) return tom(MADEIRA, -44); if (Math.abs(a - 5) < 2 && Math.abs((z % 7) - 4.5) < .8) return [204, 188, 150]; return a < 1.2 ? tom(MADEIRA, -34) : tom(MADEIRA, -16 + (z % 7 > 5.8 ? 22 : 0)); }
        const col = a < 19 ? [10.5, 18.5] : [19.5, l - 1], x = a - col[0], lg = col[1] - col[0]; if (x < 0 || x > lg || z > h - 3) return tom(MADEIRA, -42); if (Math.abs(x - (a < 19 ? lg - 1.6 : 1.6)) < .8 && z > 9 && z < 14) return [204, 188, 150]; if (x < 1.2 || z > h - 4.2) return tom(MADEIRA, 6); if (x > lg - 1.2 || z < 3.2) return tom(MADEIRA, -34); return tom(MADEIRA, -18 + (acaso(Math.floor(a / 2), Math.floor(z / 8)) > .7 ? -7 : 0)); } });
    caixa(-.2, 0, 22, 16, 30, 3, { topo: (a, b, l, q) => { const x = (a - l / 2 - .5) / 5.4, y = (b - q / 2) / 8.5, r = x * x + y * y; return r < .12 ? [90, 88, 86] : r < .62 ? [176, 184, 182] : r < .9 ? tom(LOUCA, 14) : r < 1 ? [140, 132, 120] : encardido([190, 178, 156], a, b, .3); }, frente: () => [156, 144, 124], lado: (a, z) => z > 1.6 ? [206, 194, 170] : [140, 128, 110] });
    linha([3, 14, 25.5], [3, 14, 29.5], CROMO, 2); linha([3, 14, 29.5], [6.5, 14, 28.5], CROMO, 2); for (const [v, cor] of [[9.5, [176, 62, 52]], [18.5, [70, 110, 162]]]) linha([3, v, 25.5], [3, v, 27], cor, 2);
    redondo(5, 4, 25, 2, 2, 5.5, () => [60, 90, 74], lados([86, 128, 104])); linha([5, 4, 30], [6, 3, 34], [222, 220, 210]); linha([4.5, 5, 30], [4, 6.5, 33.5], [196, 70, 62]);
    caixa(4, 23, 25, 6, 4.5, 2, { topo: () => [214, 180, 190], frente: () => [180, 140, 152], lado: () => [150, 112, 124] });
  },
  espelho({ caixa }) {   // na parede, virado para a direita; espelhado ao gravar. Sem a luminária (dono, 2026-11-30)
    caixa(0, 0, 36, 1.2, 26, 27, { topo: () => [86, 84, 86], frente: () => [60, 58, 62], lado: (a, z, l, h) => a < 1.4 || a > l - 1.4 || z < 1.4 || z > h - 1.4 ? [66, 54, 50] : Math.abs(a - z * .7 - 3) < 2 ? [150, 172, 178] : Math.abs(a - z * .7 + 6) < .9 ? [136, 158, 166] : tom([86, 106, 116], Math.round(z * .7)) });
  },
  armario({ caixa }) {
    caixa(0, 0, 38, 12, 4.5, 17, { topo: () => tom(LOUCA, 14), frente: (a, z, l, h) => (Math.abs(a - l / 2 - 1) < 1.2 && Math.abs(z - h / 2) < 3.6) || (Math.abs(a - l / 2 - 1) < 3.6 && Math.abs(z - h / 2) < 1.2) ? [66, 132, 84] : a > 1.4 && a < 2.8 && z > 5 && z < 11 ? [90, 90, 94] : z < 1.4 || z > h - 1.4 ? tom(LOUCA, -20) : encardido(LOUCA, a, z), lado: () => tom(LOUCA, -44) });
  },
  vaso({ caixa, linha, redondo }) {
    caixa(0, 0, 10, 12, 4.5, 16, { topo: () => tom(LOUCA, 16), frente: (a, z, l, h) => z > h - 3.5 ? tom(LOUCA, z > h - 2.6 ? 8 : -32) : encardido(tom(LOUCA, -6), a, z), lado: () => tom(LOUCA, -38) });
    linha([2.5, 2, 26.5], [5.5, 2, 26.5], CROMO, 2);
    caixa(1, 4.5, 14, 10, 1.6, 12, { topo: () => tom(LOUCA, 10), frente: (a, z, l, h) => a < 1.5 || a > l - 1.5 || z > h - 1.5 ? LOUCA : tom(LOUCA, -14), lado: () => tom(LOUCA, -34) });
    redondo(6, 10, 0, 3.6, 4.4, 8, () => LOUCA, lados(LOUCA));
    redondo(6, 11, 7, 6.4, 7.2, 6, (x, y) => { const r = x * x + y * y; return r < .28 ? [86, 112, 118] : r < .5 ? [164, 170, 166] : r < .58 ? [112, 110, 102] : tom(LOUCA, 14); }, lados(LOUCA));
  },
  lixeira({ redondo }) { redondo(3.5, 3.5, 0, 3.4, 3.4, 9, (x, y) => x * x + y * y < .5 ? [40, 34, 30] : [132, 136, 140], (f, z) => z > 7.4 ? [150, 156, 160] : Math.floor(f * 4) % 2 ? [92, 96, 102] : [112, 116, 122]); },
  tapete({ caixa }) { caixa(0, 0, 0, 18, 13, .8, { topo: (a, b, l, q) => a < 1.5 || b < 1.5 || a > l - 1.5 || b > q - 1.5 ? [96, 84, 64] : Math.floor(b / 2) % 2 ? [128, 116, 88] : [146, 134, 104], frente: () => [86, 74, 56], lado: () => [70, 60, 46] }); },
  toalha({ caixa }) { caixa(0, 0, 0, 13, 9, 1.4, { topo: (a, b) => Math.abs(a - b * .8 - 3) < 1 || Math.abs(a - 9) < .8 ? [92, 108, 132] : [118, 138, 164], frente: () => [86, 100, 124], lado: () => [66, 80, 102] }); },
};
// medidas no chão (blocos) com a frente para SW (vira ímpar). espelhar = desenhada com a frente para a direita
const MEDIDAS = { chuveiro: { c: .45, l: .45, alt: 70, sombra: false }, pia: { c: .47, l: .25, alt: 36, espelhar: true, sombra: true }, espelho: { c: .41, l: .05, alt: 64, espelhar: true, sombra: false },
  armario: { c: .19, l: .07, alt: 56, sombra: false }, vaso: { c: .2, l: .29, alt: 28, sombra: true }, lixeira: { c: .11, l: .11, alt: 12, sombra: true }, tapete: { c: .28, l: .2, alt: 4, sombra: false }, toalha: { c: .2, l: .14, alt: 4, sombra: false } };
const saida = {};
for (const [nome, m] of Object.entries(MEDIDAS)) {
  const o = oficina(); PECAS[nome](o); const t = o.tela;
  let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t[(y * W + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  x0 -= 4; y0 -= 4; const w = x1 - x0 + 5, h = y1 - y0 + 5, c = Buffer.alloc(w * h * 4); let ox = OX - x0; const oy = OY - y0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const de = ((y + y0) * W + (m.espelhar ? x0 + w - 1 - x : x0 + x)) * 4; t.copy(c, (y * w + x) * 4, de, de + 4); }
  // espelhada: a coluna da origem (OX - x0) vai para w - (OX - x0)
  if (m.espelhar) ox = w - ox;
  const gerada = png(w, h, c); fs.writeFileSync(PASTA + nome + '_jogo.png', gerada);
  const EDITADA = PASTA + nome + '_editada.png'; let arquivo = gerada;
  if (fs.existsSync(EDITADA)) { const e = fs.readFileSync(EDITADA); if (e.readUInt32BE(16) !== w || e.readUInt32BE(20) !== h) { console.log(EDITADA + ' precisa ter ' + w + 'x' + h + ' pixels'); process.exit(1); } arquivo = e; console.log('usando a edição do dono: ' + EDITADA); }
  saida[nome] = { c: m.c, l: m.l, alt: m.alt, sombra: m.sombra, ox, oy, src: 'data:image/png;base64,' + arquivo.toString('base64') };
}
fs.writeFileSync('mundo_mapa_banheiro.js', `// GERADO por faz_banheiro.mjs. NÃO editar à mão.
// Cada peça: vira ímpar = como foi guardada (frente para SW); par = espelhada (frente para SE)
const BANHEIRO = (() => {
  const DADOS = ${JSON.stringify(saida)}, sombras = {};
  function sombra(w, d) {
    const k = w + 'x' + d; if (sombras[k]) return sombras[k]; const M2 = .04, cv = document.createElement('canvas'), ox = Math.ceil((d + M2) * 64) + 2; cv.width = ox + Math.ceil((w + M2) * 64) + 3; cv.height = Math.ceil((w + d + 2 * M2) * 32) + 2; const c = cv.getContext('2d');
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const sx = i + .5 - ox, sy = j + .5, x = (sx / 64 + sy / 32) / 2, y = (sy / 32 - sx / 64) / 2, borda = Math.min(x, y, w + M2 - x, d + M2 - y); if (borda < 0) continue; c.fillStyle = borda < .04 ? 'rgba(20,16,14,.12)' : 'rgba(20,16,14,.24)'; c.fillRect(i, j, 1, 1); }
    return (sombras[k] = { cv, ox });
  }
  function peca(P) {
    let img = null, esp = null;
    return { ALTURA: P.alt, tam: vira => vira % 2 ? [P.c, P.l] : [P.l, P.c],
      desenha(g, m) {
        if (!img) { img = new Image(); img.src = P.src; } if (!img.complete || !img.naturalWidth) return;
        if (!esp) { esp = document.createElement('canvas'); esp.width = img.naturalWidth; esp.height = img.naturalHeight; const e = esp.getContext('2d'); e.translate(esp.width, 0); e.scale(-1, 1); e.drawImage(img, 0, 0); }
        const espelho = !((m.vira || 0) % 2), x = Math.round((m.x - m.y) * 64 + M * 64), y = Math.round((m.x + m.y) * 32);
        if (P.sombra) { const s = sombra(m.w, m.d); g.drawImage(s.cv, x - s.ox, y); }
        g.drawImage(espelho ? esp : img, x - (espelho ? img.naturalWidth - P.ox : P.ox), y - P.oy);
      } };
  }
  const r = {}; for (const [n, P] of Object.entries(DADOS)) r[n] = peca(P);
  // PISO de ladrilho: do tamanho que a peça tiver (o do cômodo), pintado ponto a ponto
  const pisos = {};
  r.piso = { ALTURA: 2, tam: () => [1, 1],
    desenha(g, m) {
      const k = m.w + 'x' + m.d; let p = pisos[k];
      if (!p) { const cv = document.createElement('canvas'), ox = Math.ceil(m.d * 64) + 1; cv.width = ox + Math.ceil(m.w * 64) + 1; cv.height = Math.ceil((m.w + m.d) * 32) + 1; const c = cv.getContext('2d'), acaso = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
        for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const sx = i + .5 - ox, sy = j + .5, u = (2 * sy + sx) / 2, v = (2 * sy - sx) / 2; if (u < 0 || v < 0 || u > m.w * 64 || v > m.d * 64) continue; const iu = Math.floor(u / 10), iv = Math.floor(v / 10);
          let cor = u % 10 < .9 || v % 10 < .9 ? [116, 106, 92] : (iu + iv) % 2 ? [166, 152, 130] : [180, 166, 142]; if (acaso(Math.floor(u) + 13, Math.floor(v) + 7) > .9) cor = cor.map((n, q) => Math.round(n + ([128, 108, 82][q] - n) * .35)); c.fillStyle = 'rgb(' + cor.join(',') + ')'; c.fillRect(i, j, 1, 1); }
        p = pisos[k] = { cv, ox }; }
      g.drawImage(p.cv, Math.round((m.x - m.y) * 64 + M * 64) - p.ox, Math.round((m.x + m.y) * 32));
    } };
  return r;
})();
`);
console.log('banheiro: ' + Object.keys(saida).join(', ') + ' + piso');
