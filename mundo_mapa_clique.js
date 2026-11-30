// INTERAÇÕES COM O MOUSE (dono, 2026-11-30: "quero que as coisas funcionem com cliques do mouse, todas as interações, ao invés de apertar E").
// Clicar no móvel, personagem, item do chão ou portão faz o que o E fazia, quando se está encostado (alcanceDe, em mundo_mapa_editor.js). Entrar e sair do carro continua só no E (dono). Clicar em qualquer outro lugar continua socando (luta.js).
// Usa os globais do jogo: cv, K, M, hsx, hsy, hx, hy, D, J, INTER, MOVEIS, ITENS_MUNDO, ITENS, PORTOES, PORTAO, CARROT, DEITAR, rectsP, aviso, avanca, pegar, itemPerto, interagir.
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
  // chamado pelo clique no jogo: devolve true quando o clique já foi usado (então não vira soco)
  function trata(e) {
    if (window.EDITA) return true;
    if (D.ativo) { avanca(); return true; }
    if (typeof DEITAR !== 'undefined' && DEITAR.ativo()) { DEITAR.interage(); return true; }
    const alvo = noPonto(noCanvas(e)); if (!alvo) return typeof CARROT !== 'undefined' && CARROT.ocupado(); alvo.f(); return true;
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
  return { trata, sobre, noPonto };
})();
