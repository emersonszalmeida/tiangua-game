// MAPA NA TELA COM ROTA (dono, 2026-12-01). Mapa pequeno no canto de baixo à direita, em pixel art; clique abre o mapa grande (X ou Esc fecha).
// No grande: roda ou + / - dão zoom, TUDO mostra o mapa inteiro, EU volta para o personagem, arrastar move, CLICAR em qualquer lugar marca um destino
// (clicar na marca ou em LIMPAR tira; ela some sozinha quando ele chega). A marca vale mais que o destino da missão e fica salva em J.f.marca.
// "Para cima" no mapa é para cima na tela do jogo. A rota segue as ruas (caminho mais curto) até o destino da missão e passa pelo portão quando um dos lados é dentro de casa.
// Destino: a marca do jogador ou, sem marca, a 1ª missão (Tadeu ou Seu Valdir). Usa os globais: J, D, P, hx, hy, MT, MAPACHAO, RUAS, INTER, TAD, PORTOES, pisos, CELULAR (letras).
const MINIMAPA = (() => {
  const R2 = Math.SQRT1_2, COR = { fora: '#47562f', borda: '#2b3220', rua: '#8d929a', beira: '#5d626a', casa: '#d8ccb4', rota: '#f2c85b', linha: '#221816', alvo: '#e0503f', marca: '#3f8fe0', eu: '#ffffff', texto: '#f1e9da', botao: '#4a3a2c', botaoLuz: '#6b4c34' };
  // ---- rede de ruas: pontos a cada ~4 m, ligados ao longo de cada rua e entre ruas que se encostam ----
  let rede = null;
  function montaRede() {
    const nos = [], grade = new Map(), CEL = 6;
    const no = (x, z) => { const i = nos.length; nos.push({ x, z, l: [] }); const k = Math.floor(x / CEL) + ',' + Math.floor(z / CEL); (grade.get(k) || grade.set(k, []).get(k)).push(i); return i; };
    const liga = (a, b) => { const d = Math.hypot(nos[a].x - nos[b].x, nos[a].z - nos[b].z); nos[a].l.push([b, d]); nos[b].l.push([a, d]); };
    const dono = [];
    RUAS.forEach((r, n) => { let ant = -1; for (let i = 2; i < r.p.length; i += 2) { const ax = r.p[i - 2], az = r.p[i - 1], bx = r.p[i], bz = r.p[i + 1], q = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 4)); for (let s = i === 2 ? 0 : 1; s <= q; s++) { const a = no(ax + (bx - ax) * s / q, az + (bz - az) * s / q); dono[a] = n; if (ant >= 0) liga(ant, a); ant = a; } } });
    const perto = (x, z, raio, f) => { const c = Math.floor(x / CEL), d = Math.floor(z / CEL), m = Math.ceil(raio / CEL); for (let i = c - m; i <= c + m; i++) for (let j = d - m; j <= d + m; j++) for (const k of grade.get(i + ',' + j) || []) { const e = Math.hypot(nos[k].x - x, nos[k].z - z); if (e <= raio) f(k, e); } };
    nos.forEach((p, i) => perto(p.x, p.z, 5.5, k => { if (k > i && dono[k] !== dono[i]) liga(i, k); }));
    return { nos, perto };
  }
  function maisPerto(x, z) { for (let raio = 12; raio < 1500; raio *= 2) { let m = -1, md = 1e9; rede.perto(x, z, raio, (k, e) => { if (e < md) { md = e; m = k; } }); if (m >= 0) return m; } return -1; }
  // caminho mais curto (A*) entre dois pontos do plano, pelas ruas: lista de pontos do plano
  function pelasRuas(a, b) {
    if (!rede) rede = montaRede(); const N = rede.nos, s = maisPerto(...a), t = maisPerto(...b); if (s < 0 || t < 0) return [a, b];
    const custo = new Float64Array(N.length).fill(Infinity), veio = new Int32Array(N.length).fill(-1), fila = [[0, s]], h = k => Math.hypot(N[k].x - N[t].x, N[k].z - N[t].z); custo[s] = 0;
    const poe = it => { fila.push(it); let i = fila.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (fila[p][0] <= it[0]) break; fila[i] = fila[p]; i = p; } fila[i] = it; };
    const tira = () => { const topo = fila[0], u = fila.pop(); if (fila.length) { let i = 0; for (;;) { let f = 2 * i + 1; if (f >= fila.length) break; if (f + 1 < fila.length && fila[f + 1][0] < fila[f][0]) f++; if (fila[f][0] >= u[0]) break; fila[i] = fila[f]; i = f; } fila[i] = u; } return topo; };
    while (fila.length) { const [, k] = tira(); if (k === t) break; for (const [v, d] of N[k].l) if (custo[k] + d < custo[v]) { custo[v] = custo[k] + d; veio[v] = k; poe([custo[v] + h(v), v]); } }
    if (custo[t] === Infinity) return [a, b]; const l = []; for (let k = t; k >= 0; k = veio[k]) l.push([N[k].x, N[k].z]); l.reverse();
    // não volta para trás no começo nem passa do destino no fim
    const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); while (l.length > 1 && d(a, l[1]) < d(l[0], l[1]) + 1) l.shift(); while (l.length > 1 && d(b, l[l.length - 2]) < d(l[l.length - 1], l[l.length - 2]) + 1) l.pop();
    return [a, ...l, b];
  }
  // ---- destino e rota (em casas do mapa) ----
  const alvo = () => J.f.marca ? { x: J.f.marca.x, y: J.f.marca.y, nome: 'Marca', marca: true } : daMissao();
  function daMissao() {
    const f = J.f; if (f.m1 === 'feito') return null;
    if (f.m1 === 'ir') { const v = INTER.find(a => a.rot === 'Falar com o Seu Valdir'); return v ? { x: v.x, y: v.y, nome: 'Valdir' } : null; }
    return typeof TAD !== 'undefined' ? { x: TAD.x + .25, y: TAD.y + .25, nome: 'Tadeu' } : null;
  }
  const dentro = (x, y) => !!(window.DENTRO && window.DENTRO.has(Math.floor(x) + ',' + Math.floor(y)));
  function portao() { if (typeof PORTOES === 'undefined' || !PORTOES.length) return null; let x = 0, y = 0; for (const p of PORTOES) { x += p.a === 'y' ? p.c : p.n + .5; y += p.a === 'y' ? p.n + .5 : p.c; } x /= PORTOES.length; y /= PORTOES.length; const a = PORTOES[0].a; return { meio: [x, y], fora: a === 'y' ? [x + 1.2, y] : [x, y + 1.2] }; }
  function calcula(a) {
    const eu = [hx, hy], fim = [a.x, a.y], de = dentro(...eu), para = dentro(...fim), g = portao();
    if (de && para) return [eu, fim];
    const rua = (p, q) => pelasRuas(MT.plano(...p), MT.plano(...q)).map(m => MT.tile(...m));
    if (de && g) return [eu, g.meio, ...rua(g.fora, fim)];
    if (para && g) return [...rua(eu, g.fora), g.meio, fim];
    return rua(eu, fim);
  }
  const metros = l => l.reduce((s, p, i) => { if (!i) return 0; const a = MT.plano(...l[i - 1]), b = MT.plano(...p); return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
  // ---- desenho ----
  function bloco(g, x, y, w, h, r, cor) { g.fillStyle = cor; for (let l = 0; l < h; l++) { const d = l < r ? r - l - .5 : l >= h - r ? l - (h - r) + .5 : 0, n = d ? Math.round(r - Math.sqrt(Math.max(0, r * r - d * d))) : 0; g.fillRect(x + n, y + l, w - 2 * n, 1); } }
  // área do mapa: retângulo (x0, y0, w, h) do canvas, centrado no personagem; S = pontos por casa
  function area(g, x0, y0, w, h, S, rota, a) {
    const cx = x0 + w / 2, cy = y0 + h / 2, tela = (x, y) => [Math.round(cx + ((x - hx) - (y - hy)) * R2 * S), Math.round(cy + ((x - hx) + (y - hy)) * R2 * S)];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const du = (x0 + i + .5 - cx) / S, dv = (y0 + j + .5 - cy) / S, x = hx + (du + dv) * R2, y = hy + (dv - du) * R2;
      let cor = COR.fora; if (pisos.has(Math.floor(x) + ',' + Math.floor(y))) cor = COR.casa; else { const b = MAPACHAO.distBorda(...MT.plano(x, y)); if (b < 0) cor = COR.rua; else if (b < .9) cor = COR.beira; }
      g.fillStyle = cor; g.fillRect(x0 + i, y0 + j, 1, 1); }
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    if (rota) for (const [cor, e] of [[COR.linha, 4], [COR.rota, 2]]) { g.fillStyle = cor; for (let k = 1; k < rota.length; k++) { const p = tela(...rota[k - 1]), q = tela(...rota[k]), n = Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]), 1); if (n > 3000) continue; for (let s = 0; s <= n; s++) { const X = Math.round(p[0] + (q[0] - p[0]) * s / n), Y = Math.round(p[1] + (q[1] - p[1]) * s / n); if (X >= x0 - 4 && Y >= y0 - 4 && X < x0 + w + 4 && Y < y0 + h + 4) g.fillRect(X - (e >> 1), Y - (e >> 1), e, e); } } }
    if (a) pino(g, tela(a.x, a.y), a.marca ? COR.marca : COR.alvo, x0, y0, w, h);
    seta(g, Math.round(cx), Math.round(cy)); g.restore();
  }
  // pino do destino; fora da área vira uma bolinha na beirada, apontando a direção
  function pino(g, [px, py], cor, x0, y0, w, h) {
    if (px < x0 + 4 || px > x0 + w - 5 || py < y0 + 8 || py > y0 + h - 3) { const X = Math.max(x0 + 3, Math.min(x0 + w - 4, px)), Y = Math.max(y0 + 3, Math.min(y0 + h - 4, py)); bloco(g, X - 3, Y - 3, 7, 7, 3, COR.linha); bloco(g, X - 2, Y - 2, 5, 5, 2, cor); return; }
    bloco(g, px - 4, py - 10, 9, 9, 4, COR.linha); g.fillStyle = COR.linha; g.fillRect(px - 2, py - 2, 5, 2); g.fillRect(px - 1, py, 3, 2); bloco(g, px - 3, py - 9, 7, 7, 3, cor); g.fillStyle = cor; g.fillRect(px - 1, py - 3, 3, 3); g.fillStyle = '#fff'; g.fillRect(px - 1, py - 7, 3, 3);
  }
  // você: seta virada para onde o personagem está olhando
  function seta(g, mx, my) {
    const V = { N: [0, -1], NE: [.7, -.7], E: [1, 0], SE: [.7, .7], S: [0, 1], SW: [-.7, .7], W: [-1, 0], NW: [-.7, -.7] }[P.dir] || [0, 1];
    for (const [t, cor] of [[1.4, COR.linha], [0, COR.eu]]) { g.fillStyle = cor; const pts = [[V[0] * (5 + t), V[1] * (5 + t)], [-V[0] * (3 + t) - V[1] * (4 + t), -V[1] * (3 + t) + V[0] * (4 + t)], [-V[0] * (3 + t) + V[1] * (4 + t), -V[1] * (3 + t) - V[0] * (4 + t)]]; for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const s = pts.map((p, i) => { const q = pts[(i + 1) % 3]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); }); if (s.every(v => v >= 0) || s.every(v => v <= 0)) g.fillRect(mx + x, my + y, 1, 1); } }
  }
  // ---- mapa grande: as ruas desenhadas como linhas, para qualquer zoom ----
  const paraMapa = (x, y) => [(x - y) * R2, (x + y) * R2], doMapa = (u, v) => [(u + v) * R2, (v - u) * R2];   // casas <-> coordenadas do mapa (na direção da tela)
  let ruas = null, limite = null;
  function preparaRuas() {
    if (ruas) return; ruas = []; const lim = [1e9, 1e9, -1e9, -1e9];
    for (const r of RUAS) { const pts = []; for (let i = 0; i < r.p.length; i += 2) { const p = paraMapa(...MT.tile(r.p[i], r.p[i + 1])); pts.push(p); lim[0] = Math.min(lim[0], p[0]); lim[1] = Math.min(lim[1], p[1]); lim[2] = Math.max(lim[2], p[0]); lim[3] = Math.max(lim[3], p[1]); } ruas.push({ pts, w: r.w / (MT.TM * Math.SQRT2) }); }
    limite = lim;
  }
  // linha grossa em pixels: carimba um disco de diâmetro e ao longo de cada trecho (só o que aparece na área)
  function risca(g, pts, e, area_) {
    const [x0, y0, w, h] = area_, r = e / 2, disco = []; for (let l = 0; l < e; l++) { const d = l + .5 - r, n = Math.round(Math.sqrt(Math.max(0, r * r - d * d))); if (n || e < 3) disco.push([l - Math.floor(r), -Math.max(n, e < 3 ? Math.floor(r) : 0), Math.max(1, 2 * n || e)]); }
    for (let k = 1; k < pts.length; k++) { const [ax, ay] = pts[k - 1], [bx, by] = pts[k]; if (Math.max(ax, bx) < x0 - e || Math.min(ax, bx) > x0 + w + e || Math.max(ay, by) < y0 - e || Math.min(ay, by) > y0 + h + e) continue;
      const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1) / Math.max(1, e / 4));
      for (let s = 0; s <= n; s++) { const X = Math.round(ax + (bx - ax) * s / n), Y = Math.round(ay + (by - ay) * s / n); if (X < x0 - e || X > x0 + w + e || Y < y0 - e || Y > y0 + h + e) continue; for (const [dy, dx, l] of disco) g.fillRect(X + dx, Y + dy, l, 1); } }
  }
  // ---- elementos na tela ----
  const css = document.createElement('style');
  css.textContent = `#mapa-mini,#mapa-grande{position:fixed;z-index:12;image-rendering:pixelated;user-select:none;cursor:pointer;left:auto;top:auto;touch-action:none}
#mapa-mini{right:10px;bottom:10px}
#mapa-grande{display:none;right:auto;bottom:auto}
#mapa-grande.aberto{display:block}`;
  document.head.appendChild(css);
  const cria = (id, w, h) => { const c = document.createElement('canvas'); c.id = id; c.width = w; c.height = h; document.body.appendChild(c); c.addEventListener('mousedown', e => e.preventDefault()); return c; };
  const MW = 84, MH = 84, mini = cria('mapa-mini', MW, MH), grande = cria('mapa-grande', 300, 200);
  mini.title = 'Abrir o mapa';
  let rota = null, destino = null, aberto = false, contou = 0, botoes = [], sobre = '', arrasto = null;
  const vista = { u: 0, v: 0, S: 1.2, segue: true };   // centro (coordenadas do mapa), pontos por casa, e se acompanha o personagem
  const ZMAX = 6;
  function moldura(g, w, h) { g.clearRect(0, 0, w, h); bloco(g, 0, 0, w, h, 5, COR.linha); bloco(g, 1, 1, w - 2, h - 2, 4, '#6b4c34'); bloco(g, 2, 2, w - 4, h - 4, 3, '#241b17'); }
  const rotulo = () => destino ? destino.nome + ' ' + Math.round(metros(rota)) + ' m' : 'Mapa';
  const corRotulo = () => !destino ? COR.texto : destino.marca ? '#8cc4f5' : COR.rota;
  function desenhaMini() { const g = mini.getContext('2d'); moldura(g, MW, MH); area(g, 4, 4, MW - 8, MH - 18, 1.9, rota, destino); const t = rotulo(); CELULAR.escreve(g, t, Math.round((MW - CELULAR.largura(t)) / 2), MH - 11, corRotulo()); }
  const caixaMapa = () => [4, 18, grande.width - 8, grande.height - 34];
  const zMin = () => { preparaRuas(); const [, , w, h] = caixaMapa(); return Math.min(w / (limite[2] - limite[0] + 12), h / (limite[3] - limite[1] + 12)); };
  function botao(g, a, x, y, rot) { const w = CELULAR.largura(rot) + 8; botoes.push({ a, x, y, w, h: 13 }); bloco(g, x, y, w, 13, 3, COR.linha); bloco(g, x + 1, y + 1, w - 2, 11, 2, sobre === a ? '#9a7350' : COR.botaoLuz); CELULAR.escreve(g, rot, x + 4, y + 3, COR.texto); return w; }
  function desenhaGrande() {
    preparaRuas(); const g = grande.getContext('2d'), W = grande.width, H = grande.height, [x0, y0, w, h] = caixaMapa(), S = vista.S; botoes = []; moldura(g, W, H);
    if (vista.segue) [vista.u, vista.v] = paraMapa(hx, hy);
    const cx = x0 + w / 2, cy = y0 + h / 2, tela = (u, v) => [Math.round(cx + (u - vista.u) * S), Math.round(cy + (v - vista.v) * S)], casa = (x, y) => tela(...paraMapa(x, y));
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.fillStyle = COR.fora; g.fillRect(x0, y0, w, h);
    const linhas = ruas.map(r => ({ p: r.pts.map(p => tela(...p)), e: Math.max(1, Math.round(r.w * S)) }));
    g.fillStyle = COR.beira; for (const l of linhas) if (l.e >= 3) risca(g, l.p, l.e + 2, [x0, y0, w, h]);
    g.fillStyle = COR.rua; for (const l of linhas) risca(g, l.p, l.e, [x0, y0, w, h]);
    // a casa (oficina): cada bloco do piso vira um losango; de longe, um quadradinho
    g.fillStyle = COR.casa; for (const k of pisos) { const [a, b] = k.split(',').map(Number); const p = casa(a + .5, b + .5), t = Math.max(1, Math.round(S * .72)); for (let l = -t; l <= t; l++) g.fillRect(p[0] - (t - Math.abs(l)), p[1] + l, 2 * (t - Math.abs(l)) + 1, 1); }
    if (rota) for (const [cor, e] of [[COR.linha, 4], [COR.rota, 2]]) { g.fillStyle = cor; risca(g, rota.map(p => casa(...p)), e, [x0, y0, w, h]); }
    const miss = daMissao(); if (miss && destino && destino.marca) pino(g, casa(miss.x, miss.y), COR.alvo, x0, y0, w, h);
    if (destino) pino(g, casa(destino.x, destino.y), destino.marca ? COR.marca : COR.alvo, x0, y0, w, h);
    { const o = casa(12.5, 13); if (S < 1.6) { const t = 'Oficina'; bloco(g, o[0] - 22, o[1] + 5, 45, 11, 2, COR.linha); CELULAR.escreve(g, t, o[0] - Math.round(CELULAR.largura(t) / 2), o[1] + 7, COR.texto); } }
    const eu = casa(hx, hy); seta(g, eu[0], eu[1]); g.restore();
    CELULAR.escreve(g, 'Mapa', 8, 6, COR.texto);
    let bx = W - 5; for (const [a, rot] of [['fecha', 'X'], ['eu', 'Eu'], ['tudo', 'Tudo'], ['mais', '+'], ['menos', '-']]) { bx -= CELULAR.largura(rot) + 8; botao(g, a, bx, 3, rot); bx -= 3; }
    let t, tx = 8; if (destino) { t = 'Destino: ' + rotulo(); if (destino.marca) tx += botao(g, 'limpa', 5, H - 15, 'Limpar') + 3; CELULAR.escreve(g, t, destino.marca ? tx : Math.round((W - CELULAR.largura(t)) / 2), H - 12, corRotulo()); }
    else { t = 'Clique para marcar um destino'; CELULAR.escreve(g, t, Math.round((W - CELULAR.largura(t)) / 2), H - 12, COR.texto); }
  }
  // zoom mantendo parado o ponto (px, py) do mapa grande
  function zoom(fator, px, py) {
    const [x0, y0, w, h] = caixaMapa(), cx = x0 + w / 2, cy = y0 + h / 2, S = Math.max(zMin(), Math.min(ZMAX, vista.S * fator));
    if (px !== undefined) { const u = vista.u + (px - cx) / vista.S, v = vista.v + (py - cy) / vista.S; vista.u = u - (px - cx) / S; vista.v = v - (py - cy) / S; vista.segue = false; }
    vista.S = S; desenhaGrande();
  }
  function tudo() { preparaRuas(); vista.S = zMin(); vista.u = (limite[0] + limite[2]) / 2; vista.v = (limite[1] + limite[3]) / 2; vista.segue = false; desenhaGrande(); }
  function marca(m) { if (m) J.f.marca = m; else delete J.f.marca; salva(); contou = 0; rota = null; atualiza(); }
  function posiciona() {
    const k = innerWidth >= 1700 && innerHeight >= 850 ? 3 : 2; mini.style.width = MW * k + 'px'; mini.style.height = MH * k + 'px';
    const K2 = innerWidth >= 900 && innerHeight >= 520 ? Math.max(2, Math.min(3, Math.floor(innerHeight / 230))) : 2;
    grande.width = Math.max(240, Math.floor(innerWidth * .86 / K2)); grande.height = Math.max(150, Math.floor(innerHeight * .86 / K2));
    Object.assign(grande.style, { width: grande.width * K2 + 'px', height: grande.height * K2 + 'px', left: Math.round((innerWidth - grande.width * K2) / 2) + 'px', top: Math.round((innerHeight - grande.height * K2) / 2) + 'px' });
  }
  function atualiza() {
    const some = !!(window.EDITA || J.morto); mini.style.display = some ? 'none' : ''; if (some) { fecha(); return; }
    if (J.f.marca && Math.hypot(hx - J.f.marca.x, hy - J.f.marca.y) < 2.2) { delete J.f.marca; salva(); rota = null; aviso('Você chegou ao ponto marcado'); }
    const novo = alvo(), mudou = !destino || !novo || novo.x !== destino.x || novo.y !== destino.y; destino = novo;
    if (!destino) rota = null; else if (!rota || mudou || performance.now() - contou > 600) { contou = performance.now(); rota = calcula(destino); } else rota[0] = [hx, hy];
    desenhaMini(); if (aberto && !arrasto) desenhaGrande();
  }
  function abre() { aberto = true; posiciona(); vista.segue = true; vista.S = Math.max(zMin(), 1.2); grande.classList.add('aberto'); rota = null; atualiza(); }
  function fecha() { aberto = false; arrasto = null; grande.classList.remove('aberto'); }
  const ponto = e => { const r = grande.getBoundingClientRect(); return [(e.clientX - r.left) * grande.width / r.width, (e.clientY - r.top) * grande.height / r.height]; };
  const botaoEm = ([x, y]) => (botoes.find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) || {}).a || '';
  const noMapa = ([x, y]) => { const [x0, y0, w, h] = caixaMapa(); return x >= x0 && x < x0 + w && y >= y0 && y < y0 + h; };
  grande.addEventListener('pointerdown', e => { if (e.button !== 0) return; const p = ponto(e); arrasto = { p, u: vista.u, v: vista.v, moveu: false, botao: botaoEm(p) }; try { grande.setPointerCapture(e.pointerId); } catch (err) { } });
  grande.addEventListener('pointermove', e => { const p = ponto(e);
    if (arrasto && !arrasto.botao && noMapa(arrasto.p)) { const dx = p[0] - arrasto.p[0], dy = p[1] - arrasto.p[1]; if (arrasto.moveu || Math.hypot(dx, dy) > 3) { arrasto.moveu = true; vista.segue = false; vista.u = arrasto.u - dx / vista.S; vista.v = arrasto.v - dy / vista.S; grande.style.cursor = 'grabbing'; desenhaGrande(); } return; }
    const b = botaoEm(p); grande.style.cursor = b ? 'pointer' : noMapa(p) ? 'crosshair' : 'default'; if (b !== sobre) { sobre = b; desenhaGrande(); } });
  grande.addEventListener('pointerup', e => { const a = arrasto; arrasto = null; if (!a || a.moveu) return; const p = ponto(e), b = botaoEm(p);
    if (b) { if (b !== a.botao) return; if (b === 'fecha') fecha(); else if (b === 'mais') zoom(1.5); else if (b === 'menos') zoom(1 / 1.5); else if (b === 'tudo') tudo(); else if (b === 'eu') { vista.segue = true; vista.S = Math.max(zMin(), 1.2); desenhaGrande(); } else if (b === 'limpa') marca(null); return; }
    if (!noMapa(p)) return; const [x0, y0, w, h] = caixaMapa(), u = vista.u + (p[0] - x0 - w / 2) / vista.S, v = vista.v + (p[1] - y0 - h / 2) / vista.S, [x, y] = doMapa(u, v);
    if (J.f.marca) { const [mu, mv] = paraMapa(J.f.marca.x, J.f.marca.y); if (Math.abs(u - mu) * vista.S < 7 && (v - mv) * vista.S < 4 && (mv - v) * vista.S < 12) return marca(null); }   // clicou na própria marca: tira
    marca({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }); });
  grande.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); zoom(e.deltaY < 0 ? 1.25 : .8, ...ponto(e)); }, { passive: false });
  mini.addEventListener('click', () => aberto ? fecha() : abre());
  addEventListener('keydown', e => { if (e.code === 'Escape') fecha(); });
  addEventListener('resize', () => { posiciona(); if (aberto) desenhaGrande(); });
  posiciona(); setInterval(atualiza, 200);
  return { alvo, abre, fecha, rota: () => rota, atualiza, vista, tudo, zoom, marca, botoes: () => botoes };
})();
