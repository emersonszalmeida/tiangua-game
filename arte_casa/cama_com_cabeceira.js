// CAMA de madeira (dono, 2026-11-30: "uma cama bonitinha assim" — referência: estrado e cabeceira de madeira, lençol branco, edredom dobrado, travesseiro).
// Desenhada por código, pixel a pixel: um pequeno traçado de raios sobre formas arredondadas, na mesma vista 2:1 do jogo, com paleta em faixas, veio da madeira, dobras no pano e contorno escuro.
// As 4 posições (vira = lado da cabeceira: 0 fundo-direita, 1 frente-direita, 2 frente-esquerda, 3 fundo-esquerda) são calculadas só quando usadas e ficam guardadas.
const CAMA = (() => {
  const COMP = 1.5, LARG = .9;   // blocos (a mesma área do colchão antigo)
  const U = 64 * Math.SQRT2;     // unidades do chão por bloco (na mesma medida dos pixels de altura)
  const L = COMP * U, W = LARG * U, ALTURA = 44, prontas = {};
  const tam = vira => vira % 2 ? [COMP, LARG] : [LARG, COMP];   // [w (x), d (y)] em blocos
  const caixa = (px, py, pz, hx_, hy_, hz, r) => { const qx = Math.abs(px) - hx_ + r, qy = Math.abs(py) - hy_ + r, qz = Math.abs(pz) - hz + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };
  const MADEIRA = 1, LENCOL = 2, EDREDOM = 3, FRONHA = 4;
  // distância e material no ponto (u = ao longo da cama, a partir da cabeceira; v = de lado; z = altura)
  function cena(u, v, z) {
    let d = 1e9, m = 0; const poe = (q, mat) => { if (q < d) { d = q; m = mat; } };
    const meio = W / 2;
    for (const [pu, pv] of [[7, 7], [7, W - 7], [L - 7, 7], [L - 7, W - 7]]) poe(caixa(u - pu, v - pv, z - 5, 3.4, 3.4, 5.5, 2.6), MADEIRA);   // pés
    poe(caixa(u - L / 2, v - meio, z - 12.5, L / 2, meio, 4.2, 2.2), MADEIRA);                                   // estrado
    // cabeceira: dois montantes, travessa arredondada e o painel recuado
    poe(caixa(u - 4, v - 3.6, z - 25, 3.6, 3.6, 16, 2.4), MADEIRA); poe(caixa(u - 4, v - (W - 3.6), z - 25, 3.6, 3.6, 16, 2.4), MADEIRA);
    poe(caixa(u - 4, v - meio, z - 40, 3.9, meio, 3.4, 3), MADEIRA); poe(caixa(u - 3, v - meio, z - 27, 1.8, meio - 5, 11, 1), MADEIRA);
    poe(caixa(u - (L / 2 + 3), v - meio, z - 19, L / 2 - 8, meio - 4.5, 5.2, 4.5), LENCOL);                         // colchão com o lençol
    // edredom: cobre do meio para os pés, cai um pouco pelos lados, com dobras
    { const u0 = L * .40, u1 = L + .6, uc = (u0 + u1) / 2, ruga = .75 * Math.sin(u * .17 + 2.2 * Math.sin(v * .075)) + .45 * Math.sin(v * .23 - u * .06);
      poe((caixa(u - uc, v - meio, z - 22.2 - (z > 22 ? ruga : 0), (u1 - u0) / 2, meio + .8, 4.4, 3.6)), EDREDOM);   // em cima
      // as abas caídas: descem por fora do estrado, abrem um pouco embaixo, com pregas e a barra ondulada (mais baixa perto do canto dos pés)
      const topo = 24.5, abre = Math.max(0, 22 - z) * .22;
      { const barra = 12 + 1.5 * Math.sin(u * .075 + .9) + .35 * Math.sin(u * .21) - 3.6 * Math.max(0, 1 - Math.abs(u - (u0 + 12)) / 24), prega = z < 20 ? .42 * Math.sin(u * .17 + Math.sin(u * .047) * 2.4) : 0;
        poe(caixa(u - uc, Math.abs(v - meio) - (meio + .3 + abre + prega), z - (barra + topo) / 2, (u1 - u0) / 2, 1.7, (topo - barra) / 2, 1.5), EDREDOM); }
      { const barra = 11.4 + 1.3 * Math.sin(v * .085 + .4) + .35 * Math.sin(v * .24 + 1), prega = z < 20 ? .4 * Math.sin(v * .19 + .8) : 0;
        poe(caixa(u - (u1 - 1 + abre + prega), v - meio, z - (barra + topo) / 2, 1.7, meio + .6 + abre, (topo - barra) / 2, 1.5), EDREDOM); }
      poe(caixa(u - (u0 + 6.5) - .08 * (v - meio), v - meio, z - 26.4 - .4 * Math.sin(v * .19), 8.5, meio - 2.2, 2.2, 2.1), LENCOL); }   // a dobra do lençol virado por cima
    // travesseiro: almofada fofa, mais alta no meio
    { const cu = L * .185, hu = 14.5, hv = meio - 13, a = Math.max(0, 1 - ((u - cu) / hu) ** 2), b = Math.max(0, 1 - ((v - meio) / hv) ** 2), fofo = 4.2 * Math.sqrt(a * b) - 1.2 + .5 * Math.sin(v * .31 + u * .17);
      poe(caixa(u - cu - .05 * (v - meio), v - meio, z - 26.2 - (z > 26 ? fofo : 0), hu, hv, 3.4, 3.3), FRONHA); }
    return [d * .75, m];
  }
  const PALETA = {
    [MADEIRA]: ['#403022', '#4d3a29', '#5c4531', '#6a5039', '#775b41', '#826449'],
    [LENCOL]: ['#85807d', '#a6a09a', '#c2bcb4', '#d6d0c7', '#e6e1d8', '#f2eee7'],
    [EDREDOM]: ['#7f776f', '#a0978c', '#bcb3a7', '#d2cabe', '#e3dcd1', '#efe9e0'],
    [FRONHA]: ['#8b8683', '#aca7a2', '#c8c3bc', '#ded9d1', '#ece8e1', '#f8f5f0'],
  };
  const CONTORNO = { [MADEIRA]: '#2b2017', [LENCOL]: '#5d5651', [EDREDOM]: '#5a524b', [FRONHA]: '#5f5955' };
  const ruido = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function desenhaFolha(vira) {
    const [w, d] = tam(vira), X1 = w * U, Y1 = d * U;
    const local = vira === 0 ? (X, Y) => [Y, X] : vira === 1 ? (X, Y) => [X1 - X, Y] : vira === 2 ? (X, Y) => [Y1 - Y, X] : (X, Y) => [X, Y];
    const f = (X, Y, Z) => { const [u, v] = local(X, Y); return cena(u, v, Z); };
    const sx0 = Math.floor(-d * 64) - 9, sx1 = Math.ceil(w * 64) + 9, sy0 = -ALTURA - 4, sy1 = Math.ceil((w + d) * 32) + 8, cw = sx1 - sx0, ch = sy1 - sy0;
    const mat = new Uint8Array(cw * ch), faixa = new Uint8Array(cw * ch), prof = new Float32Array(cw * ch);
    const dz = 64 / U, n0 = Math.hypot(1, 1, dz), D = [-1 / n0, -1 / n0, -dz / n0], lz = [.18, .5, .85], ln = Math.hypot(...lz), LUZ = lz.map(q => q / ln);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const sx = sx0 + i + .5, sy = sy0 + j + .5, Z0 = 70, dif = sx * U / 64, soma = (sy + Z0) * U / 32; let X = (soma + dif) / 2, Y = (soma - dif) / 2, Z = Z0, t = 0;
      for (let k = 0; k < 220 && t < 260; k++) {
        const [dist, m] = f(X, Y, Z);
        if (dist < .12) {
          const e = .35, nx = f(X + e, Y, Z)[0] - f(X - e, Y, Z)[0], ny = f(X, Y + e, Z)[0] - f(X, Y - e, Z)[0], nz = f(X, Y, Z + e)[0] - f(X, Y, Z - e)[0], nn = Math.hypot(nx, ny, nz) || 1;
          let luz = Math.max(0, (nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2]) / nn);
          const longe = f(X + nx / nn * 4, Y + ny / nn * 4, Z + nz / nn * 4)[0] / (4 * .75); if (longe < .75) luz -= (.75 - Math.max(0, longe)) * .45;   // sombra nos encontros
          let b = .6 + (luz - .15) * 5.4;
          if (m === MADEIRA) { const [u, v] = local(X, Y), veio = u < 9 && Z > 17 ? Math.sin(Z * 1.05 + 2.2 * Math.sin(v * .06)) : Math.sin((v + Z) * .95 + 2.4 * Math.sin(u * .045));   // cabeceira: veio deitado; estrado: ao longo da cama
            b += (veio > .955 ? -.55 : 0) + (ruido(i, j) - .5) * .08; }
          else b += (ruido(i * 3, j * 5) - .5) * .22;
          const q = j * cw + i; mat[q] = m; faixa[q] = Math.max(0, Math.min(5, Math.floor(b))); prof[q] = t; break;
        }
        const passo = Math.max(.1, dist); X += D[0] * passo; Y += D[1] * passo; Z += D[2] * passo; t += passo; if (Z < -.5) break;
      }
    }
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d');
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const q = j * cw + i, m = mat[q]; if (!m) continue; let b = faixa[q], borda = false;
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + c; if (x < 0 || y < 0 || x >= cw || y >= ch || !mat[y * cw + x]) { borda = true; break; } const o = y * cw + x; if (prof[o] - prof[q] > 7) borda = true; else if (mat[o] !== m && prof[o] >= prof[q] - .5) b = Math.max(0, b - 1); }
      g.fillStyle = borda ? CONTORNO[m] : PALETA[m][b]; g.fillRect(i, j, 1, 1);
    }
    return { cv, ox: -sx0, oy: -sy0 };
  }
  function sprite(vira) { return prontas[vira] || (prontas[vira] = desenhaFolha(vira)); }
  function desenha(g, m) {
    const s = sprite(m.vira || 0), x = Math.round((m.x - m.y) * 64 + M * 64), y = Math.round((m.x + m.y) * 32);
    g.fillStyle = 'rgba(20,16,14,.20)'; g.beginPath(); const p = (a, b) => [(a - b) * 64 + M * 64, (a + b) * 32 + 2];   // sombra no chão
    g.moveTo(...p(m.x, m.y)); g.lineTo(...p(m.x + m.w + .06, m.y)); g.lineTo(...p(m.x + m.w + .06, m.y + m.d + .06)); g.lineTo(...p(m.x, m.y + m.d + .06)); g.closePath(); g.fill();
    g.drawImage(s.cv, x - s.ox, y - s.oy);
  }
  return { desenha, sprite, tam, ALTURA };
})();
