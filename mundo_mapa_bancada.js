// GERADO por faz_bancada.mjs. NÃO editar à mão.
// vira ímpar: frente para SW (encostada na parede do fundo à direita, ao longo de x); par: espelhada, frente para SE
const BANCADA = (() => {
  const COMP = 0.8, LARG = 0.32, ALTURA = 44, OX = 32, OY = 74;
  const tam = vira => vira % 2 ? [COMP, LARG] : [LARG, COMP];
  let img = null, esp = null; const sombras = {};
  function sombra(w, d) {   // sombra em pixels debaixo do tampo
    const k = w + 'x' + d; if (sombras[k]) return sombras[k]; const M2 = .05, cv = document.createElement('canvas'), ox = Math.ceil((d + M2) * 64) + 2; cv.width = ox + Math.ceil((w + M2) * 64) + 3; cv.height = Math.ceil((w + d + 2 * M2) * 32) + 2; const c = cv.getContext('2d');
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const sx = i + .5 - ox, sy = j + .5, x = (sx / 64 + sy / 32) / 2, y = (sy / 32 - sx / 64) / 2, borda = Math.min(x, y, w + M2 - x, d + M2 - y); if (borda < 0) continue; c.fillStyle = borda < .045 ? 'rgba(20,16,14,.12)' : 'rgba(20,16,14,.24)'; c.fillRect(i, j, 1, 1); }
    return (sombras[k] = { cv, ox });
  }
  function desenha(g, m) {
    if (!img) { img = new Image(); img.src = 'data:image/png;base64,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'; }
    if (!img.complete || !img.naturalWidth) return;
    if (!esp) { esp = document.createElement('canvas'); esp.width = img.naturalWidth; esp.height = img.naturalHeight; const e = esp.getContext('2d'); e.translate(esp.width, 0); e.scale(-1, 1); e.drawImage(img, 0, 0); }
    const espelho = !((m.vira || 0) % 2), x = Math.round((m.x - m.y) * 64 + M * 64), y = Math.round((m.x + m.y) * 32);
    const s = sombra(m.w, m.d); g.drawImage(s.cv, x - s.ox, y);
    g.drawImage(espelho ? esp : img, x - (espelho ? img.naturalWidth - OX : OX), y - OY);
  }
  return { desenha, tam, ALTURA };
})();
