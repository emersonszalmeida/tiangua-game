// INTERAÇÕES COM O MOUSE (dono, 2026-11-30: "quero que as coisas funcionem com cliques do mouse, todas as interações, ao invés de apertar E").
// Clicar no móvel, personagem, item do chão ou portão faz o que o E fazia, quando se está encostado (alcanceDe, em mundo_mapa_editor.js). Entrar e sair do carro continua só no E (dono).
// CLIQUE NO CHÃO PARA ANDAR (dono, 2026-12-12: "clico em um lugar e ele vai até lá"): clicar no chão a mais de 1 casa do
// personagem define um destino e ele anda até lá (passo(), chamado pelo frame em mundo_mapa.html, reaproveitando o movimento
// e a colisão de sempre: paredes, móveis, portão, árvores, carro e quem luta). Clicar perto (menos de 1 casa) continua
// socando naquela direção, como antes; Q e o botão SOCAR também continuam. WASD/setas/joystick cancelam o destino.
// Sem pathfinding de verdade: se o caminho reto estiver barrado, ele tenta beirar o obstáculo (desvio local, como o
// contorna de luta.js) e, se ficar travado ou demorar demais, desiste e para — não atravessa nada.
// Usa os globais do jogo: cv, ctx, K, M, hsx, hsy, hx, hy, D, J, INTER, MOVEIS, ITENS_MUNDO, ITENS, PORTOES, PORTAO, CARROT, DEITAR, rectsP, aviso, avanca, pegar, itemPerto, interagir, objetos, bateArv, bateParede, LUTA, sxm, sym.
const CLIQUE = (() => {
  const ALTO_PAREDE = 93;
  let ponteiro = null;
  const noCanvas = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  const noMundo = ([px, py]) => [hsx + (px - cv.width / 2) / K, hsy + (py - cv.height / 2) / K];
  const noChao = (wx, wy) => { const a = (wx - M * 64) / 64, b = wy / 32; return [(a + b) / 2, (b - a) / 2]; };
  // o ponto da tela cai sobre a caixa do móvel (área no chão, da altura z0 até z1)?
  function sobreCaixa(wx, wy, m, z0, z1) { const f = m.bloq === false ? .12 : .04; for (let z = z0; z <= z1; z += 3) { const [x, y] = noChao(wx, wy + z); if (x >= m.x - f && x <= m.x + m.w + f && y >= m.y - f && y <= m.y + m.d + f) return true; } return false; }   // peça de parede é fina: folga maior
  const longe = rot => ({ rot, perto: false, f: () => aviso('Chegue mais perto') });
  // o que há de clicável no ponto: { rot, perto, f } ou null
  function noPonto(p) {
    if (J.morto) return null; const [wx, wy] = noMundo(p);
    const portao = (typeof PORTOES !== 'undefined' ? PORTOES : []).find(q => { const t = (q.a === 'y' ? q.c - (wx - M * 64) / 64 : (wx - M * 64) / 64 + q.c) - q.n; if (t < 0 || t > 1) return false; const alto = (q.c + q.n + t) * 32 - wy; return alto >= -2 && alto <= ALTO_PAREDE; });
    if (typeof CARROT !== 'undefined' && CARROT.ocupado())   // dentro (ou a caminho) do carro: o clique só abre o portão à frente; sair é no E
      return portao && PORTAO.rotuloCarro() ? { rot: PORTAO.rotuloCarro(), perto: true, f: () => PORTAO.doCarro() } : null;
    // item no chão
    const item = ITENS_MUNDO.find(it => !J.pegos[it.id] && Math.abs(wx - sxm(it.x, it.y)) < 16 && wy - sym(it.x, it.y) > -22 && wy - sym(it.x, it.y) < 8);
    if (item) { const rot = 'Pegar ' + ITENS[item.t].nome; return itemPerto() === item ? { rot, perto: true, f: pegar } : longe(rot); }
    // móveis e personagens com interação: vale o que está mais à frente
    let melhor = null, frente = -1e9, calado = false;
    for (const a of INTER) { if (a.portao) continue; const m = a.m, vale = !a.ativo || a.ativo();
      if (m && m.ativo && !m.ativo()) continue;
      const alvo = m || { x: a.x - .3, y: a.y - .3, w: .6, d: .6 }, z0 = m && m.bloq === false && m.partes && m.partes[0] ? m.partes[0].z0 || 0 : 0, z1 = m ? m.altura || (m.npc ? 70 : Math.max(10, ...(m.partes || []).map(q => (q.z0 || 0) + q.h))) : 40;
      if (!sobreCaixa(wx, wy, alvo, z0, z1)) continue; if (!vale) { calado = true; continue; } const d = alvo.x + alvo.w / 2 + alvo.y + alvo.d / 2; if (d > frente) { frente = d; melhor = a; } }
    if (melhor) return alcanceDe(melhor) !== null ? { rot: melhor.rot, perto: true, f: melhor.f } : longe(melhor.rot);
    if (calado) return { rot: '', perto: true, f: () => { } };   // algo cuja interação não vale agora (ex.: o rádio com o Tadeu do lado): o clique não vira soco
    if (portao) { const x = portao.a === 'y' ? portao.c : portao.n + .5, y = portao.a === 'y' ? portao.n + .5 : portao.c, a = INTER.find(q => q.portao && q.x === x && q.y === y && q.ativo()); if (a) return alcanceDe(a) !== null ? { rot: a.rot, perto: true, f: a.f } : longe(a.rot); }
    return null;
  }
  // ---- andar até o clique (destino no chão) ----
  let destino = null, lado = 0, ultimo = null, tempoParado = 0, andandoHa = 0, desvio = null, desvioHa = 0, melhorDist = 1e9, semProgresso = 0;
  // a mesma colisão do movimento manual (frame, em mundo_mapa.html)
  const livre = (x, y) => { try { return !objetos.some(o => bateArv(o, x, y)) && !bateParede(x, y) && !CARROT.bate(x, y) && !LUTA.corpo(x, y); } catch (e) { return true; } };
  const cancela = () => { destino = null; lado = 0; ultimo = null; tempoParado = 0; andandoHa = 0; desvio = null; desvioHa = 0; melhorDist = 1e9; semProgresso = 0; };
  // destino dentro de móvel/parede: usa o ponto livre mais perto (até 1,4 casa); se não houver, não anda
  function defineDestino(gx, gy) {
    let alvo = livre(gx, gy) ? [gx, gy] : null;
    for (let r = .2; !alvo && r <= 1.41; r += .2) for (let i = 0; i < 16 && !alvo; i++) { const a = i / 16 * Math.PI * 2, x = gx + Math.cos(a) * r, y = gy + Math.sin(a) * r; if (livre(x, y)) alvo = [x, y]; }
    if (!alvo) { cancela(); aviso('Não dá para ir até aí'); return false; }
    destino = { x: alvo[0], y: alvo[1] }; lado = 0; ultimo = null; tempoParado = 0; andandoHa = 0; desvio = null; desvioHa = 0; melhorDist = 1e9; semProgresso = 0; return true;
  }
  const roda = (x, y, g) => { const a = g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
  const abre = (ux, uy, ate) => { for (let d = .1; d <= ate; d += .1) if (!livre(hx + ux * d, hy + uy * d)) return false; return livre(hx + ux * ate, hy + uy * ate); };
  // chamado pelo frame quando não há tecla/joystick: devolve [dx, dy] no mesmo formato das teclas
  // (dx, dy de tela; o frame achata o dy pela metade, como no WASD) ou null se não há destino
  function passo(dt) {
    if (!destino) return null;
    if (J.morto || D.ativo || window.EDITA || (typeof CARROT !== 'undefined' && CARROT.ocupado()) || (typeof DEITAR !== 'undefined' && DEITAR.ativo())) { cancela(); return null; }
    const wx = destino.x - hx, wy = destino.y - hy, sx = (wx - wy) * 64, sy = (wx + wy) * 32;
    if (Math.hypot(sx, sy) < 8) { cancela(); return null; }   // chegou (8 px de tela do destino)
    andandoHa += dt; if (andandoHa > 25) { cancela(); return null; }   // desvio local não achou caminho: desiste em vez de andar para sempre
    if (ultimo) {   // travado contra parede/móvel (o deslize do frame não rendeu): desiste
      const preso = typeof PERS !== 'undefined' && typeof P !== 'undefined' && PERS.preso(P, performance.now());
      if (!preso && Math.hypot(hx - ultimo[0], hy - ultimo[1]) < .002) tempoParado += dt; else tempoParado = 0;
      if (tempoParado > .6) { cancela(); return null; }
    }
    ultimo = [hx, hy];
    const d = Math.hypot(wx, wy) || 1, ux = wx / d, uy = wy / d, sonda = Math.min(.45, d);
    if (d < melhorDist - .05) { melhorDist = d; semProgresso = 0; } else { semProgresso += dt; if (semProgresso > 4.5) { cancela(); return null; } }   // beirando sem nunca aproximar (ex.: destino cercado): desiste
    let vx = ux, vy = uy;
    if (abre(ux, uy, Math.min(.9, d))) { desvio = null; lado = 0; }   // frente aberta: vai reto
    else if (desvio && desvioHa < 3 && abre(desvio[0], desvio[1], sonda)) { vx = desvio[0]; vy = desvio[1]; desvioHa += dt; }   // mantém a direção do desvio até a frente abrir (recalcular todo quadro fazia oscilar contra parede longa)
    else {   // frente barrada: escolhe um desvio beirando o obstáculo (mantém o lado para não ficar oscilando; 3 s sem abrir, troca de lado)
      if (desvio && desvioHa >= 3) lado = -lado;
      desvio = null; desvioHa = 0;
      for (const g of [30, 60, 90, 120, 150]) { for (const l of (lado ? [lado, -lado] : [1, -1])) { const [rx, ry] = roda(ux, uy, g * l); if (abre(rx, ry, sonda)) { desvio = [rx, ry]; lado = l; break; } } if (desvio) break; }
      if (desvio) { vx = desvio[0]; vy = desvio[1]; }   // sem desvio: segue reto e o deslize/travamento resolve (para em 0,6 s)
    }
    return [(vx - vy) * 64, 2 * (vx + vy) * 32];
  }
  // marcador discreto no destino (anel no chão, pulsando), desenhado pelo frame já na câmera do jogo
  function marca(now) {
    if (!destino) return;
    const X = sxm(destino.x, destino.y), Y = sym(destino.x, destino.y), p = 1 + Math.sin(now / 180) * .12;
    ctx.save(); ctx.strokeStyle = 'rgba(255,215,106,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(X, Y, 14 * p, 7 * p, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,215,106,.9)'; ctx.beginPath(); ctx.ellipse(X, Y, 2.5, 1.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // chamado pelo clique no jogo: devolve true quando o clique já foi usado (então não vira soco)
  function trata(e) {
    if (window.EDITA) return true;
    if (D.ativo) { avanca(); return true; }
    if (typeof DEITAR !== 'undefined' && DEITAR.ativo()) { DEITAR.interage(); return true; }
    const alvo = noPonto(noCanvas(e)); if (alvo) { alvo.f(); return true; }
    if (typeof CARROT !== 'undefined' && CARROT.ocupado()) return true;   // dirigindo: clique no chão não anda nem soca (portão é no clique/E)
    if (J.morto) return false;
    const [gx, gy] = noChao(...noMundo(noCanvas(e)));   // tela -> mundo isométrico (câmera hsx/hsy e zoom K já estão em noMundo)
    if (Math.hypot(gx - hx, gy - hy) < 1) return false;   // clique perto do personagem: soca naquela direção, como antes
    defineDestino(gx, gy); return true;   // clique no chão longe: anda até lá (novo clique troca o destino)
  }
  // texto do que está sob o ponteiro (para a dica) e o cursor de mão
  function sobre() {
    const alvo = ponteiro && !window.EDITA && !D.ativo && !(typeof DEITAR !== 'undefined' && DEITAR.ativo()) ? noPonto(ponteiro) : null, c = alvo && alvo.rot ? 'pointer' : '';
    if (cv.style.cursor !== c && !window.EDITA) cv.style.cursor = c;
    return alvo && alvo.rot ? alvo.rot + (alvo.perto ? '' : ' (chegue mais perto)') : '';
  }
  cv.addEventListener('pointermove', e => { ponteiro = noCanvas(e); });
  cv.addEventListener('pointerleave', () => { ponteiro = null; });
  // a própria dica no rodapé também é clicável (faz o que está mais perto)
  const dica = document.getElementById('dica'); if (dica) { dica.style.cursor = 'pointer'; dica.style.pointerEvents = 'auto'; dica.addEventListener('click', () => { if (!dica.textContent.startsWith('E ·')) interagir(); }); }
  return { trata, sobre, noPonto, passo, marca, cancela, destino: () => destino };
})();
