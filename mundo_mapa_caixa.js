// GERADO por faz_caixas.mjs. NÃO editar à mão.
// vira ímpar: frente para SW (ao longo de x); par: espelhada, frente para SE
const CAIXA_SOLTA = (() => {
  const COMP = 0.3, LARG = 0.24, ALTURA = 18, OX = 21, OY = 20;
  const tam = vira => vira % 2 ? [COMP, LARG] : [LARG, COMP];
  let img = null, esp = null; const sombras = {};
  function sombra(w, d) {
    const k = w + 'x' + d; if (sombras[k]) return sombras[k]; const M2 = .05, cv = document.createElement('canvas'), ox = Math.ceil((d + M2) * 64) + 2; cv.width = ox + Math.ceil((w + M2) * 64) + 3; cv.height = Math.ceil((w + d + 2 * M2) * 32) + 2; const c = cv.getContext('2d');
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const sx = i + .5 - ox, sy = j + .5, x = (sx / 64 + sy / 32) / 2, y = (sy / 32 - sx / 64) / 2, borda = Math.min(x, y, w + M2 - x, d + M2 - y); if (borda < 0) continue; c.fillStyle = borda < .045 ? 'rgba(20,16,14,.14)' : 'rgba(20,16,14,.28)'; c.fillRect(i, j, 1, 1); }
    return (sombras[k] = { cv, ox });
  }
  function desenha(g, m) {
    if (!img) { img = new Image(); img.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC4AAAArCAYAAAAHdLqEAAACBklEQVR42u2YvUoDURCFfQ4fQHwCizR2FuoDCHYWWoqNiD+gnSCC2IidgoqNnenSpBYULLTwYSJz4YTJceZuNve63uAOHEh2s8l35p47bHZmpq222mqr6OrMzw5EUwf8/rgXVLwBAH4+HQUBvFgDAPrqnw8eDleH4MUaAMBH73REVQZebneCGjeAHxQ4hrYMAJQ735gB3nQiAWMDb92TIH1MPsPgvx4hC1h3TGQZsIzEDGRfAQvaU8yAtwJelJINyMV3+8tBVodiBiTnVvZxXO+B7FNILupdbgzh2QBLTxJtgIUIVU2hi82FNHCorgG9AgD1pCMkwFAyePdsfcTA6/NxkLXEVXuAoRElDXyzuxSUBVzDAzzFgAd8vb2YD1y01plzwRGhOgasDmcHF+gYeJ094AEzdBI44gFwDa8N9K+2KjcxA98frPwAZ00MLkAiDxzndf4tAwwMxaCl+8ngGt6aNLrjfF7AGcgCl+M6KnI+OzhPGcBbnRdpQK/bgNYrkrw5NTjgLHCIu25tPO6yBs4Gbk0WjoUGZwNepzkanP+Jb7Zwo2PBWkJcGF4DaVi89nKffJurDVg5rorNuJOEobP9wcCXxeB1x3HM6nIjwOMawHvueNW8xsxu7E+0twesjvOcxus/fWzhrUCs40U9KPJWoJgO151CxQN7Bqbq6W1bbbX1T+sbsN2UwFyDgM4AAAAASUVORK5CYII='; }
    if (!img.complete || !img.naturalWidth) return;
    if (!esp) { esp = document.createElement('canvas'); esp.width = img.naturalWidth; esp.height = img.naturalHeight; const e = esp.getContext('2d'); e.translate(esp.width, 0); e.scale(-1, 1); e.drawImage(img, 0, 0); }
    const espelho = !((m.vira || 0) % 2), x = Math.round((m.x - m.y) * 64 + M * 64), y = Math.round((m.x + m.y) * 32);
    const s = sombra(m.w, m.d); g.drawImage(s.cv, x - s.ox, y);
    g.drawImage(espelho ? esp : img, x - (espelho ? img.naturalWidth - OX : OX), y - OY);
  }
  return { desenha, tam, ALTURA };
})();
