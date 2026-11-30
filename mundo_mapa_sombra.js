// SOMBRA DO PERSONAGEM feita do modelo 3D (dono, 2026-11-30: "observar o personagem na perspectiva que vem a luz e transformar em sombra").
// O corpo de cada quadro (mundo_mapa_sombra_dados.js, node faz_sombra.mjs) é projetado no chão a partir da luz e pintado em PIXELS. Fora de casa a luz é o sol, sempre vindo da esquerda (muda só de
// comprimento com a hora); dentro, a média das lâmpadas acesas do cômodo (à noite) e da luz do dia. Sempre uma sombra só e curta; sem luz que faça sombra, fica uma manchinha sob os pés.
// Usa os globais do jogo: P, PERS, J, D, hx, hy, ctx, cv, K, hsx, hsy, dia, LUZES, luzPisca, luzDoDia, salaDaLuz, paredesLuz, mascaraPiso, poeMasc, DEITAR, CARROT.
const SOMBRA = (() => {
  const AJUSTE = { sol: .3, lampada: .3, dia: .22, apoio: .2, longe: 34, maisDentro: .5, maisFora: .9, sentido: 20 };   // forças (0 a 1); a distância (pixels) a partir da qual a sombra clareia um pouco; comprimento máximo dentro e fora (1 = altura do corpo); sentido: para onde cai a sombra do dia, em graus (0 = direita, 90 = para baixo) — a luz vem da ESQUERDA, como o sombreado das paredes (dono, 2026-11-30)
  const D3 = SOMBRA_DADOS, PPM = D3.ppm, SIN = Math.sin(Math.atan(.5)), ANG = { S: 0, SE: 45, E: 90, NE: 135, N: 180, NW: -135, W: -90, SW: -45 };
  const partes = D3.partes.map(l => l.map(c => c.map(n => n / 10000))), cache = {};
  const anim = nome => { let a = cache[nome]; if (!a) { const b = atob(D3.anims[nome].v), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); a = cache[nome] = new Int16Array(u.buffer); } return a; };
  // pontos do corpo no mundo do boneco (metros: x para a direita da tela, y para cima, z para a câmera), já virado para a direção do personagem
  let ultimo = '', corpo = null;
  function pontos(nome, k, dir) {
    const id = nome + k + dir; if (id === ultimo) return corpo; const v = anim(nome), np = partes.length, a = ANG[dir] * Math.PI / 180, co = Math.cos(a), si = Math.sin(a);
    ultimo = id; return (corpo = partes.map((l, p) => { const o = (k * np + p) * 12, m = i => v[o + i] / 8192, tx = v[o + 9] / 2000, ty = v[o + 10] / 2000, tz = v[o + 11] / 2000;
      return l.map(([x, y, z]) => { const X = m(0) * x + m(3) * y + m(6) * z + tx, Y = m(1) * x + m(4) * y + m(7) * z + ty, Z = m(2) * x + m(5) * y + m(8) * z + tz; return [X * co + Z * si, Math.max(0, Y), -X * si + Z * co]; }); }));
  }
  // casco convexo (contorno) de um punhado de pontos na tela
  function casco(q) { q.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const vira = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), meia = l => { const r = []; for (const p of l) { while (r.length > 1 && vira(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop(); r.push(p); } r.pop(); return r; }; return meia(q).concat(meia(q.slice().reverse())); }
  // pinta o contorno na máscara, ponto a ponto (sem borda borrada)
  const MW = 420, MH = 320, OX = 210, OY = 160, masc = new Uint8Array(MW * MH), tinta = document.createElement('canvas');
  function projeta(pts, chao) {
    masc.fill(0); let x0 = MW, y0 = MH, x1 = 0, y1 = 0;
    for (const parte of pts) { const h = casco(parte.map(p => { const [gx, gz] = chao(p); return [gx * PPM + OX, gz * PPM * SIN + OY]; })); if (h.length < 3) continue;
      let a = 1e9, b = -1e9; for (const p of h) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
      for (let y = Math.max(0, Math.ceil(a - .5)); y <= Math.min(MH - 1, Math.floor(b - .5)); y++) { const yc = y + .5; let e = 1e9, d = -1e9;
        for (let i = 0; i < h.length; i++) { const p = h[i], q = h[(i + 1) % h.length]; if ((p[1] <= yc) === (q[1] <= yc)) continue; const x = p[0] + (yc - p[1]) / (q[1] - p[1]) * (q[0] - p[0]); e = Math.min(e, x); d = Math.max(d, x); }
        const i0 = Math.max(0, Math.ceil(e - .5)), i1 = Math.min(MW - 1, Math.floor(d - .5)); if (i1 < i0) continue; masc.fill(1, y * MW + i0, y * MW + i1 + 1); x0 = Math.min(x0, i0); x1 = Math.max(x1, i1); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    if (x1 < x0) return null; const w = x1 - x0 + 1, h = y1 - y0 + 1; tinta.width = w; tinta.height = h; const g = tinta.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!masc[(y + y0) * MW + x + x0]) continue; const q = (y * w + x) * 4; d[q] = 16; d[q + 1] = 12; d[q + 2] = 14; d[q + 3] = Math.hypot(x + x0 - OX, (y + y0 - OY) * 2) > AJUSTE.longe ? 185 : 255; }
    g.putImageData(im, 0, 0); return { x: x0 - OX, y: y0 - OY };
  }
  // UMA sombra só (dono, 2026-11-30: duas ao mesmo tempo, e a da lâmpada comprida, "ficou muito estranho"): devolve [força, x, z] ou null.
  // 'x', 'z' = para onde e quanto a sombra se estica (1 = o comprimento da altura do corpo)
  const projecao = (x, z) => p => [p[0] + x * p[1], p[2] + z * p[1]];
  let atual = null;   // a sombra desenhada agora: vai atrás da calculada aos poucos, para não pular ao atravessar uma porta
  function suaviza(alvo, now) {
    const a = alvo || [0, atual ? atual.v[1] : 0, atual ? atual.v[2] : 0], pulo = !atual || Math.hypot(hx - atual.hx, hy - atual.hy) > 1.5, t = pulo ? 1 : Math.min(1, (now - atual.t) / 220);
    atual = { v: pulo ? a.slice() : atual.v.map((v, i) => v + (a[i] - v) * t), t: now, hx, hy }; return atual.v;
  }
  const vetor = (graus, k) => { const a = graus * Math.PI / 180; return [Math.cos(a) * k, Math.sin(a) * k]; };
  function luz(now) {
    const cel = Math.floor(hx) + ',' + Math.floor(hy), dentro = window.DENTRO && window.DENTRO.has(cel);
    if (!dentro) { const claro = luzDoDia(); if (claro <= .03) return null; const f = Math.max(0, Math.min(1, ((J.t / 60) % 24 - 6) / 12)), alto = (32 + 38 * Math.sin(Math.PI * f)) * Math.PI / 180;
      return [AJUSTE.sol * claro, ...vetor(AJUSTE.sentido, Math.min(AJUSTE.maisFora, 1 / Math.tan(alto)))]; }
    // dentro: a luz do dia e as lâmpadas do cômodo se juntam numa direção só (a média, pesada pela força de cada uma); ao anoitecer a sombra vai virando aos poucos
    const noite = Math.max(0, Math.min(1, 1 - dia * .55 * 1.7)), parte = [];
    if (noite < 1) parte.push([AJUSTE.dia * (1 - noite), vetor(AJUSTE.sentido, .35)]);
    if (noite > 0) for (const L of LUZES) { if (!salaDaLuz(L).has(cel)) continue;
      const dx = hx - L.x, dy = hy - L.y, ex = (dx - dy) * 64 / PPM, ez = (dx + dy) * 32 / (PPM * SIN), dist = Math.hypot(ex, ez) || 1, k = Math.max(.12, Math.min(AJUSTE.maisDentro, dist / 4));   // quanto mais longe da lâmpada, mais comprida, até o limite
      parte.push([AJUSTE.lampada * noite * (L.pisca ? luzPisca(now) : 1) / (1 + dist * .09), [ex / dist * k, ez / dist * k]]); }
    const soma = parte.reduce((s, p) => s + p[0], 0); if (soma < .02) return null;
    return [Math.min(AJUSTE.lampada, soma), parte.reduce((s, p) => s + p[0] * p[1][0], 0) / soma, parte.reduce((s, p) => s + p[0] * p[1][1], 0) / soma];
  }
  // células de chão alcançáveis sem atravessar parede (a sombra não passa para o outro lado); porta ABERTA deixa passar (dono, 2026-11-30: a sombra ficava cortada na soleira)
  function chaoLivre() {
    const aberta = p => p.k === 'door' && typeof PORTA_ANIM !== 'undefined' && (PORTA_ANIM[p.a + p.c + '|' + p.n] || { f: 1 }).f > 1;
    const c0 = Math.floor(hx), c1 = Math.floor(hy), m = new Set(paredesLuz().filter(p => !aberta(p)).map(p => p.a + '|' + p.c + '|' + p.n)), visto = new Set([c0 + ',' + c1]), fila = [[c0, c1]];
    while (fila.length) { const [x, y] = fila.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, k = a + ',' + b, par = dx === 1 ? 'y|' + (x + 1) + '|' + y : dx === -1 ? 'y|' + x + '|' + y : dy === 1 ? 'x|' + (y + 1) + '|' + x : 'x|' + y + '|' + x; if (visto.has(k) || m.has(par) || Math.abs(a - c0) > 3 || Math.abs(b - c1) > 3) continue; visto.add(k); fila.push([a, b]); } }
    return visto;
  }
  let camada = null;
  // desenhada logo depois do chão e antes de tudo o que está em pé (paredes, móveis e o personagem passam por cima)
  function desenha(now) {
    P.semSombra = true;
    if ((typeof DEITAR !== 'undefined' && DEITAR.escondeJogador()) || (typeof CARROT !== 'undefined' && CARROT.ocupado())) return;
    const e = PERS.estado(P), pts = pontos(e.anim, Math.min(e.k, D3.anims[e.anim].n - 1), e.dir), bx = Math.round(hsx), by = Math.round(hsy), W = cv.width, H = cv.height;
    if (!camada) camada = document.createElement('canvas'); if (camada.width !== W || camada.height !== H) { camada.width = W; camada.height = H; }
    const g = camada.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.setTransform(ctx.getTransform()); g.imageSmoothingEnabled = false;
    const [forca, lx, lz] = suaviza(luz(now), now), r = forca > .02 && projeta(pts, projecao(lx, lz)); if (r) { g.globalAlpha = Math.min(1, forca); g.drawImage(tinta, bx + r.x, by + r.y); }
    // a manchinha de apoio só aparece quando NÃO há sombra projetada (à noite na rua): as duas juntas pareciam duas sombras (dono, 2026-11-30)
    g.globalAlpha = AJUSTE.apoio * Math.max(0, 1 - (r ? forca : 0) / .1); g.fillStyle = '#100c0e'; for (const [dy, hw] of [[-3, 4], [-2, 6], [-1, 7], [0, 6], [1, 4]]) g.fillRect(bx - hw, by + dy, hw * 2 + 1, 1);
    g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; poeMasc(g, mascaraPiso(chaoLivre()), W, H);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(camada, 0, 0); ctx.restore();
  }
  return { desenha, AJUSTE };
})();
