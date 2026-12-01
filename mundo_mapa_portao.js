// PORTÃO DE ENROLAR (dono, 2026-11-30: o vão da frente da oficina são duas paredes, então são duas portas de enrolar). Cada porta ocupa a aresta de 1 bloco.
// E abre/fecha a porta mais perto (a pé); de carro, E abre as portas fechadas à frente. Fechada é parede (colisão, luz e escuridão); abrindo, a luz sai na mesma medida.
// Arte provisória desenhada por código, pixel a pixel. Posições em window.PORTOES [{ a, c, n }] (como as paredes), salvas junto com a casa pelo editor (F2).
// Usa: J (jogo), paredes, pisos, hx, hy, M, K, ctx, INTER, CARROT, aviso, salva, salaDoPersonagem.
window.PORTOES = window.PORTOES || [];
const PORTAO = (() => {
  const ALT = 93, CAIXA = 17, TEMPO = 1.1;   // altura da parede alta, altura da caixa do rolo, segundos para abrir ou fechar
  const VERGA = 15;   // parede que sobra acima do portão (dono, 2026-12-01: como acima da porta, mas menor, para o portão não ficar baixo)
  const FOLGA = 3;   // linhas a mais no alto da imagem: na ponta mais alta o arremate passa 2 px da altura da parede e era cortado (dono, 2026-12-01: faltavam 4 pixels)
  const T = 4 / 64, anim = {}, folhas = new Map();
  const chave = p => p.a + p.c + '|' + p.n;
  const aberto = p => !!(typeof J !== 'undefined' && J.f && J.f.portoes && J.f.portoes[chave(p)]);
  // quanto está aberta agora (0 = fechada, 1 = aberta); anda sozinha até o estado pedido
  function quanto(p) {
    const k = chave(p), alvo = aberto(p) ? 1 : 0, agora = performance.now(); let A = anim[k]; if (!A) A = anim[k] = { f: alvo, t: agora };
    const dt = Math.min(.1, (agora - A.t) / 1000); A.t = agora; A.f = alvo > A.f ? Math.min(alvo, A.f + dt / TEMPO) : Math.max(alvo, A.f - dt / TEMPO); return A.f;
  }
  const fechadas = () => PORTOES.filter(p => quanto(p) < .02).map(p => ({ a: p.a, c: p.c, n: p.n, k: 'gate' }));
  // fator da abertura na aresta do lado (dx, dy) da célula (cx, cy): 1 se não há portão ali
  function fator(cx, cy, dx, dy) { const a = dx ? 'y' : 'x', c = dx ? cx + (dx === 1 ? 1 : 0) : cy + (dy === 1 ? 1 : 0), n = dx ? cy : cx, p = PORTOES.find(q => q.a === a && q.c === c && q.n === n); return p ? Math.round(quanto(p) * 100) / 100 : 1; }
  // colisão (a mesma espessura das paredes): passa quando está quase toda aberta
  function bate(x, y) { return PORTOES.some(p => { if (quanto(p) > .9) return false; const [a, b, c, d] = p.a === 'y' ? [p.c - T, p.n, p.c, p.n + 1] : [p.n, p.c - T, p.n + 1, p.c]; return x + RP > a && x - RP < c && y + RP > b && y - RP < d; }); }

  // primeira linha pintada de cada coluna (0..63) da peça de parede
  function topos(o, a) {
    const c = document.createElement('canvas'); c.width = o.im.width; c.height = o.im.height; const g = c.getContext('2d'); g.drawImage(o.im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, l = [];
    for (let i = 0; i < 64; i++) { const x = o.ax + i - (a === 'y' ? 64 : 0); let t = 0; if (x >= 0 && x < c.width) while (t < c.height - 1 && !d[(t * c.width + x) * 4 + 3]) t++; l.push(t); }
    return l;
  }
  // ---- desenho: uma coluna de pixels por vez, seguindo a inclinação 2:1 da parede ----
  // juntoE / juntoD: há outro portão encostado do lado esquerdo / direito do desenho. Ali não há trilho fixo: cada porta leva METADE da divisória na própria cortina, e ela sobe junto
  // (dono, 2026-11-30: "deixar meio que uma divisão e subir junto com o portão"; aberta, o vão fica livre de ponta a ponta)
  function folha(a, f, baixa, juntoE, juntoD, p) {
    // verga: a própria peça de parede alta (já pintada, se a face que aparece é de fora da casa)
    let verga = null; if (!baixa) { const o = typeof PECAS !== 'undefined' && PECAS[a + '_A']; if (o) { if (!o.im) { o.im = new Image(); o.im.src = o.src; } if (o.im.complete && o.im.naturalWidth) verga = typeof PINTURA_FORA === 'function' ? PINTURA_FORA(o, { p: { a, c: p.c, n: p.n, k: 'gate' } }) : o; } }
    const k = a + '|' + Math.round(f * 100) + '|' + baixa + juntoE + juntoD + (verga ? (verga === PECAS[a + '_A'] ? 'd' : 'f') : '-'); let cv = folhas.get(k); if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = 64; cv.height = ALT + 34 + FOLGA; const g = cv.getContext('2d'), esc = a === 'x' ? .84 : 1; g.translate(0, FOLGA);
    const cor = (r, gg, b, ruido = 0) => 'rgb(' + Math.max(0, Math.round(r * esc + ruido)) + ',' + Math.max(0, Math.round(gg * esc + ruido)) + ',' + Math.max(0, Math.round(b * esc + ruido)) + ')';
    const grao = (i, h) => ((((i * 73856093) ^ (h * 19349663)) >>> 3) % 7) - 3;
    // ---- PROFUNDIDADE E SUJEIRA (dono, 2026-11-30) ----
    const ruido = (i, u, s) => (((((i + 31) * 2654435761) ^ ((u + 17) * 40503) ^ (s * 97)) >>> 0) % 1000) / 1000;   // 0..1, fixo por pixel
    const mistura = (b, alvo, t) => b.map((v, k) => v + (alvo[k] - v) * t);
    // caixa do rolo: aro claro em cima, corpo que escurece para baixo (curva), lábio escuro embaixo; poeira e encardido
    const caixa = (i, h) => { const u = topo - 1 - h;   // 0 = topo; 0..2 é o contorno escuro (tratado antes)
      if ((i === 0 && !juntoE) || (i === 63 && !juntoD)) return cor(46, 52, 58);
      if (h === topo - CAIXA) return cor(28, 31, 35);                                              // lábio de baixo, em sombra
      if (u === 3) return cor(150, 162, 170, grao(i, h));                                          // aro de cima pegando luz
      const t = (u - 4) / (CAIXA - 5), base = mistura([118, 130, 139], [62, 70, 78], Math.min(1, t * 1.15));   // curva: clara em cima, escura embaixo (o dono preferiu assim)
      let c = base; const r = ruido(i, h, 3); if (r < .18) c = mistura(c, [92, 80, 66], .35); else if (r > .93) c = mistura(c, [40, 38, 36], .3);   // poeira e encardido
      return cor(c[0], c[1], c[2], grao(i, h)); };
    // cortina: a sujeira vai presa às lâminas (u = linha contada da barra de baixo), então sobe junto quando abre
    const escorre = i => { const r = ruido(i, 0, 7); return r < .22 ? 6 + Math.floor(ruido(i, 1, 7) * 26) : 0; };   // colunas com escorrido de ferrugem (comprimento)
    const suja = (b, i, u, h) => { let c = b;
      const baixoSujo = Math.max(0, 1 - u / 22); c = mistura(c, [96, 86, 72], baixoSujo * .45);   // lâminas de baixo encardidas (barro, respingo)
      if (!juntoE && i >= 3 && i < 11) c = mistura(c, [30, 34, 38], (11 - i) / 8 * .6);   // sombra da parede na beirada esquerda: o portão fica recuado (dono, 2026-11-30)
      const sombraCaixa = cortina - u; if (!baixa && sombraCaixa >= 0 && sombraCaixa < 5) c = mistura(c, [30, 34, 38], (5 - sombraCaixa) / 5 * .55);   // sombra da caixa sobre a cortina: dá o recuo
      const e = escorre(i), daCaixa = cortina - u; if (e && daCaixa >= 0 && daCaixa < e) c = mistura(c, [128, 84, 52], .45 * (1 - daCaixa / e));   // escorrido de ferrugem descendo da caixa
      const r = ruido(i, u, 1); if (r < .035) c = mistura(c, [70, 62, 54], .45); else if (r > .97) c = mistura(c, [190, 196, 198], .25);   // pontos de sujeira e de desgaste
      const mancha = ruido(Math.floor(i / 6), Math.floor(u / 5), 5); if (mancha < .25) c = mistura(c, [88, 82, 74], .22);   // manchas maiores
      return cor(c[0], c[1], c[2], grao(i, u)); };
    const topo = baixa ? 27 : ALT - VERGA, cortina = topo - (baixa ? 3 : CAIXA), barra = Math.round(f * (cortina - 5));   // altura onde a cortina acaba (em baixo)
    for (let i = 0; i < 64; i++) {
      const pe = ALT + (a === 'y' ? 32 - Math.ceil((i + 1) / 2) : Math.floor(i / 2)), trilho = (i < 3 && !juntoE) || (i > 60 && !juntoD);
      for (let h = 0; h < topo; h++) {
        let c = null;
        if (baixa && f > .97) { if (trilho && h < 6) c = cor(58, 66, 72); }                         // aberta e cortada: só o pé dos trilhos
        else if (h >= topo - 3) c = cor(47, 38, 34);                                                // contorno escuro do topo (como as paredes)
        else if (!baixa && h >= topo - CAIXA) c = caixa(i, h);   // caixa do rolo (com volume e sujeira)
        else if (trilho) c = i === 1 || i === 62 ? cor(92, 102, 110) : cor(52, 59, 66);             // trilhos laterais
        else if (h >= barra && ((juntoE && i < 3) || (juntoD && i > 60))) c = i === 1 || i === 62 ? cor(92, 102, 110) : cor(52, 59, 66);   // meia divisória: faz parte da cortina
        else if (h >= barra) {
          if (h < barra + 4) c = h === barra ? cor(36, 40, 45) : cor(66, 74, 82);                   // barra de baixo
          else if (i >= 27 && i <= 36 && h >= barra + 5 && h <= barra + 6) c = cor(206, 206, 196);  // puxador
          else { const u = h - barra, m = (((cortina - u) % 7) + 7) % 7, b = m === 0 ? [84, 96, 106] : m === 1 ? [168, 184, 193] : m >= 5 ? [114, 128, 138] : [135, 150, 160]; c = suja(b, i, u, h); }   // lâminas: contadas a partir da barra de baixo, para SUBIREM junto com a cortina (e entrarem na caixa)
        }
        if (c) { g.fillStyle = c; g.fillRect(i, pe - h - 1, 1, 1); }
      }
      if (!(baixa && f > .97) && (barra < 1 || trilho)) { g.fillStyle = cor(47, 38, 34); g.fillRect(i, pe - 1, 1, 1); }   // contorno junto ao chão
      // VERGA: copia da peça de parede a faixa do alto desta coluna (com o arremate escuro de cima) e passa um fio escuro embaixo dela
      if (!baixa) { const alto = pe - ALT - 2, h = VERGA + 2;
        // as colunas das pontas da peça de parede são vazias ou são a quina clara (ficava fresta e risco entre os dois portões): nelas copia uma coluna do meio,
        // deslocada 8 para o lado e 4 na altura (a inclinação). A altura vem do topo desenhado na própria peça, para o arremate emendar sem degrau.
        if (verga) { const j = i < 5 ? i + 8 : i > 58 ? i - 8 : i, t = (verga.topos || (verga.topos = topos(verga, a)))[j], de = ALT + t - verga.ay + (a === 'y' ? j - i : i - j) / 2, hv = pe - topo - de; g.drawImage(verga.im, verga.ax + j - (a === 'y' ? 64 : 0), t, 1, hv, i, de, 1, hv); } else { g.fillStyle = cor(176, 164, 146); g.fillRect(i, alto + 2, 1, VERGA); g.fillStyle = cor(47, 38, 34); g.fillRect(i, alto + 2, 1, 3); }
        g.fillStyle = cor(47, 38, 34); g.fillRect(i, pe - topo - 1, 1, 1); }
    }
    if (folhas.size > 200) folhas.clear(); folhas.set(k, cv); return cv;
  }
  // itens de desenho (entram na ordem junto com móveis e personagem)
  function itens() {
    const out = []; if (!PORTOES.length) return out; const sala = salaDoPersonagem();
    for (const p of PORTOES) {
      const f = quanto(p), dentro = p.a === 'y' ? (p.c - 1) + ',' + p.n : p.n + ',' + (p.c - 1), baixa = !!(sala && sala.has(dentro));   // de dentro da oficina ela fica cortada, como as paredes da frente
      // numa parede 'y' o começo (n) fica do lado direito do desenho; numa 'x', do lado esquerdo
      const vizinho = n => PORTOES.some(q => q.a === p.a && q.c === p.c && q.n === n), juntoE = vizinho(p.a === 'y' ? p.n + 1 : p.n - 1), juntoD = vizinho(p.a === 'y' ? p.n - 1 : p.n + 1);
      const S = [(p.a === 'y' ? p.c - p.n : p.n - p.c) * 64 + M * 64, (p.c + p.n) * 32], x = p.a === 'y' ? S[0] - 64 : S[0], y = S[1] - ALT - FOLGA, im = folha(p.a, f, baixa, juntoE, juntoD, p);
      const atravessa = p.a === 'y' ? hx - p.c : hy - p.c, aoLongo = p.a === 'y' ? hy : hx;
      let d = p.n + .5 + p.c; if (Math.abs(atravessa) < 1.6 && aoLongo > p.n - 1 && aoLongo < p.n + 2) d = atravessa < 0 ? Math.max(d, hx + hy + .01) : Math.max(p.c + p.n + .003, Math.min(d, hx + hy - .01));   // por fora fica sempre entre os pilares das duas pontas: por cima do pilar onde começa (c+n), por baixo do pilar onde termina (c+n+1) e da parede seguinte   // atrás do portão: desenhado por cima do personagem. Na frente dele: só pode ir para TRÁS (dono, 2026-11-30: com hx+hy-0,01 o portão passava a ser desenhado depois da parede vizinha e do pilar da quina e parecia sair da frente da parede)
      if (window.SPR_PAREDE) window.SPR_PAREDE.push({ d, im, x, y, f0: 0, w: im.width, h: im.height, dono: { p: { a: p.a, c: p.c, n: p.n, k: 'gate' } } });
      out.push({ d, f: () => ctx.drawImage(im, x, y) });
    }
    return out;
  }
  // ---- abrir e fechar ----
  function noVao(p) {
    const dentroDaCaixa = (x, y, folga) => { const at = p.a === 'y' ? x - p.c : y - p.c, al = p.a === 'y' ? y : x; return Math.abs(at) < folga && al > p.n - folga * .6 && al < p.n + 1 + folga * .6; };
    if (typeof CARROT !== 'undefined' && CARROT.car.on && dentroDaCaixa(CARROT.car.x, CARROT.car.y, 1.2)) return true;
    return !(typeof CARROT !== 'undefined' && CARROT.ocupado()) && dentroDaCaixa(hx, hy, .35);
  }
  function muda(p, abrir) {
    if (!abrir && noVao(p)) return aviso('Saia do vão do portão');
    J.f.portoes = J.f.portoes || {}; J.f.portoes[chave(p)] = abrir ? 1 : 0; salva();
  }
  // pontos de interação (E) de cada porta
  function liga() {
    for (let k = INTER.length - 1; k >= 0; k--) if (INTER[k].portao) INTER.splice(k, 1);
    for (const p of PORTOES) { const x = p.a === 'y' ? p.c : p.n + .5, y = p.a === 'y' ? p.n + .5 : p.c;
      INTER.push({ x, y, r: 1.2, rot: 'Abrir portão', f: () => muda(p, true), ativo: () => !aberto(p), portao: true });
      INTER.push({ x, y, r: 1.2, rot: 'Fechar portão', f: () => muda(p, false), ativo: () => aberto(p), portao: true }); }
  }
  // de carro: portas fechadas perto do carro
  const aFrente = () => typeof CARROT !== 'undefined' && CARROT.ocupado() ? PORTOES.filter(p => !aberto(p) && Math.hypot(CARROT.car.x - (p.a === 'y' ? p.c : p.n + .5), CARROT.car.y - (p.a === 'y' ? p.n + .5 : p.c)) < 3.5) : [];
  function doCarro() { const l = aFrente(); for (const p of l) muda(p, true); return l.length > 0; }
  const rotuloCarro = () => aFrente().length ? 'Abrir portão' : '';
  // portões iniciais: nas arestas do piso de dentro que não têm parede (o vão que o dono deixou na frente da oficina)
  function noVaoDaCasa() {
    const D = window.DENTRO; if (!D || !D.size) return [];
    const par = new Set(paredes.map(p => p.a + '|' + p.c + '|' + p.n)), l = [];
    for (const k of D) { const [cx, cy] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (D.has((cx + dx) + ',' + (cy + dy))) continue; const a = dx ? 'y' : 'x', c = dx ? cx + (dx === 1 ? 1 : 0) : cy + (dy === 1 ? 1 : 0), n = dx ? cy : cx; if (!par.has(a + '|' + c + '|' + n)) l.push({ a, c, n }); } }
    return l.length <= 4 ? l : [];
  }
  return { itens, liga, bate, fator, fechadas, doCarro, rotuloCarro, noVaoDaCasa, quanto };
})();
const BATE_PORTAO = (x, y) => PORTAO.bate(x, y);
// paredes + portões fechados: é o que separa os cômodos para a luz, a escuridão de dentro e o corte das paredes
const paredesLuz = () => paredes.concat(PORTAO.fechadas());
