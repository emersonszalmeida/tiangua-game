// GERADO por faz_geladeira.mjs. NÃO editar à mão.
// vira ímpar: porta para SW (ao longo de x); par: espelhada, porta para SE (encostada na parede do fundo à esquerda)
const GELADEIRA = (() => {
  const COMP = 0.3, LARG = 0.28, ALTURA = 66, OX = 26, OY = 70;
  const tam = vira => vira % 2 ? [COMP, LARG] : [LARG, COMP];
  let img = null, esp = null; const sombras = {};
  function sombra(w, d) {
    const k = w + 'x' + d; if (sombras[k]) return sombras[k]; const M2 = .06, cv = document.createElement('canvas'), ox = Math.ceil((d + M2) * 64) + 2; cv.width = ox + Math.ceil((w + M2) * 64) + 3; cv.height = Math.ceil((w + d + 2 * M2) * 32) + 2; const c = cv.getContext('2d');
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const sx = i + .5 - ox, sy = j + .5, x = (sx / 64 + sy / 32) / 2, y = (sy / 32 - sx / 64) / 2, borda = Math.min(x, y, w + M2 - x, d + M2 - y); if (borda < 0) continue; c.fillStyle = borda < .045 ? 'rgba(20,16,14,.14)' : 'rgba(20,16,14,.28)'; c.fillRect(i, j, 1, 1); }
    return (sombras[k] = { cv, ox });
  }
  function desenha(g, m) {
    if (!img) { img = new Image(); img.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAABfCAYAAACjvjRPAAAEeUlEQVR42u3bz0uUQRgH8P0jIjyEh04eOnSW8OBfEp069kd07lAgJFikLWixYuKiQpaoiWlUB7Uo6SAhIdK/sPGdepZnp2fmnXn3nXfmlRl4WHdd5f34fWbeX26rlUceeeSRRx555HGpxujVKz3UpQN9+3GiqvFADjo7/9Wvo6NPvYODd80DmkBSNSLBIhCSQknPkwS6JmSCJQf0aTkXcHSgL0hPKjmgDrLNmTIw2/uDAvFLbXPEF1CmCFgp6vTspypb67iugi5Jmr7f7S5WhyPY9uZq7/DrsSrXDTP9AXxhi8tLqoLAUASj8lkMyuwO2u0nqgi2tbtTD8wEHHbRIIhetcDWVzveCRbBCaAnVXtiwG1vv/ZO0DWhaDAUYBLOlqAvKCrMhNvd3/svqfmFOW9UlMXDhgOMygfxdOZRGotH1TCpOi+e1ZuYCQZ8lbDaW5HjQiYWBHZ49Lm/sZP35lWZgHvvd3pT07OqGgt7s9EdQOE5YMcnpwq21Hme9uLBYYSTYJQYYKjbd+6mm5g6stdgPCH+NU+MYGtrr5xgUkq1JyYBGwc7/31hhZ0u31JlggEFXNGGF4Erh2Hjvp98+Qu0wAhngiU3x7BxVMBJQIJRW+qtaIIVpci/H2yO2YDUhnw/5rsqRl88ihIEkHbQPjDTCWatqyKOA01AJEaPLjACRYVJlwR0IBaaxsEkHCUkAU3Hinw+JQOTDqFsCaJcEot+EIzaGb9pvWIlAX1h+ioZFHZx9qE39fC+gqGA0hPjSSIpwg2z1NcCowJQakUd1ojzMQKhOFI6e27EpQFTYgQEjJ/C+J5BR21FJGBKDCjC0bGiDnNd/ZJKjJ906gfBjYFJiRXBcO2DYGXOy/AzQWB0468oMd6KjUqsvzgIifHUylzMSeqaBwH5+VhZWLQTTduxIl3iHiaxouSCzTHpmBAYDrMl5rto6O8PclOC/9eA6RZSEcx1R5zMaYsPLLnbSC7nY4BRu5a5mJMUzHTaUuZiTpTFw+cMmi8qJliZuRYVRvOM5lzZViR40P3Y/v6WKtr4zberVhjHEcrnEnetrUgwHWWD4XWAcACsw5JpxY8f90SUNMd0mOk2EseZoHOz0/3HIK0ImOmfVAAwJWmD+VQQGFBYPFwT0y/m8Lstvi0YNDHANtYXeytL7YENBxTFYfSa61Uq2nD9a+l55TCgJJiEISg9dlc6Tss9EDpy5vGDgfcstKfrgdFzgvCkhrmuCBAVf155YhMTk6psO2iOdoHpCXGABMXj+PhEGBgVEATBI0HodQ6jFdEFxhEcCRBVENjIyLUBIMeYWhRzTLoHTSi95fhrHFQ5jH9SgsP419SKpsSAQ0kYqRUlEKEq/8QE/VJKUE9PT5CAgL2cn1Glt1tUEIeNjd1QxYESkuMAIpzUcvockkCjo9fr+fCOXqYWRYKUFiXGl/IikPoj/kNF+VxZUYtiReSJubZcMp8ELGrRKHMoBFBv0caCilq08SCXBafV9DGwm8AKF3rpjplaK4888sgjjzzysI4/xP0wPe6UBDIAAAAASUVORK5CYII='; }
    if (!img.complete || !img.naturalWidth) return;
    if (!esp) { esp = document.createElement('canvas'); esp.width = img.naturalWidth; esp.height = img.naturalHeight; const e = esp.getContext('2d'); e.translate(esp.width, 0); e.scale(-1, 1); e.drawImage(img, 0, 0); }
    const espelho = !((m.vira || 0) % 2), x = Math.round((m.x - m.y) * 64 + M * 64), y = Math.round((m.x + m.y) * 32);
    const s = sombra(m.w, m.d); g.drawImage(s.cv, x - s.ox, y);
    g.drawImage(espelho ? esp : img, x - (espelho ? img.naturalWidth - OX : OX), y - OY);
  }
  return { desenha, tam, ALTURA };
})();
