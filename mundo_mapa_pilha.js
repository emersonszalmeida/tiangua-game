// GERADO por faz_caixas.mjs. NÃO editar à mão.
// vira ímpar: frente para SW (ao longo de x); par: espelhada, frente para SE
const PILHA_CAIXAS = (() => {
  const COMP = 0.5, LARG = 0.3, ALTURA = 30, OX = 25, OY = 30;
  const tam = vira => vira % 2 ? [COMP, LARG] : [LARG, COMP];
  let img = null, esp = null; const sombras = {};
  function sombra(w, d) {
    const k = w + 'x' + d; if (sombras[k]) return sombras[k]; const M2 = .05, cv = document.createElement('canvas'), ox = Math.ceil((d + M2) * 64) + 2; cv.width = ox + Math.ceil((w + M2) * 64) + 3; cv.height = Math.ceil((w + d + 2 * M2) * 32) + 2; const c = cv.getContext('2d');
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const sx = i + .5 - ox, sy = j + .5, x = (sx / 64 + sy / 32) / 2, y = (sy / 32 - sx / 64) / 2, borda = Math.min(x, y, w + M2 - x, d + M2 - y); if (borda < 0) continue; c.fillStyle = borda < .045 ? 'rgba(20,16,14,.14)' : 'rgba(20,16,14,.28)'; c.fillRect(i, j, 1, 1); }
    return (sombras[k] = { cv, ox });
  }
  function desenha(g, m) {
    if (!img) { img = new Image(); img.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAD0AAAA9CAYAAAAeYmHpAAAEN0lEQVR42u3az0tUURwFcP+O1hERBEERNQttFWRRbTJB6IeVBVkhQUglJbhQypB+K0QFFbkIgnITgrhpYxS0qEWblv0XE99bR84cv/e+Ucfnm/E9OMybZqr3eefe+x6PaWsrt3Irt3Irt3Jzt8rWTdUNhbV8muirYr/lsXOPLgYwp+XwAP2aH6/eO1sJMXhL4gH4MTta/TYzHF4NnsJ/GDsZ0nR4HLChDOpF8do4TkDh8bxAIUABa40jfBJS+EIOew/LQ9Wi+NhJaJrm7SDu9u4JiTWVat4b/vgeThr/G4OHN68/3A7g1fWji3Dg9WBTeD4JNte9YW9YpDBoBPCvH2+7cKzYFsZjcUMwChg7emJXSOHQiKGRGBwnBXhGe9hCoZ9dPbCIxT6jLfXO+RTWMnx8ezHQ07eOhTDcQ6cWvBjWkBa8Hz+zt1hoxGvb3ttnimesgbxm7fVx+47weWHRaN3waB2jACcFcG8Yc7uGRQqBxs0Cg7Rtnu/6HXsPiKIZy+B1W8iA/TzVX/VWb57fHDsBOiKA8ZpVLK/eucEZy9HGs4KRwGjFeis3g/H/5oJ+2t9enXtwLiSF12EdG+rA1ItdeD5QHeneFpIrGlE83uMAU3A0HUNiMfOwlocXKvmh3490hTBeG9fmFY/3htbrMPbxd6cu71uCRXJHK94uS8BaK5zYnPea5icujB0/vbMGvC7o6aEjNft8I6JoxXPz2qxiFQp8bit4DG3R204e9qnmeTVOYQHG97+/HcwHrsOb4R66njlfD5ab/fluKIA5a4pn9J/fX5bMb0bXs+DFsJOXOkIUq8kFH+6z/7dr6FNdnSEMnxnrCWh79RY8S6pZgPUR8pubh0JS+IWXAyENxds/BIyhEcbb5xad84yvZxjHHh8r3pDaOE5AQ/BAWxjLJ4DhHtqiKzFjgfLA/PQU3/PADR32itamvXmulzZGM1YPFKjYE1Md9llwNL/ihSyraZ7f2rjBU9gYPobWYQ8gz/GJvt0hq0LzCh5r2nBAK/7fNbqzpgV+1X0Pz4+KY80Da3lxbf/K0d6taFbTGqCR1JCMNc9PTvURsmKRVS1qKXxsLit69n5vCOB2mYtBNbZqa/PWcgzbELTiDRW7RGnr9j1GI3xjo8CsOR/DTl7pqNlv6I0LN68NI9r0zJ2eRXB3ZcuS21hrn6/FHp6xr28cjILtM8ua3KrGhr3X9PyT85loBGi8xrDaLLBris5qnps2NGJohdvJsM8Yz1igtF3AFbzm6KzmFc1wG/ZAc4BWkDekteWGLmQrxWMhUzSAPN/5e157PKQ5ekJyRyteV2+ggWW07SvaG9qpFOIXDB6cm9YoOrZK658V8oc6Hl7DreuQjoGb4idZOEgD6nzmcNMKbhpsqnmd1xZveBd2GDdq2LdEs8ttvqWaXc6lbkP9Trzcyq3cyq3cMra/44xspZd/es4AAAAASUVORK5CYII='; }
    if (!img.complete || !img.naturalWidth) return;
    if (!esp) { esp = document.createElement('canvas'); esp.width = img.naturalWidth; esp.height = img.naturalHeight; const e = esp.getContext('2d'); e.translate(esp.width, 0); e.scale(-1, 1); e.drawImage(img, 0, 0); }
    const espelho = !((m.vira || 0) % 2), x = Math.round((m.x - m.y) * 64 + M * 64), y = Math.round((m.x + m.y) * 32);
    const s = sombra(m.w, m.d); g.drawImage(s.cv, x - s.ox, y);
    g.drawImage(espelho ? esp : img, x - (espelho ? img.naturalWidth - OX : OX), y - OY);
  }
  return { desenha, tam, ALTURA };
})();
