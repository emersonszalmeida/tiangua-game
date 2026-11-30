// Gera as CAIXAS DE PAPELÃO da oficina (estilo A, escolhido pelo dono em 2026-11-30): uma pilha e uma caixa solta.
// Saem em arte_casa/caixas/ e em mundo_mapa_pilha.js / mundo_mapa_caixa.js. Para retocar à mão: editar <nome>_jogo.png no editor-pixel e salvar como <nome>_editada.png (mesmo tamanho).
// Uso: node faz_caixas.mjs
import fs from 'node:fs';
import { png, recorte } from './arte_casa/cama/png.mjs';
import { pintor, acaso, tom } from './arte_casa/pintor.mjs';
const PASTA = 'arte_casa/caixas/'; fs.mkdirSync(PASTA, { recursive: true });
const W = 76, H = 82, OX = 28, OY = 44;
const papel = (a, b) => acaso(Math.floor(a), Math.floor(b)) > .86 ? -7 : acaso(Math.floor(a / 3), Math.floor(b / 3) + 5) > .85 ? 5 : 0;
// uma caixa em (u, v, z), tamanho du x dv x dz (pixels do jogo); n = variação de tom e de enfeite
function papelao(p, u, v, z, du, dv, dz, n) {
  const base = [[176, 132, 86], [188, 146, 98], [164, 122, 80]][n % 3], fita = [214, 188, 136];
  p.caixa(u, v, z, du, dv, dz, {
    topo: (a, b, l, q) => Math.abs(b - q / 2) < 2 ? tom(fita, papel(a, b)) : Math.abs(b - q / 2) < 2.9 ? tom(base, -22) : tom(base, 22 + papel(a, b)),
    frente: (a, h, l, alt) => { if (Math.abs(a - l / 2) < 2 && h > alt - 4) return tom(fita, -8); if (h > alt - 1.4) return tom(base, -24);
      if (n === 0 && a > 2.5 && a < 9.5 && h > 3 && h < 9) return Math.floor(h) % 2 === 0 && a > 3.5 && a < 8.5 ? [96, 86, 74] : [232, 224, 204];   // etiqueta
      if (n === 1 && h > 6 && h < 10 && Math.abs(a - 5) < 3 - (h - 3) * .35) return [88, 58, 38]; if (n === 1 && h > 2.5 && h <= 6 && Math.abs(a - 5) < 1) return [88, 58, 38];   // seta "este lado para cima"
      return tom(base, papel(a, h)); },
    lado: (a, h, l, alt) => { if (h > alt - 1.4) return tom(base, -44); if (n === 2 && h > 4 && h < 6 && a > 2 && a < l - 2) return [150, 62, 48]; return tom(base, -28 + papel(a, h)); },
  }, [58, 40, 26]);
}
// grava a peça (PNG, ampliação) e o módulo do jogo; se existir <base>_editada.png do mesmo tamanho, o jogo usa a edição do dono
function grava(NOME, base, monta, comp, larg, altura) {
  const p = pintor(W, H, OX, OY); monta(p); const t = p.tela;
  let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t[(y * W + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  x0 -= 6; y0 -= 6; const w = x1 - x0 + 7, h = y1 - y0 + 7, c = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) t.copy(c, y * w * 4, ((y + y0) * W + x0) * 4, ((y + y0) * W + x0 + w) * 4);
  const gerada = png(w, h, c); fs.writeFileSync(PASTA + base + '_jogo.png', gerada); recorte({ w, h, rgba: c }, 0, 0, w, h, 7, PASTA + base + '_ampliada.png');
  const EDITADA = PASTA + base + '_editada.png'; let arquivo = gerada;
  if (fs.existsSync(EDITADA)) { const e = fs.readFileSync(EDITADA); if (e.readUInt32BE(16) !== w || e.readUInt32BE(20) !== h) { console.log(EDITADA + ' precisa ter ' + w + 'x' + h + ' pixels (não mudar o tamanho da tela no editor)'); process.exit(1); } arquivo = e; console.log('usando a edição do dono: ' + EDITADA); }
  fs.writeFileSync('mundo_mapa_' + base + '.js', `// GERADO por faz_caixas.mjs. NÃO editar à mão.
// vira ímpar: frente para SW (ao longo de x); par: espelhada, frente para SE
const ${NOME} = (() => {
  const COMP = ${comp}, LARG = ${larg}, ALTURA = ${altura}, OX = ${OX - x0}, OY = ${OY - y0};
  const tam = vira => vira % 2 ? [COMP, LARG] : [LARG, COMP];
  let img = null, esp = null; const sombras = {};
  function sombra(w, d) {
    const k = w + 'x' + d; if (sombras[k]) return sombras[k]; const M2 = .05, cv = document.createElement('canvas'), ox = Math.ceil((d + M2) * 64) + 2; cv.width = ox + Math.ceil((w + M2) * 64) + 3; cv.height = Math.ceil((w + d + 2 * M2) * 32) + 2; const c = cv.getContext('2d');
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
  console.log(base + ': ' + comp + ' x ' + larg + ' blocos, desenho ' + w + 'x' + h);
}
// pilha: 1,25 x 0,75 m, cerca de 1 m de altura; solta: 0,75 x 0,6 x 0,45 m (1 bloco = 2,5 m)
grava('PILHA_CAIXAS', 'pilha', p => { papelao(p, 0, 0, 0, 18, 19, 15, 0); papelao(p, 18.5, 2, 0, 13.5, 17, 11, 1); papelao(p, 2.5, 2, 15, 15, 14, 11, 2); }, .5, .3, 30);
grava('CAIXA_SOLTA', 'caixa', p => papelao(p, 0, 0, 0, 19.2, 15.4, 14, 1), .3, .24, 18);
