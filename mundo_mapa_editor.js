// Editor da casa (oficina + quarto): posicionar móveis e personagens. F2 liga/desliga.
// Mouse: clique num móvel/personagem e arraste. R gira o carro. C duplica o móvel. Delete apaga o móvel. Alt = sem encaixe na grade.
// As posições ficam salvas no navegador (localStorage) na hora; "Baixar casa_layout.js" gera o arquivo para guardar no projeto.
// Usa os globais do jogo: MOVEIS, INTER, cv, ctx, K, M, hsx, hsy, sxm, sym, window.EDITA (o jogo para o relógio e as interações enquanto ele está ligado).
// CASA OFICIAL NOVA (CASA_LAYOUT.versao): quando o casa_layout.js do repositório muda de versão, o navegador passa a usar ele, para os dois computadores abrirem a mesma casa
// (dono, 2026-11-30: "em casa continuo"). O que estava salvo neste navegador não é apagado de vez: fica guardado com o final _antes_<versao>.
(() => { try { const v = typeof CASA_LAYOUT !== 'undefined' && CASA_LAYOUT && CASA_LAYOUT.versao; if (!v || localStorage.getItem('mundo_mapa_versao') === v) return;
  for (const k of ['mundo_mapa_layout_v1', 'mundo_mapa_casa_v1', 'mundo_mapa_luz_v1']) { const x = localStorage.getItem(k); if (x !== null) { localStorage.setItem(k + '_antes_' + v, x); localStorage.removeItem(k); } }
  localStorage.setItem('mundo_mapa_versao', v); } catch (e) { } })();
// AJUSTE ÚNICO da luz de TODAS as portas e portões (dono, 2026-11-30), mexido na aba "Luz" do editor (F2). Guardado no navegador e no casa_layout.js baixado.
const LUZ_PADRAO = { alcance: 1.6, forca: 40, borda: 50, tons: 24, pontilhado: 100, dentro: 80 };   // dentro: % da luz do dia que chega dentro de casa (era 55: a rua parecia clara demais, dono, 2026-11-30)
const LUZ_PORTA = Object.assign({}, LUZ_PADRAO, typeof CASA_LAYOUT !== 'undefined' && CASA_LAYOUT && CASA_LAYOUT.luz, (() => { try { return JSON.parse(localStorage.getItem('mundo_mapa_luz_v1')); } catch (e) { return null; } })());
// força da luz ao longo do caminho: t = 0 na soleira (cheia, sem degrau) até t = 1 no fim do alcance
function luzSome(t) { const u = 1 - Math.max(0, Math.min(1, t)); return Math.pow(u * u * (3 - 2 * u), Math.pow(2, (50 - LUZ_PORTA.forca) / 50)); }
const CASA_EDIT = (() => {
  const KEY = 'mundo_mapa_layout_v1';
  let reg = [], sel = null, drag = null, painel = null, info = null, lista = null, grade = true, extrasN = 0, modo = null;   // modo: 'moveis' | 'paredes' | null
  // ---- a casa em si (paredes, piso e cantos): editada com as ferramentas do chao.html; salva no navegador a cada mudança ----
  const CKEY = 'mundo_mapa_casa_v1';
  const casaAtual = () => ({ paredes, pisos: [...pisos], cantos, dentro: [...(window.DENTRO || [])], dentroManual, telhado: TELHADO.estilo(), portoes: window.PORTOES || [] });
  // DENTRO DE CASA calculado sozinho (dono, 2026-11-30: refez a casa e a luz não acompanhou o formato): é tudo o que está fechado por paredes (porta e portão contam como parede;
  // mureta baixa não). Quem pintar as marcas à mão passa a mandar nelas, até clicar em 'Automático'.
  let dentroManual = false;
  function calcDentro() {
    const ps = paredes.filter(p => p.k !== 'low').concat(window.PORTOES || []), dentro = new Set(); if (!ps.length) return dentro;
    const barra = new Set(ps.map(p => p.a + '|' + p.c + '|' + p.n)), cel = ps.map(p => p.a === 'x' ? [p.n, p.c] : [p.c, p.n]), xs = cel.map(c => c[0]), ys = cel.map(c => c[1]), x0 = Math.min(...xs) - 2, x1 = Math.max(...xs) + 2, y0 = Math.min(...ys) - 2, y1 = Math.max(...ys) + 2;
    const fora = new Set(), fila = [[x0, y0]]; fora.add(x0 + ',' + y0);   // de um canto bem fora, tudo o que dá para alcançar sem atravessar parede é rua
    while (fila.length) { const [x, y] = fila.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, k = a + ',' + b; if (a < x0 || a > x1 || b < y0 || b > y1 || fora.has(k) || barra.has(dx === 1 ? 'y|' + (x + 1) + '|' + y : dx === -1 ? 'y|' + x + '|' + y : dy === 1 ? 'x|' + (y + 1) + '|' + x : 'x|' + y + '|' + x)) continue; fora.add(k); fila.push([a, b]); } }
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (!fora.has(x + ',' + y)) dentro.add(x + ',' + y);
    return dentro;
  }
  function salvaCasa() { if (!dentroManual) window.DENTRO = calcDentro(); try { localStorage.setItem(CKEY, JSON.stringify(casaAtual())); } catch (e) { } }
  function casaSalva() { try { const s = localStorage.getItem(CKEY); if (s) return JSON.parse(s); } catch (e) { } return typeof CASA_LAYOUT !== 'undefined' && CASA_LAYOUT && CASA_LAYOUT.casa ? CASA_LAYOUT.casa : null; }
  function carregaCasa() {   // troca a casa padrão pela que o dono refez (se houver)
    window.DENTRO = new Set(); const C = casaSalva(); if (!C) return false;
    window.DENTRO = new Set(C.dentro || (typeof CASA_LAYOUT !== 'undefined' && CASA_LAYOUT && CASA_LAYOUT.casa && CASA_LAYOUT.casa.dentro) || []);   // piso de dentro da casa: só nele as paredes de frente baixam
    paredes = (C.paredes || []).filter(p => (p.a === 'x' || p.a === 'y') && p.c >= 0 && p.c <= M && p.n >= 0 && p.n < M && ['high', 'mid', 'door', 'low'].includes(p.k));
    paredes.forEach(q => { if (q.r !== 'b' && q.r !== 'f') { const r = papelNovo(q.a, q.c, q.n); if (r) q.r = r; else delete q.r; } });
    pisos = new Set(C.pisos || []); cantos = (C.cantos || []).filter(c => c && typeof c.p === 'string' && c.x >= 0 && c.y >= 0 && c.x <= M && c.y <= M);
    // portões: os salvos pelo dono; casa salva antes de existirem (sem a lista) ganha os dois no vão da frente
    window.PORTOES = Array.isArray(C.portoes) ? C.portoes.filter(p => p && (p.a === 'x' || p.a === 'y')) : PORTAO.noVaoDaCasa();
    dentroManual = !!C.dentroManual; if (!dentroManual) window.DENTRO = calcDentro(); TELHADO.usa(C.telhado); return true;
  }
  const arred = v => Math.round(v * 100) / 100;
  // onde o jogador nasce: se a casa foi refeita e o ponto original ficou fora do piso, vai para a célula de piso mais próxima que esteja livre de móveis e paredes
  function nascer(def) {
    const livre = (x, y) => !bateMovel(x, y) && !bateParede(x, y);
    if (pisos.has(Math.floor(def.x) + ',' + Math.floor(def.y)) && livre(def.x, def.y)) return def;
    let melhor = null, md = 1e9; for (const k of pisos) { const [cx, cy] = k.split(',').map(Number), x = cx + .5, y = cy + .5, d = Math.hypot(x - def.x, y - def.y); if (d < md && livre(x, y)) { md = d; melhor = { x, y }; } }
    return melhor || def;
  }
  const salvo = () => { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) { } return typeof CASA_LAYOUT !== 'undefined' && CASA_LAYOUT ? CASA_LAYOUT : null; };
  const chave = (m, i) => { const it = INTER.find(a => a.m === m); return i + '|' + (it ? (m.cama ? 'Descansar no colchão' : m.salvoComo || it.rot) : ''); };   // a cama guarda o nome antigo na chave, para a posição já salva continuar valendo
  const nome = r => { const t = r.key.split('|')[1]; if (!r.clone && r.m.salvoComo) return r.m.nome; return r.clone ? 'Cópia: ' + (reg.find(q => q.key === r.clone) ? nome(reg.find(q => q.key === r.clone)) : '') : t || r.m.nome || 'Peça ' + (+r.key.split('|')[0] + 1); };
  function mover(m, x, y) { const dx = x - m.x, dy = y - m.y; m.x = x; m.y = y; if (m.luz) { m.luz.x = x + .15; m.luz.y = y + .15; } for (const a of INTER) if (a.m === m) { a.x += dx; a.y += dy; } }
  // móvel que invade a espessura de uma parede é empurrado para o lado mais curto (peças que ficam na parede, como o aviso, não entram: bloq === false)
  const FOLGA = .07;   // distância mínima entre o móvel e a parede (o desenho da parede é mais grosso que a caixa de colisão)
  function foraDaParede(m) {
    if (m.luz || m.chao) return; if (m.bloq === false) { colaNaParede(m); return; }
    for (let it = 0; it < 6; it++) { let mexeu = false;
      for (const [a0, b0, c0, d0] of rectsP) { const a = a0 - FOLGA, b = b0 - FOLGA, c = c0 + FOLGA, d = d0 + FOLGA, ox = Math.min(m.x + m.w, c) - Math.max(m.x, a), oy = Math.min(m.y + m.d, d) - Math.max(m.y, b); if (ox > .001 && oy > .001) { if (ox < oy) mover(m, arred(m.x + ((m.x + m.w / 2) < (a + c) / 2 ? -ox : ox)), m.y); else mover(m, m.x, arred(m.y + ((m.y + m.d / 2) < (b + d) / 2 ? -oy : oy))); mexeu = true; } }
      if (!mexeu) break; }
  }
  // peça de parede (o aviso): encosta na face da parede mais próxima, do lado do piso (de preferência o de dentro), e vira para ficar na direção da parede
  function colaNaParede(m) {
    const cx = m.x + m.w / 2, cy = m.y + m.d / 2; let melhor = null, bd = .6;
    for (const [a, b, c, d] of rectsP) { if (Math.max(c - a, d - b) < .5) continue; const dist = Math.hypot(Math.max(a - cx, 0, cx - c), Math.max(b - cy, 0, cy - d)); if (dist < bd) { bd = dist; melhor = { a, b, c, d, h: (c - a) > (d - b) }; } }
    if (!melhor) return; const { a, b, c, d, h } = melhor;
    if ((h && m.d > m.w) || (!h && m.w > m.d)) { if (m.arte) viraCama(m, m.vira + 1); else gira90(m); }
    const piso = (x, y) => { const k = Math.floor(x) + ',' + Math.floor(y); return (window.DENTRO && window.DENTRO.size ? window.DENTRO.has(k) : pisos.has(k)) ? 1 : 0; };
    const mais = h ? piso(cx, d + .3) : piso(c + .3, cy), menos = h ? piso(cx, b - .3) : piso(a - .3, cy), ladoMais = mais === menos ? (h ? cy > (b + d) / 2 : cx > (a + c) / 2) : !!mais;
    if (h) mover(m, m.x, arred(ladoMais ? d : b - m.d)); else mover(m, arred(ladoMais ? c : a - m.w), m.y);
  }
  // a caixa de colisão do carro acompanha a direção: retângulo de 1,9 × 0,9 blocos girado, e o menor retângulo reto que o contém (mantém o centro)
  function refaz(m) {
    if (!m.carro) return; const cx = m.x + m.w / 2, cy = m.y + m.d / 2, f = (m.dir * 22.5 - 45) * Math.PI / 180, L = 1.9, W = .9, c = Math.abs(Math.cos(f)), s = Math.abs(Math.sin(f));
    m.w = arred(L * c + W * s); m.d = arred(L * s + W * c); mover(m, arred(cx - m.w / 2), arred(cy - m.d / 2));
  }
  // gira 90° uma peça de caixas: troca largura e profundidade (e os detalhes pintados), mantendo o centro no mesmo lugar
  function gira90(m) {
    const cx = m.x + m.w / 2, cy = m.y + m.d / 2; [m.w, m.d] = [m.d, m.w];
    m.partes = m.partes.map(p => { const q = Object.assign({}, p, { dx: p.dy || 0, dy: p.dx || 0, w: p.d, d: p.w, cv: null }); if (p.det) q.det = (g, pr, o) => p.det(g, (u, v, z) => pr(v, u, z), o); return q; });
    m.rot = !m.rot; mover(m, arred(cx - m.w / 2), arred(cy - m.d / 2));
  }
  function apaga(r) { const i = MOVEIS.indexOf(r.m); if (i >= 0) MOVEIS.splice(i, 1); for (let k = INTER.length - 1; k >= 0; k--) if (INTER[k].m === r.m) INTER.splice(k, 1); r.apagado = true; if (sel === r) sel = null; }
  function clona(r, x, y) { const m = Object.assign({}, r.m, { x, y, partes: r.m.partes.map(p => Object.assign({}, p)) }); MOVEIS.push(m); const c = { m, key: 'c' + (++extrasN), clone: r.clone || r.key, x0: x, y0: y }; reg.push(c); return c; }
  // chamada depois de montar os móveis: guarda os originais e aplica o que o dono já arrumou
  function aplica() {
    reg = MOVEIS.map((m, i) => ({ m, key: chave(m, i), x0: m.x, y0: m.y, dir0: m.dir, rot0: !!m.rot, vira0: m.vira }));
    LUZES.forEach((L, i) => { const m = { x: L.x - .15, y: L.y - .15, w: .3, d: .3, npc: true, luz: L, altura: L.z }; reg.push({ m, key: 'L' + i + '|Luz ' + (i + 1) + (i === 0 ? ' (quarto)' : ''), x0: m.x, y0: m.y, rot0: false }); });
    sel = null; extrasN = 0;
    for (const r of reg) if (r.m.excluido) apaga(r);   // peça tirada do jogo: continua na lista só para as posições salvas das outras não mudarem de dono
    const L = salvo(); if (!L) { montaBanheiro(null); return; }
    for (const r of reg) { const s = L.itens && L.itens[r.key]; if (!s) continue; if (r.m.vira !== undefined) viraCama(r.m, s.vira !== undefined ? s.vira : r.m.arte ? (s.rot ? 0 : r.vira0) : s.rot ? 3 : 0); else if (s.rot && !r.m.npc) gira90(r.m);   // colchão antigo girado = cabeceira para a esquerda (3)
      if (r.m.carro) { if (s.dir !== undefined) r.m.dir = s.dir; if (s.v) { refaz(r.m); mover(r.m, s.x, s.y); } else { mover(r.m, s.x, s.y); refaz(r.m); } }   // sem v: arquivo antigo (x, y da caixa de 0,9 × 1,9); v = 2: x, y da caixa já girada
      else { mover(r.m, s.x, s.y); if (s.dir !== undefined && r.m.dir !== undefined) r.m.dir = s.dir; }
      if (r.m.ladrilho && s.w) { r.m.w = s.w; r.m.d = s.d; } if (r.m.banheiro) r.m.posto = true; }
    for (const k of L.removidos || []) { const r = reg.find(q => q.key === k); if (r && !r.m.npc) apaga(r); }
    for (const e of L.extras || []) { const r = reg.find(q => q.key === e.src); if (r && !r.m.npc && !r.m.excluido) { const c = clona(r, e.x, e.y); if (c.m.vira !== undefined) viraCama(c.m, e.vira !== undefined ? e.vira : c.m.arte ? (e.rot ? 0 : r.vira0) : e.rot ? 3 : 0); else if (e.rot) gira90(c.m); mover(c.m, e.x, e.y); } }
    montaBanheiro(L);
    for (const r of reg) if (!r.apagado) foraDaParede(r.m);   // arruma o que ficou dentro de parede
  }
  // BANHEIRO (dono, 2026-11-30): as peças que ainda não têm posição salva são montadas sozinhas no menor cômodo VAZIO da casa; sem um cômodo assim, não aparecem
  function salaVazia() {
    const dentro = window.DENTRO || new Set(), barra = new Set(paredes.filter(p => p.k !== 'low').concat(window.PORTOES || []).map(p => p.a + '|' + p.c + '|' + p.n)), visto = new Set(), salas = [];
    for (const ini of dentro) { if (visto.has(ini)) continue; const cels = [], fila = [ini.split(',').map(Number)]; visto.add(ini);
      while (fila.length) { const [x, y] = fila.pop(); cels.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy); if (!dentro.has(k) || visto.has(k) || barra.has(dx === 1 ? 'y|' + (x + 1) + '|' + y : dx === -1 ? 'y|' + x + '|' + y : dy === 1 ? 'x|' + (y + 1) + '|' + x : 'x|' + y + '|' + x)) continue; visto.add(k); fila.push([x + dx, y + dy]); } } salas.push(cels); }
    const ocupa = cels => MOVEIS.some(m => !m.banheiro && !m.luz && !m.excluido && cels.some(([x, y]) => Math.floor(m.x + m.w / 2) === x && Math.floor(m.y + m.d / 2) === y));
    const s = salas.filter(c => c.length <= 12 && !ocupa(c)).sort((a, b) => (a.length < 2) - (b.length < 2) || a.length - b.length)[0]; if (!s) return null;
    const xs = s.map(c => c[0]), ys = s.map(c => c[1]), x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x + 1, d: Math.max(...ys) - y + 1, cels: s };
  }
  function montaBanheiro(L) {
    const faltam = reg.filter(r => r.m.banheiro && !r.apagado && !(L && L.itens && L.itens[r.key])); if (!faltam.length) return;
    const s = salaVazia(); if (!s) return;
    let mudou = false; for (const [x, y] of s.cels) if (!pisos.has(x + ',' + y)) { pisos.add(x + ',' + y); mudou = true; }
    for (const r of faltam) { const m = r.m, [dx, dy] = m.banheiro; m.posto = true;
      if (m.ladrilho) { m.w = s.w; m.d = s.d; }
      mover(m, arred(s.x + Math.max(0, Math.min(dx, s.w - m.w - .07))), arred(s.y + Math.max(0, Math.min(dy, s.d - m.d - .07)))); foraDaParede(m); }
    if (mudou) TERR.render();
  }
  // peças de chão (piso, tapete, toalha): desenhadas antes de tudo o que está em pé, para a sombra do personagem cair por cima
  window.CHAO_ITENS = () => { for (const m of MOVEIS) if (m.chao && (!m.ativo || m.ativo())) desenhaMovel(m); };
  function layout() {
    const L = { itens: {}, removidos: [], extras: [] };
    for (const r of reg) { if (r.clone) { if (!r.apagado) { const e = { src: r.clone, x: arred(r.m.x), y: arred(r.m.y) }; if (r.m.rot) e.rot = 1; if (r.m.vira !== undefined) e.vira = r.m.vira; L.extras.push(e); } continue; } if (r.apagado) { L.removidos.push(r.key); continue; } if (Math.abs(r.m.x - r.x0) > 1e-6 || Math.abs(r.m.y - r.y0) > 1e-6 || r.m.dir !== r.dir0 || !!r.m.rot !== r.rot0 || r.m.vira !== r.vira0) { const s = { x: arred(r.m.x), y: arred(r.m.y) }; if (r.m.dir !== undefined) s.dir = r.m.dir; if (r.m.rot) s.rot = 1; if (r.m.vira !== undefined) s.vira = r.m.vira; if (r.m.carro) s.v = 2; if (r.m.ladrilho) { s.w = r.m.w; s.d = r.m.d; } L.itens[r.key] = s; } }
    return L;
  }
  const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(layout())); } catch (e) { } };
  // ---- mouse -> mundo ----
  const motor = e => [hsx + (e.clientX - cv.width / 2) / K, hsy + (e.clientY - cv.height / 2) / K];
  const tile = (ex, ey) => { const a = (ex - M * 64) / 64, b = ey / 32; return [(a + b) / 2, (b - a) / 2]; };
  // vira a cama (peça com 'vira'): muda o lado da cabeceira e a área, mantendo o centro
  function viraCama(m, v) { const cx = m.x + m.w / 2, cy = m.y + m.d / 2; m.vira = ((v % 4) + 4) % 4; [m.w, m.d] = (m.arte || CAMA).tam(m.vira); mover(m, arred(cx - m.w / 2), arred(cy - m.d / 2)); }
  const alturaDe = m => m.altura ? m.altura : m.npc ? 70 : Math.max(8, ...m.partes.map(p => (p.z0 || 0) + p.h));
  function pega(e) {
    const [ex, ey] = motor(e); let melhor = null, md = 1e9;
    for (const r of reg) { if (r.apagado || (r.m.ativo && !r.m.ativo())) continue; const m = r.m, H = alturaDe(m);
      for (const k of [0, H * .5, H]) { const [tx, ty] = tile(ex, ey + k); if (tx > m.x - .15 && tx < m.x + m.w + .15 && ty > m.y - .15 && ty < m.y + m.d + .15) { const d = Math.hypot(tx - (m.x + m.w / 2), ty - (m.y + m.d / 2)) + k / 200; if (d < md) { md = d; melhor = r; } break; } } }
    return melhor;
  }
  addEventListener('keydown', e => { if (window.EDITA && (/^Digit/.test(e.code) || ['KeyE', 'KeyQ', 'Space', 'Enter'].includes(e.code))) e.stopImmediatePropagation(); }, true);   // com o editor aberto essas teclas do jogo não fazem nada
  addEventListener('pointerdown', e => { if (!window.EDITA || modo !== 'moveis' || e.target !== cv || e.button !== 0) return; const r = pega(e); sel = r; if (r) { const [ex, ey] = motor(e); drag = { r, ex, ey, x: r.m.x, y: r.m.y }; } atualiza(); });
  addEventListener('pointermove', e => { if (!window.EDITA || modo !== 'moveis' || !drag) return; const [ex, ey] = motor(e), da = (ex - drag.ex) / 64, db = (ey - drag.ey) / 32; let nx = drag.x + (da + db) / 2, ny = drag.y + (db - da) / 2; if (!e.altKey) { nx = Math.round(nx * 4) / 4; ny = Math.round(ny * 4) / 4; } mover(drag.r.m, arred(nx), arred(ny)); foraDaParede(drag.r.m); atualiza(true); });
  addEventListener('pointerup', () => { if (drag) { drag = null; salva(); } });
  // ---- pintar / apagar as marcas de "dentro" (o chao.html não conhece essa ferramenta) ----
  let pintaD = false;
  const celulaDe = e => { const gx = (e.clientX - cv.width / 2) / K + hsx - M * 64, gy = (e.clientY - cv.height / 2) / K + hsy; return [Math.floor((gx / 64 + gy / 32) / 2), Math.floor((gy / 32 - gx / 64) / 2)]; };
  function pintaDentro(e) { dentroManual = true; const [cx, cy] = celulaDe(e), o = Math.floor((larg - 1) / 2); for (let j = 0; j < larg; j++) for (let k = 0; k < larg; k++) { const key = (cx - o + k) + ',' + (cy - o + j); if (ferr.t === 'dentro') { if (pisos.has(key)) window.DENTRO.add(key); } else window.DENTRO.delete(key); } salvaCasa(); }
  addEventListener('pointerdown', e => { if (window.EDITA && modo === 'paredes' && e.target === cv && e.button === 0 && (ferr.t === 'dentro' || ferr.t === 'tiradentro')) { pintaD = true; pintaDentro(e); } });
  addEventListener('pointermove', e => { if (pintaD) pintaDentro(e); }); addEventListener('pointerup', () => { pintaD = false; });
  // portão: clique na aresta coloca (tirando a parede dali) ou tira; "Tirar parede" e o botão direito também tiram o portão
  addEventListener('pointerdown', e => { if (!window.EDITA || modo !== 'paredes' || e.target !== cv) return; if (!(ferr.t === 'portao' || ferr.t === 'apagap' || e.button === 2)) return;
    const gx = (e.clientX - cv.width / 2) / K + hsx - M * 64, gy = (e.clientY - cv.height / 2) / K + hsy, ar = arestaPerto((gx / 64 + gy / 32) / 2, (gy / 32 - gx / 64) / 2), i = PORTOES.findIndex(p => p.a === ar.a && p.c === ar.c && p.n === ar.n);
    if (ferr.t === 'portao' && e.button === 0) { if (i >= 0) PORTOES.splice(i, 1); else { const j = paredes.findIndex(p => p.a === ar.a && p.c === ar.c && p.n === ar.n); if (j >= 0) { paredes.splice(j, 1); recalcParedes(); } PORTOES.push({ a: ar.a, c: ar.c, n: ar.n }); } }
    else if (i >= 0 && ar.d < .35) PORTOES.splice(i, 1); else return;
    PORTAO.liga(); salvaCasa(); });
  // ---- teclas ----
  addEventListener('keydown', e => {
    if (e.code === 'F2') { e.preventDefault(); liga(!window.EDITA); return; }
    if (!window.EDITA || e.repeat) return;
    if (e.code === 'Escape') { liga(false); return; }
    if (modo !== 'moveis') return;
    if (e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); apagaSel(); }
    else if (e.code === 'KeyR') gira(e.shiftKey ? -1 : 1);
    else if (e.code === 'KeyC') duplica();
    else if (e.code === 'Escape') liga(false);
  });
  function apagaSel() { if (!sel || sel.m.npc) return; apaga(sel); salva(); atualiza(); }
  function duplica() { if (!sel || sel.m.npc) return; sel = clona(sel, arred(sel.m.x + 1), arred(sel.m.y + 1)); foraDaParede(sel.m); salva(); atualiza(); }
  function gira(p) { if (!sel) return; if (sel.m.dir !== undefined) { sel.m.dir = (sel.m.dir + p + 16) % 16; refaz(sel.m); foraDaParede(sel.m); } else if (sel.m.vira !== undefined) { viraCama(sel.m, sel.m.vira % 2 ? 0 : 3); foraDaParede(sel.m); } else if (!sel.m.npc) { gira90(sel.m); foraDaParede(sel.m); } else return; salva(); atualiza(); }
  // ---- painel ----
  function cria() {
    painel = document.createElement('div'); painel.style.cssText = 'position:fixed;right:10px;top:50px;width:250px;max-height:calc(100% - 70px);overflow:auto;background:rgba(20,16,12,.92);border:2px solid #5a4630;border-radius:8px;padding:10px;font:13px system-ui;color:#eee;z-index:20;display:none';
    painel.innerHTML = '<b style="color:#ffd76a">Editor da casa</b> <span style="color:#9a8a76">(F2 fecha)</span><div id="ce_dica" style="margin:6px 0;color:#bbb;line-height:1.4">Clique num móvel ou personagem e arraste. Alt = sem encaixe. R gira (o carro de 22,5° em 22,5°; os móveis 90°), C duplica, Delete apaga. Dá para andar com WASD para ver outros cantos.</div><div id="ce_info" style="margin:6px 0;color:#9fd"></div><div id="ce_acoes" style="display:grid;grid-template-columns:1fr 1fr;gap:4px"></div><div id="ce_lista" style="margin-top:8px;display:grid;gap:3px"></div><div id="ce_msg" style="margin-top:6px;color:#9fd;font-size:12px"></div>';
    document.body.appendChild(painel); info = painel.querySelector('#ce_info'); lista = painel.querySelector('#ce_lista');
    const abas = document.createElement('div'); abas.style.cssText = 'display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:4px;margin:6px 0'; abas.innerHTML = '<button id="ce_am" style="padding:5px;border-radius:4px;border:1px solid #5a4630;background:#5a4630;color:#eee;cursor:pointer;font:12px system-ui">Móveis</button><button id="ce_ap" style="padding:5px;border-radius:4px;border:1px solid #5a4630;background:#2b2118;color:#eee;cursor:pointer;font:12px system-ui">Paredes e piso</button><button id="ce_al" style="padding:5px;border-radius:4px;border:1px solid #5a4630;background:#2b2118;color:#eee;cursor:pointer;font:12px system-ui">Luz</button>';
    // OLHOS (dono, 2026-11-30): esconder as paredes para ver só os móveis, ou esconder os móveis para ver só as paredes. Só muda a tela, nada é salvo.
    const olhos = document.createElement('div'); olhos.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:0 0 6px';
    const olho = (rot, chave) => { const b = document.createElement('button'), pinta = () => { const oculto = !!window[chave]; b.textContent = (oculto ? '🙈 ' : '👁 ') + rot; b.title = oculto ? 'Mostrar ' + rot.toLowerCase() : 'Esconder ' + rot.toLowerCase(); b.style.cssText = 'padding:5px;border-radius:4px;border:1px solid #5a4630;cursor:pointer;font:12px system-ui;color:#eee;background:' + (oculto ? '#2a2420;opacity:.75' : '#3a3028'); };
      b.onclick = ev => { ev.stopPropagation(); window[chave] = !window[chave]; pinta(); }; pinta(); olhos.appendChild(b); };
    olho('Paredes', 'OCULTA_PAREDES'); olho('Móveis', 'OCULTA_MOVEIS');
    painel.insertBefore(abas, painel.children[1]); painel.insertBefore(olhos, abas.nextSibling); abas.querySelector('#ce_ap').onclick = ev => { ev.stopPropagation(); setModo('paredes'); }; abas.querySelector('#ce_al').onclick = ev => { ev.stopPropagation(); setModo('luz'); };
    const bt = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'background:#3a3028;color:#eee;border:1px solid #5a4630;border-radius:4px;padding:5px;cursor:pointer;font:12px system-ui'; b.onclick = ev => { ev.stopPropagation(); f(); }; painel.querySelector('#ce_acoes').appendChild(b); return b; };
    bt('Duplicar (C)', duplica); bt('Apagar (Del)', apagaSel); bt('Girar (R)', () => gira(1)); bt('Grade', () => { grade = !grade; });
    bt('Baixar casa_layout.js', baixa); bt('Restaurar padrão', () => { if (confirm('Voltar todos os móveis e personagens às posições originais?')) { try { localStorage.removeItem(KEY); } catch (e) { } location.reload(); } });
  }
  // peça da lista que ainda não está na casa (banheiro sem lugar): o clique no nome coloca ela ao lado do personagem (dono, 2026-11-30)
  function poeNaCasa(r) {
    const m = r.m; if (!m.banheiro || m.posto) return; m.posto = true; mover(m, arred(hx + .35 - m.w / 2), arred(hy + .1 - m.d / 2)); foraDaParede(m); salva();
  }
  function atualiza(leve) {
    if (!painel) return; const m = sel && sel.m;
    info.textContent = m ? nome(sel) + ' — x ' + arred(m.x) + ', y ' + arred(m.y) + (m.dir !== undefined ? ', direção ' + m.dir : '') : 'Nada selecionado';
    if (leve) return; lista.innerHTML = '';
    for (const r of reg) { if (r.apagado) continue; const b = document.createElement('button'); b.textContent = nome(r) + (r.m.luz ? ' (luz)' : r.m.npc ? ' (personagem)' : ''); b.style.cssText = 'text-align:left;background:' + (r === sel ? '#5a4630' : '#2b2118') + ';color:#eee;border:1px solid #5a4630;border-radius:4px;padding:4px 6px;cursor:pointer;font:12px system-ui'; b.onclick = ev => { ev.stopPropagation(); sel = r; poeNaCasa(r); atualiza(); }; lista.appendChild(b); }
  }
  // ---- modo "Paredes e piso": usa as ferramentas de casa do chao.html (pintaMouse / tratarCasa) ----
  function painelParedes() {
    const pn = document.getElementById('painel'); pn.style.top = '50px'; pn.style.display = '';
    const cantosLista = typeof PECAS === 'undefined' ? [] : Object.keys(PECAS).filter(n => /^(LU|RD|RU|LD)_/.test(n));
    const bt = (t, id, img, nome) => '<button data-t="' + t + '" data-id="' + id + '" class="' + (ferr.t === t && ferr.id === id ? 'on' : '') + '"><img src="' + img + '">' + nome + '</button>';
    pn.innerHTML = '<b style="color:#ffd76a">Editor da casa</b> <span style="color:#9a8a76">(F2 fecha)</span><div class="g" style="margin-top:6px"><button id="ce_vm">← Móveis</button><button id="ce_vp" class="on">Paredes e piso</button><button id="ce_vl">Luz</button></div>' +
      '<h4>Paredes e piso</h4><div class="g">' + bt('parede', 'high', CASA.prev('high'), 'Parede alta') + bt('parede', 'mid', (typeof PECAS !== 'undefined' && PECAS.x_M ? PECAS.x_M.src : CASA.prev('high')), 'Parede média') + bt('parede', 'door', CASA.prev('door'), 'Parede com porta') + bt('parede', 'low', CASA.prev('low'), 'Parede baixa') + bt('piso', 'piso', CASA.prev('piso'), 'Piso') + bt('portao', 'x', CASA.prev('low'), 'Portão de enrolar') + bt('apagap', 'x', 'terreno/terra_0_0.png', 'Tirar parede') + bt('tirapiso', 'x', 'terreno/terra_0_0.png', 'Tirar piso') + '</div>' +
      '<h4>Dentro da casa (as paredes de frente baixam quando você está aqui)</h4><div class="g">' + bt('dentro', 'x', CASA.prev('piso'), 'Marcar dentro') + bt('tiradentro', 'x', 'terreno/terra_0_0.png', 'Tirar marca') + '<button id="ce_dt">Marcar todo o piso</button><button id="ce_dl">Automático</button></div><div style="font-size:11px;color:#bbb;margin-top:3px">As células marcadas ficam em verde-água. O jogo marca sozinho tudo o que está fechado por paredes, portas e portões; se você pintar à mão, vale a sua pintura até clicar em Automático.</div>' +
      '<h4>Telhado (aparece quando você está na rua)</h4><div class="g">' + [['ceramica', 'Telha de barro'], ['zinco', 'Zinco'], ['laje', 'Laje'], ['sem', 'Sem telhado']].map(([v, n]) => '<button data-tl="' + v + '" class="' + (TELHADO.estilo() === v ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<h4>Pincel do piso</h4><div class="g">' + [1, 2, 3].map(w => '<button data-w="' + w + '" class="' + (larg === w ? 'on' : '') + '">' + w + '×' + w + '</button>').join('') + '</div>' +
      (cantosLista.length ? '<h4>Cantos (escolha a peça e clique no vértice)</h4><div class="g">' + cantosLista.map(n => bt('canto', n, PECAS[n].src, n.replace('_', ' '))).join('') + bt('tiracanto', 'x', 'terreno/terra_0_0.png', 'Tirar canto') + '</div>' : '') +
      '<div class="acoes"><button id="ce_bx">Baixar casa_layout.js</button><button id="ce_rc">Casa original</button></div><div id="msg"></div>' +
      '<div style="margin-top:6px;font-size:11px;color:#bbb">Clique perto da aresta onde quer a parede (arraste para fazer uma fileira); os pilares aparecem sozinhos nas pontas e nos encontros. Botão direito apaga a parede mais perto. O piso usa o pincel 1×1, 2×2 ou 3×3. Os cantos escolhem a peça do vértice. Dá para andar com WASD e dar zoom com a roda. T mostra a grade. Tudo fica guardado neste navegador.</div>';
    pn.querySelectorAll('[data-tl]').forEach(b => b.onclick = ev => { ev.stopPropagation(); TELHADO.usa(b.dataset.tl); window.VER_TELHADO = true; salvaCasa(); painelParedes(); });
    pn.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { larg = +b.dataset.w; painelParedes(); });
    pn.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { window.VER_TELHADO = false; ferr = { t: b.dataset.t, id: b.dataset.id }; painelParedes(); });
    pn.querySelector('#ce_dt').onclick = () => { dentroManual = true; window.DENTRO = new Set(pisos); salvaCasa(); }; pn.querySelector('#ce_dl').onclick = () => { dentroManual = false; salvaCasa(); };
    pn.querySelector('#ce_vm').onclick = () => setModo('moveis'); pn.querySelector('#ce_vl').onclick = ev => { ev.stopPropagation(); setModo('luz'); }; pn.querySelector('#ce_bx').onclick = baixa;
    pn.querySelector('#ce_rc').onclick = () => { if (confirm('Voltar as paredes, o piso e os cantos para a casa original?')) { try { localStorage.removeItem(CKEY); } catch (e) { } location.reload(); } };
  }
  // ---- aba "Luz": um ajuste só para a luz de todas as portas e portões ----
  let pl = null, horaAntes = null;
  const CONTROLES = [['dentro', 'Claridade dentro (de dia)', 50, 100, 5, '100: tão claro quanto a rua'], ['alcance', 'Alcance', .6, 3.5, .1, 'até onde a luz vai, em blocos'], ['forca', 'Força', 0, 100, 5, 'mais alto: continua forte até mais longe'], ['borda', 'Esfumar os lados', 0, 100, 5, '0: lados retos'], ['tons', 'Degraus', 4, 40, 1, 'mais degraus: degradê mais disfarçado'], ['pontilhado', 'Pontilhado', 0, 100, 10, 'mistura os degraus ponto a ponto']];
  const BOTAO = 'background:#3a3028;color:#eee;border:1px solid #5a4630;border-radius:4px;padding:5px;cursor:pointer;font:12px system-ui';
  function vePreview(min) { if (horaAntes === null) horaAntes = J.t; J.t = Math.floor(horaAntes / 1440) * 1440 + min; dia = luzDoDia(); }
  function voltaHora() { if (horaAntes === null) return; J.t = horaAntes; horaAntes = null; dia = luzDoDia(); }
  function guardaLuz() { MASCARAS.clear(); try { localStorage.setItem('mundo_mapa_luz_v1', JSON.stringify(LUZ_PORTA)); } catch (e) { } }
  function atualizaLuz() { for (const [k] of CONTROLES) { pl.querySelector('#cl_' + k).value = LUZ_PORTA[k]; pl.querySelector('#cv_' + k).textContent = LUZ_PORTA[k]; } }
  function criaLuz() {
    pl = document.createElement('div'); pl.style.cssText = painel.style.cssText; pl.id = 'ce_luz';
    pl.innerHTML = '<b style="color:#ffd76a">Editor da casa</b> <span style="color:#9a8a76">(F2 fecha)</span><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:6px 0"><button id="cl_am" style="' + BOTAO + '">← Móveis</button><button id="cl_ap" style="' + BOTAO + '">Paredes e piso</button></div><div style="margin:8px 0;color:#bbb;line-height:1.4">A claridade vale para a casa toda; os outros controles, para a luz de todas as portas e portões.</div>' +
      CONTROLES.map(([k, n, a, b, p, d]) => '<div style="margin:9px 0"><div style="display:flex;justify-content:space-between"><span>' + n + '</span><b id="cv_' + k + '" style="color:#9fd"></b></div><input type="range" id="cl_' + k + '" min="' + a + '" max="' + b + '" step="' + p + '" style="width:100%"><div style="font-size:11px;color:#bbb">' + d + '</div></div>').join('') +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><button id="cl_noite" style="' + BOTAO + '">Ver de noite</button><button id="cl_dia" style="' + BOTAO + '">Ver de dia</button></div><button id="cl_padrao" style="' + BOTAO + ';width:100%;margin-top:4px">Voltar ao padrão</button><div style="margin-top:6px;font-size:11px;color:#bbb">Abra o portão (clique nele) antes de abrir o editor. A hora volta ao normal quando você sai desta aba.</div>';
    document.body.appendChild(pl);
    for (const [k] of CONTROLES) { const c = pl.querySelector('#cl_' + k); c.oninput = () => { LUZ_PORTA[k] = +c.value; pl.querySelector('#cv_' + k).textContent = c.value; guardaLuz(); }; c.onchange = () => c.blur(); }   // solta o controle: as setas voltam a andar
    const liga_ = (id, f) => { const b = pl.querySelector(id); b.onclick = ev => { ev.stopPropagation(); b.blur(); f(); }; };
    liga_('#cl_am', () => setModo('moveis')); liga_('#cl_ap', () => setModo('paredes')); liga_('#cl_noite', () => vePreview(22 * 60)); liga_('#cl_dia', () => vePreview(12 * 60));
    liga_('#cl_padrao', () => { Object.assign(LUZ_PORTA, LUZ_PADRAO); MASCARAS.clear(); try { localStorage.removeItem('mundo_mapa_luz_v1'); } catch (e) { } atualizaLuz(); });
  }
  function setModo(m) {
    modo = m; sel = null; drag = null; window.VER_TELHADO = false;
    if (m !== 'luz') { voltaHora(); if (pl) pl.style.display = 'none'; }
    if (m === 'luz') { editar = false; grade = false; if (!pl) criaLuz(); painel.style.display = 'none'; document.getElementById('painel').style.display = 'none'; pl.style.display = ''; atualizaLuz(); }
    else if (m === 'paredes') { editar = true; grade = true; if (!ferr || !['parede', 'apagap', 'piso', 'tirapiso', 'canto', 'tiracanto', 'dentro', 'tiradentro', 'portao'].includes(ferr.t)) ferr = { t: 'parede', id: 'high' }; painel.style.display = 'none'; painelParedes(); }
    else { editar = false; grade = false; document.getElementById('painel').style.display = 'none'; painel.style.display = ''; atualiza(); }
  }
  function baixa() {
    const txt = '// GERADO pelo editor da casa (F2 em mundo_mapa.html). Posições dos móveis e personagens e a planta da casa; guarde este arquivo na pasta do jogo.\nconst CASA_LAYOUT = ' + JSON.stringify(Object.assign(layout(), { casa: casaAtual(), luz: LUZ_PORTA }), null, 1) + ';\n';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' })); a.download = 'casa_layout.js'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    painel.querySelector('#ce_msg').textContent = 'Arquivo baixado.'; const m2 = document.getElementById('msg'); if (m2) m2.textContent = 'Arquivo baixado (pasta Downloads).';
  }
  function liga(v) {
    if (v && D.ativo) return; window.EDITA = v; if (!painel) cria();
    if (!v) { window.OCULTA_PAREDES = false; window.OCULTA_MOVEIS = false; painel.querySelectorAll('button').forEach(b => { if (/^🙈 /.test(b.textContent)) b.textContent = b.textContent.replace('🙈', '👁'); }); }   // fechou o editor: tudo volta a aparecer
    if (v) { setModo('moveis'); painel.style.display = ''; } else { modo = null; editar = false; grade = false; voltaHora(); if (pl) pl.style.display = 'none'; painel.style.display = 'none'; document.getElementById('painel').style.display = 'none'; sel = null; drag = null; salva(); }
  }
  // ---- desenho no mundo (entra na lista de itens da cena quando o editor está ligado) ----
  function overlay() {
    if (modo === 'paredes') return [{ d: 1e6, f: () => { ctx.save(); ctx.fillStyle = 'rgba(60,210,180,.3)'; for (const k of window.DENTRO || []) { const [x, y] = k.split(',').map(Number); ctx.beginPath(); ctx.moveTo(sxm(x, y), sym(x, y)); ctx.lineTo(sxm(x + 1, y), sym(x + 1, y)); ctx.lineTo(sxm(x + 1, y + 1), sym(x + 1, y + 1)); ctx.lineTo(sxm(x, y + 1), sym(x, y + 1)); ctx.closePath(); ctx.fill(); } ctx.restore(); } }];
    if (modo !== 'moveis') return [];
    const f = () => {
      ctx.save(); ctx.lineWidth = 1 / K * 1.2;
      if (grade) { ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); for (let x = 3; x <= 19; x++) { ctx.moveTo(sxm(x, 8), sym(x, 8)); ctx.lineTo(sxm(x, 18), sym(x, 18)); } for (let y = 8; y <= 18; y++) { ctx.moveTo(sxm(3, y), sym(3, y)); ctx.lineTo(sxm(19, y), sym(19, y)); } ctx.stroke(); }
      for (const r of reg) { if (r.m.luz) { const L = r.m.luz, X = Math.round(sxm(L.x, L.y)), Y = Math.round(sym(L.x, L.y)) - L.z; ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(X, Y, 5, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,215,106,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + L.z); ctx.stroke(); }
        if (r.apagado || (r.m.ativo && !r.m.ativo())) continue; const m = r.m, s = r === sel; ctx.strokeStyle = s ? '#ffd76a' : 'rgba(120,200,255,.55)'; ctx.lineWidth = (s ? 2.5 : 1) / K * 1.4; ctx.beginPath(); ctx.moveTo(sxm(m.x, m.y), sym(m.x, m.y)); ctx.lineTo(sxm(m.x + m.w, m.y), sym(m.x + m.w, m.y)); ctx.lineTo(sxm(m.x + m.w, m.y + m.d), sym(m.x + m.w, m.y + m.d)); ctx.lineTo(sxm(m.x, m.y + m.d), sym(m.x, m.y + m.d)); ctx.closePath(); ctx.stroke(); }
      ctx.restore();
    };
    return [{ d: 1e6, f }];
  }
  return { aplica, overlay, liga, salvaCasa, carregaCasa, nascer, montaBanheiro: () => montaBanheiro(null), salaVazia };
})();

// ordem de desenho: móvel encostado numa parede é desenhado depois dela quando está na frente dela (e antes quando está atrás), senão a parede "come" a ponta do móvel
function ajustaMuro(m, d) {
  if (m.luz) return d;
  let minimo = -1e9, maximo = 1e9;
  for (const p of paredes.concat(window.PORTOES || [])) { const key = p.n + .5 + p.c;
    if (p.a === 'x') { if (m.x < p.n + 1 - .02 && m.x + m.w > p.n + .02) { if (m.y >= p.c - .02 && m.y < p.c + 1.5) minimo = Math.max(minimo, key + .02); else if (m.y + m.d <= p.c + .02 && m.y + m.d > p.c - 1.5) maximo = Math.min(maximo, key - .02); } }
    else if (m.y < p.n + 1 - .02 && m.y + m.d > p.n + .02) { if (m.x >= p.c - .02 && m.x < p.c + 1.5) minimo = Math.max(minimo, key + .02); else if (m.x + m.w <= p.c + .02 && m.x + m.w > p.c - 1.5) maximo = Math.min(maximo, key - .02); }
  }
  return Math.min(maximo, Math.max(d, minimo));
}
// ORDEM ENTRE O PERSONAGEM E OS MÓVEIS (dono, 2026-11-30: o personagem ficava "dentro" da cômoda): a regra que impede a parede de "comer" o móvel (ajustaMuro) empurrava o móvel
// encostado nela para a frente do personagem, mesmo com ele na frente. Aqui a posição no chão decide, com a cena já toda ordenada. Para não mexer na ordem entre móveis e paredes, quem
// muda de lugar é o PERSONAGEM: vai para depois dos móveis que estão atrás dele (levando junto, para depois de si, as paredes da frente que o cobrem).
// entre os MÓVEIS: quem está atrás no chão é desenhado antes (dono, 2026-11-30: caixas encostadas na mesma parede ganhavam a mesma profundidade e se sobrepunham ao acaso).
// Para não mexer na ordem com as paredes, só se empurra para depois o móvel que está na frente.
// há parede entre dois pontos do chão? (a ordem pela posição só vale no MESMO cômodo: através da parede ela puxava o móvel para cima dela — dono, 2026-11-30)
function paredeEntre(x1, y1, x2, y2) { const n = Math.max(8, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / .05)); for (let i = 1; i < n; i++) { const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n; if (rectsP.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)) return true; } return false; }
function ordemEntreMoveis(cena) {
  const cx = m => m.x + m.w / 2, cy = m => m.y + m.d / 2, junto = (a, b) => Math.abs(cx(a) - cx(b)) < 2.5 && Math.abs(cy(a) - cy(b)) < 2.5 && !paredeEntre(cx(a), cy(a), cx(b), cy(b));
  const atrasDe = (a, b) => { const f = .03, antes = a.x + a.w <= b.x + f || a.y + a.d <= b.y + f, depois = b.x + b.w <= a.x + f || b.y + b.d <= a.y + f; if (antes !== depois) return antes; return cx(a) + cy(a) < cx(b) + cy(b) - 1e-6; };   // separados num eixo: vale ele; senão (encavalados ou na diagonal), o centro
  const r = cena.slice();
  for (let volta = 0; volta < 6; volta++) { let mudou = false;
    for (let i = 1; i < r.length; i++) { const A = r[i].movel; if (!A) continue; for (let j = 0; j < i; j++) { const B = r[j].movel; if (!B || B === A || !junto(A, B) || !atrasDe(A, B)) continue; const [it] = r.splice(j, 1); r.splice(i, 0, it); mudou = true; break; } }
    if (!mudou) break; }
  return r;
}
function ordemMoveis(cena, jog, px, py) {
  cena = ordemEntreMoveis(cena);
  const frente = m => px >= m.x + m.w - .001 || py >= m.y + m.d - .001, perto = m => px > m.x - 1.3 && px < m.x + m.w + 1.3 && py > m.y - 1.3 && py < m.y + m.d + 1.3 && !paredeEntre(px, py, m.x + m.w / 2, m.y + m.d / 2);
  const H0 = [hsx - 16, hsy - 64, 32, 68], cobre = r => r[0] < H0[0] + H0[2] - 4 && r[0] + r[2] > H0[0] + 4 && r[1] < H0[1] + H0[3] - 4 && r[1] + r[3] > H0[1] + 4;
  const outroLado = m => paredeEntre(px, py, m.x + m.w / 2, m.y + m.d / 2);
  const naFrente = it => (it.movel && (outroLado(it.movel) || (perto(it.movel) && !frente(it.movel)))) || (it.r && !it.atras && cobre(it.r));   // tem que continuar depois do personagem (móvel de outro cômodo não muda de lado)
  let r = cena.slice(); const j = r.indexOf(jog);
  // móvel que ficou antes dele, mas o personagem está atrás: passa para logo depois
  const volta = r.filter((it, i) => i < j && it.movel && perto(it.movel) && !frente(it.movel)); if (volta.length) { r = r.filter(it => !volta.includes(it)); r.splice(r.indexOf(jog) + 1, 0, ...volta); }
  // móvel que ficou depois dele, mas ele está na frente: o personagem avança até depois do último desses
  const k = r.indexOf(jog); let ult = -1; r.forEach((it, i) => { if (i > k && it.movel && perto(it.movel) && frente(it.movel)) ult = i; }); if (ult < 0) return moveisNaFrenteDasParedes(r);
  const meio = r.slice(k + 1, ult + 1); return moveisNaFrenteDasParedes([...r.slice(0, k), ...meio.filter(it => !naFrente(it)), jog, ...meio.filter(naFrente), ...r.slice(ult + 1)]);
}
// MÓVEL NA FRENTE DA PAREDE vem sempre depois dela (dono, 2026-11-30: geladeira encostada por fora na parede do banheiro era coberta por ela quando o personagem
// estava no banheiro: a parede passa para depois do personagem, e com isso passava também por cima da geladeira). 'Frente' = o lado + da parede (o que a câmera vê),
// na mesma faixa dela (o móvel cruza o trecho n..n+1 da parede) e encostado (até 1,2 bloco).
function moveisNaFrenteDasParedes(r) {
  const naFrente = (m, p) => { const fr = p.a === 'y' ? m.x - p.c : m.y - p.c, a0 = p.a === 'y' ? m.y : m.x, a1 = a0 + (p.a === 'y' ? m.d : m.w); return fr >= -.02 && fr < 1.2 && a1 > p.n - .05 && a0 < p.n + 1.05; };
  // pilar no vértice (vx, vy): o móvel está na frente se fica do lado de cá dele (x ou y maior) e encostado (até 1,2 bloco, cruzando a linha do vértice)
  const naFrenteV = (m, [vx, vy]) => m.x + m.w > vx - .05 && m.y + m.d > vy - .05 && m.x < vx + 1.2 && m.y < vy + 1.2 && (m.x >= vx - .05 || m.y >= vy - .05);
  for (let guarda = 0; guarda < 3; guarda++) { let mudou = false;
    for (let i = 0; i < r.length; i++) { const it = r[i]; if (!it.movel || it.movel.chao) continue; let ult = -1;
      for (let j = i + 1; j < r.length; j++) if ((r[j].parede && naFrente(it.movel, r[j].parede)) || (r[j].vert && naFrenteV(it.movel, r[j].vert))) ult = j;
      if (ult > i) { r.splice(i, 1); r.splice(ult, 0, it); mudou = true; i--; } }
    if (!mudou) break; }
  return r; }
// ALCANCE das interações (dono, 2026-11-30: "estão funcionando de muito longe"): é preciso estar ENCOSTADO na peça (distância até a área dela no chão, sem parede no meio).
// Vale para o clique, para o E e para a dica. Devolve a distância em blocos, ou null se está longe.
const ALCANCE = { movel: .45, naParede: .65, portao: .75, solto: .6 };
function alcanceDe(a) {
  const semParede = (x, y) => { for (let i = 1; i < 12; i++) { const px = hx + (x - hx) * i / 12, py = hy + (y - hy) * i / 12; if (rectsP.some(([p, q, r, s]) => px > p && px < r && py > q && py < s)) return false; } return true; };
  if (a.portao) { const q = (window.PORTOES || []).find(p => a.x === (p.a === 'y' ? p.c : p.n + .5) && a.y === (p.a === 'y' ? p.n + .5 : p.c)); if (!q) return null; const d = q.a === 'y' ? Math.hypot(hx - q.c, hy - Math.max(q.n, Math.min(q.n + 1, hy))) : Math.hypot(hx - Math.max(q.n, Math.min(q.n + 1, hx)), hy - q.c); return d <= ALCANCE.portao ? d : null; }
  const m = a.m; if (!m) { const d = Math.hypot(hx - a.x, hy - a.y); return d <= ALCANCE.solto ? d : null; }
  const x = Math.max(m.x, Math.min(m.x + m.w, hx)), y = Math.max(m.y, Math.min(m.y + m.d, hy)), d = Math.hypot(hx - x, hy - y);
  return d <= (m.bloq === false ? ALCANCE.naParede : ALCANCE.movel) && semParede(x, y) ? d : null;
}
// fora de casa? (piso marcado como "dentro"; sem marcas, a regra antiga: depois do portão leste)
function foraDeCasa() { return window.DENTRO && window.DENTRO.size ? !window.DENTRO.has(Math.floor(hx) + ',' + Math.floor(hy)) : hx > 16.4; }
// a luz de uma lâmpada só ilumina o cômodo em que ela está: chão e faces de dentro das paredes que a câmera enxerga (fundos e esquerda); a face de fora das paredes da frente e da direita é apagada do brilho
let LUZ_CV = null, LUZ_CV2 = null, LUZ_CV3 = null, DENTRO_CV = null;
// PINTURA DE FORA (dono, 2026-11-30, escolheu na prévia: 'duas cores'): as faces de FORA da casa (parede com o piso de dentro só do lado de trás, e os pilares delas)
// ganham barrado cinza-escuro embaixo e creme em cima; as faces vistas por dentro continuam bege. A cor nova segue o brilho do desenho original (textura e sombra),
// o contorno escuro e a madeira das portas ficam como estão. Barrado = PINTURA.faixa px acima do pé da parede em cada coluna da peça.
const PINTURA = { topo: [214, 204, 176], baixo: [96, 100, 104], faixa: 34, ref: 182 }, PINTADAS = new WeakMap();
function pintaPeca(im) { let c = PINTADAS.get(im); if (c) return c; const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height; if (!W) return im; c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  try { const D = g.getImageData(0, 0, W, H), p = D.data, baixo = []; for (let x = 0; x < W; x++) { let y = H - 1; while (y >= 0 && !p[(y * W + x) * 4 + 3]) y--; baixo.push(y); }
    // pé da parede: o pixel mais baixo de cada coluna, MENOS no vão de uma porta aberta (ali o mais baixo é a verga, lá em cima, e ela ficava cinza): no vão vale a reta entre as duas pontas da peça
    const n = Math.min(4, W), p0 = Math.max(...baixo.slice(0, n)), p1 = Math.max(...baixo.slice(W - n)), reta = x => W > 1 ? p0 + (p1 - p0) * x / (W - 1) : p0, pe = baixo.map((b, x) => b >= reta(x) - 8 ? b : Math.round(reta(x)));
    // madeira da porta: coluna mais à esquerda e o topo da madeira em cada coluna (para a sombra do recuo, como no portão)
    const ehMadeira = i => { const r = p[i], gg = p[i + 1], b = p[i + 2]; return p[i + 3] && r + gg + b >= 150 && r > gg + 25 && r > b + 40 && r - b > 60 && gg < 120; }, topoM = new Array(W).fill(-1); let xm0 = W;
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (ehMadeira((y * W + x) * 4)) { topoM[x] = y; if (x < xm0) xm0 = x; break; }   // coluna normal: o pé dela; coluna do vão (pé bem acima da reta): a reta
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (!p[i + 3]) continue; const r = p[i], gg = p[i + 1], b = p[i + 2];
      if (r + gg + b < 150) continue;                                       // contorno escuro
      if (r > gg + 25 && r > b + 40 && r - b > 60 && gg < 120) {             // madeira das portas: não leva tinta, só um pouco de SUJEIRA (dono, 2026-11-30)
        const rnd = k => ((((x + 13) * 2654435761) ^ ((y + 7) * 40503) ^ (k * 97)) >>> 0) % 1000 / 1000, mis = (alvo, t) => { p[i] = r + (alvo[0] - r) * t; p[i + 1] = gg + (alvo[1] - gg) * t; p[i + 2] = b + (alvo[2] - b) * t; };
        let t = Math.max(0, 1 - (pe[x] - y) / 30) * .62, alvo = [58, 50, 44];   // marrom acinzentado (o marrom puro some na madeira)                       // pé da porta encardido (barro, respingo)
        const mancha = ((((Math.floor(x / 4) + 3) * 73856093) ^ ((Math.floor(y / 5) + 5) * 19349663)) >>> 0) % 1000 / 1000; if (mancha < .22) t = Math.max(t, .16);   // manchas maiores
        const pt = rnd(1); if (pt < .012) t = Math.max(t, .22); if (t > 0) mis(alvo, t);
        { const r2 = p[i], g2 = p[i + 1], b2 = p[i + 2], dE = x - xm0 - 4, dT = topoM[x] >= 0 ? y - topoM[x] - 4 : 99,   /* o batente tem ~4 px: a sombra começa na folha, logo depois dele */ s1 = dE >= 0 && dE < 3 ? (3 - dE) / 3 * .45 : 0, s2 = dT >= 0 && dT < 3 ? (3 - dT) / 3 * .45 : 0,   /* 3 px, mais fraca (dono: estava grande) */ sh = Math.max(s1, s2);   // sombra do batente: canto esquerdo e embaixo da verga (porta recuada)
          if (sh > 0) { p[i] = r2 + (30 - r2) * sh; p[i + 1] = g2 + (24 - g2) * sh; p[i + 2] = b2 + (20 - b2) * sh; } }   // poucos pontinhos escuros, bem fracos (dono: os pontinhos brancos pareciam catapora; tirados)
        continue; }
      const lum = (r + gg + b) / 3 / PINTURA.ref, cor = pe[x] - y < PINTURA.faixa ? PINTURA.baixo : PINTURA.topo; p[i] = Math.min(255, cor[0] * lum); p[i + 1] = Math.min(255, cor[1] * lum); p[i + 2] = Math.min(255, cor[2] * lum); }
    g.putImageData(D, 0, 0); } catch (e) { return im; }
  PINTADAS.set(im, c); return c; }
// peça do jogo -> a mesma peça pintada, se a face que aparece é de fora da casa (precisa do piso de dentro marcado no F2)
function PINTURA_FORA(o, dono) { const DEN = window.DENTRO; if (!DEN || !DEN.size || !o || !o.im) return o;
  const lado = p => [p.a === 'x' ? DEN.has(p.n + ',' + p.c) : DEN.has(p.c + ',' + p.n), p.a === 'x' ? DEN.has(p.n + ',' + (p.c - 1)) : DEN.has((p.c - 1) + ',' + p.n)];   // [lado + (face que aparece), lado -]
  const fora = p => { const [mais, menos] = lado(p); return !mais && menos; };
  let pinta = false; if (dono.p) pinta = fora(dono.p); else if (dono.v) { const [vx, vy] = dono.v; pinta = !DEN.has(vx + ',' + vy) && paredes.some(p => (p.a === 'x' ? p.c === vy && (p.n === vx || p.n === vx - 1) : p.c === vx && (p.n === vy || p.n === vy - 1)) && fora(p)); }
  return pinta ? Object.assign(Object.create(o), { im: pintaPeca(o.im) }) : o; }
// cômodo iluminado por uma lâmpada: pisos ligados à célula dela sem atravessar parede/porta (e, com piso de dentro marcado no F2, só dentro dele)
function salaDaLuz(L) { const c0x = Math.floor(L.x), c0y = Math.floor(L.y), sala = new Set(); if (!pisos.has(c0x + ',' + c0y)) return sala; const DEN = window.DENTRO && window.DENTRO.size ? window.DENTRO : null, m = new Set(paredesLuz().map(p => p.a + '|' + p.c + '|' + p.n));
  const passa = (cx, cy, dx, dy) => !(dx === 1 ? m.has('y|' + (cx + 1) + '|' + cy) : dx === -1 ? m.has('y|' + cx + '|' + cy) : dy === 1 ? m.has('x|' + (cy + 1) + '|' + cx) : m.has('x|' + cy + '|' + cx));
  sala.add(c0x + ',' + c0y); const fila = [[c0x, c0y]]; while (fila.length) { const [cx, cy] = fila.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (cx + dx) + ',' + (cy + dy); if (passa(cx, cy, dx, dy) && pisos.has(k) && (!DEN || DEN.has(k)) && !sala.has(k)) { sala.add(k); fila.push([cx + dx, cy + dy]); } } }
  return sala; }
// LUZ EM PIXELS (dono, 2026-11-30: "as luzes que saem da porta também deviam ser pixeladas"): as máscaras de luz no chão são desenhadas com 1 pixel do jogo por ponto,
// em TONS chapados (degraus), sem borda borrada. valor(wx, wy, x, y) = 0..1 no centro de cada pixel (wx, wy: tela sem zoom; x, y: o mesmo ponto no chão, em blocos).
const MASCARAS = new Map();
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(n => (n + .5) / 16);   // pontilhado ordenado 4×4, preso ao chão (não treme quando a câmera anda)
const noMundo = (x, y) => [sxm(x, y), sym(x, y)];
const chaoDe = (wx, wy) => { const u = (wx - sxm(0, 0)) / 64, v = wy / 32; return [(u + v) / 2, (v - u) / 2]; };
// 'pontos' = cantos que cercam a máscara (tela sem zoom). Guardada por 'id': só é refeita quando a forma muda
function mascaraPix(id, pontos, valor) {
  let m = MASCARAS.get(id); if (m) return m;
  const xs = pontos.map(p => p[0]), ys = pontos.map(p => p[1]), x0 = Math.floor(Math.min(...xs)), y0 = Math.floor(Math.min(...ys)), w = Math.max(1, Math.ceil(Math.max(...xs)) - x0), h = Math.max(1, Math.ceil(Math.max(...ys)) - y0);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), im = c.createImageData(w, h), D = im.data, T = LUZ_PORTA.tons, mist = LUZ_PORTA.pontilhado / 100;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const wx = x0 + i + .5, wy = y0 + j + .5, [x, y] = chaoDe(wx, wy), bruto = valor(wx, wy, x, y); if (!(bruto > 0)) continue; const v = Math.floor(Math.min(1, bruto) * T + .5 + (BAYER[((y0 + j) & 3) * 4 + ((x0 + i) & 3)] - .5) * mist) / T; if (v > 0) D[(j * w + i) * 4 + 3] = Math.round(Math.min(1, v) * 255); }
  c.putImageData(im, 0, 0);
  if (MASCARAS.size >= 120) MASCARAS.delete(MASCARAS.keys().next().value);
  m = { cv, x0, y0 }; MASCARAS.set(id, m); return m;
}
function poeMasc(g, m, W, H) { g.imageSmoothingEnabled = false; g.drawImage(m.cv, Math.round(W / 2 + (m.x0 - hsx) * K), Math.round(H / 2 + (m.y0 - hsy) * K), m.cv.width * K, m.cv.height * K); }
// piso de um conjunto de células ("x,y")
function mascaraPiso(cels) {
  const lista = [...cels], pontos = []; for (const k of lista) { const [x, y] = k.split(',').map(Number); pontos.push(noMundo(x, y), noMundo(x + 1, y), noMundo(x + 1, y + 1), noMundo(x, y + 1)); }
  return mascaraPix('piso|' + lista.join(';'), pontos.length ? pontos : [[0, 0]], (wx, wy, x, y) => cels.has(Math.floor(x) + ',' + Math.floor(y)) ? 1 : 0);
}
// faixa de luz que sai de um vão: paralelogramo da linha CA-CB avançando 'sai' (tela sem zoom); curva(t) = força do começo (t = 0) ao fim (t = 1). Não entra no piso da própria sala (assim não há emenda nem soma)
function mascaraFeixe(nome, CA, CB, sai, sala) {
  const [ox, oy] = sai, ex = CB[0] - CA[0], ey = CB[1] - CA[1], det = ex * oy - ey * ox, mole = LUZ_PORTA.borda / 100 * 64 / (Math.hypot(ex, ey) || 1);   // quanto os lados se abrem no fim (fração da largura)
  const pontos = [CA, CB, [CB[0] + ex * mole + ox, CB[1] + ey * mole + oy], [CA[0] - ex * mole + ox, CA[1] - ey * mole + oy]];
  return mascaraPix(nome + '|' + pontos.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(';') + '|' + [...sala].join(';'), pontos, (wx, wy, x, y) => { if (!det || sala.has(Math.floor(x) + ',' + Math.floor(y))) return 0;
    const dx = wx - CA[0], dy = wy - CA[1], s = (dx * oy - dy * ox) / det, t = (ex * dy - ey * dx) / det; if (t < -.02 || t > 1) return 0; const m = mole * Math.max(0, t), lado = m > 0 ? suave((Math.min(s, 1 - s) + m) / (2 * m)) : s < 0 || s > 1 ? 0 : 1; return lado * luzSome(t); });
}
// escurece com 'cor' (multiplicar) só o que é DENTRO da casa: o piso marcado (window.DENTRO) e as peças de parede/coluna cuja face visível dá para esse piso
// (lado + da parede dentro; colunas: se alguma parede delas dá para dentro). Montado na ordem de desenho: peça de fora desenhada por cima apaga.
function ESCURECE_DENTRO(ctx, W, H, cor) {
  if (!DENTRO_CV) DENTRO_CV = document.createElement('canvas'); if (DENTRO_CV.width !== W || DENTRO_CV.height !== H) { DENTRO_CV.width = W; DENTRO_CV.height = H; }
  const m = DENTRO_CV.getContext('2d'), DEN = window.DENTRO, X = (px, py) => W / 2 + (sxm(px, py) - hsx) * K, Y = (px, py) => H / 2 + (sym(px, py) - hsy) * K;
  m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H); poeMasc(m, mascaraPiso(DEN), W, H);
  const dentroP = p => p.a === 'x' ? DEN.has(p.n + ',' + p.c) : DEN.has(p.c + ',' + p.n);   // lado + da parede (a face que a câmera vê) é piso de dentro
  const doVert = ([vx, vy]) => paredes.filter(p => p.a === 'x' ? p.c === vy && (p.n === vx || p.n === vx - 1) : p.c === vx && (p.n === vy || p.n === vy - 1));
  const ehDentro = sp => sp.dono.p ? dentroP(sp.dono.p) : DEN.has(sp.dono.v[0] + ',' + sp.dono.v[1]);   // coluna: vale o piso NA FRENTE dela (a célula que começa no vértice), que é para onde dão as faces que a câmera vê
  const pinta = sp => m.drawImage(sp.im, sp.f0, 0, sp.w, sp.h, Math.round(W / 2 + (sp.x - hsx) * K), Math.round(H / 2 + (sp.y - hsy) * K), sp.w * K, sp.h * K);
  let clarPers = 1;   // quanto da escuridão sobra no personagem (a do lugar dos pés)
  for (const sp of [...(window.SPR_PAREDE || [])].sort((a, b) => a.d - b.d)) {
    m.globalCompositeOperation = ehDentro(sp) ? 'source-over' : 'destination-out'; pinta(sp); }
  // PORTA ABERTA entre dentro e fora: a claridade de fora entra um pouco (dono, 2026-11-29: a divisa ficava marcada no vão). Em volta do meio do vão a máscara some aos poucos, na medida em que a porta está aberta
  m.globalCompositeOperation = 'destination-out';
  for (const p of paredes) { if (p.k !== 'door') continue; const a = p.a === 'x' ? DEN.has(p.n + ',' + p.c) : DEN.has(p.c + ',' + p.n), b = p.a === 'x' ? DEN.has(p.n + ',' + (p.c - 1)) : DEN.has((p.c - 1) + ',' + p.n); if (a === b) continue;
    const aberta = typeof PORTA_ANIM === 'undefined' ? 1 : ((PORTA_ANIM[p.a + p.c + '|' + p.n] || { f: 1 }).f - 1) / 4; if (aberta <= 0) continue;
    const [mx0, my0] = p.a === 'x' ? [p.n + .5, p.c] : [p.c, p.n + .5], [mwx, mwy] = noMundo(mx0, my0), r = 70 * LUZ_PORTA.alcance, perto = (wx, wy) => { const q = Math.hypot(wx - mwx, (wy - mwy) * 1.5) / r; return q < 1 ? luzSome((q - .25) / .75) : 0; };   // oval achatado: mancha deitada no chão, não um alvo redondo
    clarPers *= 1 - aberta * perto(...noMundo(hx, hy));
    m.globalAlpha = aberta; poeMasc(m, mascaraPix('porta|' + mwx + ',' + mwy, [[mwx - r, mwy - r], [mwx + r, mwy + r]], perto), W, H); m.globalAlpha = 1; }   // miolo todo claro junto do vão (sem degrau na soleira), depois escurece aos poucos
  // BEIRADA ABERTA entre dentro e fora (portão): a mesma lógica da porta aberta — a claridade de fora entra e a escuridão de dentro cresce aos poucos, sem degrau na soleira (dono, 2026-11-30)
  { const par = new Set(paredesLuz().map(p => p.a + '|' + p.c + '|' + p.n)), bordas = [];
    for (const k of DEN) { const [cx, cy] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = (cx + dx) + ',' + (cy + dy), lc = dx ? 'y|' + (cx + (dx === 1 ? 1 : 0)) + '|' + cy : 'x|' + (cy + (dy === 1 ? 1 : 0)) + '|' + cx;
        if (DEN.has(v) || !pisos.has(v) || par.has(lc)) continue; const e0 = dx === 1 ? [cx + 1, cy] : dy === 1 ? [cx, cy + 1] : [cx, cy]; bordas.push([e0, dx ? [e0[0], e0[1] + 1] : [e0[0] + 1, e0[1]], [dx, dy], PORTAO.fator(cx, cy, dx, dy)]); } }
    if (bordas.length) { m.globalCompositeOperation = 'destination-out'; CLAREIA_BORDA(m, bordas, LUZ_PORTA.alcance, W, H); clarPers *= 1 - Math.max(0, ...bordas.map(b => b[3] * luzSome(distBordas([b], hx, hy) / LUZ_PORTA.alcance))); } }
  // personagem: uma escuridão só
  if (SIL_CV && SIL_CV.width === W && SIL_CV.height === H) { m.globalCompositeOperation = 'destination-out'; m.globalAlpha = 1; m.drawImage(SIL_CV, 0, 0); if (DEN.has(Math.floor(hx) + ',' + Math.floor(hy)) && clarPers > 0) { m.globalCompositeOperation = 'source-over'; m.globalAlpha = clarPers; m.drawImage(SIL_CV, 0, 0); m.globalAlpha = 1; } }
  m.globalCompositeOperation = 'source-in'; m.fillStyle = cor; m.fillRect(0, 0, W, H);   // a máscara vira a cor de escurecer
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(DENTRO_CV, 0, 0); ctx.restore(); }
// máscara no chão: cheia na linha de cada beirada e sumindo (em tons, em pixels) até 'alcance' blocos para o lado de DENTRO. Calculada pela distância até a beirada em coordenadas do chão,
// por isso não marca divisa entre um bloco e outro. Só é refeita quando as beiradas mudam
function CLAREIA_BORDA(g, bordas, alcance, W, H) {
  const pontos = []; for (const b of bordas) for (const [x, y] of [b[0], b[1]]) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pontos.push(noMundo(x + dx * alcance, y + dy * alcance));
  poeMasc(g, mascaraPix('borda|' + alcance + JSON.stringify(bordas), pontos, (wx, wy, px, py) => { let v = 0;
    for (const [a, b, n, forte = 1] of bordas) { if ((px - a[0]) * n[0] + (py - a[1]) * n[1] > .15) continue; const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy))), d = Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); if (d < alcance) v = Math.max(v, forte * luzSome(d / alcance)); }
    return v; }), W, H);
}
// SILHUETA DO PERSONAGEM: os pixels dele que aparecem na tela (tudo o que é desenhado depois e fica na frente é tirado). O motor chama SIL_INICIO logo depois de desenhar o personagem e SIL_FIM no fim do quadro.
// As máscaras de luz e de escuridão usam isso para dar ao personagem UMA claridade só, a do lugar dos pés (dono, 2026-11-30: "o personagem tá meio transparente": as divisas da luz passavam por cima dele)
let SIL_CV = null, SIL_ATIVA = false;
window.SIL_INICIO = () => {
  if (!SIL_CV) SIL_CV = document.createElement('canvas'); if (SIL_CV.width !== cv.width || SIL_CV.height !== cv.height) { SIL_CV.width = cv.width; SIL_CV.height = cv.height; }
  const s = SIL_CV.getContext('2d'); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over'; s.globalAlpha = 1; s.clearRect(0, 0, SIL_CV.width, SIL_CV.height); s.setTransform(ctx.getTransform()); s.imageSmoothingEnabled = false;
  try { if (typeof DEITAR !== 'undefined' && DEITAR.escondeJogador()) DEITAR.pinta(s); else PERS.draw(s, P, hsx, hsy); } catch (e) { }
  const desenha = CanvasRenderingContext2D.prototype.drawImage;
  ctx.drawImage = function (...a) { desenha.apply(this, a); s.save(); s.setTransform(this.getTransform()); s.imageSmoothingEnabled = false; s.globalCompositeOperation = 'destination-out'; s.globalAlpha = this.globalAlpha; desenha.apply(s, a); s.restore(); };
  SIL_ATIVA = true;
};
window.SIL_FIM = () => { if (!SIL_ATIVA) return; SIL_ATIVA = false; delete ctx.drawImage; const s = SIL_CV.getContext('2d'); s.save(); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#fff'; s.fillRect(0, 0, SIL_CV.width, SIL_CV.height); s.restore(); };
// distância (em blocos) do ponto até a beirada mais próxima
function distBordas(bordas, x, y) { let m = 99; for (const [a, b] of bordas) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return m; }
const suave = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
let LUZ_PERS_CV = null;
const LUZ_NO_PERS = .35;   // fração da luz da lâmpada que pinta o personagem (1 = toda, 0 = nenhuma)
// cópias da peça: só com a FACE (semContorno) ou só com o CONTORNO escuro (soContorno). A face (sem os pixels escuros do contorno/topo, r+g+b < 150, ex.: 47,38,34): é o que a luz de dentro pinta. Guardada por imagem.
const LUZ_SEM_CONTORNO = new WeakMap();
const LUZ_SO_CONTORNO = new WeakMap();
// cantos de baixo do vão da porta, lidos dos pixels da peça: [x, y] no pé do batente de cada lado do vão (o vão = colunas sem parede embaixo)
const LUZ_CANTOS = new WeakMap();
function cantosDoVao(im) { if (LUZ_CANTOS.has(im)) return LUZ_CANTOS.get(im); let r = null; try { const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
  const baixo = x => { for (let y = c.height - 1; y >= 0; y--) if (d[(y * c.width + x) * 4 + 3]) return y + 1; return 0; };
  // base esperada em cada coluna: reta entre as duas pontas da peça (parede isométrica); coluna do VÃO = pixel mais baixo bem acima da base (só a verga em cima, ou nada)
  const n = c.width, L0 = baixo(0), L1 = baixo(n - 1), base = x => L0 + (L1 - L0) * x / (n - 1), vao = x => baixo(x) < base(x) - 15; let xa = -1, xb = -1; for (let x = 1; x < n - 1; x++) if (vao(x)) { if (xa < 0) xa = x; xb = x; }
  if (xa > 0 && xb < n - 1) r = [[xa, baixo(xa - 1)], [xb + 1, baixo(xb + 1)]]; } catch (e) { }
  LUZ_CANTOS.set(im, r); return r; }
// pé de cada coluna da peça (pixel mais baixo desenhado, em y + 1; 0 = coluna vazia), guardado por imagem
const LUZ_BASE = new WeakMap();
function contornoBaixo(im) { if (LUZ_BASE.has(im)) return LUZ_BASE.get(im); let r = null; try { const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
  r = Array.from({ length: c.width }, (_, x) => { for (let y = c.height - 1; y >= 0; y--) if (d[(y * c.width + x) * 4 + 3]) return y + 1; return 0; }); } catch (e) { }
  if (r) LUZ_BASE.set(im, r); return r; }
// a peça de parede/coluna encosta no vértice v?
function pecaNoVertice(sp, v) { if (sp.dono.v) return sp.dono.v[0] === v[0] && sp.dono.v[1] === v[1]; const p = sp.dono.p; return p.a === 'x' ? p.c === v[1] && (p.n === v[0] || p.n === v[0] - 1) : p.c === v[0] && (p.n === v[1] || p.n === v[1] - 1); }
function soContorno(im) { return partePeca(im, LUZ_SO_CONTORNO, true); }
function semContorno(im) { return partePeca(im, LUZ_SEM_CONTORNO, false); }
function partePeca(im, cache, escuro) { let c = cache.get(im); if (c) return c; c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  try { const d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) if ((d.data[i] + d.data[i + 1] + d.data[i + 2] < 150) !== escuro) d.data[i + 3] = 0; g.putImageData(d, 0, 0); } catch (e) { return im; }
  cache.set(im, c); return c; }
function LUZ_PINTA(L, grad, x, y, s, W, H, a0 = 0) {
  const c0x = Math.floor(L.x), c0y = Math.floor(L.y); if (!pisos.has(c0x + ',' + c0y)) return;
  const DEN_L = window.DENTRO && window.DENTRO.size ? window.DENTRO : null;   // com piso de dentro marcado (F2), a luz da lâmpada não passa dele (ex.: portão aberto da oficina não leva a luz para o pátio)
  const m = new Set(paredesLuz().map(p => p.a + '|' + p.c + '|' + p.n)), sala = new Set([c0x + ',' + c0y]), fila = [[c0x, c0y]];
  const passa = (cx, cy, dx, dy) => !(dx === 1 ? m.has('y|' + (cx + 1) + '|' + cy) : dx === -1 ? m.has('y|' + cx + '|' + cy) : dy === 1 ? m.has('x|' + (cy + 1) + '|' + cx) : m.has('x|' + cy + '|' + cx));
  while (fila.length) { const [cx, cy] = fila.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (cx + dx) + ',' + (cy + dy); if (passa(cx, cy, dx, dy) && pisos.has(k) && (!DEN_L || DEN_L.has(k)) && !sala.has(k)) { sala.add(k); fila.push([cx + dx, cy + dy]); } } }
  if (!LUZ_CV) LUZ_CV = document.createElement('canvas'); if (LUZ_CV.width !== W || LUZ_CV.height !== H) { LUZ_CV.width = W; LUZ_CV.height = H; }
  const o = LUZ_CV.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, H);
  const X = (px, py) => W / 2 + (sxm(px, py) - hsx) * K, Y = (px, py) => H / 2 + (sym(px, py) - hsy) * K;
  const altDe = p => ((window.ALT_PAREDE && window.ALT_PAREDE.get(p.a + '|' + p.c + '|' + p.n)) || 93) * K;   // altura que a parede tem desenhada agora (alta, cortada ou baixa)
  const quad = (p, h) => { const [x0, y0, x1, y1] = p.a === 'x' ? [p.n, p.c, p.n + 1, p.c] : [p.c, p.n, p.c, p.n + 1]; o.moveTo(X(x0, y0), Y(x0, y0)); o.lineTo(X(x1, y1), Y(x1, y1)); o.lineTo(X(x1, y1), Y(x1, y1) - h); o.lineTo(X(x0, y0), Y(x0, y0) - h); o.closePath(); };
  const mais = p => p.a === 'x' ? sala.has(p.n + ',' + p.c) : sala.has(p.c + ',' + p.n), menos = p => p.a === 'x' ? sala.has(p.n + ',' + (p.c - 1)) : sala.has((p.c - 1) + ',' + p.n);
  // MOLDE PELOS PIXELS (pedido do dono, 2026-11-29: "ajustar a luz aos pixels da parede"): cada peça desenhada no quadro diz a que parede (p) ou vértice (v) pertence.
  //   parede de DENTRO (face virada para a sala, a que a câmera vê) = recebe luz nos pixels dela;  parede da FRENTE vista por fora = a luz é apagada nos pixels dela
  //   (a porta aberta tem o vão transparente na própria imagem: a luz passa só por ele).  Coluna: de fora se encosta numa parede de fora; de dentro se encosta numa de dentro.
  const sprs = window.SPR_PAREDE || null, deFora = p => menos(p) && !mais(p);
  const paredesDoVert = ([vx, vy]) => paredes.filter(p => p.a === 'x' ? p.c === vy && (p.n === vx || p.n === vx - 1) : p.c === vx && (p.n === vy || p.n === vy - 1));
  const lado = sp => { if (sp.dono.p) return deFora(sp.dono.p) ? 'fora' : mais(sp.dono.p) ? 'dentro' : null; const [vx, vy] = sp.dono.v; return sala.has(vx + ',' + vy) ? 'dentro' : paredesDoVert(sp.dono.v).some(p => mais(p) || menos(p)) ? 'fora' : null; };   // coluna: vale o piso NA FRENTE dela (a célula que começa no vértice), para onde dão as faces que a câmera vê
  const pintaSpr = (g, sp) => g.drawImage(sp.im, sp.f0, 0, sp.w, sp.h, Math.round(W / 2 + (sp.x - hsx) * K), Math.round(H / 2 + (sp.y - hsy) * K), sp.w * K, sp.h * K);
  if (!LUZ_CV3) LUZ_CV3 = document.createElement('canvas'); if (LUZ_CV3.width !== W || LUZ_CV3.height !== H) { LUZ_CV3.width = W; LUZ_CV3.height = H; }
  const mk = LUZ_CV3.getContext('2d'); mk.globalCompositeOperation = 'source-over'; mk.clearRect(0, 0, W, H); poeMasc(mk, mascaraPiso(sala), W, H);   // piso da sala
  mk.fillStyle = '#fff';
  // na ORDEM DE DESENHO do jogo (d): peça de dentro apaga o que cobre com o contorno escuro e soma a própria face; qualquer outra peça apaga o que cobre (ex.: o topo escuro de um pilar por cima da face de uma parede)
  if (sprs) for (const sp of [...sprs].sort((a, b) => a.d - b.d)) { const ld = lado(sp); mk.globalCompositeOperation = 'destination-out'; pintaSpr(mk, ld === 'dentro' ? { ...sp, im: soContorno(sp.im) } : sp); if (ld === 'dentro') { mk.globalCompositeOperation = 'source-over'; pintaSpr(mk, { ...sp, im: semContorno(sp.im) }); } }
  if (sprs) mk.globalCompositeOperation = 'source-over';
  else { mk.beginPath(); for (const p of paredes) if (mais(p)) { const [x0, y0, x1, y1] = p.a === 'x' ? [p.n, p.c, p.n + 1, p.c] : [p.c, p.n, p.c, p.n + 1], h = altDe(p); mk.moveTo(X(x0, y0), Y(x0, y0)); mk.lineTo(X(x1, y1), Y(x1, y1)); mk.lineTo(X(x1, y1), Y(x1, y1) - h); mk.lineTo(X(x0, y0), Y(x0, y0) - h); mk.closePath(); } mk.fill(); }   // (reserva: sem a lista de peças, o molde geométrico antigo)
  o.fillStyle = grad; o.fillRect(x, y, s, s); o.globalCompositeOperation = 'destination-in'; o.drawImage(LUZ_CV3, 0, 0); o.globalCompositeOperation = 'source-over';
  // LUZ QUE VAZA PELA PORTA (pedido do dono, 2026-11-29): em cada porta ABERTA da sala, a luz da PRÓPRIA lâmpada continua pelo vão e cai no chão de fora.
  // Usa o mesmo gradiente da lâmpada (grad): no vão o brilho é igual ao de dentro, sem degrau; para fora ele some aos poucos (máscara radial a partir do vão)
  // e abre para os lados em várias camadas (borda suave). Porta fechada não deixa passar; abrindo, a luz cresce junto com a animação.
  const VAO0 = .3, VAO1 = .7, FUNDO = LUZ_PORTA.alcance;   // vão da porta (fração da parede) e quanto a luz avança para fora (tiles)
  const outras = (typeof LUZES !== 'undefined' ? LUZES : []).filter(Q => Q !== L).map(salaDaLuz), temOutraLuz = k => outras.some(sl => sl.has(k));
  // quanto da luz que sai pela porta ainda cabe numa célula de outro cômodo iluminado: o que a lâmpada de lá está deixando de dar agora (piscando). Acesa inteira = 0 (não soma); apagando = entra a diferença (dono, 2026-11-30)
  const outrasL = (typeof LUZES !== 'undefined' ? LUZES : []).filter(Q => Q !== L), sobra = k => outrasL.reduce((s, Q, i) => outras[i].has(k) ? Math.min(s, 1 - (Q.pisca ? luzPisca(window.AGORA_LUZ || 0) : 1)) : s, 1);   // a luz que sai desta sala não se soma onde outra lâmpada já ilumina (ex.: porta do quarto para a oficina)
  const portas = paredes.filter(p => p.k === 'door' && mais(p) !== menos(p));
  for (const p of portas) {
    const aberta = typeof PORTA_ANIM === 'undefined' ? 1 : ((PORTA_ANIM[p.a + p.c + '|' + p.n] || { f: 1 }).f - 1) / 4; if (aberta <= 0) continue;   // quadro 1 = fechada ... 5 = aberta
    const sai = mais(p) ? -1 : 1, P = (t, d) => p.a === 'x' ? [p.n + t, p.c + sai * d] : [p.c + sai * d, p.n + t];
    { const fc = p.a === 'x' ? p.n + ',' + (sai > 0 ? p.c : p.c - 1) : (sai > 0 ? p.c : p.c - 1) + ',' + p.n; if (sobra(fc) <= 0) continue; }   // célula do outro lado da porta
    if (!LUZ_CV2) LUZ_CV2 = document.createElement('canvas'); if (LUZ_CV2.width !== W || LUZ_CV2.height !== H) { LUZ_CV2.width = W; LUZ_CV2.height = H; }
    const o2 = LUZ_CV2.getContext('2d'); o2.globalCompositeOperation = 'source-over'; o2.clearRect(0, 0, W, H);
    // LUZ RETA (pedido do dono, 2026-11-29, depois de testar o leque): uma faixa reta que sai do vão para fora, as bordas paralelas saindo do pé de cada batente; só some aos poucos com a distância
    // os dois cantos saem do DESENHO da porta: o pé de cada batente, junto do vão (cantosDoVao); sem a peça na lista, a conta geométrica
    const sp = sprs && sprs.find(q => q.dono.p === p), cant = sp && cantosDoVao(sp.im);
    const A = cant ? [sp.x - sp.f0 + cant[0][0], sp.y + cant[0][1]] : noMundo(...P(VAO0, 0)), B = cant ? [sp.x - sp.f0 + cant[1][0], sp.y + cant[1][1]] : noMundo(...P(VAO1, 0));
    const q0 = noMundo(...P(0, 0)), q1 = noMundo(...P(1, 0)), o1 = noMundo(...P(0, FUNDO)), ox = o1[0] - q0[0], oy = o1[1] - q0[1];   // "para fora", FUNDO tiles
    // a faixa começa na LINHA DA PAREDE (onde acaba a luz do quarto): cada borda é a reta que passa pelo pé do batente na direção "para fora"; o começo dela é onde essa reta cruza a linha da parede
    const ux = q1[0] - q0[0], uy = q1[1] - q0[1];
    const naParede = Q => { const det = ux * oy - uy * ox; if (!det) return Q; const t = ((Q[0] - q0[0]) * oy - (Q[1] - q0[1]) * ox) / det; return [q0[0] + t * ux, q0[1] + t * uy]; };   // Q - s*o = q0 + t*u
    const CA = naParede(A), CB = naParede(B);
    o2.globalAlpha = aberta; poeMasc(o2, mascaraFeixe('porta', CA, CB, [ox, oy], sala), W, H); o2.globalAlpha = 1;   // some em tons para longe do vão
    o2.globalCompositeOperation = 'source-in'; o2.fillStyle = grad; o2.fillRect(0, 0, W, H);
    if (sprs) { o2.globalCompositeOperation = 'destination-out'; for (const q of sprs) pintaSpr(o2, q); }   // a faixa é chão: qualquer parede ou pilar desenhado por cima dela a esconde (ex.: porta do fundo aberta, faixa no chão da oficina atrás de outra parede)
    // de dia a luz que sai pela porta apaga junto com a lâmpada (dono, NOTAS 2026-11-30: "apagar de dia a luz da lâmpada que sai pela porta"): a faixa some quando a lâmpada já está fraca de dia (a0 = força dela com a luz do dia); à noite a0 = 1 e não muda nada
    o.globalAlpha = sobra(p.a === 'x' ? p.n + ',' + (sai > 0 ? p.c : p.c - 1) : (sai > 0 ? p.c : p.c - 1) + ',' + p.n) * a0; o.drawImage(LUZ_CV2, 0, 0); o.globalAlpha = 1;
  }
  // BEIRADA ABERTA (sem parede, ex.: portão da oficina): a luz da sala continua um pouco para fora e some aos poucos (dono, 2026-11-29), em vez de acabar numa linha reta
  { const SAI = LUZ_PORTA.alcance; if (!LUZ_CV2) LUZ_CV2 = document.createElement('canvas'); if (LUZ_CV2.width !== W || LUZ_CV2.height !== H) { LUZ_CV2.width = W; LUZ_CV2.height = H; }
    const o2 = LUZ_CV2.getContext('2d'); o2.setTransform(1, 0, 0, 1, 0, 0); o2.globalCompositeOperation = 'source-over'; o2.globalAlpha = 1; o2.clearRect(0, 0, W, H); let algum = false;
    // as beiradas encostadas e viradas para o mesmo lado viram UMA faixa só, com o degradê paralelo à beirada (dono, 2026-11-30: um degradê por bloco, e inclinado, deixava uma divisória no meio)
    const linhas = new Map();   // 'dx|dy|linha da beirada' -> posições das células ao longo dela
    for (const k of sala) { const [cx, cy] = k.split(',').map(Number);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (sala.has((cx + dx) + ',' + (cy + dy)) || !passa(cx, cy, dx, dy) || temOutraLuz((cx + dx) + ',' + (cy + dy))) continue;   // vizinho fora da sala e sem parede no meio
        const ch = dx + '|' + dy + '|' + (dx ? cx + (dx === 1 ? 1 : 0) : cy + (dy === 1 ? 1 : 0)) + '|' + PORTAO.fator(cx, cy, dx, dy); (linhas.get(ch) || linhas.set(ch, []).get(ch)).push(dx ? cy : cx); } }
    for (const [ch, pos] of linhas) { const [dx, dy, linha, forte] = ch.split('|').map(Number); pos.sort((a, b) => a - b);
      for (let i = 0, j = 1; i < pos.length; i = j++) { while (j < pos.length && pos[j] === pos[j - 1] + 1) j++; const a = pos[i], b = pos[j - 1] + 1;
        const e0 = dx ? [linha, a] : [a, linha], e1 = dx ? [linha, b] : [b, linha], [ax, ay] = noMundo(...e0), [bx, by] = noMundo(...e1), [fx, fy] = noMundo(e0[0] + dx * SAI, e0[1] + dy * SAI), ex = bx - ax, ey = by - ay;
        // as bordas da faixa saem da PONTA de baixo de cada parede, lida do desenho dela (dono, 2026-11-30: "a luz sair da ponta da porta"); sem parede na ponta, sai do vértice
        const ox = fx - ax, oy = fy - ay;
        const canto = (v, outro) => { const V = noMundo(...v), U = noMundo(...outro); let px = -(oy), py = ox; if (px * (U[0] - V[0]) + py * (U[1] - V[1]) < 0) { px = -px; py = -py; }   // (px, py): perpendicular à saída, apontando para dentro do vão
          let melhor = null, ms = -1e9; for (const q of sprs || []) { if (!pecaNoVertice(q, v) || (q.dono.p && q.dono.p.k === 'gate')) continue;   /* o portão não conta: a ponta é a da parede */ const base = contornoBaixo(q.im); if (!base) continue;
            for (let col = q.f0; col < q.f0 + q.w; col++) { if (!base[col]) continue; for (const lado of [0, 1]) { const tx = q.x + col - q.f0 + lado, ty = q.y + base[col]; if (Math.abs(tx - V[0]) > 24) continue; const nota = tx * px + ty * py; if (nota > ms) { ms = nota; melhor = [tx, ty]; } } } }
          if (!melhor) return V; const det = ex * oy - ey * ox; if (!det) return V; const t = ((melhor[0] - ax) * oy - (melhor[1] - ay) * ox) / det; return [ax + t * ex, ay + t * ey]; };   // volta do ponto achado até a linha da beirada
        // os tons são faixas paralelas à beirada; a curva começa cheia na soleira (sem quebra)
        o2.globalAlpha = forte; poeMasc(o2, mascaraFeixe('beirada', canto(e0, e1), canto(e1, e0), [ox, oy], sala), W, H); o2.globalAlpha = 1; algum = true; } }
    if (algum) { o2.globalCompositeOperation = 'source-in'; o2.fillStyle = grad; o2.fillRect(0, 0, W, H); if (sprs) { o2.globalCompositeOperation = 'destination-out'; for (const q of sprs) pintaSpr(o2, q); } o.globalCompositeOperation = 'source-over'; o.drawImage(LUZ_CV2, 0, 0); } }
  o.globalCompositeOperation = 'destination-out'; o.fillStyle = '#000'; o.beginPath();
  // faces de fora das paredes da frente/direita da sala: cobrem o chão que está atrás delas (na porta, só os dois batentes: o vão fica aberto para a luz que vaza)
  const abertura = p => typeof PORTA_ANIM === 'undefined' ? 1 : ((PORTA_ANIM[p.a + p.c + '|' + p.n] || { f: 1 }).f - 1) / 4;
  // pedaço da parede entre t0 e t1, da altura h0 até h1 acima do chão
  const faixa = (p, t0, t1, h0, h1) => { const A = p.a === 'x' ? [p.n + t0, p.c] : [p.c, p.n + t0], B = p.a === 'x' ? [p.n + t1, p.c] : [p.c, p.n + t1]; o.moveTo(X(...A), Y(...A) - h0); o.lineTo(X(...B), Y(...B) - h0); o.lineTo(X(...B), Y(...B) - h1); o.lineTo(X(...A), Y(...A) - h1); o.closePath(); };
  // porta ABERTA: apaga a parede toda menos o buraco do vão (do chão até o alto do vão: na parede alta sobra a verga de 23 px em cima, que é parede e fica apagada; na média o vão vai até o topo). Fechada: apaga tudo
  if (sprs) { o.fill(); for (const sp of sprs) if (lado(sp) === 'fora') pintaSpr(o, sp); o.beginPath(); }   // pixels das paredes e colunas de fora (a porta aberta já tem o vão vazio)
  else for (const p of paredes) if (menos(p) && !mais(p)) { const h = altDe(p); if (p.k === 'door' && abertura(p) > 0) { const hv = h >= 90 * K ? h - 23 * K : h; faixa(p, 0, VAO0, 0, h); faixa(p, VAO1, 1, 0, h); if (hv < h) faixa(p, VAO0, VAO1, hv, h); } else quad(p, h); }
  o.fill();
  // PERSONAGEM recebe só LUZ_NO_PERS da luz (dono, 2026-11-29: "o personagem ficou com muita luz"), e uma luz SÓ em todo ele: inteira com os pés no cômodo; fora, só o que ainda alcança pela beirada aberta ou pela porta
  if (SIL_CV && SIL_CV.width === W && SIL_CV.height === H) {
    const pe = Math.floor(hx) + ',' + Math.floor(hy); let f = sala.has(pe) ? 1 : 0;
    if (!f) { const bordas = []; for (const k of sala) { const [cx, cy] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (sala.has((cx + dx) + ',' + (cy + dy)) || !passa(cx, cy, dx, dy)) continue; const e0 = dx === 1 ? [cx + 1, cy] : dy === 1 ? [cx, cy + 1] : [cx, cy]; bordas.push([e0, dx ? [e0[0], e0[1] + 1] : [e0[0] + 1, e0[1]], PORTAO.fator(cx, cy, dx, dy)]); } }
      f = temOutraLuz(pe) ? 0 : Math.max(0, ...bordas.map(b => b[2] * luzSome(distBordas([b], hx, hy) / LUZ_PORTA.alcance)));
      for (const p of portas) { const ab = abertura(p), [mx0, my0] = p.a === 'x' ? [p.n + .5, p.c] : [p.c, p.n + .5]; if (ab > 0) f = Math.max(f, sobra(pe) * ab * luzSome(Math.hypot(hx - mx0, hy - my0) / FUNDO)); } }
    o.globalCompositeOperation = 'destination-out'; o.drawImage(SIL_CV, 0, 0);
    if (f > 0) { if (!LUZ_PERS_CV) LUZ_PERS_CV = document.createElement('canvas'); if (LUZ_PERS_CV.width !== W || LUZ_PERS_CV.height !== H) { LUZ_PERS_CV.width = W; LUZ_PERS_CV.height = H; }
      const q = LUZ_PERS_CV.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); q.drawImage(SIL_CV, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = grad; q.fillRect(0, 0, W, H);
      o.globalCompositeOperation = 'source-over'; o.globalAlpha = LUZ_NO_PERS * f; o.drawImage(LUZ_PERS_CV, 0, 0); o.globalAlpha = 1; }
    o.globalCompositeOperation = 'source-over';
  }
  ctx.drawImage(LUZ_CV, 0, 0);
}
