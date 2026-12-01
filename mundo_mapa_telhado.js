// TELHADO da casa (dono, 2026-11-30: "vamos fazer um telhado para as casas"). Gerado na hora a partir do formato da casa (as células fechadas, window.DENTRO): se a casa mudar, ele muda junto.
// Estilos: 'ceramica' (quatro águas de telha), 'zinco' (meia-água de chapa ondulada), 'laje' (laje com mureta e caixa d'água). Pintado em PIXELS, 1 pixel do jogo por ponto.
// Some quando o personagem está dentro de casa e fica transparente quando ele passa por trás. 'sem' = sem telhado. A escolha é feita no editor (F2, Paredes e piso) e fica guardada com a casa.
// Usa os globais do jogo: ctx, cv, K, M, hsx, hsy, hx, hy, dia.
const TELHADO = (() => {
  const PAREDE = 93, R = 32;   // altura das paredes (pixels) e a resolução do mapa de alturas (pontos por bloco)
  const beiral = () => estilo === 'zinco' ? (typeof CASA !== 'undefined' ? CASA.T : .06) + .052 : .16;   // quanto o telhado passa da parede, em blocos (no zinco quase nada: os cantos ficam alinhados com a parede)
  const acaso = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
  const tom = (c, d) => c.map(v => Math.max(0, Math.min(255, v + d)));
  let estilo = 'zinco', guardado = null, alfa = 1, camada = null;
  // mapa de alturas do telhado: H[i] = altura em pixels (0 = sem telhado naquele ponto)
  function alturas(cels) {
    const BEIRAL = beiral();
    const xs = [...cels].map(k => +k.split(',')[0]), ys = [...cels].map(k => +k.split(',')[1]), x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1, x1 = Math.max(...xs) + 2, y1 = Math.max(...ys) + 2, w = (x1 - x0) * R, h = (y1 - y0) * R, H = new Float32Array(w * h);
    // distância "quadrada" do ponto até a célula (cx, cy)
    const ate = (x, y, cx, cy) => Math.max(cx - x, x - cx - 1, cy - y, y - cy - 1, 0);
    const ymax = Math.max(...ys) + 1 + BEIRAL;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + (i + .5) / R, y = y0 + (j + .5) / R, cx = Math.floor(x), cy = Math.floor(y), dentro = cels.has(cx + ',' + cy); let d;
      if (dentro) { d = 6; for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) if (!cels.has((cx + a) + ',' + (cy + b))) d = Math.min(d, ate(x, y, cx + a, cy + b)); d += BEIRAL; }
      else { let e = 9; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (cels.has((cx + a) + ',' + (cy + b))) e = Math.min(e, ate(x, y, cx + a, cy + b)); d = BEIRAL - e; }
      if (d <= 0) continue;
      if (estilo === 'ceramica') H[j * w + i] = PAREDE + 3 + Math.min(d, 2.2) * 30;
      else if (estilo === 'zinco') H[j * w + i] = PAREDE + 5 + (ymax - y) * 8;
      else { const caixa = Math.hypot(x - (Math.min(...xs) + 1.1), y - (Math.min(...ys) + 1.1)) < .55; H[j * w + i] = caixa ? PAREDE + 36 : d < .13 ? PAREDE + 13 : PAREDE + 6; } }
    return { H, w, h, x0, y0 };
  }
  // cor da própria parede da casa (peça alta do dono) para um ponto acima dela: repete o miolo liso da parede para cima, na mesma face
  const paredes_ = {};
  function corParede(eixo, ao, z) {
    let p = paredes_[eixo]; if (p === undefined) { const o = typeof PECAS !== 'undefined' && PECAS[eixo + '_A']; if (!o) return null; if (!o.im) { o.im = new Image(); o.im.src = o.src; } if (!o.im.complete || !o.im.naturalWidth) return null;
      try { const c = document.createElement('canvas'); c.width = o.w; c.height = o.h; const g = c.getContext('2d'); g.drawImage(o.im, 0, 0); p = paredes_[eixo] = { o, d: g.getImageData(0, 0, o.w, o.h).data }; } catch (e) { paredes_[eixo] = null; return null; } }
    if (!p) return null; const { o, d } = p, col = 8 + ((Math.floor(ao) % 48) + 48) % 48, alto = 26 + ((Math.floor(z - PAREDE) % 48) + 48) % 48;
    const X = eixo === 'x' ? o.ax + col : o.ax - col, Y = Math.round(o.ay + col / 2 - alto), i = (Y * o.w + X) * 4; return X >= 0 && Y >= 0 && X < o.w && Y < o.h && d[i + 3] ? [d[i], d[i + 1], d[i + 2]] : null;
  }
  // desenha o telhado inteiro numa imagem (feita uma vez só para cada formato de casa)
  // ruído suave (0 a 1), para manchas de formato irregular
  const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = t => t * t * (3 - 2 * t), a = acaso(i, j), b = acaso(i + 1, j), c = acaso(i, j + 1), d = acaso(i + 1, j + 1); return a + (b - a) * s(u) + (c - a) * s(v) + (a - b - c + d) * s(u) * s(v); };
  const mistura = (c, a, t) => c.map((v, i) => Math.round(v + (a[i] - v) * t));
  function pinta(cels) {
    // as paredes do fundo (norte e oeste) têm a espessura para o lado de fora: o canto delas passa T além da célula
    const tem = (cx, cy) => cels.has(cx + ',' + cy), T = typeof CASA !== 'undefined' ? CASA.T : 0, TN = T + 1.6 / 64, base = (x, y) => { for (const [a, b] of [[0, 0], [T, 0], [0, TN], [T, TN]]) { const cx = Math.floor(x + a), cy = Math.floor(y + b); if (tem(cx, cy)) return [cx, cy]; } return null; }, naCasa = (x, y) => !!base(x, y);
    // por qual face o olhar entrou na casa: a da borda mais perto, do lado de fora (+y é a face da esquerda na tela, +x a da direita)
    const faceY = (x, y) => { const [cx, cy] = base(x, y), foraX = !tem(cx + 1, cy), foraY = !tem(cx, cy + 1); return foraX && foraY ? cy + 1 - y <= cx + 1 - x : foraY || !foraX; };
    const A = alturas(cels), alt = (x, y) => { const i = Math.floor((x - A.x0) * R), j = Math.floor((y - A.y0) * R); return i < 0 || j < 0 || i >= A.w || j >= A.h ? 0 : A.H[j * A.w + i]; };
    let zmax = 0; for (const v of A.H) zmax = Math.max(zmax, v);
    const sx0 = Math.floor((A.x0 - (A.y0 + A.h / R)) * 64 + M * 64), sx1 = Math.ceil((A.x0 + A.w / R - A.y0) * 64 + M * 64), sy0 = Math.floor((A.x0 + A.y0) * 32 - zmax) - 2, sy1 = Math.ceil((A.x0 + A.w / R + A.y0 + A.h / R) * 32 - PAREDE) + 2, W = sx1 - sx0, Hh = sy1 - sy0;
    const cvT = document.createElement('canvas'); cvT.width = W; cvT.height = Hh; const g = cvT.getContext('2d'), im = g.createImageData(W, Hh), D = im.data;
    for (let py = 0; py < Hh; py++) for (let px = 0; px < W; px++) {
      const wx = sx0 + px + .5 - M * 64, wy = sy0 + py + .5; let cor = null, oitao = false;
      // no zinco o oitão desce um pouco abaixo do alto da parede, para cobrir o arremate escuro dela (sem emenda, dono 2026-11-30)
      for (let z = Math.ceil(zmax); z >= PAREDE - (estilo === 'zinco' ? 8 : 0); z -= 1) { const s = (wy + z) / 32, u = wx / 64, x = (s + u) / 2, y = (s - u) / 2, topo = alt(x, y); if (!topo || z > topo) continue;
        if (estilo === 'zinco' && topo - z > 3.2) {   // abaixo da chapa só existe o oitão, na linha da parede; no vão do beiral o olhar passa
          if (!naCasa(x, y)) continue; const ladoY = faceY(x, y), eixo = ladoY ? 'x' : 'y'; cor = corParede(eixo, (ladoY ? x : y) * 64, z) || (ladoY ? [178, 163, 144] : [160, 146, 128]); if (typeof PINTURA !== 'undefined' && cor[0] + cor[1] + cor[2] >= 150) { const lum = (cor[0] + cor[1] + cor[2]) / 3 / PINTURA.ref; cor = PINTURA.topo.map(v => Math.min(255, v * lum)); }   /* oitão é parede de fora: leva a pintura de cima (creme) */ oitao = true; break; }
        // face lateral: o raio entrou por um lado (o ponto logo à frente já está fora do telhado)
        const lateral = topo - z > 2.2;
        if (lateral && estilo === 'zinco') { cor = [112, 120, 132]; break; }   // borda da chapa
        if (lateral) { const ladoY = alt(x, y + .08) < z, base = topo - z < 3.4 ? [92, 62, 44] : estilo === 'zinco' || estilo === 'laje' ? [196, 178, 150] : [92, 62, 44];
          if (estilo === 'laje' && z > PAREDE + 13) cor = tom([64, 108, 156], ladoY ? 4 : -34); else cor = tom(base, ladoY ? 6 : -30); if (z < PAREDE + 3) cor = tom([104, 72, 50], ladoY ? 4 : -26); break; }
        const dx = alt(x + .07, y) - alt(x - .07, y), dy = alt(x, y + .07) - alt(x, y - .07);
        const face = Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? 'frente' : 'tras') : (dx < 0 ? 'direita' : 'esquerda');
        const ao = face === 'frente' || face === 'tras' ? x * 64 : y * 64;
        // telha de barro VELHA, sem cara de suja (dono, 2026-12-01): cor queimada de sol, manchas fracas de tempo, um pouco de limo nas emendas
        if (estilo === 'ceramica') { const luz = { frente: 6, esquerda: 16, direita: -28, tras: -14 }[face], fila = Math.floor((topo - PAREDE) / 5), col = Math.floor((ao + (fila % 2) * 4) / 8), junta = ((ao + (fila % 2) * 4) % 8 + 8) % 8, alto = (topo - PAREDE) % 5, sombra = alto < 1.2;
          const base = [[162, 86, 59], [170, 96, 65], [153, 80, 56], [165, 98, 70]][Math.floor(acaso(col, fila) * 4)];   // tons próximos: sem telhas escuras nem claras (dono)
          const gasto = Math.max(0, ruido(x * 1.3 + 5, y * 1.3) * .7 + ruido(x * 4, y * 4 + 9) * .3 - .5) * 1.2;   // manchas largas e fracas de tempo
          cor = mistura(base, [152, 118, 96], Math.round(Math.min(.25, gasto) * 8) / 8);
          cor = tom(cor, luz + (sombra ? -32 : junta < 1 ? -21 : junta < 3 ? 12 : 0));
          if ((sombra || junta < 1) && ruido(x * 2.2 + 20, y * 2.2) > .72) cor = mistura(cor, [92, 88, 56], .3);   // limo
          if (acaso(Math.floor(x * 12), Math.floor(y * 12) + 3) > .955) cor = tom(cor, -15);
          if (Math.abs(Math.abs(dx) - Math.abs(dy)) < .6 && Math.abs(dx) > 1) cor = [134, 72, 50]; }   // espigões: um tom só, sem pontos claros (dono)
        else if (estilo === 'zinco') { const onda = Math.floor(((x * 64) % 6 + 6) % 6), base = [[168, 176, 182], [188, 196, 200], [150, 158, 166], [124, 132, 142], [138, 146, 154], [158, 166, 172]][onda]; cor = base;
          const px_ = Math.floor(x * 64), py_ = Math.floor(y * 64), junta = ((py_ % 44) + 44) % 44;
          // sujeira (sem ferrugem): manchas grandes de poeira, escorridos que descem a chapa, limo juntado nas emendas e pontinhos
          let suja = Math.max(0, ruido(x * 1.4, y * 1.4) * .65 + ruido(x * 6, y * 5) * .35 - .42) * 1.9;
          if (ruido(px_ / 3.2, y * 1.3 + 7) > .62) suja += .22; if (junta >= 1.2 && junta < 7) suja += .26 * (1 - junta / 7);
          suja = Math.round(Math.min(.72, suja) * 8) / 8; cor = base.map((v, i) => Math.round(v + ([92, 84, 68][i] - v) * suja));
          if (junta < 1.2) cor = tom(cor, -36); else if (acaso(px_, Math.floor(y * 32) + 9) > .95) cor = tom(cor, -24); }
        else { if (topo > PAREDE + 30) cor = Math.hypot(x - Math.floor(x * 2) / 2 - .25, 0) < .02 ? [82, 130, 180] : tom([92, 140, 190], acaso(Math.floor(x * 20), Math.floor(y * 20)) > .85 ? -10 : 0);
          else if (topo > PAREDE + 10) cor = [206, 196, 176]; else { cor = tom([150, 146, 136], acaso(Math.floor(x * 18), Math.floor(y * 18)) > .8 ? -9 : acaso(Math.floor(x * 5) + 4, Math.floor(y * 5)) > .8 ? -16 : 0); if (acaso(Math.floor(x * 64), Math.floor(y * 64)) > .96) cor = tom(cor, -18); } }
        break; }
      if (cor) D.set([cor[0], cor[1], cor[2], oitao ? 254 : 255], (py * W + px) * 4); }
    // contorno escuro em volta
    const q = new Uint8ClampedArray(D); for (let py = 0; py < Hh; py++) for (let px = 0; px < W; px++) { const i = (py * W + px) * 4; if (!q[i + 3] || q[i + 3] === 254) continue;   /* o oitão não leva contorno: ele continua a parede */ if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => px + a < 0 || py + b < 0 || px + a >= W || py + b >= Hh || !q[((py + b) * W + px + a) * 4 + 3])) D.set([34, 24, 22], i); }
    g.putImageData(im, 0, 0); return { cv: cvT, x: sx0, y: sy0, alfas: q, W, Hh };
  }
  // desenhado depois da luz da cena (leva a mesma cor do dia de fora)
  function desenha() {
    const cels = window.DENTRO; if (!cels || !cels.size) return;
    const noEditor = window.EDITA && !window.VER_TELHADO, dentro = !window.EDITA && cels.has(Math.floor(hx) + ',' + Math.floor(hy));
    if (estilo === 'sem' || ((dentro || noEditor) && alfa < .02)) { alfa = 0; return; }
    const chave = estilo + '|' + [...cels].join(';');
    if (!guardado || guardado.chave !== chave) { if (dentro || noEditor) { if (!guardado) return; } else guardado = { chave, ...pinta(cels) }; }
    // escondido dentro de casa (e no editor); meio transparente quando o personagem está atrás dele
    const px = Math.round(hsx - guardado.x), py = Math.round(hsy - 36 - guardado.y), coberto = !dentro && !window.EDITA && px >= 0 && py >= 0 && px < guardado.W && py < guardado.Hh && guardado.alfas[(py * guardado.W + px) * 4 + 3] > 0;
    const alvo = dentro || noEditor ? 0 : coberto ? .3 : 1; alfa += (alvo - alfa) * .18; if (alfa < .02) return;
    const g0 = guardado; if (!camada) camada = document.createElement('canvas'); if (camada.width !== g0.W || camada.height !== g0.Hh) { camada.width = g0.W; camada.height = g0.Hh; }
    const g = camada.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, g0.W, g0.Hh); g.drawImage(g0.cv, 0, 0);
    const t = (a, b) => Math.round(a + (b - a) * dia); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(' + t(95, 225) + ',' + t(102, 225) + ',' + t(135, 232) + ')'; g.fillRect(0, 0, g0.W, g0.Hh); g.globalCompositeOperation = 'destination-in'; g.drawImage(g0.cv, 0, 0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = Math.min(1, alfa); ctx.drawImage(camada, Math.round(cv.width / 2 + (g0.x - hsx) * K), Math.round(cv.height / 2 + (g0.y - hsy) * K), g0.W * K, g0.Hh * K); ctx.restore();
  }
  return { desenha, estilo: () => estilo, usa: e => { estilo = ['ceramica', 'zinco', 'laje', 'sem'].includes(e) ? e : 'zinco'; guardado = null; alfa = 1; } };
})();
