// CELULAR (dono, 2026-12-01: animação "Talking On A Cell Phone" do Mixamo). Folhas em mundo_mapa_celular_folha.js (node faz_celular.mjs).
// A tela grande é a mão segurando o aparelho (arte do dono feita no Gemini): mundo_mapa_celular_mao.js (node faz_celular_mao.mjs); só o vidro é desenhado aqui.
// Atrás dela, o chão visto pelos olhos do personagem, desfocado (desenhaChao). Usa também MT, TERR, MAPACHAO, CASA, pisos, hx, hy, M, dia.
// Clique no botão Celular: ele tira o aparelho do bolso (pegando) e, com ele na mão, abre a TELA GRANDE (tela). Ligar para um contato continua a animação
// (ligando → falando, com o aparelho na orelha) e no fim ele guarda (guardando). Fechar a tela toca o "pegar" ao contrário (voltando). Andar, Esc ou o botão guardam.
// Usa os globais do jogo: P, J, D, PERS, DEITAR, CARROT, aviso. Entra no jogo "por fora": envolve PERS.draw e DEITAR.passo/interage/ativo/rotulo.
const CELULAR = (() => {
  const DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'], VOLTA = 1.5;   // VOLTA: guardar direto da tela é o "pegar" ao contrário, um pouco mais rápido
  const CONTATOS = [{ nome: 'Tadeu', nota: 'Oficina' }];
  const PARTE = { pegando: 'pegar', tela: 'pegar', voltando: 'pegar', ligando: 'ligar', desistindo: 'ligar', falando: 'conversa', guardando: 'guardar' };
  let E = null, imgs = null;
  const carrega = () => imgs || (imgs = Object.fromEntries(Object.entries(FOLHA_CELULAR).map(([k, F]) => { const im = new Image(); im.src = F.src; return [k, im]; })));
  const total = n => FOLHA_CELULAR[n].frames;
  function quadro(now) {
    const n = PARTE[E.fase], k = Math.floor((now - E.t0) / FOLHA_CELULAR[n].ms1);
    if (E.fase === 'tela') return total(n) - 1;
    if (E.fase === 'voltando') return Math.max(0, E.de - Math.floor(k * VOLTA));
    if (E.fase === 'desistindo') return Math.max(0, E.de - k);
    return Math.max(0, Math.min(total(n) - 1, k));
  }
  function troca(fase, now) { if (fase === 'voltando' || fase === 'desistindo') E.de = quadro(now); E.fase = fase; E.t0 = now; if (fase === 'falando') E.chamadaEm = now; mostra(); }
  function fim() { E = null; mostra(); }
  const livre = () => !J.morto && !D.ativo && !window.EDITA && !P.dieT0 && !P.hitT0 && !P.punchT0;
  // ---- ações ----
  function usar() {
    if (E) return guardar();
    if (typeof CARROT !== 'undefined' && CARROT.ocupado()) return aviso('Saia do carro para usar o celular');
    if (ativoDeitar()) return aviso('Levante primeiro');
    if (!livre()) return;
    carrega(); E = { fase: 'pegando', t0: performance.now(), jogo: J, soltou: false, vista: 'inicio', com: null }; mostra();
  }
  function guardar() {
    if (!E) return; const now = performance.now();
    if (E.fase === 'pegando' || E.fase === 'tela') troca('voltando', now);
    else if (E.fase === 'ligando') { E.fecharDepois = true; troca('desistindo', now); }
    else if (E.fase === 'falando') troca('guardando', now);
    else if (E.fase === 'desistindo') E.fecharDepois = true;
  }
  function ligar(contato) { if (!E || E.fase !== 'tela') return; E.com = contato; troca('ligando', performance.now()); }
  function desligar() { if (!E) return; const now = performance.now(); if (E.fase === 'ligando') { E.fecharDepois = false; troca('desistindo', now); } else if (E.fase === 'falando') troca('guardando', now); }
  // chamado a cada quadro do jogo com as teclas de andar; devolve true enquanto o celular está na mão (o jogo não move o personagem)
  function passo(now, dx, dy) {
    if (!E) return false;
    if (E.jogo !== J || J.morto || P.dieT0 || P.hitT0 || P.punchT0 || window.EDITA) { fim(); return false; }   // apanhou, socou, morreu ou abriu o editor: larga na hora
    PERS.step(P, 0, 0, false, now);
    if (!dx && !dy) E.soltou = true; else if (E.soltou) { E.soltou = false; guardar(); }
    if (!E) return false;
    const n = PARTE[E.fase], passou = now - E.t0, acabou = passou >= FOLHA_CELULAR[n].ms1 * total(n);
    if (E.fase === 'pegando' && acabou) troca('tela', now);
    else if (E.fase === 'voltando' && quadro(now) <= 0) fim();
    else if (E.fase === 'ligando' && acabou) troca('falando', now);
    else if (E.fase === 'desistindo' && quadro(now) <= 0) { const fechar = E.fecharDepois; troca('tela', now); if (fechar) troca('voltando', now); }
    else if (E.fase === 'falando' && acabou) troca('guardando', now);
    else if (E.fase === 'guardando' && acabou) fim();
    else if (E.fase === 'falando') relogioChamada(now);
    return !!E;
  }
  // desenha o personagem com o celular no lugar da folha normal (mesma posição e mesma ordem na cena)
  function pinta(g, sx, sy) {
    const n = PARTE[E.fase], F = FOLHA_CELULAR[n], im = carrega()[n]; if (!im.complete || !im.naturalWidth) return false;
    const [cw, ch] = F.cell, r = Math.max(0, DIRS.indexOf(P.dir)), bx = Math.round(sx), by = Math.round(sy);
    if (!P.semSombra) { g.fillStyle = 'rgba(20,20,24,.30)'; for (const [dy, hw] of [[-6, 5], [-5, 7], [-4, 8], [-3, 9], [-2, 9], [-1, 9], [0, 8], [1, 7], [2, 5]]) g.fillRect(bx - hw, by + dy, hw * 2 + 1, 1); }
    g.save(); g.imageSmoothingEnabled = false; g.drawImage(im, quadro(P.ts) * cw, r * ch, cw, ch, bx - Math.round(F.anchor[0]), by - Math.round(F.anchor[1]), cw, ch); g.restore(); return true;
  }
  const desenhaPers = PERS.draw; PERS.draw = (g, p, sx, sy) => { if (E && p === P && pinta(g, sx, sy)) return; desenhaPers(g, p, sx, sy); };
  const passoDeitar = DEITAR.passo, interageDeitar = DEITAR.interage, ativoDeitar = DEITAR.ativo, rotuloDeitar = DEITAR.rotulo;
  DEITAR.passo = (now, dx, dy) => passo(now, dx, dy) || passoDeitar(now, dx, dy);
  DEITAR.interage = () => E ? true : interageDeitar();   // com o celular na mão, E e cliques no cenário não fazem nada
  DEITAR.ativo = () => !!E || ativoDeitar();
  DEITAR.rotulo = () => E ? '' : rotuloDeitar();
  // ---- telas em PIXEL ART (dono: "o telefone é pra ser pixel art também e deve ficar no meio da tela"): tudo desenhado ponto a ponto em canvas pequeno e ampliado sem borrar ----
  // letra 5×7 própria (só maiúsculas): 7 linhas de 5 bits; os acentos entram por cima (ou a cedilha por baixo) da letra
  const LETRAS = { A: '14,17,17,31,17,17,17', B: '30,17,17,30,17,17,30', C: '14,17,16,16,16,17,14', D: '30,17,17,17,17,17,30', E: '31,16,16,30,16,16,31', F: '31,16,16,30,16,16,16', G: '14,17,16,23,17,17,15', H: '17,17,17,31,17,17,17', I: '14,4,4,4,4,4,14', J: '7,2,2,2,2,18,12', K: '17,18,20,24,20,18,17', L: '16,16,16,16,16,16,31', M: '17,27,21,21,17,17,17', N: '17,25,21,19,17,17,17', O: '14,17,17,17,17,17,14', P: '30,17,17,30,16,16,16', Q: '14,17,17,17,21,18,13', R: '30,17,17,30,20,18,17', S: '15,16,16,14,1,1,30', T: '31,4,4,4,4,4,4', U: '17,17,17,17,17,17,14', V: '17,17,17,17,17,10,4', W: '17,17,17,21,21,27,17', X: '17,17,10,4,10,17,17', Y: '17,17,10,4,4,4,4', Z: '31,1,2,4,8,16,31', 0: '14,17,19,21,25,17,14', 1: '4,12,4,4,4,4,14', 2: '14,17,1,2,4,8,31', 3: '30,1,1,14,1,1,30', 4: '2,6,10,18,31,2,2', 5: '31,16,30,1,1,17,14', 6: '6,8,16,30,17,17,14', 7: '31,1,2,4,8,8,8', 8: '14,17,17,14,17,17,14', 9: '14,17,17,15,1,2,12', ':': '0,4,4,0,4,4,0', '.': '0,0,0,0,0,0,4', '-': '0,0,0,14,0,0,0', ',': '0,0,0,0,0,4,8', '$': '4,15,20,14,5,30,4', '<': '1,2,4,8,4,2,1', '+': '0,4,4,31,4,4,0', '!': '4,4,4,4,4,0,4', '?': '14,17,1,2,4,0,4' };
  const ACENTOS = { '\u0301': [[-2, 2], [-1, 4]], '\u0303': [[-2, 13], [-1, 22]], '\u0302': [[-2, 4], [-1, 10]], '\u0327': [[7, 4], [8, 8]] };
  const largura = (s, e = 1) => [...String(s).toUpperCase().normalize('NFD')].filter(c => !ACENTOS[c]).length * 6 * e - e;
  function escreve(g, s, x, y, cor, e = 1) {
    g.fillStyle = cor; let cx = x - 6 * e; const linha = (bits, ly) => { for (let i = 0; i < 5; i++) if (bits >> (4 - i) & 1) g.fillRect(cx + i * e, y + ly * e, e, e); };
    for (const c of String(s).toUpperCase().normalize('NFD')) { if (ACENTOS[c]) { for (const [ly, b] of ACENTOS[c]) linha(b, ly); continue; } cx += 6 * e; if (LETRAS[c]) LETRAS[c].split(',').forEach((b, ly) => linha(+b, ly)); }
  }
  const noMeio = (g, s, cx, y, cor, e = 1) => escreve(g, s, Math.round(cx - largura(s, e) / 2), y, cor, e);
  // retângulo com cantos arredondados em degraus
  function bloco(g, x, y, w, h, r, cor) { g.fillStyle = cor; for (let l = 0; l < h; l++) { const d = l < r ? r - l - .5 : l >= h - r ? l - (h - r) + .5 : 0, n = d ? Math.round(r - Math.sqrt(Math.max(0, r * r - d * d))) : 0; g.fillRect(x + n, y + l, w - 2 * n, 1); } }
  const COR = { linha: '#221816', corpo: '#434955', corpoLuz: '#6a7281', corpoEsc: '#2c3039', texto: '#f1e9da', fraco: '#9db0bd', cartao: '#2b475d', cartaoLuz: '#3d617c', ouro: '#f2c85b', verde: '#3f9a63', verdeLuz: '#66c487', verdeEsc: '#27603f', verm: '#c2453a', vermLuz: '#e0685a', vermEsc: '#842b24' };
  const FONE_ICONE = ['0110000000', '1111000000', '1111000000', '0110000000', '0110000000', '0011000000', '0001100110', '0000111111', '0000011111', '0000000110'];   // fone (ícone 10×10)
  function fone(g, x, y, cor) { g.fillStyle = cor; FONE_ICONE.forEach((l, j) => [...l].forEach((v, i) => { if (v === '1') g.fillRect(x + i, y + j, 1, 1); })); }
  let botoes = [], sobre = '';
  // botão em relevo; registra a área clicável (a = ação)
  function tecla(g, a, x, y, w, h, rot, cor, luz, esc) { botoes.push({ a, x, y, w, h }); const alto = sobre === a; bloco(g, x, y, w, h, 3, COR.linha); bloco(g, x + 1, y + 1, w - 2, h - 2, 2, esc); bloco(g, x + 1, y + 1, w - 2, h - 4, 2, alto ? luz : cor); if (!alto) { g.fillStyle = luz; g.fillRect(x + 3, y + 1, w - 6, 1); } noMeio(g, rot, x + w / 2, y + Math.floor((h - 8) / 2), COR.texto); }
  function avatar(g, x, y, nome) { bloco(g, x, y, 17, 17, 3, COR.linha); bloco(g, x + 1, y + 1, 15, 15, 2, '#8a5a34'); g.fillStyle = '#a8713f'; g.fillRect(x + 3, y + 1, 11, 1); noMeio(g, nome[0], x + 8.5, y + 5, COR.texto); }
  const cria = (id, w, h) => { const c = document.createElement('canvas'); c.id = id; c.width = w; c.height = h; document.body.appendChild(c); c.addEventListener('mousedown', e => e.preventDefault()); return c; };   // preventDefault: o botão não rouba o teclado do jogo
  const css = document.createElement('style');
  css.textContent = `#cel-botao,#cel-tela,#cel-chamada,#cel-fundo{position:fixed;z-index:14;image-rendering:pixelated;user-select:none}
#cel-botao{top:auto;right:auto;left:10px;bottom:10px;width:32px;height:44px;cursor:pointer}
#cel-tela,#cel-chamada{display:none;right:auto}
#cel-chamada{top:auto}
#cel-fundo{left:0;top:0;width:100%;height:100%;z-index:13;image-rendering:auto;filter:blur(4px);transform:scale(1.05);display:none}
#cel-fundo.aberto{display:block;animation:cel-aparece .3s}
@keyframes cel-aparece{from{opacity:0}}
#cel-tela.aberto{display:block;bottom:auto;animation:cel-sobe .28s steps(7)}
#cel-tela.saindo{display:block;bottom:auto;pointer-events:none;animation:cel-desce .22s steps(6) forwards}
#cel-chamada.aberto{display:block}
@keyframes cel-sobe{from{transform:translateY(70%)}to{transform:none}}
@keyframes cel-desce{from{transform:none}to{transform:translateY(105%)}}`;
  document.head.appendChild(css);
  const W = 112, H = 204, vidro = document.createElement('canvas'); vidro.width = W; vidro.height = H;
  const arte = { mao: new Image(), entalhe: new Image() }; for (const k in arte) { arte[k].onload = () => { if (E && E.fase === 'tela') monta(); }; arte[k].src = MAO_CELULAR[k === 'mao' ? 'src' : 'entalhe']; }
  const fundo = document.createElement('canvas'); fundo.id = 'cel-fundo'; document.body.appendChild(fundo); fundo.addEventListener('mousedown', e => e.preventDefault());
  const botao = cria('cel-botao', 16, 22), tela = cria('cel-tela', MAO_CELULAR.w, MAO_CELULAR.h), chamada = cria('cel-chamada', 104, 68);
  botao.title = 'Usar o celular';
  const texto = id => { const el = document.getElementById(id); return el ? el.textContent.trim() : ''; };
  const tempo = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  function desenhaBotao() {   // pequeno, só o aparelho, no canto de baixo à esquerda (dono)
    const g = botao.getContext('2d'), aceso = !!E || sobre === 'usar'; g.clearRect(0, 0, 16, 22);
    bloco(g, 0, 0, 16, 22, 3, aceso ? '#e8b95a' : '#6b4c34'); bloco(g, 1, 1, 14, 20, 2, '#241b17');
    bloco(g, 4, 3, 8, 16, 2, COR.linha); bloco(g, 5, 4, 6, 14, 1, COR.corpoLuz); g.fillStyle = '#79bfe2'; g.fillRect(5, 6, 6, 9); g.fillStyle = '#b6e4f6'; g.fillRect(6, 7, 2, 1); g.fillRect(6, 8, 1, 2); g.fillStyle = COR.linha; g.fillRect(7, 16, 2, 1);
  }
  function desenhaTela() {
    const g = vidro.getContext('2d'), [dia, hora] = texto('hora').split(' '); botoes = []; g.clearRect(0, 0, W, H);
    // fundo da tela: faixas de azul com passagem pontilhada
    const faixas = ['#4a6a7e', '#3d5b70', '#2e475d', '#233649', '#1b2939'], ty = 7, th = H - 14;
    for (let l = 0; l < th; l++) for (let x = 7; x < W - 7; x++) { const pos = l / th * (faixas.length - 1), f = pos % 1, k = Math.floor(pos) + (f > .75 && (x + l) % 2 === 0 ? 1 : f > .5 && x % 2 === 0 && l % 2 === 0 ? 1 : 0); g.fillStyle = faixas[Math.min(faixas.length - 1, k)]; g.fillRect(x, ty + l, 1, 1); }
    escreve(g, hora || '', 11, 20, COR.texto);
    g.fillStyle = COR.texto; g.fillRect(W - 26, 20, 13, 1); g.fillRect(W - 26, 26, 13, 1); g.fillRect(W - 26, 20, 1, 7); g.fillRect(W - 14, 20, 1, 7); g.fillRect(W - 13, 22, 2, 3); g.fillStyle = '#8fd07a'; g.fillRect(W - 24, 22, 7, 3);
    if (E && E.vista === 'contatos') {
      tecla(g, 'inicio', 11, 33, 57, 13, '< Voltar', COR.cartao, COR.cartaoLuz, '#1b2f40');
      noMeio(g, 'Contatos', W / 2, 54, COR.texto); g.fillStyle = COR.cartaoLuz; g.fillRect(14, 65, W - 28, 1);
      CONTATOS.forEach((c, i) => { const y = 72 + i * 56; bloco(g, 11, y, W - 22, 50, 4, COR.linha); bloco(g, 12, y + 1, W - 24, 48, 3, COR.cartao); avatar(g, 16, y + 5, c.nome); escreve(g, c.nome, 38, y + 7, COR.texto); escreve(g, c.nota, 38, y + 17, COR.fraco); tecla(g, 'ligar' + i, 16, y + 29, W - 32, 15, 'Ligar', COR.verde, COR.verdeLuz, COR.verdeEsc); });
    } else {
      noMeio(g, hora || '', W / 2 + 1, 39, COR.linha, 3); noMeio(g, hora || '', W / 2, 38, COR.texto, 3);
      noMeio(g, dia || '', W / 2, 66, COR.fraco);
      bloco(g, 12, 80, W - 24, 30, 4, COR.linha); bloco(g, 13, 81, W - 26, 28, 3, COR.cartao); noMeio(g, 'Dinheiro', W / 2, 85, COR.fraco); noMeio(g, texto('grana').split('·')[0].trim(), W / 2, 97, COR.ouro);   // só o dinheiro: sem a dívida (dono)
      const ax = 24, ay = H - 65, alto = sobre === 'contatos'; botoes.push({ a: 'contatos', x: 10, y: ay, w: 52, h: 35 });
      bloco(g, ax, ay, 24, 24, 5, COR.linha); bloco(g, ax + 1, ay + 1, 22, 22, 4, COR.verdeEsc); bloco(g, ax + 1, ay + 1, 22, 20, 4, alto ? COR.verdeLuz : COR.verde); g.fillStyle = COR.verdeLuz; g.fillRect(ax + 5, ay + 2, 14, 1); fone(g, ax + 7, ay + 6, COR.texto);
      noMeio(g, 'Contatos', ax + 12, ay + 27, COR.texto);
    }
    tecla(g, 'guardar', 25, H - 25, W - 50, 14, 'Guardar', COR.corpo, COR.corpoLuz, COR.corpoEsc);
    monta();
  }
  // junta: a mão, o vidro (recortado com os cantos do aparelho) e o alto-falante por cima
  function monta() {
    const g = tela.getContext('2d'), A = MAO_CELULAR; g.clearRect(0, 0, A.w, A.h); if (!arte.mao.complete || !arte.entalhe.complete) return; g.drawImage(arte.mao, 0, 0);
    for (let l = 0; l < H - 14; l++) { const borda = Math.min(l, H - 15 - l), n = [5, 3, 2, 1][borda] || 0; g.drawImage(vidro, 7 + n, 7 + l, W - 14 - 2 * n, 1, A.ux + 7 + n, A.uy + 7 + l, W - 14 - 2 * n, 1); }
    g.drawImage(arte.entalhe, 0, 0);
  }
  function desenhaChamada() {
    const g = chamada.getContext('2d'); botoes = []; g.clearRect(0, 0, 104, 68);
    bloco(g, 0, 0, 104, 68, 8, COR.linha); bloco(g, 1, 1, 102, 66, 7, COR.corpoLuz); bloco(g, 2, 2, 101, 65, 6, COR.corpoEsc); bloco(g, 3, 3, 98, 62, 6, '#192c3d');
    avatar(g, 9, 11, E.com.nome); escreve(g, E.com.nome, 32, 12, COR.texto);
    const falando = E.fase === 'falando'; escreve(g, falando ? tempo(performance.now() - E.chamadaEm) : 'Chamando', 32, 22, falando ? COR.verdeLuz : COR.fraco);
    if (falando) noMeio(g, 'Em ligação', 52, 35, COR.fraco); else noMeio(g, '...'.slice(0, 1 + Math.floor(performance.now() / 400) % 3), 52, 33, COR.fraco);
    tecla(g, 'desligar', 12, 46, 80, 15, 'Desligar', COR.verm, COR.vermLuz, COR.vermEsc);
  }
  // FUNDO: o chão visto pelos olhos do personagem (dono: "que a imagem de fundo fosse do chão, pra parecer que é a visão do personagem, e pode deixar desfocado").
  // Pinta só o chão do jogo em volta dele (terra, grama, ruas e pisos, sem paredes nem objetos) e projeta em perspectiva: olhos a 1,75 m, olhando para baixo, para onde ele está virado.
  const RUMO = { S: [0, 1], SE: [1, 1], E: [1, 0], NE: [1, -1], N: [0, -1], NW: [-1, -1], W: [-1, 0], SW: [-1, 1] };   // direção na tela
  let chao = null;
  function desenhaChao() {
    const LS = 960, AS = 560, sx = (hx - hy) * 64 + M * 64, sy = (hx + hy) * 32;
    if (!chao) { chao = document.createElement('canvas'); chao.width = LS; chao.height = AS; }
    const g = chao.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#80664a'; g.fillRect(0, 0, LS, AS); g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(LS / 2 - sx), Math.round(AS / 2 - sy));
    const R = MT.visiveis(sx, sy, LS, AS, 1); TERR.drawView(g, R.cx0, R.cx1, R.cy0, R.cy1, R.tela);
    { const X0 = -391.8, Z0 = 196.8, PM = MAPACHAO.PPM, sx0 = (10.5 - 13) * 64 + M * 64, sy0 = (10.5 + 13) * 32, cxm = X0 + (sx - sx0) / PM, czm = Z0 + (sy - sy0) / (PM / 2), hw = LS / 2 / PM + 20, hh = AS / 2 / (PM / 2) + 20;
      g.save(); g.translate(sx0 - X0 * PM, sy0 - Z0 * PM / 2); g.scale(PM, PM / 2); MAPACHAO.desenha(g, cxm - hw, cxm + hw, czm - hh, czm + hh); g.restore(); }
    for (const k of pisos) { const [a, b] = k.split(',').map(Number); g.drawImage(CASA.floorTile, (a - b) * 64 + M * 64 - 64, (a + b) * 32); }
    for (const m of MOVEIS) if (m.chao && m.arte && (!m.ativo || m.ativo())) m.arte.desenha(g, m);   // peças de chão: piso do banheiro, tapete, toalha (dono: "o fundo não mostrou o piso do banheiro")
    g.restore();
    // perspectiva linha por linha: cada linha da vista é uma reta no chão, então basta desenhar o chão com a transformação daquela linha
    // (sem ler pixels: o navegador bloqueia a leitura quando o jogo é aberto direto do arquivo)
    const H2 = 180, W2 = Math.max(180, Math.round(H2 * innerWidth / innerHeight)); fundo.width = W2; fundo.height = H2; const fg = fundo.getContext('2d');
    const [dx, dy] = RUMO[P.dir] || RUMO.S, n = Math.hypot(dx + dy, dy - dx), fx = (dx + dy) / n, fy = (dy - dx) / n, rx = -fy, ry = fx;   // frente e direita, em casas do mapa
    const OLHOS = .7, INCL = 50 * Math.PI / 180, co = Math.cos(INCL), se = Math.sin(INCL), ty = Math.tan(31 * Math.PI / 180), tx = ty * W2 / H2;
    // ponto do desenho do chão visto em (u, v) da câmera
    const no = (u, v) => { const frente = co - v * se, t = OLHOS / Math.max(.08, se + v * co), x = hx + (fx * frente + rx * u) * t, y = hy + (fy * frente + ry * u) * t; return [(x - y) * 64 + M * 64 - sx + LS / 2, (x + y) * 32 - sy + AS / 2]; };
    for (let j = 0; j < H2; j++) { const v = ((j + .5) / H2 * 2 - 1) * ty, e = no(-tx, v), d = no(tx, v), c = no(0, v), baixo = no(0, v + 2 * ty / H2);
      const a = (d[0] - e[0]) / W2, b = (d[1] - e[1]) / W2, p = baixo[0] - c[0], q = baixo[1] - c[1], det = a * q - p * b; if (!det) continue;   // [a p; b q] = quanto o chão anda por ponto da vista
      const m11 = q / det, m21 = -b / det, m12 = -p / det, m22 = a / det;
      fg.save(); fg.beginPath(); fg.rect(0, j, W2, 1); fg.clip(); fg.setTransform(m11, m21, m12, m22, -(m11 * e[0] + m12 * e[1]), j + .5 - (m21 * e[0] + m22 * e[1])); fg.drawImage(chao, 0, 0); fg.restore(); }
    desenhaParedes(fg, W2, H2, { fx, fy, rx, ry, co, se, tx, ty, OLHOS });
    // luz do dia (de noite mais escuro e azulado) e bordas um pouco mais escuras
    const claro = typeof dia === 'number' ? dia : 1, tom = (a, b) => Math.round(255 * (a + b * claro));
    fg.globalCompositeOperation = 'multiply'; fg.fillStyle = 'rgb(' + tom(.4, .45) + ',' + tom(.42, .43) + ',' + tom(.52, .35) + ')'; fg.fillRect(0, 0, W2, H2);
    const gr = fg.createRadialGradient(W2 / 2, H2 / 2, H2 * .3, W2 / 2, H2 / 2, W2 * .62); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#777'); fg.fillStyle = gr; fg.fillRect(0, 0, W2, H2); fg.globalCompositeOperation = 'source-over';
  }
  // PAREDES na mesma vista (dono: "ele não pega as paredes"): um raio por ponto; vale a parede mais perto antes do chão. A textura é a da própria peça de parede do jogo
  // (a de fora leva a pintura de fora); porta usa o quadro atual dela (o vão aberto deixa ver atrás); portão de enrolar é pintado aqui, subindo conforme abre.
  const ALTURA = 1.05, texturas = new WeakMap();   // altura da parede em casas (93 pontos da peça)
  function textura(nome) {
    const o = typeof PECAS !== 'undefined' && PECAS[nome]; if (!o) return null; let t = texturas.get(o); if (t) return t;
    if (!o.im) { o.im = new Image(); o.im.src = o.src; } if (!o.im.complete || !o.im.naturalWidth) return null;
    try { const c = document.createElement('canvas'); c.width = o.im.naturalWidth; c.height = o.im.naturalHeight; const g = c.getContext('2d'); g.drawImage(o.im, 0, 0); t = { o, w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }; texturas.set(o, t); return t; } catch (e) { return null; }
  }
  // cor da peça no ponto (ao = 0..1 ao longo da parede, alto = pontos acima do chão); null = vazio
  function daPeca(t, eixo, ao, alto, porta) {
    const col = porta ? Math.max(1, Math.min(62, Math.floor(ao * 64))) : 5 + Math.floor(ao * 54), X = eixo === 'x' ? t.o.ax + col : t.o.ax - col;
    for (const a of porta ? [alto] : [alto, 4, 8]) { const Y = Math.round(t.o.ay + col / 2 - a), i = (Y * t.w + X) * 4; if (X >= 0 && Y >= 0 && X < t.w && Y < t.h && t.d[i + 3] > 40) return [t.d[i], t.d[i + 1], t.d[i + 2]]; }
    return null;
  }
  function pintaFora(c, alto) { if (typeof PINTURA === 'undefined' || c[0] + c[1] + c[2] < 150) return c; const l = (c[0] + c[1] + c[2]) / 3 / PINTURA.ref; return (alto < PINTURA.faixa ? PINTURA.baixo : PINTURA.topo).map(v => Math.min(255, v * l)); }
  function desenhaParedes(fg, W2, H2, V) {
    const lista = paredes.map(p => ({ p })).concat((typeof PORTOES !== 'undefined' ? PORTOES : []).map(p => ({ p, portao: PORTAO.quanto(p) })));
    for (const w of lista) { const p = w.p, lado = p.a === 'y' ? (hx < p.c ? (p.c - 1) + ',' + p.n : p.c + ',' + p.n) : (hy < p.c ? p.n + ',' + (p.c - 1) : p.n + ',' + p.c); w.fora = !(window.DENTRO && window.DENTRO.has(lado)); }
    const perto = lista.filter(w => Math.hypot((w.p.a === 'y' ? w.p.c : w.p.n + .5) - hx, (w.p.a === 'y' ? w.p.n + .5 : w.p.c) - hy) < 5);
    const c = document.createElement('canvas'); c.width = W2; c.height = H2; const g = c.getContext('2d'), im = g.createImageData(W2, H2), D = im.data;
    for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) {
      const u = ((i + .5) / W2 * 2 - 1) * V.tx, v = ((j + .5) / H2 * 2 - 1) * V.ty, frente = V.co - v * V.se, Dx = V.fx * frente + V.rx * u, Dy = V.fy * frente + V.ry * u, Dz = -(V.se + v * V.co), chaoT = Dz < -.08 ? V.OLHOS / -Dz : V.OLHOS / .08;
      const bate = [];
      for (const w of perto) { const p = w.p, y = p.a === 'y', d = y ? Dx : Dy; if (Math.abs(d) < 1e-6) continue; const t = (p.c - (y ? hx : hy)) / d; if (t <= .02 || t >= chaoT) continue; const ao = (y ? hy + t * Dy : hx + t * Dx) - p.n; if (ao < -.01 || ao > 1.01) continue; const z = V.OLHOS + t * Dz; if (z < 0 || z > ALTURA * (p.k === 'low' ? .29 : 1)) continue; bate.push([t, w, Math.max(0, Math.min(.999, ao)), z / ALTURA * 93]); }
      bate.sort((a, b) => a[0] - b[0]);
      for (const [t, w, ao, alto] of bate) { const p = w.p; let cor = null;
        if (w.portao !== undefined) { const topo = 93 - 15, cortina = topo - 17, barra = w.portao * (cortina - 5);
          if (alto >= topo) { const tx = textura(p.a + '_A'); cor = tx && daPeca(tx, p.a, ao, alto, false); if (cor && w.fora) cor = pintaFora(cor, alto); }
          else if (alto >= cortina) cor = [92, 102, 111];
          else if (alto >= barra) { const m = Math.floor(alto - barra) % 7; cor = alto - barra < 4 ? [62, 70, 78] : m === 0 ? [168, 184, 193] : m === 6 ? [84, 96, 106] : [132, 147, 157]; } }
        else if (p.k === 'door' && ao > .12 && ao < .88) { const A = typeof PORTA_ANIM !== 'undefined' && PORTA_ANIM[p.a + p.c + '|' + p.n], q = Math.max(1, Math.min(5, Math.round(A ? A.f : 1))), tx = textura(p.a + '_DA_f' + q) || textura(p.a + '_DA'); cor = tx && daPeca(tx, p.a, ao, alto, true); if (cor && w.fora && (ao < .22 || ao > .78 || alto > 74)) cor = pintaFora(cor, alto); }
        else { const tx = textura(p.a + '_A'); cor = tx && daPeca(tx, p.a, ao, alto, false); if (cor && w.fora) cor = pintaFora(cor, alto); }
        if (!cor) continue;   // vão aberto: segue para o que está atrás
        const som = (p.a === 'x' ? .86 : 1) * (alto < 5 ? .7 : 1), k = (j * W2 + i) * 4; D[k] = cor[0] * som; D[k + 1] = cor[1] * som; D[k + 2] = cor[2] * som; D[k + 3] = 255; break; }
    }
    g.putImageData(im, 0, 0); fg.drawImage(c, 0, 0);
  }
  // tamanho: múltiplo inteiro (pixel certinho). Aparelho no MEIO da tela, o braço saindo por baixo; o cartão da chamada fica embaixo, para dar para ver o personagem falando
  function posiciona() {
    const A = MAO_CELULAR, k = Math.max(2, Math.floor(Math.min(innerHeight / 214, innerWidth / 200)));
    Object.assign(tela.style, { width: A.w * k + 'px', height: A.h * k + 'px', left: Math.round(innerWidth / 2 - A.centro * k) + 'px', top: Math.max(innerHeight - A.h * k, -2 * k) + 'px' });
    const c = Math.max(2, Math.min(3, k)); Object.assign(chamada.style, { width: 104 * c + 'px', height: 68 * c + 'px', left: Math.round((innerWidth - 104 * c) / 2) + 'px', bottom: '140px' });
  }
  function redesenha() { desenhaBotao(); if (!E) return; if (E.fase === 'tela') desenhaTela(); else if (E.fase === 'ligando' || E.fase === 'falando') desenhaChamada(); }
  let ultimoRelogio = '';
  function relogioChamada(now) { const t = tempo(now - E.chamadaEm); if (t !== ultimoRelogio) { ultimoRelogio = t; desenhaChamada(); } }
  function mostra() {
    const fase = E ? E.fase : '', abre = fase === 'tela', estava = tela.classList.contains('aberto'); sobre = ''; posiciona();
    if (estava && !abre && fase === 'voltando') { tela.classList.add('saindo'); clearTimeout(tela.tempo); tela.tempo = setTimeout(() => tela.classList.remove('saindo'), 230); } else if (abre || fase !== 'voltando') tela.classList.remove('saindo');
    if (abre && !estava) desenhaChao(); tela.classList.toggle('aberto', abre); fundo.classList.toggle('aberto', abre); chamada.classList.toggle('aberto', fase === 'ligando' || fase === 'falando'); redesenha();
  }
  const acaoEm = (cv, e) => { const r = cv.getBoundingClientRect(), A = MAO_CELULAR, x = (e.clientX - r.left) * cv.width / r.width - (cv === tela ? A.ux : 0), y = (e.clientY - r.top) * cv.height / r.height - (cv === tela ? A.uy : 0), b = botoes.find(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h); return b ? b.a : ''; };
  function aciona(a) { if (!E || !a) return; if (a === 'guardar') guardar(); else if (a === 'desligar') desligar(); else if (a.startsWith('ligar')) ligar(CONTATOS[+a.slice(5)]); else { E.vista = a; sobre = ''; desenhaTela(); } }
  for (const cv of [tela, chamada]) { cv.addEventListener('click', e => aciona(acaoEm(cv, e)));
    cv.addEventListener('pointermove', e => { const a = acaoEm(cv, e); cv.style.cursor = a ? 'pointer' : 'default'; if (a !== sobre) { sobre = a; redesenha(); } });
    cv.addEventListener('pointerleave', () => { if (sobre) { sobre = ''; redesenha(); } }); }
  botao.addEventListener('click', usar);
  botao.addEventListener('pointerenter', () => { sobre = 'usar'; desenhaBotao(); }); botao.addEventListener('pointerleave', () => { sobre = ''; redesenha(); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && E) guardar(); });
  addEventListener('resize', posiciona);
  setInterval(() => { botao.style.display = window.EDITA || J.morto ? 'none' : ''; if ((window.EDITA || J.morto) && E) fim(); else redesenha(); }, 400);
  desenhaBotao();
  return { usar, guardar, ligar, desligar, ativo: () => !!E, fase: () => E ? E.fase : '', quadro: () => E ? quadro(P.ts) : -1, aciona, escreve, largura };
})();
