// FARÓIS DO CARRO (pedido do dono, 2026-12-01: "à noite fica escuro"). Acendem sozinhos quando ele está dirigindo e está escuro (mesma regra das lâmpadas).
// O facho é desenhado em pixels (1 ponto por pixel do jogo, em tons chapados com pontilhado, como as outras luzes), para nas paredes e portões, ilumina a face da parede
// virada para o carro e não pinta a lataria. Entra por cima de ambiente() (a escuridão da noite), antes dos telhados.
// Usa os globais do jogo: ctx, cv, K, hsx, hsy, dia, ambiente, CARROT, CARRO_B64, CARRO_META, MAPACHAO, paredesLuz, SPR_PAREDE, noMundo, chaoDe, BAYER.
const FAROL = {
  alcance: 15, abre: .3,          // até onde o facho chega (m à frente do farol) e quanto abre a cada metro
  tons: 5, pontilhado: .6,        // degraus de claridade e mistura entre eles
  luz: [158, 146, 118],           // quanto clareia a cor que está no chão
  soma: [30, 26, 17],             // um pouco de luz própria, para aparecer também no asfalto escuro
  frente: 2.55, lado: .72, altura: .78   // onde ficam os faróis no carro (m)
};
(() => {
  const suave = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  // força da luz num ponto do chão, em metros no quadro do carro (l = para o lado, f = para a frente)
  function facho(l, f) {
    let v = 0;
    for (const s of [-FAROL.lado, FAROL.lado]) { const d = f - FAROL.frente; if (d <= 0) continue; const u = Math.abs(l - s) / (.4 + d * FAROL.abre); if (u >= 1) continue;
      v = 1 - (1 - v) * (1 - .75 * Math.min(1, (1 - u) * 1.7) * suave(1 - (d - 3) / (FAROL.alcance - 3)) * Math.min(1, d / .7)); }
    const r = Math.hypot(l, f - 2.9); if (f > 2.3 && r < 2.4) v = 1 - (1 - v) * (1 - .3 * (1 - r / 2.4));   // claridade em volta da frente
    return v;
  }
  const giro = dir => { const a = dir * Math.PI / 8; return [Math.sin(a), Math.cos(a)]; };
  // metros no quadro do carro -> pixels do jogo a partir do centro do carro (e o inverso)
  const naTela = (dir, l, f, ppm) => { const [sn, cs] = giro(dir); return [(cs * l + sn * f) * ppm, (-sn * l + cs * f) * ppm / 2]; };
  const noCarro = (dir, px, py, ppm) => { const [sn, cs] = giro(dir), x = px / ppm, y = 2 * py / ppm; return [cs * x - sn * y, sn * x + cs * y]; };
  // desenho do facho para cada uma das 16 direções, feito uma vez só
  const PRONTOS = new Map();
  function desenhoFacho(dir) {
    let m = PRONTOS.get(dir); if (m) return m; const ppm = MAPACHAO.PPM, L = FAROL.alcance + FAROL.frente, W = .4 + FAROL.alcance * FAROL.abre + FAROL.lado;
    const pts = [[-W, .5], [W, .5], [W, L], [-W, L]].map(([l, f]) => naTela(dir, l, f, ppm)), x0 = Math.floor(Math.min(...pts.map(p => p[0]))), y0 = Math.floor(Math.min(...pts.map(p => p[1])));
    const cvF = document.createElement('canvas'); cvF.width = Math.ceil(Math.max(...pts.map(p => p[0]))) - x0; cvF.height = Math.ceil(Math.max(...pts.map(p => p[1]))) - y0;
    const g = cvF.getContext('2d'), im = g.createImageData(cvF.width, cvF.height), T = FAROL.tons;
    for (let j = 0; j < cvF.height; j++) for (let i = 0; i < cvF.width; i++) { const bruto = facho(...noCarro(dir, x0 + i + .5, y0 + j + .5, ppm)); if (!(bruto > 0)) continue;
      const v = Math.floor(bruto * T + .5 + (BAYER[(j & 3) * 4 + (i & 3)] - .5) * FAROL.pontilhado) / T; if (v > 0) im.data[(j * cvF.width + i) * 4 + 3] = Math.round(Math.min(1, v) * 255); }
    g.putImageData(im, 0, 0); m = { cv: cvF, x0, y0 }; PRONTOS.set(dir, m); return m;
  }
  const imCarro = () => { const i = CARROT.imagens().IM.dirigir; return i && i.complete && i.naturalWidth ? i : null; }, metaCarro = () => CARROT.imagens().META.dirigir;
  const lentesDe = new Map(), folhaLentes = nome => { let i = lentesDe.get(nome); if (!i) { const f = TRANSITO_FOLHAS.find(q => q.nome === nome); i = new Image(); i.src = f.lentes; lentesDe.set(nome, i); } return i.complete && i.naturalWidth ? i : null; };
  // lentes acesas: os próprios pixels creme dos faróis no desenho do carro (perto de onde o farol fica), clareados, com um halo curto
  const LENTES = new Map();
  function desenhoLentes(dir) {
    if (CARROT.pele()) return null;
    let m = LENTES.get(dir); if (m !== undefined) return m; const im = imCarro(); if (!im) return null;
    const meta = CARRO_META.dirigir, [cw, ch] = meta.cell, ppm = MAPACHAO.PPM, c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, cw, Math.round(dir * meta.dirs.length / 16) * ch, cw, ch, 0, 0, cw, ch); const d = g.getImageData(0, 0, cw, ch).data;
    const onde = [-FAROL.lado, FAROL.lado].map(s => { const [x, y] = naTela(dir, s, FAROL.frente, ppm); return [meta.anchor[0] + x, meta.anchor[1] + y - FAROL.altura * ppm * .87]; }), pontos = [];
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = (y * cw + x) * 4, r = d[i], v = d[i + 1], b = d[i + 2]; if (d[i + 3] && r > 135 && v > 122 && r - b > 28 && onde.some(([a, e]) => Math.hypot(x - a, y - e) < 11)) pontos.push([x, y]); }
    g.clearRect(0, 0, cw, ch);
    for (const [raio, cor] of [[3, 'rgba(255,222,140,.13)'], [1, 'rgba(255,230,160,.3)']]) { const halo = new Set(); for (const [x, y] of pontos) for (let i = -raio; i <= raio; i++) for (let j = -raio; j <= raio; j++) if (Math.abs(i) + Math.abs(j) <= raio + (raio > 1)) halo.add((x + i) + ',' + (y + j)); g.fillStyle = cor; for (const k of halo) g.fillRect(...k.split(',').map(Number), 1, 1); }
    for (const [x, y] of pontos) { const i = (y * cw + x) * 4; g.fillStyle = d[i + 1] > 200 ? '#fffdf0' : '#ffeeb0'; g.fillRect(x, y, 1, 1); }
    m = pontos.length ? c : false; LENTES.set(dir, m); return m;
  }
  const tela = [document.createElement('canvas'), document.createElement('canvas')];   // [facho, lentes]
  function prepara(i) { const t = tela[i]; if (t.width !== cv.width || t.height !== cv.height) { t.width = cv.width; t.height = cv.height; } const g = t.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, t.width, t.height);
    g.setTransform(K, 0, 0, K, Math.round(cv.width / 2 - hsx * K), Math.round(cv.height / 2 - hsy * K)); g.imageSmoothingEnabled = false; return g; }   // a mesma posição na tela em que o jogo desenha o mundo
  const peca = (g, s, col, larg) => g.drawImage(s.im, s.f0 + col, 0, larg, s.h, s.x + col, s.y, larg, s.h);
  const ponta = p => p.a === 'x' ? [[p.n, p.c], [p.n + 1, p.c]] : [[p.c, p.n], [p.c, p.n + 1]];
  const cruza = (a, b, c, d) => { const lado = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0; };

  function pintaFarois(forca) {
    const c = CARROT.car, ppm = MAPACHAO.PPM, dir = c.dir, sx = c.sx !== undefined ? c.sx : Math.round((c.x - c.y) * 64 + M * 64), sy = c.sy !== undefined ? c.sy : Math.round((c.x + c.y) * 32);
    const g = prepara(0), m = desenhoFacho(dir); g.drawImage(m.cv, sx + m.x0, sy + m.y0);
    // de onde a luz sai (entre os dois faróis) e as paredes por perto
    const [ox, oy] = naTela(dir, 0, FAROL.frente - .6, ppm), S = [sx + ox, sy + oy], St = chaoDe(...S);
    const perto = paredesLuz().filter(p => p.k !== 'low' && Math.hypot(ponta(p)[0][0] - c.x, ponta(p)[0][1] - c.y) < 12);
    // 1) sombra: o chão atrás de cada parede (visto do farol) fica sem luz
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (const p of perto) { const [A, B] = ponta(p).map(v => noMundo(...v)), longe = Q => { const dx = Q[0] - S[0], dy = Q[1] - S[1], n = Math.hypot(dx, dy) || 1; return [Q[0] + dx / n * 2500, Q[1] + dy / n * 2500]; };
      const q = [A, B, longe(B), longe(A)]; g.beginPath(); g.moveTo(...q[0]); for (const v of q.slice(1)) g.lineTo(...v); g.closePath(); g.fill(); }
    // 2) paredes: a face que a câmera vê recebe a luz se o farol está desse lado e nada tapa o caminho
    const acesas = new Set(perto.filter(p => { if (!(p.a === 'x' ? St[1] > p.c : St[0] > p.c)) return false; const [a, b] = ponta(p), meio = [(a[0] + b[0]) / 2 + (p.a === 'y' ? .03 : 0), (a[1] + b[1]) / 2 + (p.a === 'x' ? .03 : 0)]; return !perto.some(o => o !== p && cruza(St, meio, ...ponta(o))); }));
    const chave = p => p.a + '|' + p.c + '|' + p.n, chaves = new Set([...acesas].map(chave)), forcaEm = (wx, wy) => Math.round(facho(...noCarro(dir, wx - sx, wy - sy, ppm)) * FAROL.tons) / FAROL.tons;
    const ops = [], im = imCarro(), meta = metaCarro(), [cw, ch] = meta.cell;
    if (im) ops.push({ d: c.x + c.y, f: () => { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.drawImage(im, cw, Math.round(dir * meta.dirs.length / 16) * ch, cw, ch, sx - Math.round(meta.anchor[0]), sy - Math.round(meta.anchor[1]), cw, ch); } });   // o facho não pinta o próprio carro
    for (const s of window.SPR_PAREDE || []) ops.push({ d: s.d, f: () => { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; peca(g, s, 0, s.w); g.globalCompositeOperation = 'source-over';
      if (s.dono.p) { const p = s.dono.p; if (!chaves.has(chave(p))) return; const [a, b] = ponta(p).map(v => noMundo(...v));
        for (let col = 0; col < s.w; col += 4) { const larg = Math.min(4, s.w - col), u = Math.max(0, Math.min(1, (s.x + col + larg / 2 - a[0]) / (b[0] - a[0]))), v = forcaEm(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 1); if (v > 0) { g.globalAlpha = v; peca(g, s, col, larg); } } }
      else if (s.dono.v) { const [vx, vy] = s.dono.v; if (![...acesas].some(p => ponta(p).some(q => q[0] === vx && q[1] === vy))) return; const W = noMundo(vx, vy), v = forcaEm(W[0], W[1] + 1); if (v > 0) { g.globalAlpha = v; peca(g, s, 0, s.w); } }
      g.globalAlpha = 1; } });
    for (const p of PORTAO.fechadas()) { if (!perto.some(o => o.a === p.a && o.c === p.c && o.n === p.n)) continue; const [a, b] = ponta(p).map(v => noMundo(...v));   // portão fechado: não está na lista de peças, vai pela forma
      ops.push({ d: p.n + .5 + p.c, f: () => { const quad = (t0, t1) => { const P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], q = [P(t0), P(t1)]; g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); g.lineTo(q[1][0], q[1][1] - 93); g.lineTo(q[0][0], q[0][1] - 93); g.closePath(); g.fill(); };
        g.fillStyle = '#000'; g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; quad(0, 1); g.globalCompositeOperation = 'source-over';
        if (acesas.has(perto.find(o => o.a === p.a && o.c === p.c && o.n === p.n))) for (let i = 0; i < 8; i++) { const t = (i + .5) / 8, v = forcaEm(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 1); if (v > 0) { g.globalAlpha = v; quad(i / 8, (i + 1) / 8); } }
        g.globalAlpha = 1; } }); }
    for (const o of ops.sort((a, b) => a.d - b.d)) o.f();
    // as lentes acesas, escondidas pelas paredes que passam na frente do carro
    const l = prepara(1), nome = CARROT.pele(), fl = nome && folhaLentes(nome); if (nome) { if (fl) { const [cw, ch] = CARROT.imagens().META.parado.cell, [ax, ay] = CARROT.imagens().META.parado.anchor; for (const [dx, dy, a] of [[-1, 0, .28], [1, 0, .28], [0, -1, .28], [0, 1, .28], [0, 0, 1]]) { l.globalAlpha = a; l.drawImage(fl, 0, dir * ch, cw, ch, sx - Math.round(ax) + dx, sy - Math.round(ay) + dy, cw, ch); } l.globalAlpha = 1; } }
    else { const acesa = desenhoLentes(dir); if (acesa) l.drawImage(acesa, sx - Math.round(metaCarro().anchor[0]), sy - Math.round(metaCarro().anchor[1])); }
    l.globalCompositeOperation = 'destination-out'; for (const s of window.SPR_PAREDE || []) if (s.d > c.x + c.y) peca(l, s, 0, s.w);
    compoe(forca);
  }
  // pinta na tela: o facho (clareia + um pouco de luz própria) e por cima as lentes
  function compoe(forca) {
    const g = tela[0].getContext('2d'); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = forca;
    for (const [cor, modo] of [[FAROL.luz, 'color-dodge'], [FAROL.soma, 'lighter']]) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(' + cor + ')'; g.fillRect(0, 0, cv.width, cv.height); g.restore(); ctx.globalCompositeOperation = modo; ctx.drawImage(tela[0], 0, 0); }
    ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(tela[1], 0, 0); ctx.restore();
  }
  // faróis dos carros do trânsito, todos de uma vez: o facho não pinta a lataria de ninguém nem as paredes
  function pintaTransito(forca, lista) {
    const g = prepara(0); for (const v of lista) { const m = desenhoFacho(v.dir); g.drawImage(m.cv, v.sx + m.x0, v.sy + m.y0); }
    const corpo = (alvo, v, im, q) => { const [cw, ch] = v.folha.cell; alvo.drawImage(im, q * cw, v.dir * ch, cw, ch, v.sx - Math.round(v.folha.anchor[0]), v.sy - Math.round(v.folha.anchor[1]), cw, ch); };
    const k = CARROT.car, meu = k.on && imCarro() ? { d: k.x + k.y, f: alvo => { const meta = metaCarro(), [cw, ch] = meta.cell, sx = k.sx !== undefined ? k.sx : Math.round((k.x - k.y) * 64 + M * 64), sy = k.sy !== undefined ? k.sy : Math.round((k.x + k.y) * 32); alvo.drawImage(imCarro(), cw, Math.round(k.dir * meta.dirs.length / 16) * ch, cw, ch, sx - Math.round(meta.anchor[0]), sy - Math.round(meta.anchor[1]), cw, ch); } } : null;
    g.globalCompositeOperation = 'destination-out'; for (const s of window.SPR_PAREDE || []) peca(g, s, 0, s.w); for (const v of lista) if (v.im.complete && v.im.naturalWidth) corpo(g, v, v.im, v.q); if (meu) meu.f(g);
    const l = prepara(1);
    for (const v of [...lista, ...(meu ? [meu] : [])].sort((a, b) => a.d - b.d)) { if (v === meu) { l.globalCompositeOperation = 'destination-out'; l.globalAlpha = 1; meu.f(l); continue; } if (!v.lentes.complete || !v.lentes.naturalWidth || !v.im.complete) continue;
      l.globalCompositeOperation = 'destination-out'; l.globalAlpha = 1; corpo(l, v, v.im, v.q); l.globalCompositeOperation = 'source-over';   // quem está na frente esconde as lentes de trás
      for (const [dx, dy, a] of [[-2, 0, .12], [2, 0, .12], [0, -2, .12], [0, 2, .12], [-1, 0, .28], [1, 0, .28], [0, -1, .28], [0, 1, .28], [0, 0, 1]]) { l.globalAlpha = a; corpo(l, { ...v, sx: v.sx + dx, sy: v.sy + dy }, v.lentes, 0); } }
    l.globalAlpha = 1; l.globalCompositeOperation = 'destination-out'; for (const s of window.SPR_PAREDE || []) if (lista.every(v => s.d > v.d)) peca(l, s, 0, s.w);
    compoe(forca);
  }

  const antes = ambiente;
  ambiente = function (now) {
    antes(now);
    const forca = Math.max(0, 1 - dia * 1.7);
    if (forca <= 0) return;
    if (typeof TRANSITO !== 'undefined' && TRANSITO.visiveis().length) pintaTransito(forca, TRANSITO.visiveis());
    if (CARROT.car.on && CARROT.car.estado === 'dentro') pintaFarois(forca);
  };
})();
