// Gera a GELADEIRA: arte_casa/geladeira/geladeira_jogo.png e mundo_mapa_geladeira.js.
// Modelo A (duplex branca, ímãs e bilhete), um pouco suja e sem ferrugem (escolha do dono, 2026-11-30).
// Para retocar à mão: editar geladeira_jogo.png no editor-pixel e salvar como geladeira_editada.png (mesmo tamanho). Uso: node faz_geladeira.mjs
import fs from 'node:fs';
import { png, recorte } from './arte_casa/cama/png.mjs';
import { pintor, acaso, tom } from './arte_casa/pintor.mjs';
const PASTA = 'arte_casa/geladeira/'; fs.mkdirSync(PASTA, { recursive: true });
// medidas: 0,75 m de largura x 0,7 m de fundo x 1,8 m de altura (1 bloco = 2,5 m)
const COMP = .3, LARG = .28, L = COMP * 64, P = LARG * 64, A = 60;
const OX = Math.round(P) + 8, OY = A + 10, W = OX + Math.ceil(L) + 8, H = OY + Math.ceil((L + P) / 2) + 6;
const BRANCO = [212, 216, 214], CROMO = [214, 220, 226], SOMBRA = [96, 98, 104], ENCARDIDO = [128, 112, 86];
// mistura a cor com o encardido (quanto = 0 a 1)
const suja = (c, quanto) => c.map((v, i) => Math.round(v + (ENCARDIDO[i] - v) * Math.max(0, Math.min(1, quanto))));
// sujeira em poucos tons: poeira junto do chão, manchas soltas e escorridos
function sujeira(c, a, z, semente) {
  const n = acaso(Math.floor(a / 2) + semente, Math.floor(z / 2)), grao = acaso(Math.floor(a) + semente + 31, Math.floor(z));
  if (z < 14 && grao > .3 + z * .045) return suja(c, z < 8 ? .38 : .24);
  if (acaso(Math.floor(a / 4) + semente + 9, Math.floor(z / 5)) > .86 && n > .4) return suja(c, .2);   // mancha
  if (grao > .965) return suja(c, .32);   // pontinhos
  if (acaso(Math.floor(a) + semente + 57, 1) > .86 && acaso(Math.floor(a) + semente, Math.floor((z + a * 3) / 13)) > .62) return suja(c, .14);   // escorrido
  return c;
}
const { tela, caixa } = pintor(W, H, OX, OY);
const R = 1.5, redondo = (a, z, l, h) => Math.hypot(Math.max(R - a, 0), Math.max(z - (h - R), 0)) <= R;
for (const [u, v] of [[1, P - 4], [L - 4, P - 4], [L - 4, 1]]) caixa(u, v, 0, 3, 3, 3, { topo: () => [40, 40, 44], frente: () => [40, 40, 44], lado: () => [30, 30, 34] });
caixa(0, 0, 3, L, P, A - 3, {
  topo: (a, b, l, p) => { const naFrente = a > l - R && b > p - R, da = Math.max(R - a, a - (l - R), 0), db = Math.max(R - b, b - (p - R), 0); if (!naFrente && Math.hypot(da, db) > R) return null; const c = tom(BRANCO, a < 1.5 || b < 1.5 ? 6 : 18); return acaso(Math.floor(a / 2) + 3, Math.floor(b / 2)) > .8 ? suja(c, .17) : c; },
  lado: (a, z, l, h) => { if (!redondo(a, z, l, h)) return null; if (z < 4) return [58, 58, 62]; return sujeira(tom(BRANCO, a < 2 ? -18 : -38), a, z, 200); },
  frente: (a, z, l, h) => {
    if (!redondo(a, z, l, h)) return null;
    if (z < 4) return Math.floor(a) % 3 === 0 && z > 1 && z < 3 ? [24, 24, 28] : [62, 62, 66];   // grade de baixo
    const div = h * .66; let c = tom(BRANCO, a < 3 ? 14 : a > l - 3 ? -14 : 0);
    if (Math.abs(z - div) < .8) return SOMBRA; if (Math.abs(z - div - 1.4) < .6) c = tom(BRANCO, 22);
    // puxadores em pé, do lado direito
    for (const [z0, z1] of [[div + 4, div + 14], [div - 17, div - 4]]) { if (a > l - 5 && a < l - 3 && z > z0 && z < z1) return z > z1 - 1.5 || z < z0 + 1.5 ? [150, 154, 162] : CROMO; if (a > l - 3 && a < l - 1.8 && z > z0 - 1 && z < z1 - 1) return SOMBRA; }
    // ímãs e um bilhete
    if (a > 4 && a < 10 && z > div - 14 && z < div - 6) return Math.floor(z) % 2 && a > 5 && a < 9 ? [150, 146, 132] : [236, 230, 204];
    if (Math.abs(a - 7) < 1.2 && Math.abs(z - (div - 6)) < 1.2) return [196, 58, 48];
    if (Math.abs(a - 6) < 1.3 && Math.abs(z - (div + 8)) < 1.3) return [66, 112, 168];
    if (Math.abs(a - 10.5) < 1.2 && Math.abs(z - (div + 5)) < 1.2) return [226, 178, 60];
    // marcas de mão encardidas perto dos puxadores
    for (const zm of [div + 7, div - 9]) { const d = Math.hypot(a - (l - 8), (z - zm) * .8); if (d < 3.6 && acaso(Math.floor(a), Math.floor(z) + 90) > .25 + d * .13) return suja(c, .26); }
    return sujeira(c, a, z, 0);
  },
});

const gerada = png(W, H, tela); fs.writeFileSync(PASTA + 'geladeira_jogo.png', gerada);
recorte({ w: W, h: H, rgba: tela }, 0, 0, W, H, 7, PASTA + 'geladeira_ampliada.png');
const EDITADA = PASTA + 'geladeira_editada.png'; let arquivo = gerada;
if (fs.existsSync(EDITADA)) { const e = fs.readFileSync(EDITADA); if (e.readUInt32BE(16) !== W || e.readUInt32BE(20) !== H) { console.log(EDITADA + ' precisa ter ' + W + 'x' + H + ' pixels (não mudar o tamanho da tela no editor)'); process.exit(1); } arquivo = e; console.log('usando a geladeira editada pelo dono'); }
fs.writeFileSync('mundo_mapa_geladeira.js', `// GERADO por faz_geladeira.mjs. NÃO editar à mão.
// vira ímpar: porta para SW (ao longo de x); par: espelhada, porta para SE (encostada na parede do fundo à esquerda)
const GELADEIRA = (() => {
  const COMP = ${COMP}, LARG = ${LARG}, ALTURA = ${A + 6}, OX = ${OX}, OY = ${OY};
  const tam = vira => vira % 2 ? [COMP, LARG] : [LARG, COMP];
  let img = null, esp = null; const sombras = {};
  function sombra(w, d) {
    const k = w + 'x' + d; if (sombras[k]) return sombras[k]; const M2 = .06, cv = document.createElement('canvas'), ox = Math.ceil((d + M2) * 64) + 2; cv.width = ox + Math.ceil((w + M2) * 64) + 3; cv.height = Math.ceil((w + d + 2 * M2) * 32) + 2; const c = cv.getContext('2d');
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
console.log('geladeira gerada: ' + COMP + ' x ' + LARG + ' blocos, desenho ' + W + 'x' + H);
