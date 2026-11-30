// GERADO por faz_bancada.mjs. NÃO editar à mão.
// vira ímpar: frente para SW (encostada na parede do fundo à direita, ao longo de x); par: espelhada, frente para SE
const COMODA = (() => {
  const COMP = 0.32, LARG = 0.2, ALTURA = 32, OX = 20, OY = 30;
  const tam = vira => vira % 2 ? [COMP, LARG] : [LARG, COMP];
  let img = null, esp = null; const sombras = {};
  function sombra(w, d) {   // sombra em pixels debaixo do tampo
    const k = w + 'x' + d; if (sombras[k]) return sombras[k]; const M2 = .05, cv = document.createElement('canvas'), ox = Math.ceil((d + M2) * 64) + 2; cv.width = ox + Math.ceil((w + M2) * 64) + 3; cv.height = Math.ceil((w + d + 2 * M2) * 32) + 2; const c = cv.getContext('2d');
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const sx = i + .5 - ox, sy = j + .5, x = (sx / 64 + sy / 32) / 2, y = (sy / 32 - sx / 64) / 2, borda = Math.min(x, y, w + M2 - x, d + M2 - y); if (borda < 0) continue; c.fillStyle = borda < .045 ? 'rgba(20,16,14,.12)' : 'rgba(20,16,14,.24)'; c.fillRect(i, j, 1, 1); }
    return (sombras[k] = { cv, ox });
  }
  function desenha(g, m) {
    if (!img) { img = new Image(); img.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAC8AAAA0CAYAAAAaNmH0AAACvElEQVR42u2ZTWsTURSG+xcEKSI1+FGlC5USQghFJKC2pQQsoUgowU1FRFwEFXHRhbhQcCkSsKvSRVcuxIW46qo/wIUrF13kj4y8F95w5mTu5M7MHWcG5sJL0jAfz3Pm3Jt0ZmGhHvWoRz0qNRqL5wOZykHvXm0ElZDQ0Ad3mqGUUmIedCklkkLLnPw8Mvsd7Q9mZHIV4gnkiSd/TxNBI59fbE7fn3ZWQ/EuIaFxYpl5EhL605OuiYE++RFMzv7MwCP43JsEDnLwZmDgmXkSutLI+2HHhPAMYBnAHx+OTbzBv95uGgFXCQktPw+1jBBACC3hMwvwIBBwlZj86oVA98dPTeIkNDRaTM4vLytMnMTXVw9D1Sa0jpRY3+qHrhhai/IIj51aADs+XlsKdtsXEklw28FoKxQND2B99eTxXj66lx3+y6ifSQI5PP4eGw3NeIFn0kgw/BtVt1Wa6bevZet7CT/q3TZJKyEDeBfozBOW8O+Gd6cCWSTwSngbdHf5XLDTue4XnskqAXgbdG/1UjDs3soPPouEDRrAMrnDn/3+ZpJEIgoa1WbFvcMjz9dXTCT8+MMzkyQStkoDHsC5wEdJdG5cNJESH/ceTAWwjZbYbl2ZAY+CR7y1DQG0BAUoAXiGVwjbcb9C4HUVbRLYTgoghcOzDeZJyDlRGvi3O+1QLyeRKAU8k1SiNPCA4Xsujy4ShcAjAAIA4eU6L9f4OIko+L2NVn7w+r8p3c9yiXSVIDzAbfB89QLfay0H928uRUrodV7OCflt6wrPeK08BBDblZDrvG6vqJ7/L/BawqWddFzh2TL8XZP7vc04CbZNEvhCbsrGSbjAc9/m5cVgbaVRzB3lKIk4eF3pUtzT1xIa3gZZqqcpEhLwlXpuBUh8R3CZRT8X1tNpKw8BhOCVeWJYmolYj3rUox6pxj+C8ZtL5zPtAAAAAABJRU5ErkJggg=='; }
    if (!img.complete || !img.naturalWidth) return;
    if (!esp) { esp = document.createElement('canvas'); esp.width = img.naturalWidth; esp.height = img.naturalHeight; const e = esp.getContext('2d'); e.translate(esp.width, 0); e.scale(-1, 1); e.drawImage(img, 0, 0); }
    const espelho = !((m.vira || 0) % 2), x = Math.round((m.x - m.y) * 64 + M * 64), y = Math.round((m.x + m.y) * 32);
    const s = sombra(m.w, m.d); g.drawImage(s.cv, x - s.ox, y);
    g.drawImage(espelho ? esp : img, x - (espelho ? img.naturalWidth - OX : OX), y - OY);
  }
  return { desenha, tam, ALTURA };
})();
