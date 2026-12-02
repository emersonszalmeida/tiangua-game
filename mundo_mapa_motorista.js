// O MOTORISTA DESCE PARA BRIGAR (pedido do dono, 2026-12-01). Só acontece se o jogador SOCAR o carro ou TENTAR ENTRAR nele (parar na frente não irrita ninguém).
// O carro para, o motorista desce (animação de sair), grita (Mixamo "Yelling"), arma a guarda e parte para a briga. Vencido ou não, o carro vazio pode ser levado:
// E ao lado dele = o jogador entra e passa a dirigir aquele carro; o que ele estava usando fica parado onde estava (e pode ser retomado do mesmo jeito).
// Apanhando de motorista não é fim de jogo: perde até R$ 10, fica com pouca vida e o motorista vai embora. Fugindo para longe, o motorista volta para o carro e segue.
// Usa: TRANSITO, CARROT, LUTA, PERS, FOLHA_GRITO, TRANSITO_FOLHAS, carros_jogo/<nome>.js (faz_roubo.mjs), CAMISA, hexRgb, sombraCarro, MAPACHAO, MT, J, D, P, hx, hy, ctx, M, aviso, salva, desenhaHud.
const MOTORISTA = (() => {
  const PPM = MAPACHAO.PPM, ACEL = 1.7, ALCANCE_E = 1.1, FOGE = 9, OITO = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];   // m: distância da lataria para o E valer; casas: fugiu
  const CAMISAS = [['#8a3b34', '#3f1a17', '#6e2f2a'], ['#35506e', '#182534', '#2a405a'], ['#b9a27a', '#574b38', '#9a8664'], ['#6b6b70', '#313134', '#58585c'], ['#40605a', '#1d2c29', '#344e49'], ['#9a8f80', '#47423b', '#7e7468'], ['#2f4a3a', '#15221b', '#263c2f']].map(c => c.map(hexRgb));
  const briga = [];   // motoristas fora do carro
  // ---- folhas de cada carro, carregadas quando precisa ----
  const pedidos = {};
  function pele(nome, depois) { if (window.PELES && window.PELES[nome]) return depois(); (pedidos[nome] = pedidos[nome] || new Promise(ok => { const s = document.createElement('script'); s.src = 'carros_jogo/' + nome + '.js'; s.onload = ok; s.onerror = () => { delete pedidos[nome]; aviso('Não consegui carregar o carro'); }; document.head.appendChild(s); })).then(depois); }
  const imgs = new Map(), imagem = src => { let i = imgs.get(src); if (!i) { i = new Image(); i.src = src; imgs.set(src, i); } return i; };
  // um quadro de folha com a camiseta trocada pela cor do motorista (a mesma troca dos outros personagens)
  const tingidos = new Map();
  function quadro(src, cw, ch, col, lin, cor) { const chave = src.length + '|' + src.slice(-40) + '|' + col + '|' + lin + '|' + cor[0]; let c = tingidos.get(chave); if (c) return c; const im = imagem(src); if (!im.complete || !im.naturalWidth) return null;
    c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, col * cw, lin * ch, cw, ch, 0, 0, cw, ch);
    const d = g.getImageData(0, 0, cw, ch), p = d.data; for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; for (let k = 0; k < 3; k++) { const o = CAMISA[k]; if (Math.abs(p[i] - o[0]) < 3 && Math.abs(p[i + 1] - o[1]) < 3 && Math.abs(p[i + 2] - o[2]) < 3) { p[i] = cor[k][0]; p[i + 1] = cor[k][1]; p[i + 2] = cor[k][2]; break; } } }
    g.putImageData(d, 0, 0); if (tingidos.size > 600) tingidos.clear(); tingidos.set(chave, c); return c; }
  // metros no quadro do carro (x = lado do motorista, z = frente) -> casas do mapa (a mesma conta do carro do jogador)
  function emCasas(dir, xc, zc) { const a = dir * Math.PI / 8, xw = xc * Math.cos(a) + zc * Math.sin(a), zw = -xc * Math.sin(a) + zc * Math.cos(a), sx = xw * PPM, sy = zw * PPM * .5; return [(sx / 64 + sy / 32) / 2, (sy / 32 - sx / 64) / 2]; }
  const dirDeTela = (de, para) => { const sx = ((para[0] - para[1]) - (de[0] - de[1])) * 64, sy = ((para[0] + para[1]) - (de[0] + de[1])) * 32, k = Math.round(Math.atan2(sy * 2, sx) / (Math.PI / 4)); return ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][((k % 8) + 8) % 8]; };
  // ---- desenho do carro parado: vazio, ou com o motorista saindo ----
  function pintaCarro(c) {
    return (sx, sy) => { const med = TRANSITO.medidaDe(c), p = c.pele && window.PELES && window.PELES[c.pele], saindo = c.saida && p, meta = saindo ? p.META.sair : p ? p.META.parado : CARRO_META.parado, src = saindo ? p.B64.sair : p ? p.B64.parado : CARRO_B64.parado;
      sombraCarro(ctx, sx, sy, c.dir, PPM, c.pele ? med.meio : undefined, c.pele ? med.largura : undefined); const [cw, ch] = meta.cell, lin = Math.round(c.dir * meta.dirs.length / 16) % meta.dirs.length; let col = 0, im;
      if (saindo) { let t = (performance.now() - c.saida.t0) * ACEL; while (col < meta.ms.length - 1 && t >= meta.ms[col]) t -= meta.ms[col++]; im = quadro(src, cw, ch, col, lin, c.saida.cor); } else im = imagem(src);
      if (!im || (im.complete === false)) return; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, 0, saindo ? 0 : lin * ch, cw, ch, sx - Math.round(meta.anchor[0]), sy - Math.round(meta.anchor[1]), cw, ch); ctx.restore(); };
  }
  // ---- irritar o motorista ----
  function irrita(c) {
    if (c.fica || c.motorista) return false; c.fica = true; c.preso = true; c.v = 0; aviso('O motorista não gostou nada');
    const nome = TRANSITO_FOLHAS[c.tipo].nome, cor = CAMISAS[c.tipo % CAMISAS.length], m = c.motorista = { c, cor, fase: 'espera', jogo: J.f };
    briga.push(m);
    pele(nome, () => { if (m.jogo !== J.f || !TRANSITO.carros.includes(c)) return; c.dir = (Math.round(c.dir / 2) * 2) % 16; [c.hx, c.hz] = TRANSITO.rumo(c.dir); c.pele = nome; c.medida = TRANSITO_FOLHAS[c.tipo]; c.saida = { t0: performance.now(), cor }; c.pinta = pintaCarro(c); m.fase = 'saindo'; m.t0 = performance.now(); });
    return true;
  }
  // onde ele está de pé ao acabar de descer
  function fora(c) { const meta = window.PELES[c.pele].META.sair, r = meta.raiz[meta.raiz.length - 1], [tx, ty] = MT.tile(c.x, c.z), [ox, oy] = emCasas(c.dir, r[0], r[1]); let x = tx + ox, y = ty + oy;
    for (let k = 0; k < 12 && bateParede(x, y); k++) { x += (tx - x) * .12; y += (ty - y) * .12; } return [x, y]; }
  function parteParaBriga(m, agora) {
    const f = m.luta = LUTA.cria({ id: 'motorista' + m.c.id, x: m.x, y: m.y, dir: m.dir, cor: m.cor, morre: () => { m.fase = 'caido'; m.t0 = performance.now(); } }); PERS.combate(f.P, agora); m.fase = 'brigando'; m.t0 = agora;
  }
  function some(m) { if (m.luta) { for (const l of [LUTA.todos, LUTA.rivais]) { const i = l.indexOf(m.luta); if (i >= 0) l.splice(i, 1); } m.luta = null; } const i = briga.indexOf(m); if (i >= 0) briga.splice(i, 1); }
  // volta para o carro e segue viagem (se o carro ainda estiver ali)
  function volta(m) { const c = m.c; some(m); if (!TRANSITO.carros.includes(c)) return; c.motorista = null; c.saida = null; c.pinta = null; c.pele = null; c.medida = null; c.preso = false; c.fica = false; }
  function apanhou(m) { const perde = Math.min(J.grana, 10); some(m); PERS.revive(P); P.combT0 = 0; J.morto = false; J.vida = 25; J.grana -= perde; desenhaHud(true); salva(); const c = m.c; if (TRANSITO.carros.includes(c)) volta(m);
    dlgSeq([['', 'O motorista leva a melhor e você apaga por uns instantes.'], ['', perde ? 'Quando volta a si, ele já foi embora, e levou R$ ' + perde + '.' : 'Quando volta a si, ele já foi embora.']]); }
  let apanhando = 0; LUTA.extras.push(() => briga.filter(m => m.fase === 'gritando'));   // gritando também é corpo: não dá para atravessar
  function passo(agora) {
    for (const m of [...briga]) {
      if (m.jogo !== J.f) { some(m); continue; }   // jogo novo
      const c = m.c, soco = P.punchT0 && Math.hypot(hx - (m.x || 99), hy - (m.y || 99)) < .8;
      if (m.fase === 'saindo') { const meta = window.PELES[c.pele].META.sair, dura = meta.ms.reduce((s, v) => s + v, 0) / ACEL - 500; if (agora - m.t0 >= dura) { c.saida = null; [m.x, m.y] = fora(c); m.dir = dirDeTela([m.x, m.y], [hx, hy]); m.fase = 'gritando'; m.t0 = agora; } }
      else if (m.fase === 'gritando') { m.dir = dirDeTela([m.x, m.y], [hx, hy]); if (soco || agora - m.t0 >= FOLHA_GRITO.frames * FOLHA_GRITO.ms) parteParaBriga(m, agora); }
      else if (m.fase === 'brigando') { const f = m.luta; if (!LUTA.todos.includes(f)) { some(m); continue; } m.x = f.x; m.y = f.y; const longe = Math.hypot(hx - f.x, hy - f.y);
        if (CARROT.ocupado()) f.P.combT0 = 0; else if (longe < 5 && agora - m.t0 > 2000) { PERS.combate(f.P, agora); m.t0 = agora; }   // continua bravo enquanto você está por perto
        if (longe > FOGE && TRANSITO.carros.includes(c)) volta(m);
        else if (J.vida <= 0) { if (!apanhando) apanhando = agora; else if (agora - apanhando > 1200) { apanhando = 0; apanhou(m); } } }
      else if (m.fase === 'caido' && Math.hypot(hx - m.x, hy - m.y) > 14) { c.preso = false; some(m); }
    }
  }
  // o motorista gritando, desenhado como um personagem
  function gritos(agora) { return briga.filter(m => m.fase === 'gritando').map(m => ({ d: m.x + m.y, f: () => { const G = FOLHA_GRITO, [cw, ch] = G.cell, q = Math.min(G.frames - 1, Math.floor((agora - m.t0) / G.ms)), im = quadro(G.src, cw, ch, q, OITO.indexOf(m.dir), m.cor); if (!im) return;
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, Math.round((m.x - m.y) * 64 + M * 64 - G.anchor[0]), Math.round((m.x + m.y) * 32 - G.anchor[1])); ctx.restore(); } })); }
  // ---- soco no carro ----
  let socoVisto = 0;
  function vigiaSoco() { if (!P.punchT0 || P.punchT0 === socoVisto || PERS.punchFrame(P) < 3 || CARROT.ocupado()) return; socoVisto = P.punchT0;
    const [vx, vy] = { N: [0, -1], NE: [1, -1], E: [1, 0], SE: [1, 1], S: [0, 1], SW: [-1, 1], W: [-1, 0], NW: [-1, -1] }[P.dir], n = Math.hypot(vx, vy), sx = vx / n, sy = vy / n * .5, ex = (sx / 64 + sy / 32) / 2, ey = (sy / 32 - sx / 64) / 2, u = Math.hypot(ex, ey);
    for (const d of [.2, .4, .6]) { const c = TRANSITO.naCasa(hx + ex / u * d, hy + ey / u * d, .15, .15); if (c) { irrita(c); return; } } }
  // ---- E / clique: o carro ao alcance (do trânsito, ou parado e vazio) ----
  function aoAlcance() { if (CARROT.ocupado() || J.morto) return null; const [px, pz] = MT.plano(hx, hy); let melhor = null, md = ALCANCE_E;
    for (const c of TRANSITO.carros) { const med = TRANSITO.medidaDe(c), dx = px - c.x, dz = pz - c.z, d = Math.hypot(Math.max(0, Math.abs(dx * c.hx + dz * c.hz) - med.meio), Math.max(0, Math.abs(dz * c.hx - dx * c.hz) - med.largura)); if (d < md) { md = d; melhor = c; } }
    if (!melhor) return null; const k = CARROT.car; if (k.on) { const [x, z] = MT.plano(k.x, k.y); if (Math.hypot(px - x, pz - z) < Math.hypot(px - melhor.x, pz - melhor.z)) return null; }   // o seu está mais perto
    return melhor; }
  const podeLevar = c => c.fica && (!c.motorista || c.motorista.fase === 'gritando' || c.motorista.fase === 'brigando' || c.motorista.fase === 'caido');
  // passa a usar o carro 'c' e deixa o atual parado onde está
  function leva(c) {
    const troca = () => { if (!TRANSITO.carros.includes(c)) return; const k = CARROT.car;
      if (k.on) { const [x, z] = MT.plano(k.x, k.y), nome = CARROT.pele(); const velho = TRANSITO.parado({ x, z, dir: k.dir, pele: nome, medida: nome ? TRANSITO_FOLHAS.find(f => f.nome === nome) : { meio: 2.75, largura: 1.17 }, meu: true }); velho.pinta = pintaCarro(velho); }
      const m = c.motorista; if (m) { c.motorista = null; m.c = { id: -1 }; }   // o carro deixou de ser dele
      TRANSITO.carros.splice(TRANSITO.carros.indexOf(c), 1);
      CARROT.vestir(c.pele, c.medida); const [tx, ty] = MT.tile(c.x, c.z); CARROT.poeEm(tx, ty, c.dir); CARROT.disponivel = true; J.f.pele = c.pele || null; J.f.cp = [Math.round(tx * 100) / 100, Math.round(ty * 100) / 100, c.dir]; guarda(); salva(); entrar0(); };
    if (c.pele) pele(c.pele, troca); else troca();
  }
  const entrar0 = CARROT.interage, rotulo0 = CARROT.rotulo;
  CARROT.interage = () => { const c = aoAlcance(); if (c) { if (!c.fica) { irrita(c); return true; } if (podeLevar(c)) { leva(c); return true; } return true; } return entrar0(); };
  CARROT.rotulo = () => { const c = aoAlcance(); if (c) return !c.fica || podeLevar(c) ? 'Entrar no carro' : ''; return rotulo0(); };
  // ---- guarda e recupera os carros parados e o carro em uso ----
  function guarda() { J.f.carros = TRANSITO.carros.filter(c => c.meu).map(c => [+c.x.toFixed(2), +c.z.toFixed(2), c.dir, c.pele || '']); }
  let jogo = null;
  function carrega() { jogo = J.f; for (let i = TRANSITO.carros.length - 1; i >= 0; i--) if (TRANSITO.carros[i].fica) TRANSITO.carros.splice(i, 1);
    const f = J.f; if (f.pele) pele(f.pele, () => { if (J.f === f) CARROT.vestir(f.pele, TRANSITO_FOLHAS.find(q => q.nome === f.pele)); }); else CARROT.vestir(null);
    for (const [x, z, dir, nome] of f.carros || []) { const poe = () => { if (J.f !== f) return; const c = TRANSITO.parado({ x, z, dir, pele: nome || null, medida: nome ? TRANSITO_FOLHAS.find(q => q.nome === nome) : { meio: 2.75, largura: 1.17 }, meu: true }); c.pinta = pintaCarro(c); }; if (nome) pele(nome, poe); else poe(); } }
  const itens0 = CARROT.itens;
  CARROT.itens = agora => { if (J.f !== jogo) carrega(); const l = itens0(agora); if (window.EDITA) return l; passo(agora); vigiaSoco(); return [...l, ...gritos(agora)]; };
  return { irrita, briga, leva, aoAlcance };
})();
