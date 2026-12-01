// ABERTURA E 1ª MISSÃO — "A peça do carro parado" (roteiro do dono, 2026-12-01).
// Ele acorda na cama (4h30, sem celular tocando), pega as coisas na cômoda, fala com o Tadeu, busca a peça com o Seu Valdir na rua lateral
// (passando pela Guilda do Cano: pagar, intimidar com a chave de roda = briga de 2 contra 1, ou recuar / esperar o café das 7h), volta e recebe. Missão única.
// As falas do roteiro estão todas aqui. Substitui as funções antigas do corre (falaTadeu, falaValdir, encontro, vitoriaGuilda, objetivo, iniciaCena),
// que continuam no mundo_mapa.html sem uso. Estado salvo em J.f: m1 ('ir' | 'voltar' | 'feito'), m1resta (quanto falta receber), recusou, liberado, marcado.
// Usa os globais do jogo: J, D, P, PERS, LUTA, DEITAR, MOVEIS, INTER, ITENS, BANCADA, POS_G, COR_G, TAD, hx, hy, dlg, dlgSeq, fecha, trabalha, daItem, tiraItem, temItem, aviso, desenhaHud, desenhaNpc, movel, hexRgb.

// onde ficam (casas do mapa): o Valdir no ponto que o dono marcou no mapa (cerca de 240 m pela rua); os dois da Guilda no começo do caminho, na rua do portão (x ≈ 17,7)
const M1 = { mesa: { x: 29.4, y: -47.5 }, guarda: { x: 18.9, y: 6.8, raio: 3.2 }, cafe: [7, 8] };   // café: das 7h às 8h eles saem do ponto
Object.assign(POS_G.g1, [18.65, 6.3, 18.65, 6.3]); Object.assign(POS_G.g2, [19.25, 7.35, 19.25, 7.35]);
ITENS.peca = { nome: 'Peça do carro', vida: 0, texto: 'O componente que o Seu Valdir separou. É para o carro parado na oficina do Tadeu.', g: ['..kkkkkk..', '.kSSSSSSk.', 'kSkkSSkkSk', 'kSSSssSSSk', 'kSkkSSkkSk', '.kSSSSSSk.', '..kkkkkk..'] };

const m1Hora = () => (J.t % 1440) / 60;
const m1NoCafe = () => m1Hora() >= M1.cafe[0] && m1Hora() < M1.cafe[1];
// os dois estão no ponto? (durante a missão, fora do café, enquanto não houve briga)
const m1Guardas = () => (J.f.m1 === 'ir' || J.f.m1 === 'voltar') && !J.f.brigou && !m1NoCafe();

// ---- abertura (pedido do dono, 2026-12-01): o jogo novo começa com a tela escura, a imagem vai aparecendo enquanto ele se levanta da cama; já de pé, vem a narração ----
const M1_ABRE = { escuro: 600, levanta: 700, clareia: 2800 };   // ms: tela preta; da primeira luz até ele começar a levantar; tempo para clarear tudo
let m1Veu = null, m1Vez = 0;   // m1Vez: um jogo novo no meio da abertura cancela a anterior
iniciaCena = function () {
  if (J.f.intro) return; J.f.intro = 1;
  const vez = ++m1Vez, cama = MOVEIS.find(m => m.cama), levanta = cama && DEITAR.acordar(cama), daVez = f => () => { if (vez === m1Vez) f(); };
  if (!m1Veu) { m1Veu = document.createElement('div'); m1Veu.id = 'abertura'; document.body.appendChild(m1Veu); }
  m1Veu.style.cssText = 'position:fixed;inset:0;background:#000;z-index:40;opacity:1';
  const narra = daVez(() => dlgSeq([['', 'Cidade baixa. Madrugada.'], ['', 'O último trabalho não pagou. O bolso está vazio e o seu nome anda apertado na vizinhança.'], ['', 'Antes de sair, vale olhar o quarto.']]));
  const dePe = () => { if (vez !== m1Vez) return; if (DEITAR.ativo()) return setTimeout(dePe, 100); narra(); };
  const clareia = daVez(() => {
    m1Veu.offsetWidth; m1Veu.style.transition = 'opacity ' + M1_ABRE.clareia + 'ms ease-in'; m1Veu.style.opacity = 0;
    setTimeout(daVez(() => { if (levanta) levanta(); dePe(); }), M1_ABRE.levanta);
    setTimeout(daVez(() => { m1Veu.remove(); m1Veu = null; }), M1_ABRE.clareia + 100);
  });
  // só começa a clarear com a folha da animação já carregada
  const folha = new Image(); folha.src = FOLHA_DEITAR.src; folha.decode().catch(() => { }).then(() => setTimeout(clareia, M1_ABRE.escuro));
};

// ---- Tadeu ----
function m1Aceita(total, adiantado, fala) {
  J.q = 'm1'; J.f.m1 = 'ir'; J.f.recusou = 0; J.f.m1resta = total - adiantado;
  if (adiantado) { J.grana += adiantado; aviso('+ R$ ' + adiantado); }
  desenhaHud(true); salva(); dlgSeq([['Tadeu', fala]]);
}
function m1Recusa() { J.f.recusou = 1; salva(); dlgSeq([['Tadeu', 'Cada um sabe de si. A porta fica aberta se você mudar de ideia.']]); }
function m1Negocia() {
  dlg('Tadeu', 'Rapaz... Tá bom. Toma R$ 20 agora e acerta o resto no fim. E olha: os caras da guilda costumam sair pro café lá pelas sete.', [
    { t: 'Fechado.', f: () => m1Aceita(50, 20, 'Combinado. Vai lá buscar a peça.') },
    { t: 'Quero R$ 30 agora.', f: () => dlg('Tadeu', 'Tá achando que eu sou banco? Fecha em R$ 40 no total e sem adiantamento.', [
      { t: 'Tá bom. Fecho em R$ 40.', f: () => m1Aceita(40, 0, 'Então vai. E não demora.') },
      { t: 'Então deixa pra lá.', f: m1Recusa }]) }]);
}
falaTadeu = function () {
  const f = J.f;
  if (f.m1 === 'feito') return dlgSeq([['Tadeu', 'O carro tá liberado pro serviço. Por hoje é isso. E lembra: sexta, 18h.']]);
  if (f.m1 === 'voltar') return temItem('peca') ? m1Fecha() : dlgSeq([['Tadeu', 'Cadê a peça? Sem ela o carro não anda.']]);
  if (f.m1 === 'ir') return dlgSeq([['Tadeu', 'O Valdir tá na rua lateral ali em cima. Vai antes que a rua encha.']]);
  if (f.recusou) return dlg('Tadeu', 'Mudou de ideia? Agora é R$ 40 no total.', [
    { t: 'Aceito o corre por R$ 40.', f: () => m1Aceita(40, 0, 'Então vai. Sem essa peça o carro não anda.') },
    { t: 'Ainda não.', f: () => { } }]);
  dlg('Tadeu', 'Ô, acordou cedo. Ou nem dormiu... (limpa a graxa das mãos) O dono do galpão cobrou de novo, e sexta às 18h é o prazo. A sua parte ainda tá em aberto, tá? Tem um carro parado aqui esperando peça pra liberar o serviço. O Seu Valdir, na rua lateral ali em cima, tá com o componente que eu preciso. Vai lá buscar antes que a rua encha. Mas fica esperto: a Guilda do Cano anda rondando aquele trecho.', [
    { t: 'Topo. Já saio buscar a peça.', f: () => m1Aceita(50, 0, 'Boa. Vai com cuidado e volta inteiro. Sem essa peça o carro não anda.') },
    { t: 'Não dá pra me adiantar uma parte e dizer o que tem lá fora?', f: m1Negocia },
    { t: 'Hoje não, Tadeu. Eu me viro.', f: m1Recusa }]);
};
function m1Fecha() {
  const pg = J.f.m1resta; tiraItem('peca'); J.grana += pg; J.f.m1 = 'feito'; J.q = 'm1fim'; aviso('+ R$ ' + pg); desenhaHud(true); salva();
  dlgSeq([['Tadeu', 'Beleza, trouxe a peça. Agora o carro anda e o serviço sai. Toma o acerto combinado — e lembra que sexta às 18h o dono do galpão encosta.'], ['', 'O Tadeu conta as notas e entrega R$ ' + pg + '.'], ['', 'Primeiro corre cumprido. Mas o aviso na parede ainda cobra R$ 480 pela oficina e pelo quarto, e sexta às 18h não espera.']]);
}

// ---- Seu Valdir ----
falaValdir = function () {
  const f = J.f;
  if (f.m1 === 'voltar') return dlgSeq([['Seu Valdir', 'Leva logo pro Tadeu.']]);
  if (f.m1 === 'feito') return dlgSeq([['Seu Valdir', 'Peça entregue, assunto encerrado.']]);
  if (f.m1 !== 'ir') return dlgSeq([['Seu Valdir', 'Sem serviço fechado com o Tadeu eu não mexo nisso aqui.']]);
  if (!daItem('peca')) return;
  f.m1 = 'voltar'; aviso('Pegou: Peça do carro'); desenhaHud(true); salva();
  dlgSeq([['Seu Valdir', f.marcado ? 'Caramba... Tá todo estourado. Ouvi dizer que a guilda ficou de olho em você. Cuida desse pedaço pra não trazer problema pra cá. Toma a peça e leva logo pro Tadeu.' : 'Até que enfim. A peça tá separada e inteira. Leva pro Tadeu que o carro dele tá parado aí à toa.']]);
};

// ---- a Guilda do Cano ----
encontro = function () {
  const f = J.f;
  if (f.brigando) return;
  if (f.liberado) return dlgSeq([['Capanga da Guilda', 'Já tá acertado. Anda.']]);
  dlg('Capanga da Guilda', 'E aí, parceiro. Esse trecho é da Guilda do Cano. Taxa de circulação: R$ 20. Ou passa limpo, ou trava aqui.', [
    { t: 'Pagar R$ 20', off: J.grana < 20, f: () => { J.grana -= 20; f.liberado = 1; desenhaHud(true); salva(); dlgSeq([['Capanga da Guilda', 'Tá certo. Pode ir buscar a peça.']]); } },
    { t: 'Intimidar com a chave de roda', off: !temItem('chave'), f: () => dlgSeq([['', 'Você ergue a chave de roda tentando impor respeito. Os dois olham para a ferramenta e caem na risada.'], ['Capanga da Guilda', 'Tu vai fazer o quê com isso aí, mecânico? Trocar pneu no meio da rua? Vamo ver se é marra mesmo!']], m1Briga) },
    { t: 'Recuar', f: () => { } },
    m1Hora() < M1.cafe[0] && { t: 'Ficar de longe esperando o café das 7h', f: () => trabalha(Math.ceil(M1.cafe[0] * 60 - J.t % 1440), () => { desenhaHud(true); salva(); dlgSeq([['', 'Sete horas. Os dois saem do ponto atrás de um café. O caminho está livre.']]); }, 'Esperando de longe') }].filter(Boolean));
};
function m1Briga() { J.f.brigou = 1; J.f.brigando = 1; m1Caiu = 0; criaGuardas(true); }
// ganhou: os dois ficam no chão
vitoriaGuilda = function () {
  const f = J.f; if (!f.brigando) return; f.brigando = 0; f.liberado = 1; f.marcado = 1; salva();
  dlgSeq([['', 'Os dois ficam no chão, gemendo. Você passa, mas a rua inteira viu: a Guilda do Cano agora sabe a sua cara.']]);
};
// apanhou: não é "fim de jogo" — perde dinheiro, fica marcado e eles somem
let m1Caiu = 0;
function m1Apanhou() {
  const f = J.f, perde = Math.min(J.grana, 20); LUTA.limpa(); PERS.revive(P); P.combT0 = 0; J.morto = false; J.vida = 25; J.grana -= perde; f.brigando = 0; f.liberado = 1; f.marcado = 1; desenhaHud(true); salva();
  dlgSeq([['', 'Dois contra um. Você apanha feio e apaga por uns instantes.'], ['', perde ? 'Quando volta a si, eles já foram embora, e levaram R$ ' + perde + '. Sua cara vai ficar marcada naquele trecho.' : 'Quando volta a si, eles já foram embora. Você não tinha nem o que levarem. Sua cara vai ficar marcada naquele trecho.']]);
}

// ---- objetivo no painel ----
objetivo = function () {
  const f = J.f;
  if (f.m1 === 'ir') return 'Buscar a peça com o Seu Valdir, na rua lateral ali em cima';
  if (f.m1 === 'voltar') return 'Levar a peça ao Tadeu, na oficina';
  if (f.m1 === 'feito') return 'Juntar o aluguel: R$ 480 até sexta, 18h';
  if (f.recusou) return 'Falar com o Tadeu se quiser o serviço';
  return f.chave ? 'Falar com o Tadeu, na oficina' : 'Olhar o quarto, pegar o que for útil e falar com o Tadeu';
};

// ---- aviso na parede e a conversa com o Tadeu (os cliques já criados passam a usar o que está aqui) ----
const m1Aviso = () => dlgSeq([['', 'AVISO DE COBRANÇA. Oficina e quarto dos fundos: 10 dias em atraso. Total devido: R$ 480. Prazo: sexta-feira às 18h.'], ['', 'O nome do Tadeu está no papel. O valor está sublinhado em vermelho, duas vezes.'], ['', 'O proprietário nunca consertou a goteira, mas cobra o aluguel inteiro. Se a sua parte não vier, a conta cai toda nas costas do Tadeu.']], () => { J.f.aviso = 1; desenhaHud(true); });

// ---- Seu Valdir (atrás da mesa) e os dois da Guilda no mapa ----
const M1_COR_VALDIR = [hexRgb('#3f7f7a'), hexRgb('#1f4643'), hexRgb('#31635f')];   // camiseta verde-azulada
function m1Monta() {
  for (const a of INTER) { if (a.rot === 'Ler o aviso na parede') a.f = m1Aviso; if (a.m && a.m === TAD) a.f = () => falaTadeu(); }
  if (MOVEIS.some(m => m.m1)) return;
  const npc = (id, x, y, cor, ativo) => { const m = { x: x - .25, y: y - .25, w: .5, d: .5, bloq: true, npc: true, m1: id, ativo, desenha: now => desenhaNpc(id, x, y, cor, now) }; MOVEIS.push(m); return m; };
  // a mesa fica comprida de lado para quem chega da rua (de baixo) e o Valdir atrás dela, no meio
  const vira = BANCADA.tam(1)[0] >= BANCADA.tam(1)[1] ? 1 : 0, [w, d] = BANCADA.tam(vira), v = npc('valdir', M1.mesa.x + w / 2, M1.mesa.y - .32, M1_COR_VALDIR);
  const mesa = movel({ x: M1.mesa.x, y: M1.mesa.y, w, d, arte: BANCADA, vira, altura: BANCADA.ALTURA, partes: [] }); mesa.m1 = 'mesa';
  const falar = { x: M1.mesa.x + w / 2, y: M1.mesa.y + d / 2, r: 1.6, rot: 'Falar com o Seu Valdir', f: () => falaValdir() };
  INTER.push(Object.assign({ m: v }, falar), Object.assign({ m: mesa }, falar));
  for (const id of ['g1', 'g2']) { const g = npc(id, POS_G[id][0], POS_G[id][1], COR_G[id], m1Guardas); INTER.push({ x: POS_G[id][0], y: POS_G[id][1], r: 1.3, rot: 'Falar com o capanga', m: g, f: () => encontro(), ativo: m1Guardas }); }
}

// ---- vigia o que acontece: chegar perto do ponto da Guilda abre a conversa; cair na briga ----
let m1Perto = false;
setInterval(() => {
  m1Monta();
  if (J.f.brigando) { if (J.vida <= 0) { if (!m1Caiu) m1Caiu = performance.now(); else if (performance.now() - m1Caiu > 1200) { m1Caiu = 0; m1Apanhou(); } } return; }
  const perto = Math.hypot(hx - M1.guarda.x, hy - M1.guarda.y) < M1.guarda.raio;
  if (perto && !m1Perto && J.f.m1 === 'ir' && !J.f.liberado && m1Guardas() && !D.ativo && !J.morto && !window.EDITA && !(CARROT.ocupado && CARROT.ocupado())) { if (typeof CELULAR !== 'undefined' && CELULAR.ativo()) CELULAR.guardar(); encontro(); }
  m1Perto = perto;
}, 120);

// primeira vez que a página abre (jogo novo): refaz a abertura já com ele na cama
m1Monta();
if (J.q === 'inicio' && !J.f.m1v) { J.f.m1v = 1; J.f.intro = 0; if (D.ativo) fecha(); iniciaCena(); salva(); }
{ const novo = novoJogo; novoJogo = function () { novo(); J.f.m1v = 1; salva(); }; }
desenhaHud(true);
