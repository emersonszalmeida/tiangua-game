// DEITAR NA CAMA (dono, 2026-11-30: animação "Lying Down" do Mixamo). A folha de sprites vem de mundo_mapa_deitar_folha.js (node faz_deitar.mjs).
// Fases: indo (anda até a beirada) → deitando → deitado (E ou uma tecla de andar levanta) → levantando (a mesma folha ao contrário) → saindo (um passo para fora da cama).
// Usa os globais do jogo: hx, hy, J, D, P, PERS, ctx, MOVEIS, sxm, sym, dMovel, ajustaMuro, bateParede, luzDoDia, dia.
const DEITAR = (() => {
  const MS = 100;   // tempo de cada quadro da animação
  // onde a animação se apoia na cama, em blocos: [distância da cabeceira, quanto do meio da cama para a beirada da frente]. SENTA vale em pé e sentando; DEITA já deitado (cabeça no travesseiro);
  // entre os quadros MUDA o apoio desliza de um para o outro.
  // BEIRA = do ponto de apoio até onde ele fica em pé (tem que bater com 'lado' + 'frente' do DEIT no faz_sprites.mjs)
  const SENTA = [.6, -.12], DEITA = [.61, -.075], DEITA_ESPELHO = [.61, -.075], MUDA = [8, 18], BEIRA = .4, COM_SOMBRA = 6;   // COM_SOMBRA: quadros em que os pés ainda estão no chão
  let E = null, img = null, veu = null;
  const folha = () => { if (!img) { img = new Image(); img.src = FOLHA_DEITAR.src; } return img.complete && img.naturalWidth ? img : null; };
  const cama = () => MOVEIS.filter(m => m.cama).sort((a, b) => Math.hypot(a.x + a.w / 2 - hx, a.y + a.d / 2 - hy) - Math.hypot(b.x + b.w / 2 - hx, b.y + b.d / 2 - hy))[0];
  // a cama tem duas posições: cabeceira no fundo à esquerda (ao longo de x: os pés ficam para SE) ou no fundo à direita (ao longo de y: pés para SW)
  function plano(m) {
    const emX = !!(m.vira % 2), em = ([longo, atras]) => emX ? [m.x + longo, m.y + m.d / 2 + atras] : [m.x + m.w / 2 + atras, m.y + longo], apoio = em(SENTA), deitado = em(emX ? DEITA : DEITA_ESPELHO), lado = emX ? [0, 1] : [1, 0];
    return { m, apoio, deitado, lado, pe: [apoio[0] + lado[0] * BEIRA, apoio[1] + lado[1] * BEIRA], linha: emX ? 1 : 7, olha: emX ? 'SW' : 'SE' };   // linha da folha: SE = 1, SW = 7
  }
  const ultimo = () => FOLHA_DEITAR.frames - 1;
  function quadro(now) { const q = Math.floor((now - E.t0) / MS); return E.fase === 'deitando' ? Math.max(0, Math.min(ultimo(), q)) : E.fase === 'levantando' ? Math.max(0, ultimo() - q) : ultimo(); }
  const troca = (fase, now) => { E.fase = fase; E.t0 = now; };
  // tempo para andar de um ponto a outro no MESMO passo do jogo (110 pixels de tela por segundo, a metade na vertical) — dono, 2026-11-30: "ele anda muito rápido pra onde começa a animação"
  const tempoAndar = (a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1]; return Math.max(120, Math.hypot((vx - vy) * 64, (vx + vy) * 64) / 110 * 1000); };
  function trecho(de, ate, now) { E.de = de; E.ate = ate; E.dura = tempoAndar(de, ate); E.t0 = now; }
  // aoDeitar: chamado uma vez quando ele termina de deitar
  function deitar(m, aoDeitar) {
    m = m || cama(); if (E || !m) return; folha(); const p = plano(m), de = [hx, hy], i = p.lado[1] ? 1 : 0, j = 1 - i;
    // quem não está do lado da frente da cama (ex.: nos pés dela) contorna o canto, em vez de atravessar a cama
    const borda = i ? m.y + m.d : m.x + m.w, caminho = [p.pe];
    if (de[i] < borda) { const canto = [0, 0]; canto[i] = p.pe[i]; canto[j] = Math.max(de[j], (j ? m.y + m.d : m.x + m.w) + .17); caminho.unshift(canto); }
    E = { ...p, fase: 'indo', de0: de, aoDeitar, jogo: J, soltou: false, caminho };
    trecho(de, E.caminho.shift(), performance.now());
  }
  function levantar() { if (E && E.fase === 'deitado') troca('levantando', performance.now()); }
  // fim da animação: ele está em pé encostado na cama; dá um passo até o ponto livre mais perto (sem pulo)
  function sair(now) {
    let pos = null; for (let k = 0; k <= .6 && !pos; k += .05) { const x = E.pe[0] + E.lado[0] * k, y = E.pe[1] + E.lado[1] * k; if (!bateParede(x, y)) pos = [x, y]; }
    [hx, hy] = E.pe; P.dir = E.olha; troca('saindo', now); trecho(E.pe, pos || E.de0, now);
  }
  // chamado a cada quadro do jogo com as teclas de andar; devolve true enquanto o personagem está ocupado com a cama (o jogo não o move)
  function passo(now, dx, dy) {
    if (!E) return false;
    if (E.jogo !== J || J.morto) { E = null; if (veu) veu.style.opacity = 0; return false; }
    if (E.fase === 'indo' || E.fase === 'saindo') {
      const k = Math.min(1, (now - E.t0) / E.dura), vx = E.ate[0] - E.de[0], vy = E.ate[1] - E.de[1], tx = vx - vy, ty = (vx + vy) / 2, n = Math.hypot(tx, ty) || 1, sinal = v => Math.abs(v / n) < .38 ? 0 : Math.sign(v);
      PERS.step(P, sinal(tx), sinal(ty), false, now); hx = E.de[0] + vx * k; hy = E.de[1] + vy * k; if (k >= 1) { if (E.fase !== 'indo') E = null; else if (E.caminho.length) trecho(E.ate, E.caminho.shift(), now); else troca('deitando', now); } return true;
    }
    PERS.step(P, 0, 0, false, now);
    if (E.fase === 'deitando') { if (now - E.t0 >= MS * FOLHA_DEITAR.frames) { troca('deitado', now); const f = E.aoDeitar; E.aoDeitar = null; if (f) f(); } }
    else if (E.fase === 'deitado') { if (!dx && !dy) E.soltou = true; if (!D.ativo && !E.dormindo && (E.levantaSozinho || (E.soltou && (dx || dy)))) levantar(); }
    else if (now - E.t0 >= MS * FOLHA_DEITAR.frames) sair(now);
    return true;
  }
  // dormir: deita, a tela escurece, o tempo passa, clareia, mostra a mensagem e ele levanta quando ela é fechada
  function dormir(m, passaTempo, depois) {
    deitar(m, () => {
      const cur = E; cur.dormindo = true;
      if (!veu) { veu = document.createElement('div'); veu.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity .9s;pointer-events:none;z-index:15'; document.body.appendChild(veu); veu.offsetWidth; }
      const depoisDe = (ms, f) => setTimeout(() => { if (E === cur) f(); }, ms);
      depoisDe(500, () => { veu.style.opacity = 1; depoisDe(1100, () => { passaTempo(); dia = luzDoDia(); depoisDe(700, () => { veu.style.opacity = 0; depoisDe(1000, () => { depois(); cur.dormindo = false; cur.levantaSozinho = true; }); }); }); });
    });
  }
  // começa o jogo já deitado (dono: "o jogo começa com ele levantando"): devolve a função que o faz levantar
  function acordar(m) { folha(); const p = plano(m), cur = E = { ...p, fase: 'deitado', t0: performance.now(), de0: p.pe, jogo: J, soltou: false, dormindo: true, caminho: [] }; [hx, hy] = p.pe; return () => { if (E !== cur) return; cur.dormindo = false; cur.levantaSozinho = true; }; }
  function pinta(g) {
    const im = folha(); if (!E || !im) return; const k = quadro(P.ts), [cw, ch] = FOLHA_DEITAR.cell, a = FOLHA_DEITAR.ancoras[E.linha], u = Math.max(0, Math.min(1, (k - MUDA[0]) / (MUDA[1] - MUDA[0]))), ap = E.apoio.map((v, i) => v + (E.deitado[i] - v) * u), X = sxm(...ap), Y = sym(...ap);
    if (k < COM_SOMBRA) { const bx = Math.round(sxm(...E.pe)), by = Math.round(sym(...E.pe)); g.fillStyle = 'rgba(20,20,24,' + (.3 * (1 - k / COM_SOMBRA)).toFixed(2) + ')'; for (const [dy, hw] of [[-6, 5], [-5, 7], [-4, 8], [-3, 9], [-2, 9], [-1, 9], [0, 8], [1, 7], [2, 5]]) g.fillRect(bx - hw, by + dy, hw * 2 + 1, 1); }
    g.save(); g.imageSmoothingEnabled = false; g.drawImage(im, k * cw, E.linha * ch, cw, ch, Math.round(X - a[0]), Math.round(Y - a[1]), cw, ch); g.restore();
  }
  const escondeJogador = () => !!E && E.fase !== 'indo' && E.fase !== 'saindo';
  // item da cena no lugar do personagem: desenhado logo depois da cama
  const item = () => escondeJogador() ? { d: ajustaMuro(E.m, dMovel(E.m)) + .001, jog: true, f: () => pinta(ctx) } : null;
  function interage() { if (!E) return false; if (E.fase === 'deitado' && !E.dormindo) levantar(); return true; }
  const rotulo = () => E && E.fase === 'deitado' && !E.dormindo && !E.levantaSozinho ? 'Levantar' : '';
  return { deitar, acordar, dormir, levantar, passo, pinta, item, escondeJogador, interage, rotulo, ativo: () => !!E, fase: () => E ? E.fase : '' };
})();
